// The header's language switch (#109, #78 C): the other language's name in that language, a link
// to the same page in it with `lang` and `hreflang`, a short name on phones with the full name kept
// as its accessible name, and the choice saved on this device only.

import {
	createMemoryHistory,
	RouterContextProvider,
	RouterProvider,
} from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInLang } from "#/design-system/test/render";
import { getRouter } from "#/router";
import { LanguageSwitch } from "./LanguageSwitch";
import { pageHref } from "./language";
import { PageLanguage } from "./page-language";
import { LANGUAGE_KEY } from "./saved-language";
import { twinHref } from "./twin-href";
import * as en from "./wording";
import * as ms from "./wording.ms";

// The root route loads the devtools in development, which tests are; they aren't under test.
vi.mock("#/devtools", () => ({ default: () => null }));

afterEach(() => {
	localStorage.clear();
	vi.restoreAllMocks();
	window.history.replaceState(null, "", "/");
});

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

/** The switch: the header's one link with `hreflang`. */
const theSwitch = () => {
	const links = within(screen.getByRole("banner"))
		.getAllByRole("link")
		.filter((a) => a.hasAttribute("hreflang"));
	expect(links).toHaveLength(1);
	return links[0];
};

/** Every English page, as the registry has them, and a not-found address. */
const PAGES = ["/salary", "/map", "/epf", "/socso", "/eis", "/pcb", "/about"];

describe("twinHref", () => {
	it.each([
		["en", "/salary", "/ms/salary"],
		["ms", "/ms/salary", "/salary"],
		["en", "/", "/ms"],
		["ms", "/ms", "/"],
		["ms", "/ms/", "/"],
		["en", "/no-such-page", "/ms/no-such-page"],
		["ms", "/ms/no-such-page", "/no-such-page"],
		// Encoded as the browser has it: kept as it is.
		["en", "/no%20such", "/ms/no%20such"],
		// A not-found address can be anything typed. Never another site: no `//` or `/\` start.
		["en", "//evil.example/x", "/ms/evil.example/x"],
		["ms", "/ms//evil.example/x", "/evil.example/x"],
		["ms", "/ms/\\evil.example", "/evil.example"],
		["ms", "/ms/\\/evil.example", "/evil.example"],
		// The Malay not-found page at /ms/ms/…: its English twin would be a Malay address.
		["ms", "/ms/ms/salary", "/"],
		["ms", "/ms/ms", "/"],
		// Only /ms itself is the prefix, not a longer name.
		["en", "/msx", "/ms/msx"],
	] as const)("%s %s -> %s", (lang, path, twin) => {
		expect(twinHref(lang, path)).toBe(twin);
	});

	// Typed not-found addresses as a hostile link could shape them, raw or encoded. A browser drops
	// tab and newline from an address before the page sees it, but the function doesn't rely on that.
	const ORIGIN = "https://petawang.example";
	it.each([
		"//evil.example",
		"///evil.example",
		"/\\evil.example",
		"\\\\evil.example",
		"/\t/evil.example",
		"/\n/evil.example",
		"/\r\n//evil.example",
		"/ //evil.example",
		"/\u0000//evil.example",
		"/\u001f/\\evil.example",
		"/%2F%2Fevil.example",
		"/%5C%5Cevil.example",
		"/%09/evil.example",
		"/ms//evil.example",
		"/ms/\\evil.example",
		"/ms/\t/evil.example",
		"/ms/\n\\evil.example",
		"/ms/ //evil.example",
		"/ms/\u000b//evil.example",
		"/ms/ms//evil.example",
		"/ms\\/evil.example",
		"/ms/%2F/evil.example",
		"/ms/javascript:alert(1)",
		"/ms/https://evil.example",
	])("never leaves the site from %j, in either language", (path) => {
		for (const lang of ["en", "ms"] as const) {
			const href = twinHref(lang, path);
			// One `/`, then nothing a browser drops or reads as the start of another site.
			expect(href[0], lang).toBe("/");
			expect(href.charCodeAt(1) > 0x20 || href.length === 1, href).toBe(true);
			expect(["/", "\\"], href).not.toContain(href[1]);
			expect(new URL(href, ORIGIN).origin, `${lang} ${href}`).toBe(ORIGIN);
		}
	});

	it("matches pageHref for every page, both ways", () => {
		for (const page of ["/", ...PAGES]) {
			expect(twinHref("en", page)).toBe(pageHref("ms", page));
			expect(twinHref("ms", pageHref("ms", page))).toBe(page);
		}
	});
});

describe("the language switch", () => {
	it.each(
		PAGES,
	)("%s: on the English page, it names Bahasa Melayu in Malay and opens /ms%s", async (path) => {
		await visit(path);
		const link = theSwitch();
		expect(link).toHaveAttribute("href", `/ms${path}`);
		expect(link).toHaveAttribute("hreflang", "ms");
		expect(link).toHaveAttribute("lang", "ms");
		expect(link).toHaveAccessibleName("Bahasa Melayu");
		// Just before Change display, in the header.
		const display = within(screen.getByRole("banner")).getByRole("button", {
			name: "Change display",
		});
		expect(
			link.compareDocumentPosition(display) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it.each(
		PAGES,
	)("%s: on the Malay page, it names English in English and opens %s", async (path) => {
		await visit(`/ms${path}`);
		const link = theSwitch();
		expect(link).toHaveAttribute("href", path);
		expect(link).toHaveAttribute("hreflang", "en");
		expect(link).toHaveAttribute("lang", "en");
		expect(link).toHaveAccessibleName("English");
	});

	it.each([
		["/no-such-page", "/ms/no-such-page", "ms"],
		["/ms/no-such-page", "/no-such-page", "en"],
	])("is on the not-found page too: %s opens %s", async (path, href, to) => {
		await visit(path);
		expect(theSwitch()).toHaveAttribute("href", href);
		expect(theSwitch()).toHaveAttribute("hreflang", to);
	});

	it("shows the short name only on a phone, hidden from screen readers, and the full name elsewhere", () => {
		window.history.replaceState(null, "", "/salary");
		renderInLang("en", <LanguageSwitch />);
		const link = screen.getByRole("link");
		const [name, short] = [...link.querySelectorAll("span")];
		expect(name).toHaveTextContent("Bahasa Melayu");
		// sr-only under 40.5rem: still the link's name, not seen.
		expect(name.className).toMatch(/(?:^|\s)max-\[40\.5rem\]:sr-only(?:\s|$)/);
		expect(short).toHaveTextContent("BM");
		expect(short).toHaveAttribute("aria-hidden", "true");
		expect(short.className).toMatch(/(?:^|\s)min-\[40\.5rem\]:hidden(?:\s|$)/);
		expect(link).toHaveAccessibleName("Bahasa Melayu");
		expect(link).toHaveTextContent("Bahasa MelayuBM");
	});

	it("shows EN on a Malay page's phone header", () => {
		window.history.replaceState(null, "", "/ms/salary");
		renderInLang("ms", <LanguageSwitch />);
		const link = screen.getByRole("link");
		expect(link).toHaveTextContent("EnglishEN");
		expect(link).toHaveAccessibleName("English");
		expect(link).toHaveAttribute("href", "/salary");
	});

	it("takes the names from the site's words, the same in both languages: they are names, not translations", () => {
		expect(en.LANGUAGE_NAMES).toEqual({
			en: { name: "English", short: "EN" },
			ms: { name: "Bahasa Melayu", short: "BM" },
		});
		expect(ms.LANGUAGE_NAMES).toEqual(en.LANGUAGE_NAMES);
	});

	it("follows an in-app navigation, from one page to another", async () => {
		const { router } = await visit("/epf");
		expect(theSwitch()).toHaveAttribute("href", "/ms/epf");
		await act(() => router.navigate({ to: "/socso" }));
		expect(theSwitch()).toHaveAttribute("href", "/ms/socso");
		await act(() => router.navigate({ to: "/map" }));
		expect(theSwitch()).toHaveAttribute("href", "/ms/map");
	});

	it("follows the address while it stays mounted, as a header kept across pages would", async () => {
		// Each screen has its own header today, so a navigation mounts a new switch; this one stays.
		const router = getRouter(createMemoryHistory({ initialEntries: ["/epf"] }));
		render(
			<RouterContextProvider router={router}>
				<PageLanguage lang="en">
					<LanguageSwitch />
				</PageLanguage>
			</RouterContextProvider>,
		);
		const link = screen.getByRole("link");
		expect(link).toHaveAttribute("href", "/ms/epf");
		act(() => router.history.push("/about"));
		expect(screen.getByRole("link")).toBe(link);
		expect(link).toHaveAttribute("href", "/ms/about");
	});

	it("saves the language chosen, and only that, on this device", async () => {
		const user = userEvent.setup();
		window.history.replaceState(null, "", "/salary");
		renderInLang("en", <LanguageSwitch />);
		const before = { ...localStorage };
		// The link loads a whole page; here only its press is under test.
		screen
			.getByRole("link")
			.addEventListener("click", (e) => e.preventDefault());
		await user.click(screen.getByRole("link"));
		expect({ ...localStorage }).toEqual({ ...before, [LANGUAGE_KEY]: "ms" });
	});

	it("saves English from a Malay page, by keyboard too", async () => {
		const user = userEvent.setup();
		window.history.replaceState(null, "", "/ms/salary");
		renderInLang("ms", <LanguageSwitch />);
		localStorage.setItem(LANGUAGE_KEY, "ms");
		screen
			.getByRole("link")
			.addEventListener("click", (e) => e.preventDefault());
		await user.tab();
		await user.keyboard("{Enter}");
		expect(localStorage.getItem(LANGUAGE_KEY)).toBe("en");
	});

	it("saves the language on a middle click, which opens the page in a new tab, and on no other button", async () => {
		const user = userEvent.setup();
		window.history.replaceState(null, "", "/salary");
		renderInLang("en", <LanguageSwitch />);
		const link = screen.getByRole("link");
		await user.pointer({ keys: "[MouseRight]", target: link });
		expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
		await user.pointer({ keys: "[MouseMiddle]", target: link });
		expect(localStorage.getItem(LANGUAGE_KEY)).toBe("ms");
	});

	it("still works with storage blocked", async () => {
		const user = userEvent.setup();
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new DOMException("blocked", "SecurityError");
		});
		window.history.replaceState(null, "", "/salary");
		renderInLang("en", <LanguageSwitch />);
		let followed = false;
		screen.getByRole("link").addEventListener("click", (e) => {
			followed = true;
			e.preventDefault();
		});
		await user.click(screen.getByRole("link"));
		expect(followed).toBe(true);
	});

	it("has no accessibility violations in a page's header", async () => {
		const { container } = await visit("/about");
		expect(await axe(container)).toHaveNoViolations();
	});
});

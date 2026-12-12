// /ms/about (#111): headings, the brand's Malay lines, the sources and the list of pages in Malay,
// no English from the wording modules left on the page, and "Who's behind it" showing the
// placeholder until the owner has written it in Malay (./who.ts).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR, sources } from "#/breakdown";
import { renderInLang } from "#/design-system/test/render";
import * as educationMs from "#/education/wording.ms";
import { getRouter } from "#/router";
import { CALCULATOR_TOOL, ORIGIN, SCHEMES } from "#/seo/pages";
import type { Lang } from "#/site/language";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { WhoSection } from "./AboutPage";
import { type InEachLanguage, WHO, type Who } from "./who";
import {
	ABOUT_TEXT,
	IS_NOT,
	LONG_ABOUT,
	OG_TITLES,
	PRIVACY_LINE,
} from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const nbsp = / /g;
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};
const region = (name: string) => screen.getByRole("region", { name });

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return view;
}

/** Every English string of two words or more that differs from its Malay one. */
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words.replace(nbsp, " "))),
);

describe("/ms/about (#111)", () => {
	it("reads in Malay, with the brand's Malay lines", async () => {
		const { container } = await visit("/ms/about");
		expect(
			screen.getByRole("heading", {
				level: 1,
				name: "Tentang Petawang dan cara pengiraannya",
			}),
		).toBeInTheDocument();
		for (const heading of Object.values(ABOUT_TEXT.sections))
			expect(
				screen.getByRole("heading", { level: 2, name: heading }),
			).toBeInTheDocument();
		expect(text(region(ABOUT_TEXT.sections.what))).toContain(LONG_ABOUT);
		// The Malay about text doesn't explain the name (brand.md, "Malay voice").
		expect(LONG_ABOUT).not.toContain("peta wang");
		const isNot = text(region(ABOUT_TEXT.sections.isNot));
		for (const [lead, rest] of IS_NOT)
			expect(isNot).toContain(`${lead} ${rest}`);
		expect(isNot).toContain(siteMs.FOOTER.disclaimer);
		expect(text(region(ABOUT_TEXT.sections.data))).toContain(PRIVACY_LINE);
		const page = text(container);
		expect(ENGLISH.length).toBeGreaterThan(400);
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]);
		expect(page).not.toMatch(/\b(?:Checked|Source:|Page updated)\b/);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("says what the calculator tool does, and how to add it to Claude, in Malay and without saying MCP (#242)", async () => {
		const { container } = await visit("/ms/about");
		const tool = region("Alat pengiraan");
		const t = ABOUT_TEXT.tool;
		expect(ABOUT_TEXT.sections.tool).toBe("Alat pengiraan");
		expect(text(tool)).toBe(
			`Alat pengiraan ${t.what} ${t.sends} ${t.host} ${t.provider} ${t.pages} ${t.addHeading} ${t.addIntro} ${t.steps[0]} ${t.steps[1]} ${t.steps[2]}${CALCULATOR_TOOL} ${t.plans}`,
		);
		// The promises in full, as the English test pins them: built from t.*, the check above
		// would pass with any wording (#242 QC, CR242-1).
		expect(t.sends).toBe(
			"Jika anda meminta pembantu AI menggunakannya, angka yang anda berikan kepada pembantu itu akan dihantar kepada Petawang. Petawang mengira pecahan gaji, menghantarnya kembali dan tidak menyimpan apa-\u2060apa: tiada rekod angka itu, tiada log, tiada akaun.",
		);
		expect(t.host).toBe(
			"Petawang dihoskan di Cloudflare, jadi setiap permintaan melalui Cloudflare, sama seperti setiap halaman Petawang.",
		);
		expect(t.provider).toBe(
			"Syarikat yang menyediakan pembantu AI itu boleh menyimpan perbualan anda, termasuk angka itu, mengikut termanya sendiri. Petawang tidak dapat mengubahnya.",
		);
		expect(t.pages).toBe(
			"Apa yang anda masukkan di halaman Petawang sendiri pula kekal pada peranti anda dan tidak dihantar ke mana-\u2060mana.",
		);
		expect(within(tool).getByRole("heading", { level: 3 }).textContent).toBe(
			t.addHeading,
		);
		// Claude's labels as Claude shows them, quoted in English (brand.md: names as published).
		expect([...tool.querySelectorAll("ol li")].map((li) => text(li))).toEqual([
			'Buka "Settings", kemudian "Connectors".',
			'Pilih "Add custom connector".',
			`Berikan nama, contohnya Petawang, dan masukkan alamat ini: ${ORIGIN}/mcp`,
		]);
		expect(within(tool).queryByRole("link")).toBeNull();
		expect(container.textContent).not.toMatch(/\bMCP\b/);
		expect(document.title).not.toMatch(/\bMCP\b/);
	});

	it.each([
		"/ms/salary",
		"/ms/commitments",
		"/ms/map",
	])("leaves %s without the calculator tool, its privacy line as it was (#215)", async (path) => {
		await visit(path);
		const page = document.body.textContent ?? "";
		expect(page).not.toMatch(/calculator tool|alat pengiraan|\/mcp|\bMCP\b/i);
		expect(page).toContain(PRIVACY_LINE);
	});

	it("lists the sources with their Malay publishers and titles", async () => {
		await visit("/ms/about");
		const how = text(region(ABOUT_TEXT.sections.how));
		for (const source of sources(LATEST_YEAR))
			expect(how).toContain(
				`Sumber: ${siteMs.sourcePublisher(source.id)}, ${siteMs.sourceTitle(source.id, LATEST_YEAR)}`,
			);
		expect(how).not.toContain("Sumber: EPF");
		expect(how).toContain(`Berikut sumber peraturan tahun ${LATEST_YEAR}`);
	});

	it("links each page under /ms, by its Malay name", async () => {
		await visit("/ms/about");
		const pages = region(ABOUT_TEXT.sections.pages);
		expect(
			within(pages).getByRole("link", { name: OG_TITLES.salary }),
		).toHaveAttribute("href", "/ms/salary");
		for (const scheme of SCHEMES)
			expect(
				within(pages).getByRole("link", {
					name: educationMs.headline(scheme),
				}),
			).toHaveAttribute("href", `/ms/${scheme}`);
	});

	it("shows the placeholder in Who's behind it until the owner writes the Malay", async () => {
		await visit("/ms/about");
		const who = text(region(ABOUT_TEXT.sections.who));
		if (WHO && WHO.paragraphs.ms.length > 0) {
			expect(who).not.toContain(ABOUT_TEXT.placeholder.title);
			for (const p of WHO.paragraphs.ms) expect(who).toContain(norm(p));
		} else {
			expect(who).toBe(
				`${ABOUT_TEXT.sections.who} ${ABOUT_TEXT.placeholder.title} ${ABOUT_TEXT.placeholder.body}`,
			);
			// And none of the owner's English stands in for it.
			for (const p of WHO?.paragraphs.en ?? [])
				expect(who).not.toContain(norm(p));
		}
	});

	it("shows the owner's Malay words, and only them, once written", () => {
		const fixture: Who = {
			paragraphs: { en: ["English fixture."], ms: ["Perenggan contoh."] },
			contact: { text: "x@example.invalid", href: "mailto:x@example.invalid" },
			profile: {
				text: { en: "Fixture on GitHub", ms: "Contoh di GitHub" },
				href: "https://example.invalid/f",
			},
			publisher: null,
		};
		const { container, unmount } = renderInLang(
			"ms",
			<WhoSection who={fixture} />,
		);
		expect(text(container)).toBe(
			`${ABOUT_TEXT.sections.who} Perenggan contoh. ${ABOUT_TEXT.contact}x@example.invalid ${ABOUT_TEXT.profile}Contoh di GitHub`,
		);
		unmount();
		// The Malay profile words missing: still the placeholder, not the English.
		const half = renderInLang(
			"ms",
			<WhoSection
				who={{
					...fixture,
					profile: {
						text: { en: "Fixture on GitHub", ms: "" },
						href: "https://example.invalid/f",
					},
				}}
			/>,
		);
		expect(text(half.container)).toContain(ABOUT_TEXT.placeholder.title);
		expect(text(half.container)).not.toContain("Fixture on GitHub");
	});

	// CR111-1: the owner's English never stands in for Malay paragraphs not yet written, whether
	// the profile's words are written in both languages or there is no profile. SEC111-3: nor do
	// paragraphs or link words with no letter in them count as written.
	it.each<[string, Who]>([
		[
			"no Malay paragraphs, profile words in both",
			{
				paragraphs: { en: ["English fixture paragraph."], ms: [] },
				contact: {
					text: "x@example.invalid",
					href: "mailto:x@example.invalid",
				},
				profile: {
					text: { en: "Fixture on GitHub", ms: "Contoh di GitHub" },
					href: "https://example.invalid/f",
				},
				publisher: null,
			},
		],
		[
			"no Malay paragraphs, no profile",
			{
				paragraphs: { en: ["English fixture paragraph."], ms: [] },
				contact: {
					text: "x@example.invalid",
					href: "mailto:x@example.invalid",
				},
				publisher: null,
			},
		],
		[
			"a blank Malay paragraph",
			{
				paragraphs: { en: ["English fixture paragraph."], ms: [" \u200b "] },
				contact: {
					text: "x@example.invalid",
					href: "mailto:x@example.invalid",
				},
				publisher: null,
			},
		],
		[
			"blank Malay profile words",
			{
				paragraphs: {
					en: ["English fixture paragraph."],
					ms: ["Perenggan contoh."],
				},
				contact: {
					text: "x@example.invalid",
					href: "mailto:x@example.invalid",
				},
				profile: {
					text: { en: "Fixture on GitHub", ms: " " },
					href: "https://example.invalid/f",
				},
				publisher: null,
			},
		],
	])("shows only the placeholder with %s", (_, who) => {
		const { container } = renderInLang("ms", <WhoSection who={who} />);
		expect(text(container)).toBe(
			`${ABOUT_TEXT.sections.who} ${ABOUT_TEXT.placeholder.title} ${ABOUT_TEXT.placeholder.body}`,
		);
		expect(text(container)).not.toMatch(/English fixture|Fixture on GitHub/);
		expect(container.querySelector("a")).toBeNull();
	});
});

describe("who.ts's languages (CR111-6)", () => {
	it("are the page languages, so a new one needs the owner's words", () => {
		expectTypeOf<keyof InEachLanguage<0>>().toEqualTypeOf<Lang>();
	});
});

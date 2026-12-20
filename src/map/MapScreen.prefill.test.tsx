// Your map from a prefilled link (#183, spec #181 "Testing Decisions", seam 2): the page rendered
// in the app through the router, opened at an address with a link after its `#`. Every expected
// word is typed here from "What does the unsaved details banner say?" (#180), never imported from
// the wording module, so a change of wording fails a test.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
	act,
	cleanup,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clearSaved } from "#/salary/shared/test/clear-saved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { withEpfFigure } from "#/what-you-own/test/epf-figure";

vi.mock("#/devtools", () => ({ default: () => null }));

const SAVED = {
	salary: 500000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-06-01",
	savingsNow: { amount: 4500000, band: "under-55", enteredOn: "2026-12-01" },
	savingsType: "conventional",
};
const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(salaryStorageKey, JSON.stringify({ ...SAVED, ...more }));

/**
 * Salary's record as kept, as text, with Your map's figure as What you own keeps it (#311): the same
 * before and after whichever page carried the figure there.
 */
const keptText = () =>
	JSON.stringify(
		withEpfFigure(JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null")),
	);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-07T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clear();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll(
		"p, li, div, h1, h2, h3, button, a",
	))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

const TITLE = "These details came from a link";
const LINE_NEW =
	"They aren't saved yet. If you save them, they stay on this device. The year isn't saved.";
const LINE_REPLACE =
	"They aren't saved yet. Replacing your saved details also clears anything this link didn't include. The year isn't saved.";
const UNUSABLE = "Some values in the link couldn't be used.";
const NEWER =
	"This link was made for a newer version of Petawang, so nothing from it was used.";
const BLOCKED =
	"This browser isn't letting Petawang keep details, so these go when you close it.";

const band = () => screen.queryByRole("region", { name: TITLE });
const discard = () => screen.queryByRole("button", { name: "Discard" });
const measure = () =>
	screen.queryByRole("region", { name: "EPF retirement savings at 60" });
const field = () =>
	screen.getByRole("textbox", {
		name: "Akaun Persaraan now",
	}) as HTMLInputElement;
const EMPTY = "Nothing on your map yet";
/**
 * Something saved or brought by a link, but no salary and age Your map can use: the overview
 * asks for the salary (#419), where the empty state used to show.
 */
const NO_DETAILS =
	"Add your salary and age to see what's left after commitments.";

/**
 * happy-dom doesn't hide a closed panel's links (hidden="until-found"), so axe runs with the
 * working open where there is one, as in MapScreen.test.tsx.
 */
async function axeOpen(container: HTMLElement) {
	const working = screen.queryByRole("button", {
		name: "How this is worked out",
	});
	if (working && working.getAttribute("aria-expanded") !== "true")
		await userEvent.setup().click(working);
	return axe(container);
}

/** Opens Your map again in this tab, as a reload or a later visit does. */
async function again(view: { unmount: () => void }) {
	view.unmount();
	return visit("/map");
}

/** The link for #64's example: 30 on RM5,000 with RM45,000. */
const EXAMPLE = "/map#gross=5000&age=30&epf=45000";

describe("Your map from a prefilled link: nothing saved", () => {
	it("shows the link's projection with the band under the header, and saves nothing", async () => {
		const { container } = await visit(EXAMPLE);
		const region = band() as HTMLElement;
		expect(text(region)).toBe(
			`${TITLE} ${LINE_NEW} Save as my details Discard`,
		);
		expect(
			within(region).getByRole("heading", { level: 2, name: TITLE }),
		).toBeInTheDocument();
		// Between the header and the page, not inside either.
		const header = container.querySelector("header") as HTMLElement;
		const main = container.querySelector("main") as HTMLElement;
		expect(header.compareDocumentPosition(region)).toBe(
			Node.DOCUMENT_POSITION_FOLLOWING,
		);
		expect(region.compareDocumentPosition(main)).toBe(
			Node.DOCUMENT_POSITION_FOLLOWING,
		);
		expect(main.contains(region)).toBe(false);
		// The link's values drive the page.
		expect(norm(field().value)).toBe("RM 45,000.00");
		expect(text(measure())).toContain("About RM 691,000 to RM 952,000");
		// Focus stays where the page puts it: no move to the band (#179).
		expect(region.contains(document.activeElement)).toBe(false);
		// Nothing written to the device before Save (SEC182-2).
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		expect(
			screen.queryByRole("button", { name: "Clear saved details" }),
		).toBeNull();
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("clears the link from the address, replacing the entry and keeping the query", async () => {
		const { router } = await visit(
			"/map?utm_source=chatgpt.com#gross=5000&age=30&epf=45000",
		);
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		expect(router.history.location.pathname).toBe("/map");
		expect(router.history.location.search).toBe("?utm_source=chatgpt.com");
		expect(router.history.length).toBe(1);
		// Still shown once the address is clean.
		expect(band()).not.toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
	});

	it("keeps the unsaved details on a return in the same tab (a reload)", async () => {
		const first = await visit(EXAMPLE);
		await waitFor(() => expect(first.router.history.location.hash).toBe(""));
		first.unmount();
		await visit("/map");
		expect(band()).not.toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
	});

	it("without salary or age: the empty state, with the band above", async () => {
		const { container } = await visit("/map#gross=5000&epf=45000");
		expect(band()).not.toBeNull();
		expect(screen.getByText(NO_DETAILS)).toBeInTheDocument();
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("needs no marital status: Your map doesn't use it", async () => {
		await visit("/map#gross=5000&age=30");
		expect(norm(field().value)).toBe("");
		expect(band()).not.toBeNull();
	});

	it("the header offers Add details when the link leaves out what Salary needs, Edit details when it doesn't", async () => {
		// Married without the spouse: Salary still has to ask.
		const partial = await visit("/map#gross=5000&age=30&status=married");
		expect(
			screen.getByRole("link", { name: "Add details" }),
		).toBeInTheDocument();
		partial.unmount();
		dropUnsaved();
		// No status: single, as a new Salary starts, so Salary shows a breakdown (CR185-1).
		await visit("/map#gross=5000&age=30");
		expect(
			screen.getByRole("link", { name: "Edit details" }),
		).toBeInTheDocument();
	});

	it("uses the link's rules year, and says so in the working", async () => {
		await visit("/map#gross=5000&age=30&epf=45000&year=2025");
		const user = userEvent.setup();
		await user.click(
			screen.getByRole("button", { name: "How this is worked out" }),
		);
		expect(
			screen.getByText("EPF's 2025 contribution rates for every year."),
		).toBeInTheDocument();
	});
});

describe("Your map from a prefilled link: saved Details", () => {
	it("shows the link's values in place of the saved ones, with the replacing line and no Clear", async () => {
		saved();
		const before = keptText();
		await visit("/map#gross=8000&age=40&epf=120000");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_REPLACE} Replace my details Discard`,
		);
		expect(norm(field().value)).toBe("RM 120,000.00");
		expect(
			screen.queryByRole("button", { name: "Clear saved details" }),
		).toBeNull();
		expect(keptText()).toBe(before);
	});

	it("never fills what the link left out from the saved Details", async () => {
		saved();
		await visit("/map#gross=8000&age=40");
		expect(norm(field().value)).toBe("");
	});

	it.each([
		"gross=5000&age=30&epf=45000",
		"gross=5000&age=30&status=single&kids=0&skbbk=1&zakat=0&epf=45000&epftype=conventional",
		"epf=45000",
	])("a link whose every value is what's saved shows no band and holds nothing: %s (PM183-4)", async (link) => {
		saved();
		const view = await visit(`/map#${link}`);
		expect(band()).toBeNull();
		expect(
			screen.getByRole("button", { name: "Clear saved details" }),
		).toBeInTheDocument();
		await again(view);
		expect(band()).toBeNull();
	});

	it.each([
		["gross=5001", "salary"],
		["age=31", "age"],
		["status=married", "status"],
		["status=single&kids=0&gross=5000.01", "salary with status"],
		["status=married&spouse=working&kids=0", "spouse"],
		["skbbk=0", "SKBBK"],
		["zakat=1", "zakat"],
		["epf=45000.01", "EPF savings"],
		["epftype=syariah", "the dividend type"],
		["gross=5000&year=2025", "a year, which is never saved"],
	])("a link differing only in one value shows the band: %s (%s)", async (link) => {
		saved();
		await visit(`/map#${link}`);
		expect(band()).not.toBeNull();
	});

	it("a married link matches saved married Details whichever the spouse, and differs on children", async () => {
		saved({ status: "married-spouse-working", children: 2 });
		const view = await visit("/map#status=married&gross=5000");
		expect(band()).toBeNull();
		view.unmount();
		await visit("/map#status=married&kids=1");
		expect(band()).not.toBeNull();
	});

	it("a married link matches a saved spouse who doesn't work too (RE183-2)", async () => {
		saved({ status: "married-spouse-not-working" });
		await visit("/map#status=married&gross=5000");
		expect(band()).toBeNull();
	});

	it.each([
		[
			"gross=5000&year=2027",
			"This link asked for 2027 rules, which Petawang doesn't have, so it uses 2026 rules.",
		],
		["gross=5000&age=300", "Some values in the link couldn't be used."],
	])("a link equal to what's saved still says what it couldn't use: %s (RE183-1)", async (link, note) => {
		saved();
		await visit("/map#gross=8000");
		cleanup();
		await visit(`/map#${link}`);
		expect(text(screen.getByRole("region", { name: note }))).toBe(note);
		expect(screen.queryByRole("button", { name: "Discard" })).toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
	});

	it("the wife deduction counts when married", async () => {
		saved({ status: "married-spouse-working", children: 0 });
		await visit("/map#status=married&wife=1");
		expect(band()).not.toBeNull();
	});

	it("a link equal to what's saved, after an earlier link, drops the earlier unsaved details", async () => {
		saved();
		const first = await visit("/map#gross=8000&age=40");
		await waitFor(() => expect(first.router.history.location.hash).toBe(""));
		first.unmount();
		const view = await visit("/map#gross=5000&age=30");
		expect(band()).toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
		await again(view);
		expect(band()).toBeNull();
	});

	it("Discard shows the saved Details again and moves focus to say so", async () => {
		saved();
		const { container } = await visit("/map#gross=8000&age=40&epf=120000");
		const user = userEvent.setup();
		await user.click(discard() as HTMLElement);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Link details discarded. Showing your saved details.",
			),
		);
		expect(document.activeElement).toHaveAttribute("tabindex", "-1");
		expect(screen.getByRole("status").textContent).toContain(
			"Link details discarded.",
		);
		expect(band()).toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
		expect(
			screen.getByRole("button", { name: "Clear saved details" }),
		).toBeInTheDocument();
		// The header follows the page: Edit details for the saved ones (PM183-2).
		expect(
			screen.getByRole("link", { name: "Edit details" }),
		).toBeInTheDocument();
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("after Discard and then Clear, the confirmation no longer says saved details show (QA183-3)", async () => {
		saved();
		await visit("/map#gross=8000&age=40");
		const user = userEvent.setup();
		await user.click(discard() as HTMLElement);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Link details discarded. Showing your saved details.",
			),
		);
		await clearSaved(user);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe("Cleared from this device"),
		);
		expect(screen.queryByText("Showing your saved details.")).toBeNull();
		expect(screen.getByText("Link details discarded.")).toBeInTheDocument();
	});

	it("Discard with saved Details Your map can't use says only that the link details went (CR183-4)", async () => {
		saved({ age: null });
		await visit("/map#gross=8000&age=40");
		await userEvent.setup().click(discard() as HTMLElement);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe("Link details discarded."),
		);
		expect(screen.getByText(NO_DETAILS)).toBeInTheDocument();
	});

	it("Discard is for good: a later visit in this tab shows the saved Details", async () => {
		saved();
		const view = await visit("/map#gross=8000&age=40");
		await userEvent.setup().click(discard() as HTMLElement);
		await again(view);
		expect(band()).toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
	});
});

describe("Your map from a prefilled link: Discard with nothing saved", () => {
	it("says the link details went, and shows the empty state", async () => {
		await visit(EXAMPLE);
		await userEvent.setup().click(discard() as HTMLElement);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe("Link details discarded."),
		);
		expect(screen.getByRole("heading", { name: EMPTY })).toBeInTheDocument();
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
	});
});

describe("Your map from a prefilled link: the notes", () => {
	it("notes values that couldn't be used, and uses the rest", async () => {
		await visit("/map#gross=5000&age=thirty&epf=45000");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} ${UNUSABLE} Save as my details Discard`,
		);
		expect(screen.getByText(NO_DETAILS)).toBeInTheDocument();
	});

	it("notes a rules year Petawang doesn't have, and uses the latest", async () => {
		await visit("/map#gross=5000&age=30&epf=45000&year=2027");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} This link asked for 2027 rules, which Petawang doesn't have, so it uses 2026 rules. Save as my details Discard`,
		);
	});

	it("a link for a newer Petawang: a band with its note only, and nothing used", async () => {
		const { container, router } = await visit("/map#gross=5000&age=30&v=2");
		const region = screen.getByRole("region", { name: NEWER });
		expect(text(region)).toBe(NEWER);
		expect(within(region).queryByRole("button")).toBeNull();
		expect(screen.getByRole("heading", { name: EMPTY })).toBeInTheDocument();
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("a link for a newer Petawang leaves earlier unsaved details as they were, with its note", async () => {
		const first = await visit(EXAMPLE);
		await waitFor(() => expect(first.router.history.location.hash).toBe(""));
		first.unmount();
		await visit("/map#gross=9000&age=50&v=2");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} ${NEWER} Save as my details Discard`,
		);
		expect(norm(field().value)).toBe("RM 45,000.00");
	});

	it("an address hash that isn't a link is left alone", async () => {
		const { router } = await visit("/map#top");
		expect(band()).toBeNull();
		expect(router.history.location.hash).toBe("#top");
	});

	it.each([
		["gross=abc", UNUSABLE],
		["gross=5,000", UNUSABLE],
		[
			"year=2019",
			"This link asked for 2019 rules, which Petawang doesn't have, so it uses 2026 rules.",
		],
	])("a link with nothing usable: a band of its note only, and the hash cleared: %s (CR183-1)", async (link, note) => {
		const { container, router } = await visit(`/map#${link}`);
		const region = screen.getByRole("region", { name: note });
		expect(text(region)).toBe(note);
		expect(within(region).queryByRole("button")).toBeNull();
		expect(screen.getByRole("heading", { name: EMPTY })).toBeInTheDocument();
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("a link with nothing usable leaves earlier unsaved details as they were, with its note (story 27)", async () => {
		const first = await visit(EXAMPLE);
		await waitFor(() => expect(first.router.history.location.hash).toBe(""));
		first.unmount();
		const view = await visit("/map#gross=abc");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} ${UNUSABLE} Save as my details Discard`,
		);
		expect(norm(field().value)).toBe("RM 45,000.00");
		// The note was about that link: a reload shows the earlier details as they were.
		await again(view);
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} Save as my details Discard`,
		);
		expect(norm(field().value)).toBe("RM 45,000.00");
	});

	it("both notes of a link with nothing usable, the first as the title", async () => {
		await visit("/map#age=300&year=2027");
		const region = screen.getByRole("region", { name: UNUSABLE });
		expect(text(region)).toBe(
			`${UNUSABLE} This link asked for 2027 rules, which Petawang doesn't have, so it uses 2026 rules.`,
		);
	});

	it("a hash that isn't a link, after a link in the same tab, is left alone (CR183-2)", async () => {
		const { router } = await visit(EXAMPLE);
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		await act(() => router.navigate({ href: "/map#top" }));
		await new Promise((r) => setTimeout(r, 50));
		expect(router.history.location.hash).toBe("#top");
		expect(band()).not.toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
	});

	it("a hash that isn't a link, after Discard, keeps the confirmation (RE183-2)", async () => {
		saved();
		const { router } = await visit("/map#gross=8000&age=40");
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		await userEvent.setup().click(discard() as HTMLElement);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Link details discarded. Showing your saved details.",
			),
		);
		await act(() => router.navigate({ href: "/map#top" }));
		await new Promise((r) => setTimeout(r, 50));
		expect(text(document.activeElement)).toBe(
			"Link details discarded. Showing your saved details.",
		);
	});

	it("unsaved details stored in this tab that don't read back are ignored", async () => {
		for (const stored of ["{", "null", '{"link":5}', '{"link":"v=2"}', "[]"]) {
			sessionStorage.setItem("petawang-unsaved", stored);
			const view = await visit("/map");
			expect(band()).toBeNull();
			view.unmount();
		}
	});
});

describe("Your map from a prefilled link: ages", () => {
	it("from 55 to 59, a link's EPF savings are for that age: no note that the age band changed", async () => {
		await visit("/map#gross=5000&age=57&epf=300000");
		expect(norm((screen.getByRole("textbox") as HTMLInputElement).value)).toBe(
			"RM 300,000.00",
		);
		expect(
			screen.queryByText(
				"This was your Akaun Persaraan. From 55, enter Akaun 55 and Akaun Emas together.",
			),
		).toBeNull();
		expect(measure()).not.toBeNull();
	});

	it("from 55, a link's figure is a field here, so its prompt points above, not to What you own (builder Q10)", async () => {
		const user = userEvent.setup();
		await visit("/map#gross=5000&age=57&epf=300000");
		await user.clear(screen.getByRole("textbox"));
		await waitFor(() =>
			expect(
				screen.getByText(
					"Add your Akaun 55 and Akaun Emas above to see where your EPF retirement savings could be by 60.",
				),
			).toBeInTheDocument(),
		);
	});
});

describe("Your map from a prefilled link: a newer link in the same tab", () => {
	it("replaces the unsaved details and starts the page over", async () => {
		const { router } = await visit(EXAMPLE);
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		await act(() =>
			router.navigate({ href: "/map#gross=5000&age=30&epf=60000" }),
		);
		await waitFor(() => expect(norm(field().value)).toBe("RM 60,000.00"));
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		expect(band()).not.toBeNull();
	});
});

describe("Your map from a prefilled link: edits stay unsaved", () => {
	it("EPF savings and the Option change the unsaved details, never the saved record", async () => {
		saved();
		const before = keptText();
		const first = await visit("/map#gross=8000&age=40&epf=120000");
		const user = userEvent.setup();
		await user.clear(field());
		await user.type(field(), "130000");
		await user.click(screen.getByRole("radio", { name: "Syariah savings" }));
		await new Promise((r) => setTimeout(r, 400));
		expect(keptText()).toBe(before);
		first.unmount();
		// What the next page in this tab reads.
		await visit("/map");
		expect(norm(field().value)).toBe("RM 130,000.00");
		expect(
			screen.getByRole("radio", { name: "Syariah savings" }),
		).toBeChecked();
		expect(band()).not.toBeNull();
	});
});

/** Storage as a browser with site data blocked: every use throws. */
const blockStorage = () => {
	const thrower = () => {
		throw new DOMException("Blocked", "SecurityError");
	};
	const blocked = {
		getItem: thrower,
		setItem: thrower,
		removeItem: thrower,
		clear: () => {},
	};
	vi.stubGlobal("localStorage", blocked);
	vi.stubGlobal("sessionStorage", blocked);
};

describe("Your map from a prefilled link: storage blocked", () => {
	it("shows the link's values with the blocked line, held in memory", async () => {
		blockStorage();
		const { container } = await visit(EXAMPLE);
		expect(text(band())).toBe(`${TITLE} ${BLOCKED} Discard`);
		expect(norm(field().value)).toBe("RM 45,000.00");
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("Discard drops the details held in memory too", async () => {
		blockStorage();
		const view = await visit(EXAMPLE);
		await userEvent.setup().click(discard() as HTMLElement);
		await again(view);
		expect(band()).toBeNull();
		expect(screen.getByRole("heading", { name: EMPTY })).toBeInTheDocument();
	});
});

const saveButton = () =>
	screen.queryByRole("button", { name: "Save as my details" });
const replaceButton = () =>
	screen.queryByRole("button", { name: "Replace my details" });
/** Salary's record, with Your map's figure as What you own keeps it (#311). */
const record = () =>
	withEpfFigure(
		JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null") as Record<
			string,
			unknown
		> | null,
	);
const SAVED_DONE = "Saved as your details on this device";

describe("Your map from a prefilled link: the year at Save and Discard (RE185-3)", () => {
	const working = async () => {
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "How this is worked out" }));
	};

	it("Save keeps the link's year for this page view, unsaved (Y4)", async () => {
		await visit("/map#gross=5000&age=30&epf=45000&year=2025");
		await userEvent.setup().click(saveButton() as HTMLElement);
		await working();
		expect(
			screen.getByText("EPF's 2025 contribution rates for every year."),
		).toBeInTheDocument();
	});

	it("Discard drops the link's year (Y5)", async () => {
		saved();
		await visit("/map#gross=8000&age=40&epf=120000&year=2025");
		await userEvent.setup().click(discard() as HTMLElement);
		await working();
		expect(
			screen.getByText("EPF's 2026 contribution rates for every year."),
		).toBeInTheDocument();
	});
});

describe("Save and Replace (#184)", () => {
	it("Save as my details: writes the link's details, today, and focuses the confirmation", async () => {
		const { container } = await visit(
			"/map#gross=5123.45&age=37&status=married&spouse=working&kids=2&skbbk=0&zakat=1&wife=1&epf=67891&epftype=syariah&year=2025",
		);
		expect(replaceButton()).toBeNull();
		const user = userEvent.setup();
		await user.click(saveButton() as HTMLElement);
		await waitFor(() => expect(text(document.activeElement)).toBe(SAVED_DONE));
		expect(document.activeElement).toHaveAttribute("tabindex", "-1");
		expect(screen.getByRole("status").textContent).toBe(SAVED_DONE);
		expect(record()).toEqual({
			salary: 512345,
			age: 37,
			status: "married-spouse-working",
			children: 2,
			skbbk: false,
			zakat: true,
			wifeDeduction: true,
			savedOn: "2026-12-07",
			savingsNow: {
				amount: 6789100,
				band: "under-55",
				enteredOn: "2026-12-07",
			},
			savingsType: "syariah",
		});
		expect(band()).toBeNull();
		expect(
			screen.getByRole("button", { name: "Clear saved details" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Edit details" }),
		).toBeInTheDocument();
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("after Save, a later visit shows the saved details, with no band and the latest rules", async () => {
		const view = await visit("/map#gross=5000&age=30&epf=45000&year=2025");
		await userEvent.setup().click(saveButton() as HTMLElement);
		await again(view);
		expect(band()).toBeNull();
		expect(norm(field().value)).toBe("RM 45,000.00");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "How this is worked out" }));
		expect(
			screen.getByText("EPF's 2026 contribution rates for every year."),
		).toBeInTheDocument();
	});

	it("Replace my details: replaces the whole record, clearing what the link didn't carry but What you own's EPF (#311)", async () => {
		saved({
			status: "married-spouse-not-working",
			children: 3,
			zakat: true,
			skbbk: false,
			savingsType: "syariah",
		});
		await visit("/map#gross=8000&age=40");
		expect(saveButton()).toBeNull();
		await userEvent.setup().click(replaceButton() as HTMLElement);
		await waitFor(() => expect(text(document.activeElement)).toBe(SAVED_DONE));
		expect(record()).toEqual({
			salary: 800000,
			age: 40,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-12-07",
			// Your map's figure is What you own's EPF now: only an EPF key in a link writes it.
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
			savingsType: "conventional",
		});
		expect(norm(field().value)).toBe("RM 45,000.00");
	});

	it("saves the details as edited on the page", async () => {
		await visit("/map#gross=5000&age=30&epf=45000");
		const user = userEvent.setup();
		await user.clear(field());
		await user.type(field(), "50000");
		await user.click(screen.getByRole("radio", { name: "Syariah savings" }));
		// The field keeps an edit once it has held for the pause.
		await new Promise((r) => setTimeout(r, 400));
		await user.click(saveButton() as HTMLElement);
		expect(record()).toMatchObject({
			savingsNow: { amount: 5000000 },
			savingsType: "syariah",
		});
	});

	it("saves a figure typed just before Save, with no pause (CR184-1)", async () => {
		await visit("/map#gross=5000&age=30&epf=45000");
		const user = userEvent.setup();
		await user.clear(field());
		await user.type(field(), "50000");
		await user.click(saveButton() as HTMLElement);
		expect(record()).toMatchObject({ savingsNow: { amount: 5000000 } });
		expect(norm(field().value)).toBe("RM 50,000.00");
	});

	it.each([
		["pasted", "50000", { amount: 5000000 }],
		["cleared", "", null],
	])("saves a figure %s in one change just before Save (RE184-1)", async (_, typed, savingsNow) => {
		await visit("/map#gross=5000&age=30&epf=45000");
		const user = userEvent.setup();
		await user.click(field());
		await user.keyboard("{Control>}a{/Control}");
		if (typed) await user.paste(typed);
		else await user.keyboard("{Backspace}");
		await user.click(saveButton() as HTMLElement);
		if (savingsNow === null)
			expect(record()).toMatchObject({ savingsNow: null });
		else expect(record()).toMatchObject({ savingsNow });
	});

	it("an over-limit figure typed before Save leaves the last allowed one: RM600,000 on the way to RM6,000,000", async () => {
		await visit("/map#gross=5000&age=30&epf=45000");
		const user = userEvent.setup();
		await user.clear(field());
		await user.type(field(), "6000000");
		await user.click(saveButton() as HTMLElement);
		expect(record()).toMatchObject({
			savingsNow: { amount: 60000000 },
		});
	});

	it("a married link that doesn't say whether the spouse works: no Save, the line and a way to Salary (Atif, 2026-12-10)", async () => {
		const { container } = await visit("/map#gross=5000&age=30&status=married");
		expect(text(band())).toBe(
			`${TITLE} ${LINE_NEW} To save these, first choose on Salary whether your spouse works. Choose on Salary Discard`,
		);
		expect(saveButton()).toBeNull();
		expect(
			screen.getByRole("link", { name: "Choose on Salary" }),
		).toHaveAttribute("href", "/salary#edit");
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("after Save and then Clear, the band no longer says they're saved (PM184-1)", async () => {
		await visit(EXAMPLE);
		const user = userEvent.setup();
		await user.click(saveButton() as HTMLElement);
		await clearSaved(user);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe("Cleared from this device"),
		);
		expect(screen.queryByText(SAVED_DONE)).toBeNull();
	});

	it("from 55, saves EPF savings in the 55 to 59 band", async () => {
		await visit("/map#gross=5000&age=57&epf=300000");
		await userEvent.setup().click(saveButton() as HTMLElement);
		expect(record()).toMatchObject({
			savingsNow: { amount: 30000000, band: "55-to-59" },
		});
	});

	it("a link without salary or age can still be saved; Your map then asks for them", async () => {
		await visit("/map#epf=45000");
		await userEvent.setup().click(saveButton() as HTMLElement);
		// Without an age there's no band to save EPF savings in (QA184-2).
		expect(record()).toMatchObject({
			salary: null,
			age: null,
			savingsNow: null,
		});
		expect(screen.getByText(NO_DETAILS)).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Add details" }),
		).toBeInTheDocument();
	});

	it("storage blocked: no Save or Replace, only Discard", async () => {
		blockStorage();
		await visit(EXAMPLE);
		expect(saveButton()).toBeNull();
		expect(replaceButton()).toBeNull();
		expect(discard()).not.toBeNull();
		// Nothing can be saved here, so nothing points to Salary to save.
		cleanup();
		await visit("/map#gross=5000&age=30&status=married");
		expect(screen.queryByText(/first choose on Salary/)).toBeNull();
		expect(screen.queryByRole("link", { name: "Choose on Salary" })).toBeNull();
	});
});

describe("Divorced or widowed in a link, saved from Your map (#208)", () => {
	it("saves the status and the children", async () => {
		await visit(
			"/map#gross=8000&age=40&status=divorced-or-widowed&kids=2&epf=120000",
		);
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Save as my details" }));
		expect(
			JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null"),
		).toMatchObject({ status: "divorced-or-widowed", children: 2 });
	});
});

describe("Your map from a link with commitments (#229)", () => {
	const dsr = () =>
		document
			.querySelector('[data-figure="dsr"]')
			?.getAttribute("data-basis-points");
	const ndi = () =>
		document.querySelector('[data-figure="ndi"]')?.getAttribute("data-sen");
	const savedLines = () =>
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "house",
						amount: 200_000,
						name: "",
						enteredIn: "2026-12",
					},
				],
			}),
		);

	it("a link of commitments only: DSR and NDI from its lines and the saved take-home; Discard brings back the saved list's", async () => {
		saved();
		savedLines();
		const { container } = await visit("/map#loan=car:1154.83");
		expect(text(band())).toBe(
			`${TITLE} This page shows commitments from a link. They aren't saved yet. Saving replaces your whole commitments list. Replace my details Discard`,
		);
		// RM 1,154.83 of RM 4,268.20: 27.06%.
		expect(dsr()).toBe("2706");
		expect(ndi()).toBe(String(426_820 - 115_483));
		// The projection is the saved Details', not a link's: no Clear while the link's lines show.
		expect(measure()).not.toBeNull();
		expect(
			screen.queryByRole("button", { name: "Clear saved details" }),
		).toBeNull();
		expect(await axeOpen(container)).toHaveNoViolations();
		await userEvent.setup().click(discard() as HTMLElement);
		await screen.findByText("Link details discarded.");
		// RM 2,000.00 of RM 4,268.20: 46.86%.
		expect(dsr()).toBe("4686");
	});

	it.each([
		["/map#loan=car:500", "of commitments only", "They aren't saved yet."],
		["/map#age=30&loan=car:500", "with no salary", "The year isn't saved."],
	])("%s, a link %s and no saved salary: no DSR or NDI, so the band links to Commitments (PM229-1)", async (path, _, line) => {
		const { container } = await visit(path);
		expect(text(band())).toContain(
			`${line} See this link's commitments on Commitments.`,
		);
		expect(
			screen
				.getByRole("link", {
					name: "See this link's commitments on Commitments.",
				})
				.getAttribute("href"),
		).toBe("/commitments");
		expect(dsr()).toBeUndefined();
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("Save keeps the link's lines as the list, and leaves the salary record alone", async () => {
		saved();
		const before = record();
		await visit("/map#bnpl=120");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Save as my details" }));
		await screen.findByText("Saved as your details on this device");
		// The figure is What you own's now (#311); the rest as it was.
		expect(record()).toEqual(before);
		expect(
			JSON.parse(localStorage.getItem("petawang-commitments") ?? "{}").lines,
		).toEqual([
			{ id: 1, kind: "bnpl", amount: 12_000, name: "", enteredIn: "2026-12" },
		]);
		expect(dsr()).toBe("281");
	});
});

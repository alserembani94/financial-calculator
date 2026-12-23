// Your map (#88, spec #85 "Testing Decisions", Seam 2): the screen rendered in the app, through
// the router, with saved Details in storage. Every expected word is typed here from "What does
// the projection say?" (#64) and #61, never imported from the screen's wording module, so a
// change of wording fails a test. The clock is fixed in each test (only `Date` is faked, so
// timers and typing run as usual): no test depends on the year it's run in.
//
// Since #421 Your map has no EPF field or projection of its own: the figure checks moved to the EPF
// retirement savings tile's tests (MapScreen.retire*.test.tsx), and the choice of dividends to What
// you own's EPF form (WhatYouOwnScreen.epf*.test.tsx).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { clearSaved } from "#/salary/shared/test/clear-saved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { PAGES, type PageEntry } from "#/seo/pages";
import { withEpfFigure } from "#/what-you-own/test/epf-figure";

// The root route loads the devtools in development, which tests are; they aren't under test.
vi.mock("#/devtools", () => ({ default: () => null }));

/** Saved Details, as the Salary screen keeps them. */
const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-01",
			...more,
		}),
	);

/** Sets the device's clock, Date only: timers and typing keep real time. */
const clock = (iso: string) => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date(`${iso}T09:00:00`));
};

beforeEach(() => clock("2026-12-07"));
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	// The app's own Clear: it also forgets this tab's in-memory copy (#89).
	clear();
	localStorage.clear();
});

/** One space for any run of white space, the no-break space after "RM" included. */
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3, dt, dd"))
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
const routeId = (router: ReturnType<typeof getRouter>) =>
	router.state.matches.at(-1)?.routeId;
const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;

describe("Your map: the page", () => {
	it("is its own route, with the registry's title, the back link, the h1 and the intro", async () => {
		const { router } = await visit("/map");
		expect(routeId(router)).toBe("/map");
		expect(document.title).toBe(
			"Your map: your money on one screen · Petawang",
		);
		expect(document.title).toBe(entry("map").title);
		const h1 = screen.getByRole("heading", { level: 1 });
		expect(h1.textContent).toBe("Your map");
		expect(
			screen.getByRole("link", { name: "Back to your salary" }),
		).toHaveAttribute("href", "/salary");
		expect(
			screen.getByText(
				"Each figure comes from the page that holds its detail. Where a public body publishes a benchmark, it's shown with its source. Nothing is added up into a score.",
			),
		).toBeInTheDocument();
		// The header's links (#121; spec #85 had none but the wordmark): the wordmark, the site's
		// navigation with this page marked (Commitments is under Tools, a menu, #324), and the language switch, to this page in Malay (#109).
		// Then Add details, to Salary's form: nothing is saved yet (#121).
		const banner = within(screen.getByRole("banner"));
		expect(
			banner.queryAllByRole("link").map((a) => a.getAttribute("href")),
		).toEqual(["/", "/salary", "/map", "/salary#edit", "/ms/map"]);
		expect(banner.getByRole("link", { current: "page" })).toHaveAttribute(
			"href",
			"/map",
		);
	});
});

describe("Your map: no saved Details", () => {
	it("with nothing saved: the welcome block, linking to the Salary screen, in place of the overview, the field and the measure (#419)", async () => {
		const { container } = await visit("/map");
		expect(
			screen.getByRole("heading", {
				level: 2,
				name: "Nothing on your map yet",
			}),
		).toBeInTheDocument();
		expect(
			screen.getByText(
				"Your map brings together what you add on each page. Start with Salary.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Add your salary" }),
		).toHaveAttribute("href", "/salary");
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(retireFigure()).toBeNull();
		// Salary's privacy note (#89, story 41).
		expect(
			screen.getByText(
				"What you enter stays on this device. Petawang doesn't send it anywhere. It's kept in this browser until you clear it.",
			),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	// Saved, but not Details Your map can use: the overview asks for the salary, with no field.
	it.each([
		["a salary that isn't valid", { salary: 100 }],
		["no age", { age: null }],
	])("treats %s as no Details", async (_, more) => {
		saved(more);
		await visit("/map");
		expect(
			screen.getByText(
				"Add your salary and age to see what's left after commitments.",
			),
		).toBeInTheDocument();
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(retireFigure()).toBeNull();
	});

	it("treats something that isn't Details as nothing saved: the welcome block", async () => {
		localStorage.setItem(salaryStorageKey, "[1,2]");
		await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Nothing on your map yet" }),
		).toBeInTheDocument();
		expect(screen.queryAllByRole("textbox")).toEqual([]);
	});
});

/** The EPF retirement savings tile (#421), which took the place of the field and the measure. */
const retire = () =>
	document.querySelector<HTMLElement>('[data-tile="retire"]');
/** Its variant: a prompt until there's a salary and EPF to project. */
const retireVariant = () =>
	retire()
		?.querySelector("[data-tile-variant]")
		?.getAttribute("data-tile-variant");
/** Its figure, the median at 60, in sen. */
const retireFigure = () =>
	retire()?.querySelector('[data-figure="retire"]')?.getAttribute("data-sen") ??
	null;

/**
 * What's kept now, read back as stored: Salary's record, with Your map's figure as What you own
 * keeps it (#311), or that record's own field for it before either page has read it.
 */
const stored = () =>
	withEpfFigure(
		JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null") as Record<
			string,
			unknown
		> | null,
	);

const SAVED_NOTE =
	"What you enter stays on this device. Petawang doesn't send it anywhere. It's kept in this browser until you clear it.";
const BLOCKED_NOTE =
	"What you enter stays on this device. Petawang doesn't send it anywhere. This browser isn't letting Petawang keep it, so it will be gone when you close it.";
const clearButton = () =>
	screen.queryByRole("button", { name: "Clear saved details" });

/** Every element focus lands on from now on, in order (#44). */
function recordFocus() {
	const stops: string[] = [];
	const on = (event: FocusEvent) => {
		const el = event.target as HTMLElement;
		stops.push(`${el.tagName.toLowerCase()}: ${norm(el.textContent ?? "")}`);
	};
	document.addEventListener("focusin", on);
	return { stops, stop: () => document.removeEventListener("focusin", on) };
}

describe("Remembered on this device (#89): the privacy note and Clear", () => {
	it("shows Salary's privacy note and Clear under the overview", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		await visit("/map");
		const note = screen.getByText(SAVED_NOTE);
		const button = clearButton() as HTMLElement;
		expect(button).not.toBeNull();
		// Last in the page, after the overview (#85 "The page"; #421: no field or projection under it).
		expect(
			(retire() as HTMLElement).compareDocumentPosition(note) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(
			note.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it("with nothing saved, the note and no Clear", async () => {
		await visit("/map");
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
		expect(clearButton()).toBeNull();
	});

	it("Clear on Your map clears the Details and the figure, shows the empty state, and moves focus to say so", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		localStorage.setItem("petawang-theme", "dark");
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({ lines: [{ id: 1, kind: "rent", amount: 80000 }] }),
		);
		const { container } = await visit("/map");
		const user = userEvent.setup();
		const focus = recordFocus();
		try {
			await clearSaved(user);
			expect(localStorage.getItem(salaryStorageKey)).toBeNull();
			// All personal data, the commitments list with it (spec #205, PM218-1).
			expect(localStorage.getItem("petawang-commitments")).toBeNull();
			expect(localStorage.getItem("petawang-theme")).toBe("dark");
			await waitFor(() =>
				expect(document.activeElement?.textContent).toBe(
					"Cleared from this device",
				),
			);
			// The question first, with focus on Keep, then its own Clear saved details (#223).
			expect(focus.stops).toEqual([
				"button: Clear saved details",
				"button: Keep",
				"button: Clear saved details",
				"div: Cleared from this device",
			]);
		} finally {
			focus.stop();
		}
		expect(screen.getByRole("status").textContent).toBe(
			"Cleared from this device",
		);
		expect(
			screen.getByRole("heading", { name: "Nothing on your map yet" }),
		).toBeInTheDocument();
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(retire()).toBeNull();
		expect(clearButton()).toBeNull();
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
		// Nothing settles afterwards to write it back.
		await new Promise((r) => setTimeout(r, 400));
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
	});

	it("Clear on the Salary screen clears the figure too", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		await visit("/salary");
		const user = userEvent.setup();
		await clearSaved(user);
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		await user.type(
			screen.getByRole("textbox", { name: "Monthly salary" }),
			"5000",
		);
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await waitFor(() => expect(stored()).toMatchObject({ salary: 500000 }));
		expect(stored()?.savingsNow).toBeNull();
		await user.click(await screen.findByRole("link", { name: "See Your map" }));
		await screen.findByRole("heading", { level: 1, name: "Your map" });
		// No EPF figure: the EPF retirement savings tile asks for it on What you own (#421).
		await waitFor(() => expect(retireVariant()).toBe("prompt"));
		expect(retireFigure()).toBeNull();
	});
});

/** Storage as a browser with site data blocked: every use throws (QA5-1). */
const blockStorage = () =>
	vi.stubGlobal("localStorage", {
		getItem: () => {
			throw new DOMException("Blocked", "SecurityError");
		},
		setItem: () => {
			throw new DOMException("Blocked", "SecurityError");
		},
		removeItem: () => {
			throw new DOMException("Blocked", "SecurityError");
		},
		clear: () => {},
	});

describe("Remembered on this device (#89): storage that won't keep it", () => {
	it("blocked: the Details and the figure hold in this tab between Salary and Your map, with the blocked note and no Clear", async () => {
		blockStorage();
		const { router } = await visit("/salary");
		const user = userEvent.setup();
		await user.type(
			screen.getByRole("textbox", { name: "Monthly salary" }),
			"5000",
		);
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await user.click(await screen.findByRole("link", { name: "See Your map" }));
		await screen.findByRole("heading", { level: 1, name: "Your map" });
		expect(routeId(router)).toBe("/map");
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		expect(clearButton()).toBeNull();
		// The Details hold: the tiles work from them; EPF is asked for on What you own (#421).
		const takeHome = () =>
			document
				.querySelector('[data-tile="takehome"] [data-figure="take-home"]')
				?.getAttribute("data-sen");
		expect(takeHome()).toBe("426820");
		expect(retireVariant()).toBe("prompt");
		await user.click(screen.getByRole("link", { name: "Back to your salary" }));
		await screen.findByRole("heading", { level: 1, name: "Salary breakdown" });
		expect(screen.getAllByText(/RM\s4,268\.20/).length).toBeGreaterThan(0);
		// Nothing was saved on the device, so Salary doesn't say it's using saved details.
		expect(
			screen.queryByText("Using the details saved on this device."),
		).toBeNull();
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		await user.click(screen.getByRole("link", { name: "See Your map" }));
		await screen.findByRole("heading", { level: 1, name: "Your map" });
		expect(takeHome()).toBe("426820");
	});

	it("blocked with nothing entered: the empty state, the blocked note, no Clear", async () => {
		blockStorage();
		const { container } = await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Nothing on your map yet" }),
		).toBeInTheDocument();
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		expect(clearButton()).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("full: Clear forgets this tab's copy too, so nothing comes back", async () => {
		saved();
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === salaryStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
			clear: () => real.clear(),
		});
		const { unmount } = await visit("/map");
		await clearSaved(userEvent.setup());
		unmount();
		await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Nothing on your map yet" }),
		).toBeInTheDocument();
	});

	it("full with nothing saved before: Salary and Your map both offer Clear for this tab's copy (QA89-3)", async () => {
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === salaryStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
			clear: () => real.clear(),
		});
		await visit("/salary");
		const user = userEvent.setup();
		await user.type(
			screen.getByRole("textbox", { name: "Monthly salary" }),
			"5000",
		);
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await waitFor(() => expect(clearButton()).not.toBeNull());
		// Salary's note says it isn't kept, once the save was refused (CR218-2).
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		await user.click(await screen.findByRole("link", { name: "See Your map" }));
		await screen.findByRole("heading", { level: 1, name: "Your map" });
		expect(clearButton()).not.toBeNull();
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		expect(real.getItem(salaryStorageKey)).toBeNull();
	});

	it("blocked: a salary that isn't valid keeps the last valid one in this tab's copy (QA89-5 Q4)", async () => {
		blockStorage();
		const { unmount } = await visit("/salary");
		const user = userEvent.setup();
		const salary = screen.getByRole("textbox", { name: "Monthly salary" });
		await user.type(salary, "5000");
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await screen.findByRole("link", { name: "See Your map" });
		await user.clear(salary);
		await user.type(salary, "1");
		await act(() => new Promise((r) => setTimeout(r, 400)));
		unmount();
		await visit("/map");
		// RM 5,000.00 kept: the take-home tile's figure, and EPF asked for (#421).
		expect(
			document
				.querySelector('[data-tile="takehome"] [data-figure="take-home"]')
				?.getAttribute("data-sen"),
		).toBe("426820");
		expect(retireVariant()).toBe("prompt");
	});

	it("not JSON: the empty state, the note and no crash", async () => {
		localStorage.setItem(salaryStorageKey, "{not json");
		await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Nothing on your map yet" }),
		).toBeInTheDocument();
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
	});
});

describe("Getting there and back (W8)", () => {
	/** Every title set from now on, in order, so no wrong title can pass for a moment (QA11-1). */
	function recordTitles() {
		const titles: string[] = [];
		let proto: object | null = Object.getPrototypeOf(document);
		while (proto && !Object.hasOwn(proto, "title"))
			proto = Object.getPrototypeOf(proto);
		const real = Object.getOwnPropertyDescriptor(proto, "title");
		Object.defineProperty(document, "title", {
			configurable: true,
			get: () => real?.get?.call(document),
			set: (value: string) => {
				titles.push(value);
				real?.set?.call(document, value);
			},
		});
		return { titles, restore: () => Reflect.deleteProperty(document, "title") };
	}
	/** Every element focus lands on from now on, in order (#44). */
	function recordFocus() {
		const stops: string[] = [];
		const on = (event: FocusEvent) => {
			const el = event.target as HTMLElement;
			stops.push(`${el.tagName.toLowerCase()}: ${norm(el.textContent ?? "")}`);
		};
		document.addEventListener("focusin", on);
		return { stops, stop: () => document.removeEventListener("focusin", on) };
	}

	it("the breakdown's card before the method and the sources says what goes into EPF and links to Your map", async () => {
		saved();
		await visit("/salary");
		const breakdown = screen.getByRole("region", { name: "Your breakdown" });
		const heading = within(breakdown).getByRole("heading", {
			level: 3,
			name: "What this adds up to by 60",
		});
		const card = heading.parentElement as HTMLElement;
		expect(text(card)).toBe(
			"What this adds up to by 60 RM 1,200.00 a month goes into EPF. Your map shows where your EPF retirement savings could be by 60, next to EPF's Basic Savings. See Your map",
		);
		expect(
			within(card).getByRole("link", { name: "See Your map" }),
		).toHaveAttribute("href", "/map");
		// The last card of the person's own figures: only the method and the sources follow (#522).
		const headings = within(breakdown)
			.getAllByRole("heading")
			.map((h) => h.textContent);
		expect(headings.slice(-3)).toEqual([
			"What this adds up to by 60",
			"How this is worked out",
			"Sources",
		]);
	});

	it.each([
		[59, true],
		[60, false],
		[75, false],
	])(
		"at %i, the card shows: %s (Your map projects only before 60)",
		async (age, shows) => {
			saved({ age });
			await visit("/salary");
			const breakdown = screen.getByRole("region", { name: "Your breakdown" });
			expect(
				within(breakdown).queryAllByRole("heading", {
					name: "What this adds up to by 60",
				}),
			).toHaveLength(shows ? 1 : 0);
			expect(
				screen.queryAllByRole("link", { name: "See Your map" }),
			).toHaveLength(shows ? 1 : 0);
		},
	);

	it("follows the breakdown's EPF: RM 2,300.00 on RM 10,000 at 40", async () => {
		saved({ salary: 1000000, age: 40 });
		await visit("/salary");
		expect(
			screen.getByText(
				/^RM\s2,300\.00 a month goes into EPF\. Your map shows where/,
			),
		).toBeInTheDocument();
	});

	it("from the Salary screen to Your map and back, with each page's title and focus on its h1", async () => {
		saved();
		const user = userEvent.setup();
		const { router } = await visit("/salary");
		const titles = recordTitles();
		const focus = recordFocus();
		try {
			await user.click(screen.getByRole("link", { name: "See Your map" }));
			await screen.findByRole("heading", { level: 1, name: "Your map" });
			expect(routeId(router)).toBe("/map");
			expect(router.state.location.pathname).toBe("/map");
			await waitFor(() =>
				expect(document.activeElement).toBe(
					screen.getByRole("heading", { level: 1 }),
				),
			);
			await user.click(
				screen.getByRole("link", { name: "Back to your salary" }),
			);
			await screen.findByRole("heading", {
				level: 1,
				name: "Salary breakdown",
			});
			expect(routeId(router)).toBe("/salary");
			await waitFor(() => expect(document.activeElement?.tagName).toBe("H1"));
			expect(titles.titles).toEqual([
				"Your map: your money on one screen · Petawang",
				entry("salary").title,
			]);
			expect(focus.stops).toEqual([
				"a: See Your map",
				"h1: Your map",
				"a: Back to your salary",
				"h1: Salary breakdown",
			]);
		} finally {
			titles.restore();
			focus.stop();
		}
	});

	it("from the empty Your map to the Salary screen through Add your salary", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/map");
		await user.click(screen.getByRole("link", { name: "Add your salary" }));
		await screen.findByRole("textbox", { name: "Monthly salary" });
		expect(routeId(router)).toBe("/salary");
		expect(document.title).toBe(entry("salary").title);
	});
});

// The Syariah option (#90; spec #85 story 33; #64 W6 and W7). Every expected figure comes from
// the independent golden script, docs/research/data/projection-golden.py: its `project()` for
// each case below (the 30-year-old's Syariah case is in tests/fixtures/projection-golden.json).
// Your map's DSR and NDI cards (#228) became the Left after commitments tile (#419): their
// figure checks are in MapScreen.overview.test.tsx.

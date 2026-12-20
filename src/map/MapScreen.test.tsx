// Your map (#88, spec #85 "Testing Decisions", Seam 2): the screen rendered in the app, through
// the router, with saved Details in storage. Every expected word is typed here from "What does
// the projection say?" (#64) and #61, never imported from the screen's wording module, so a
// change of wording fails a test. The clock is fixed in each test (only `Date` is faked, so
// timers and typing run as usual): no test depends on the year it's run in.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { clearSaved } from "#/salary/shared/test/clear-saved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { PAGES, type PageEntry } from "#/seo/pages";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { ownEpf, withEpfFigure } from "#/what-you-own/test/epf-figure";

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

/** The path chart, by its data attribute: the drawing, the reader, the figures and the table. */
const CHART = '[data-chart="projection"]';
/** A node's text with the element at `selector` read as "[chart]", to check what sits around it. */
const textAround = (node: Element, selector: string) => {
	const copy = node.cloneNode(true) as Element;
	copy.querySelector(selector)?.replaceWith(" [chart] ");
	return text(copy);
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

const field = (name: string) => screen.getByRole("textbox", { name });
const measure = () =>
	screen.queryByRole("region", { name: "EPF retirement savings at 60" });

describe("Your map: the page", () => {
	it("is its own route, with the registry's title, the back link, the h1 and the intro", async () => {
		const { router } = await visit("/map");
		expect(routeId(router)).toBe("/map");
		expect(document.title).toBe(
			"Your map: EPF retirement savings at 60 · Petawang",
		);
		expect(document.title).toBe(entry("map").title);
		const h1 = screen.getByRole("heading", { level: 1 });
		expect(h1.textContent).toBe("Your map");
		expect(
			screen.getByRole("link", { name: "Back to your salary" }),
		).toHaveAttribute("href", "/salary");
		expect(
			screen.getByText(
				"Each measure next to a published benchmark, with its own signal. Nothing is added up into a score.",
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
	it("explains what it shows and links to the Salary screen, in place of the field and the measure", async () => {
		const { container } = await visit("/map");
		expect(
			screen.getByRole("heading", {
				level: 2,
				name: "Your map starts from your salary",
			}),
		).toBeInTheDocument();
		expect(
			screen.getByText(
				"Add your salary and age, and Your map shows where your EPF retirement savings could be by 60, next to EPF's Basic Savings.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Add your salary" }),
		).toHaveAttribute("href", "/salary");
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(measure()).toBeNull();
		// Salary's privacy note (#89, story 41).
		expect(
			screen.getByText(
				"What you enter stays on this device. Petawang doesn't send it anywhere. It's kept in this browser until you clear it.",
			),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		["a salary that isn't valid", { salary: 100 }],
		["no age", { age: null }],
		["something that isn't Details", null],
	])("treats %s as no Details", async (_, more) => {
		if (more === null) localStorage.setItem(salaryStorageKey, "[1,2]");
		else saved(more);
		await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Your map starts from your salary" }),
		).toBeInTheDocument();
		expect(screen.queryAllByRole("textbox")).toEqual([]);
	});
});

/** Types savings now into the field and waits for the measure to follow. */
/** The label of Your map's figure from 55: shown there, changed on What you own (#311). */
const FROM55 = "Akaun 55 and Akaun Emas now";

/**
 * Enters a figure: typed in Your map's field under 55, or from 55 saved on What you own as Akaun
 * 55 (#311), where the figure is changed then.
 */
async function enter(label: string, typed: string) {
	const user = userEvent.setup();
	if (label === FROM55)
		await ownEpf({ akaun55: Math.round(Number(typed) * 100), emas: 0 });
	else await user.type(field(label), typed);
	await waitFor(() => expect(measure()).not.toBeNull());
	return user;
}
/** The measure's figure: the range at 60. */
const figureText = () =>
	norm(
		within(measure() as HTMLElement).getByText(/^About RM/).textContent ?? "",
	);
async function openWorking() {
	const button = screen.getByRole("button", { name: "How this is worked out" });
	await userEvent.setup().click(button);
	expect(button).toHaveAttribute("aria-expanded", "true");
}
const signalText = () =>
	text(
		within(measure() as HTMLElement)
			.getByText(/EPF's Basic Savings at 60(,| in)/)
			.closest("span") as HTMLElement,
	);

describe("Your map: the projection (#64's example, 30 on RM5,000 with RM45,000)", () => {
	it("shows the rounded range with about, the condition with the year of turning 60, the signal, the Basic Savings line and the estimate line", async () => {
		saved();
		const { container } = await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		const card = measure() as HTMLElement;
		expect(
			within(card).getByRole("heading", {
				level: 2,
				name: "EPF retirement savings at 60",
			}),
		).toBeInTheDocument();
		expect(textAround(card, CHART)).toBe(
			[
				"EPF retirement savings at 60",
				"About RM 691,000 to RM 952,000",
				"If your salary keeps today's buying power and EPF's rules stay as they are. In today's ringgit, in 2056.",
				"Above EPF's Basic Savings at 60 in all three scenarios",
				"[chart]",
				"Shaded: from the low to the high dividend. Line: the median. Dashed: EPF's tiers at 60.",
				"EPF sets Basic Savings as the amount for a basic retirement: RM 270,000 at 60 in 2026, rising to RM 390,000 by 2030.",
				"This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ.",
				"Source: EPF, Retirement Income Adequacy, 2026 (opens in a new tab). Checked 5 November 2026.",
			].join(" "),
		);
		expect(container.querySelector(".text-signal-clear")).not.toBeNull();
		// happy-dom doesn't hide a closed panel's links (hidden="until-found"), so axe runs with the
		// working open, as the checklist asks for controls behind a closed panel.
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("Your map: the signal, in its three wordings", () => {
	it.each([
		[
			"above in all three: 30 on RM5,000 with RM45,000",
			{ salary: 500000, age: 30 },
			"Akaun Persaraan now",
			"45000",
			"About RM 691,000 to RM 952,000",
			"Above EPF's Basic Savings at 60 in all three scenarios",
			"text-signal-clear",
		],
		[
			"below in all three: 50 on RM1,700 with nothing yet",
			{ salary: 170000, age: 50 },
			"Akaun Persaraan now",
			"0",
			"About RM 50,000 to RM 54,000",
			"Below EPF's Basic Savings at 60 in all three scenarios",
			"text-signal-concern",
		],
		[
			"depending on dividends: 45 on RM2,500 with RM80,000",
			{ salary: 250000, age: 45 },
			"Akaun Persaraan now",
			"80000",
			"About RM 245,000 to RM 296,000",
			"Above or below EPF's Basic Savings at 60, depending on dividends",
			"text-content-secondary",
		],
		[
			"depending on dividends from 55: 57 on RM5,000 with RM200,000",
			{ salary: 500000, age: 57 },
			"Akaun 55 and Akaun Emas now",
			"200000",
			"About RM 266,000 to RM 278,000",
			"Above or below EPF's Basic Savings at 60, depending on dividends",
			"text-content-secondary",
		],
	])("%s", async (_, details, label, typed, range, signal, tone) => {
		saved(details);
		await visit("/map");
		await enter(label, typed);
		const card = measure() as HTMLElement;
		expect(within(card).getByText(range)).toBeInTheDocument();
		expect(signalText()).toBe(signal);
		const chip = within(card).getByText(signal).closest("span")
			?.parentElement as HTMLElement;
		expect(chip.className).toContain(tone);
		// One signal for the measure, never one for the person.
		expect(
			within(card).getAllByText(/EPF's Basic Savings at 60(,| in)/),
		).toHaveLength(1);
	});

	it("never shows a figure on the other side of Basic Savings from its signal (CR87-4)", async () => {
		// 59 on RM1,700 with RM252,300: the high scenario is RM269,994.71, just below RM270,000.
		saved({ salary: 170000, age: 59 });
		await visit("/map");
		await enter("Akaun 55 and Akaun Emas now", "252300");
		expect(signalText()).toBe(
			"Below EPF's Basic Savings at 60 in all three scenarios",
		);
		// The nearest RM1,000 would be RM 270,000, which reads as reaching it: it's rounded down.
		expect(
			within(measure() as HTMLElement).getByText(
				"About RM 266,000 to RM 269,000",
			),
		).toBeInTheDocument();
	});
});

describe("Your map: Basic Savings follows the calendar year", () => {
	it.each([
		[
			"2025, before EPF's first figure: 2026's",
			"2025-12-31",
			2055,
			"EPF sets Basic Savings as the amount for a basic retirement: RM 270,000 at 60 in 2026, rising to RM 390,000 by 2030.",
			"Retirement Income Adequacy, 2026",
		],
		[
			"2029",
			"2029-01-01",
			2059,
			"EPF sets Basic Savings as the amount for a basic retirement: RM 360,000 at 60 in 2029, rising to RM 390,000 by 2030.",
			"Retirement Income Adequacy, 2029",
		],
		[
			"2030, the last published year",
			"2030-06-15",
			2060,
			"EPF sets Basic Savings as the amount for a basic retirement: RM 390,000 at 60 in 2030.",
			"Retirement Income Adequacy, 2030",
		],
		[
			"2031, after it: EPF's latest published figure",
			"2031-03-01",
			2061,
			"EPF sets Basic Savings as the amount for a basic retirement: RM 390,000 at 60, EPF's latest published figure, for 2030.",
			"Retirement Income Adequacy, 2030",
		],
	])("%s", async (_, today, yearAt60, line, source) => {
		clock(today);
		saved({ savedOn: today });
		await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		const card = measure() as HTMLElement;
		expect(
			within(card).getByText(
				`If your salary keeps today's buying power and EPF's rules stay as they are. In today's ringgit, in ${yearAt60}.`,
			),
		).toBeInTheDocument();
		expect(within(card).getByText(line)).toBeInTheDocument();
		expect(within(card).getByText(new RegExp(source))).toBeInTheDocument();
		// The folded working's note names the same year.
		await openWorking();
		const button = screen.getByRole("button", {
			name: "How this is worked out",
		});
		const panel = document.getElementById(
			button.getAttribute("aria-controls") as string,
		) as HTMLElement;
		expect(within(panel).getByText(new RegExp(source))).toBeInTheDocument();
	});
});

describe("Your map: how this is worked out", () => {
	it("is folded, and lists every assumption and the three sources with their years and checked dates", async () => {
		saved();
		await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		const button = screen.getByRole("button", {
			name: "How this is worked out",
		});
		expect(button).toHaveAttribute("aria-expanded", "false");
		expect(
			screen.getByRole("heading", { level: 2, name: "How this is worked out" }),
		).toBeInTheDocument();
		await openWorking();
		const panel = document.getElementById(
			button.getAttribute("aria-controls") as string,
		) as HTMLElement;
		expect(
			within(panel)
				.getAllByRole("listitem")
				.map((li) => norm(li.textContent ?? "")),
		).toEqual([
			"Your salary stays at RM 5,000.00 a month in today's ringgit, rising with prices until 60.",
			"EPF's 2026 contribution rates for every year.",
			"Until 55, 75% of contributions go to Akaun Persaraan. From 55, all of them go to Akaun Emas. Akaun Sejahtera and Akaun Fleksibel aren't counted.",
			"Dividends of 5.20%, 5.90% and 6.90%: the lowest, median and highest EPF declared for conventional savings from 2016 to 2025. Past dividends don't promise future ones.",
			"Each year's contributions earn half a year's dividend.",
			"Prices rise 1.8% a year, the average of DOSM's consumer price index from 2016 to 2025. Today's ringgit takes that rise out.",
		]);
		const notes = [...panel.querySelectorAll("p")].map((p) =>
			norm(p.textContent ?? ""),
		);
		expect(notes).toEqual([
			"Source: EPF, Dividend rates, 2016 to 2025 (opens in a new tab). Checked 7 December 2026.",
			"Source: EPF, Retirement Income Adequacy, 2026 (opens in a new tab). Checked 5 November 2026.",
			"Source: DOSM, Consumer Price Index, 2016 to 2025 (opens in a new tab). Checked 7 December 2026.",
		]);
		expect(
			within(panel)
				.getAllByRole("link")
				.map((a) => a.getAttribute("href")),
		).toEqual([
			"https://www.kwsp.gov.my/en/others/resource-centre/dividend",
			"https://www.kwsp.gov.my/en/w/epf-releases-belanjawanku-2024/2025-and-retirement-income-adequacy-framework",
			"https://www.dosm.gov.my/portal-main/release-content/analysis-of-annual-consumer-price-index-malaysia-2025",
		]);
	});
});

describe("Your map: how this is worked out, with a salary in sen", () => {
	it("states the salary to the sen: RM 5,000.50", async () => {
		saved({ salary: 500050 });
		await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		await openWorking();
		expect(
			screen.getByText(
				"Your salary stays at RM 5,000.50 a month in today's ringgit, rising with prices until 60.",
				{ normalizer: norm },
			),
		).toBeInTheDocument();
	});
});

describe("Your map: the path chart (#92)", () => {
	/** The chart's image, by the name #64 gives it. */
	const chartImage = (age: number) =>
		within(measure() as HTMLElement).getByRole("img", {
			name: `Your EPF retirement savings from age ${age} to 60, in today's ringgit`,
		});
	const reader = () =>
		within(measure() as HTMLElement).getByRole("slider", { name: "Age" });
	/** What the reader announces, and the heading and three figures under the chart. */
	const readout = () => {
		const chart = document.querySelector(CHART) as HTMLElement;
		return {
			said: norm(reader().getAttribute("aria-valuetext") ?? ""),
			age: chart.querySelector("dl")?.previousElementSibling?.textContent,
			// Each line's name, then its figure.
			figures: [...chart.querySelectorAll("dl > div")].map((item) =>
				[...item.children]
					.map((part) => norm(part.textContent ?? ""))
					.join(" "),
			),
		};
	};
	/** The hidden table view: its caption, its header row, then a row per age. */
	const table = () => {
		const grid = within(measure() as HTMLElement).getByRole("table", {
			name: "EPF retirement savings by age, in today's ringgit",
		});
		return within(grid)
			.getAllByRole("row")
			.map((row) =>
				[...row.querySelectorAll("th, td")].map((cell) =>
					norm(cell.textContent ?? ""),
				),
			);
	};
	/** The axis under the chart: its first and last labels. */
	const axis = (start: string) =>
		[
			...(within(document.querySelector(CHART) as HTMLElement).getByText(start)
				.parentElement?.children ?? []),
		].map((label) => label.textContent);
	/** Each dashed tier line's height above the chart's base (100 - y), in the order drawn. */
	const tierHeights = () =>
		[...document.querySelectorAll(`${CHART} svg path[stroke-dasharray]`)].map(
			(path) => {
				// A level line: "M0,y L100,y".
				const level = /^M0,([\d.]+) L100,\1$/.exec(
					path.getAttribute("d") ?? "",
				);
				return 100 - Number(level?.[1] ?? Number.NaN);
			},
		);
	const tierLabels = () =>
		[...document.querySelectorAll(`${CHART} [data-tier-label]`)].map((label) =>
			norm(label.textContent ?? ""),
		);

	it("draws the path from now to 60 in the measure card, named for the age, after the signal and before the key", async () => {
		saved();
		const { container } = await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		expect(chartImage(30)).toBeInTheDocument();
		const chart = document.querySelector(CHART) as HTMLElement;
		// The axis and the 55 rule's label, in the drawing (#64 W4).
		expect(axis("Now, 30")).toEqual(["Now, 30", "60"]);
		expect(
			within(within(chart).getByRole("img")).getByText("55"),
		).toBeInTheDocument();
		// Line labels from the scenarios' dividends, under the chart with their figures.
		expect(readout()).toEqual({
			said: "Age 60: low about RM 691,000, median about RM 787,000, high about RM 952,000",
			age: "Age 60",
			figures: [
				"Low dividend, 5.20% RM 691,000",
				"Median, 5.90% RM 787,000",
				"High, 6.90% RM 952,000",
			],
		});
		// EPF's tiers at 60, short forms, Basic for 2026.
		expect(tierLabels()).toEqual([
			"Basic RM 270k",
			"Adequate RM 650k",
			"Enhanced RM 1.3m",
		]);
		// Each dashed line is drawn at its own amount: heights above the base (100 - y) in the ratio
		// 270 : 650 : 1300, whatever headroom the chart leaves above the top line.
		const [basic, adequate, enhanced] = tierHeights();
		expect(adequate / basic).toBeCloseTo(650 / 270, 2);
		expect(enhanced / basic).toBeCloseTo(1300 / 270, 2);
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("reads an age by keyboard: Home, the arrows and End, announcing all three figures with about", async () => {
		saved();
		await visit("/map");
		const user = await enter("Akaun Persaraan now", "45000");
		await user.click(reader());
		await user.keyboard("{Home}");
		// Now is savings now as entered: not a projection, so no "about".
		expect(readout()).toEqual({
			said: "Age 30: low RM 45,000, median RM 45,000, high RM 45,000",
			age: "Age 30",
			figures: [
				"Low dividend, 5.20% RM 45,000",
				"Median, 5.90% RM 45,000",
				"High, 6.90% RM 45,000",
			],
		});
		for (let i = 0; i < 15; i++) await user.keyboard("{ArrowRight}");
		// Prototype F's 45: RM282k to RM332k.
		expect(readout()).toEqual({
			said: "Age 45: low about RM 282,000, median about RM 301,000, high about RM 332,000",
			age: "Age 45",
			figures: [
				"Low dividend, 5.20% RM 282,000",
				"Median, 5.90% RM 301,000",
				"High, 6.90% RM 332,000",
			],
		});
		await user.keyboard("{ArrowLeft}");
		expect(readout().said).toBe(
			"Age 44: low about RM 262,000, median about RM 279,000, high about RM 305,000",
		);
		await user.keyboard("{End}");
		expect(readout().said).toBe(
			"Age 60: low about RM 691,000, median about RM 787,000, high about RM 952,000",
		);
	});

	it("gives the path as a table: now, every 5 years, 55 and 60, rounded like the figure", async () => {
		saved();
		await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		// Low and high from prototype F (#63): 35 RM111k-118k, 40 RM190k-212k, 45 RM282k-332k,
		// 50 RM391k-485k, 55 RM520k-681k, 60 RM691k-952k.
		expect(table()).toEqual([
			["Age", "Low", "Median", "High"],
			["30", "RM 45,000", "RM 45,000", "RM 45,000"],
			["35", "RM 111,000", "RM 114,000", "RM 118,000"],
			["40", "RM 190,000", "RM 199,000", "RM 212,000"],
			["45", "RM 282,000", "RM 301,000", "RM 332,000"],
			["50", "RM 391,000", "RM 427,000", "RM 485,000"],
			["55", "RM 520,000", "RM 580,000", "RM 681,000"],
			["60", "RM 691,000", "RM 787,000", "RM 952,000"],
		]);
	});

	it("starts from savings now as entered, not rounded: RM 45,500", async () => {
		saved();
		await visit("/map");
		const user = await enter("Akaun Persaraan now", "45500");
		expect(table()[1]).toEqual(["30", "RM 45,500", "RM 45,500", "RM 45,500"]);
		await user.click(reader());
		await user.keyboard("{Home}");
		expect(readout().said).toBe(
			"Age 30: low RM 45,500, median RM 45,500, high RM 45,500",
		);
	});

	it("from 55: starts at the age, with 55 behind it, and its own name", async () => {
		saved({ age: 57 });
		await visit("/map");
		await enter("Akaun 55 and Akaun Emas now", "200000");
		expect(chartImage(57)).toBeInTheDocument();
		expect(axis("Now, 57")).toEqual(["Now, 57", "60"]);
		expect(table()).toEqual([
			["Age", "Low", "Median", "High"],
			["57", "RM 200,000", "RM 200,000", "RM 200,000"],
			["60", "RM 266,000", "RM 271,000", "RM 278,000"],
		]);
	});

	it("never reads a figure on the other side of Basic Savings from the signal (CR87-4)", async () => {
		// 59 on RM1,700 with RM252,300: the high scenario is RM269,994.71, just below RM270,000.
		saved({ salary: 170000, age: 59 });
		await visit("/map");
		await enter("Akaun 55 and Akaun Emas now", "252300");
		expect(readout().said).toBe(
			"Age 60: low about RM 266,000, median about RM 267,000, high about RM 269,000",
		);
		expect(table().at(-1)).toEqual([
			"60",
			"RM 266,000",
			"RM 267,000",
			"RM 269,000",
		]);
	});

	it("labels Basic Savings for the year used: RM 360k in 2029", async () => {
		clock("2029-01-01");
		saved({ savedOn: "2029-01-01" });
		await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		expect(tierLabels()).toEqual([
			"Basic RM 360k",
			"Adequate RM 650k",
			"Enhanced RM 1.3m",
		]);
	});

	it("stays mounted when the savings change, even across the signal, so it doesn't draw in again", async () => {
		// 54 on RM1,700: the figure is typed here under 55 (from 55 it's changed on What you own).
		saved({ salary: 170000, age: 54 });
		await visit("/map");
		const user = await enter("Akaun Persaraan now", "150000");
		expect(signalText()).toBe(
			"Below EPF's Basic Savings at 60 in all three scenarios",
		);
		const chart = document.querySelector(CHART);
		const lines = document.querySelector(`${CHART} [data-lines]`);
		// Typed over, never emptied: an empty field rightly takes the chart away.
		await user.tripleClick(field("Akaun Persaraan now"));
		await user.keyboard("300000");
		await waitFor(() =>
			expect(signalText()).toBe(
				"Above EPF's Basic Savings at 60 in all three scenarios",
			),
		);
		expect(document.querySelector(CHART)).toBe(chart);
		expect(document.querySelector(`${CHART} [data-lines]`)).toBe(lines);
		expect(readout().figures[0]).toBe("Low dividend, 5.20% RM 397,000");
	});

	it.each([
		["with no saved Details", null],
		["before savings are entered", { age: 30 }],
		["at 60", { age: 60 }],
	])("isn't shown %s", async (_, details) => {
		if (details) saved(details);
		await visit("/map");
		expect(document.querySelector(CHART)).toBeNull();
		expect(
			screen.queryByRole("img", {
				name: /^Your EPF retirement savings from age/,
			}),
		).toBeNull();
	});
});

describe("Your map: the field and its states", () => {
	it("under 55: asks for Akaun Persaraan, with a prompt in place of the measure until it's entered", async () => {
		saved({ age: 54 });
		const { container } = await visit("/map");
		expect(
			screen.getByRole("heading", {
				level: 2,
				name: "Your EPF retirement savings",
			}),
		).toBeInTheDocument();
		const section = screen.getByRole("region", {
			name: "Your EPF retirement savings",
		});
		const box = within(section).getByRole("textbox", {
			name: "Akaun Persaraan now",
		});
		expect(box).toHaveAccessibleDescription(
			"Shown on the KWSP app's home screen and under Simpanan, or in i\u2060-\u2060Akaun.",
		);
		expect(box).toHaveValue("");
		expect(measure()).toBeNull();
		expect(
			screen.getByText(
				"Add your Akaun Persaraan above to see where your EPF retirement savings could be by 60.",
			),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "How this is worked out" }),
		).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("from 55 to 59: shows Akaun 55 and Akaun Emas together, changed on What you own's EPF form (#279, 2; #311)", async () => {
		saved({ age: 55 });
		const { container } = await visit("/map");
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		const section = screen.getByRole("region", {
			name: "Your EPF retirement savings",
		});
		expect(text(section)).toBe(
			"Your EPF retirement savings Akaun 55 and Akaun Emas now Not entered yet Edit on What you ownDividends forConventional savingsSyariah savings",
		);
		expect(
			within(section).getByRole("link", { name: "Edit on What you own" }),
		).toHaveAttribute("href", "/what-you-own#edit-epf");
		expect(
			screen.getByText(
				"Add your Akaun 55 and Akaun Emas on What you own to see where your EPF retirement savings could be by 60.",
			),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
		// Once What you own has them: their total, the day, and where the rest is.
		await ownEpf({ akaun55: 25_000_000, emas: 230_000 });
		const figure = within(
			screen.getByRole("region", { name: "Your EPF retirement savings" }),
		).getByText("RM 252,300.00");
		expect(
			within(figure.closest("dl") as HTMLElement)
				.getAllByRole("definition")
				.map((each) => norm(each.textContent ?? "")),
		).toEqual([
			"RM 252,300.00",
			"Entered 7 December 2026",
			"Also shown on What you own, with your other EPF accounts.",
		]);
		expect(measure()).not.toBeNull();
		// With the working open: happy-dom doesn't hide a closed panel's links.
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([59, 58])("at %i: still the 55 to 59 label", async (age) => {
		saved({ age });
		await visit("/map");
		expect(screen.getByText(FROM55)).toBeInTheDocument();
		expect(screen.queryAllByRole("textbox")).toEqual([]);
	});

	it.each([
		[
			60,
			"No projection from 60: EPF's tiers are measured at 60. From 60 you pay no EPF and your employer pays 4%.",
		],
		[
			74,
			"No projection from 60: EPF's tiers are measured at 60. From 60 you pay no EPF and your employer pays 4%.",
		],
		[
			75,
			"No projection from 60: EPF's tiers are measured at 60. From 75 no EPF is paid.",
		],
	])("at %i: no field, and the line saying why there's no projection", async (age, line) => {
		saved({ age });
		const { container } = await visit("/map");
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		const region = screen.getByRole("region", {
			name: "EPF retirement savings at 60",
		});
		expect(text(region)).toBe(`EPF retirement savings at 60 ${line}`);
		expect(within(region).queryByText(/About RM/)).toBeNull();
		expect(screen.queryByText(/Basic Savings at 60 in all/)).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("takes 0 as a balance and projects from it", async () => {
		saved({ salary: 170000, age: 50 });
		await visit("/map");
		await enter("Akaun Persaraan now", "0");
		expect(
			within(measure() as HTMLElement).getByText(
				"About RM 50,000 to RM 54,000",
			),
		).toBeInTheDocument();
	});

	it("updates live, 300 ms after typing pauses, with no button", async () => {
		saved();
		await visit("/map");
		const user = await enter("Akaun Persaraan now", "45000");
		const range = () => figureText();
		expect(range()).toBe("About RM 691,000 to RM 952,000");
		expect(screen.queryByRole("button", { name: /calculate|see/i })).toBeNull();
		await user.clear(field("Akaun Persaraan now"));
		await user.type(field("Akaun Persaraan now"), "0");
		// Not before the pause: the figure still follows RM45,000 straight after typing.
		expect(range()).toBe("About RM 691,000 to RM 952,000");
		await waitFor(() => expect(range()).toBe("About RM 570,000 to RM 755,000"));
	});

	it("goes back to the prompt when the field is emptied", async () => {
		saved();
		await visit("/map");
		const user = await enter("Akaun Persaraan now", "45000");
		await user.clear(field("Akaun Persaraan now"));
		await waitFor(() => expect(measure()).toBeNull());
		expect(
			screen.getByText(
				"Add your Akaun Persaraan above to see where your EPF retirement savings could be by 60.",
			),
		).toBeInTheDocument();
	});

	it("under 55: once entered, says the figure is also on What you own, and keeps it there as Akaun Persaraan beside the other two accounts (#311)", async () => {
		saved();
		const { container } = await visit("/map");
		const also = "Also shown on What you own, with your other EPF accounts.";
		expect(screen.queryByText(also)).toBeNull();
		await ownEpf(
			{ persaraan: 0, sejahtera: 900_000, fleksibel: 600_000 },
			{ enteredOn: "2026-11-20" },
		);
		// Persaraan at 0.00 is entered: the field shows it, and the line.
		expect(norm((field("Akaun Persaraan now") as HTMLInputElement).value)).toBe(
			"RM 0.00",
		);
		expect(screen.getByText(also)).toBeInTheDocument();
		const user = userEvent.setup();
		await user.clear(field("Akaun Persaraan now"));
		await user.type(field("Akaun Persaraan now"), "45000");
		expect(field("Akaun Persaraan now")).toHaveAccessibleDescription(
			expect.stringContaining(also),
		);
		await waitFor(() =>
			expect(
				JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null")
					.items[0],
			).toMatchObject({
				kind: "epf",
				epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
				asAt: "2026-12",
				enteredOn: "2026-12-07",
			}),
		);
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("under 55: follows What you own in another tab, the figure and its emptying (#311)", async () => {
		saved();
		await visit("/map");
		await ownEpf({ persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 });
		expect(norm((field("Akaun Persaraan now") as HTMLInputElement).value)).toBe(
			"RM 45,000.00",
		);
		await waitFor(() => expect(measure()).not.toBeNull());
		await ownEpf({ persaraan: 5_000_000, sejahtera: 0, fleksibel: 0 });
		expect(norm((field("Akaun Persaraan now") as HTMLInputElement).value)).toBe(
			"RM 50,000.00",
		);
		// Cleared everywhere (the whole record gone): back to the prompt.
		localStorage.removeItem(whatYouOwnStorageKey);
		await act(async () => {
			window.dispatchEvent(
				new StorageEvent("storage", { key: whatYouOwnStorageKey }),
			);
		});
		expect(field("Akaun Persaraan now")).toHaveValue("");
		await waitFor(() => expect(measure()).toBeNull());
	});

	it("Clear saved details in another tab: the page shows it has no details, and nothing comes back (QA311-2)", async () => {
		saved();
		await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		await waitFor(() =>
			expect(localStorage.getItem(whatYouOwnStorageKey)).not.toBeNull(),
		);
		// Clear removes each record in turn, What you own's before Salary's: this tab hears each.
		const removed = async (key: string) => {
			localStorage.removeItem(key);
			await act(async () => {
				window.dispatchEvent(
					new StorageEvent("storage", { key, newValue: null }),
				);
			});
		};
		await removed(whatYouOwnStorageKey);
		// In between, Salary's copy of the figure is still there: it isn't carried back.
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBeNull();
		await removed(salaryStorageKey);
		expect(
			screen.getByRole("heading", { name: "Your map starts from your salary" }),
		).toBeInTheDocument();
		expect(localStorage.getItem(whatYouOwnStorageKey)).toBeNull();
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
	});

	it("takes RM5,000,000.00 and says what to enter above it, keeping the last projection", async () => {
		saved();
		await visit("/map");
		const user = await enter("Akaun Persaraan now", "5000000");
		const box = field("Akaun Persaraan now");
		expect(box).not.toHaveAttribute("aria-invalid");
		const before = figureText();
		// One sen over the limit.
		await user.type(box, ".01");
		await user.tab();
		expect(box).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("Enter an amount up to RM5,000,000"),
		).toBeInTheDocument();
		// Far over it: a figure that would change the range, if it were projected.
		await user.clear(box);
		await user.type(box, "9000000");
		await user.tab();
		expect(
			screen.getByText("Enter an amount up to RM5,000,000"),
		).toBeInTheDocument();
		await act(() => new Promise((r) => setTimeout(r, 400)));
		expect(figureText()).toBe(before);
	});

	it("keeps a minus sign as typed and says what to enter, not the limit, keeping the last projection (#436)", async () => {
		saved();
		await visit("/map");
		const user = await enter("Akaun Persaraan now", "5000");
		const box = field("Akaun Persaraan now");
		const before = figureText();
		await user.clear(box);
		await user.type(box, "-500");
		expect(box).toHaveValue("-500");
		await user.tab();
		expect(box).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("Enter an amount of RM0 or more"),
		).toBeInTheDocument();
		expect(screen.queryByText("Enter an amount up to RM5,000,000")).toBeNull();
		await act(() => new Promise((r) => setTimeout(r, 400)));
		expect(figureText()).toBe(before);
	});

	it("shows the over-limit error after a 1 s pause without leaving the field", async () => {
		saved();
		await visit("/map");
		const user = userEvent.setup();
		await user.type(field("Akaun Persaraan now"), "6000000");
		expect(screen.queryByText("Enter an amount up to RM5,000,000")).toBeNull();
		await waitFor(
			() =>
				expect(
					screen.getByText("Enter an amount up to RM5,000,000"),
				).toBeInTheDocument(),
			{ timeout: 1500 },
		);
		expect(field("Akaun Persaraan now")).toHaveFocus();
	});

	it("shows the over-limit error at once on Enter, without leaving the field", async () => {
		saved();
		await visit("/map");
		const user = userEvent.setup();
		await user.type(field("Akaun Persaraan now"), "6000000");
		expect(screen.queryByText("Enter an amount up to RM5,000,000")).toBeNull();
		await user.keyboard("{Enter}");
		expect(
			screen.getByText("Enter an amount up to RM5,000,000"),
		).toBeInTheDocument();
		expect(field("Akaun Persaraan now")).toHaveFocus();
	});
});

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

describe("Remembered on this device (#89)", () => {
	it("restores the figure on return, with the date it was entered", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		const { container } = await visit("/map");
		const box = field("Akaun Persaraan now");
		expect(norm((box as HTMLInputElement).value)).toBe("RM 45,000.00");
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
		const section = screen.getByRole("region", {
			name: "Your EPF retirement savings",
		});
		expect(
			within(section).getByText("Entered 1 December 2026"),
		).toBeInTheDocument();
		expect(screen.queryByText(/may show a newer amount/)).toBeNull();
		// With the working open: happy-dom doesn't hide a closed panel's links.
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("Remembered on this device (#89): saving", () => {
	it("saves the settled figure in the same record, with its age band and today's date, keeping the Details as they were", async () => {
		saved();
		const before = stored();
		const { unmount } = await visit("/map");
		await enter("Akaun Persaraan now", "45000.50");
		await waitFor(() =>
			expect(stored()?.savingsNow).toEqual({
				amount: 4500050,
				band: "under-55",
				enteredOn: "2026-12-07",
			}),
		);
		// The figure is What you own's (#311), written through to Salary's record as the copy older
		// builds read (CR311-2), the Details as they were.
		expect(
			JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null"),
		).toEqual({
			...before,
			savingsType: "conventional",
			savingsNow: {
				amount: 4500050,
				band: "under-55",
				enteredOn: "2026-12-07",
			},
		});
		expect(
			screen.getByText("Entered 7 December 2026", { selector: "p" }),
		).toBeInTheDocument();
		unmount();
		await visit("/map");
		expect(norm(field("Akaun Persaraan now").getAttribute("value") ?? "")).toBe(
			"RM 45,000.50",
		);
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
	});

	it("from 55 writes nothing itself: What you own's two accounts stay as that page saved them (#311)", async () => {
		saved({ age: 57 });
		await visit("/map");
		await enter(FROM55, "300000");
		await act(() => new Promise((r) => setTimeout(r, 700)));
		expect(stored()?.savingsNow).toEqual({
			amount: 30000000,
			band: "55-to-59",
			enteredOn: "2026-12-07",
		});
		expect(
			JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null").items,
		).toEqual([
			{
				id: 1,
				kind: "epf",
				name: "",
				asAt: "2026-12",
				epf: { akaun55: 30000000, emas: 0 },
				enteredOn: "2026-12-07",
				salaryCopy: {
					amount: 30000000,
					band: "55-to-59",
					enteredOn: "2026-12-07",
				},
			},
		]);
	});

	it("saves nothing for an over-limit figure: the last allowed one stays, with its own date and band", async () => {
		// Dated in the past and under the other band, so a re-dated or re-banded copy would show.
		const before = {
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-05-01",
		};
		saved({ age: 54, savingsNow: before });
		await visit("/map");
		const user = userEvent.setup();
		const box = field("Akaun Persaraan now");
		await user.clear(box);
		await user.type(box, "6000000");
		await user.tab();
		expect(
			screen.getByText("Enter an amount up to RM5,000,000"),
		).toBeInTheDocument();
		await act(() => new Promise((r) => setTimeout(r, 700)));
		expect(stored()?.savingsNow).toEqual(before);
		// The page still says what's kept: its date and the statement note.
		expect(
			screen.getByText(
				"Entered 1 May 2026. Your EPF statement may show a newer amount.",
			),
		).toBeInTheDocument();
	});

	it("saves nothing until a value has held for the pause: one keystroke keeps the old figure's date (CR89-1 P1)", async () => {
		const before = {
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-05-01",
		};
		saved({ savingsNow: before });
		await visit("/map");
		const user = userEvent.setup();
		await user.type(field("Akaun Persaraan now"), "{Backspace}");
		// Straight after the keystroke, before the pause: nothing new is saved or shown.
		expect(stored()?.savingsNow).toEqual(before);
		expect(
			screen.getByText(
				"Entered 1 May 2026. Your EPF statement may show a newer amount.",
			),
		).toBeInTheDocument();
		await act(() => new Promise((r) => setTimeout(r, 100)));
		expect(stored()?.savingsNow).toEqual(before);
		// Once the value has held for the pause, it's saved with today's date.
		await waitFor(() =>
			expect(stored()?.savingsNow).toMatchObject({ enteredOn: "2026-12-07" }),
		);
		expect(
			screen.getByText("Entered 7 December 2026", { selector: "p" }),
		).toBeInTheDocument();
	});

	it("a value typed and taken back before the pause isn't saved until it has held for the pause", async () => {
		const before = {
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-05-01",
		};
		saved({ savingsNow: before });
		await visit("/map");
		const user = userEvent.setup();
		const box = field("Akaun Persaraan now");
		await user.clear(box);
		await user.type(box, "45000");
		// The same amount as before, but only just typed: it hasn't held for the pause yet.
		expect(stored()?.savingsNow).toEqual(before);
		expect(screen.getByText(/^Entered 1 May 2026/)).toBeInTheDocument();
	});

	it("retyping the same amount and letting it settle confirms it: today's date (decision 2, QA89-5 N29)", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-10-01",
			},
		});
		await visit("/map");
		const user = userEvent.setup();
		const box = field("Akaun Persaraan now");
		await user.clear(box);
		await user.type(box, "45000");
		await waitFor(() =>
			expect(stored()?.savingsNow).toEqual({
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-07",
			}),
		);
		expect(
			screen.getByText("Entered 7 December 2026", { selector: "p" }),
		).toBeInTheDocument();
	});

	it("emptying a stale figure and typing an over-limit one keeps the old figure, its date and the note (CR89-1 P3)", async () => {
		const before = {
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-05-01",
		};
		saved({ savingsNow: before });
		await visit("/map");
		const user = userEvent.setup();
		const box = field("Akaun Persaraan now");
		await user.clear(box);
		await user.type(box, "6000000");
		await act(() => new Promise((r) => setTimeout(r, 500)));
		expect(stored()?.savingsNow).toEqual(before);
		expect(
			screen.getByText(
				"Entered 1 May 2026. Your EPF statement may show a newer amount.",
			),
		).toBeInTheDocument();
	});

	it("QA89-1: from 55 there's no field, so nothing re-dates the figure, which What you own keeps under 55 until it's updated there (#311)", async () => {
		const before = {
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-01-02",
		};
		saved({ age: 56, savingsNow: before });
		await visit("/map");
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		await act(() => new Promise((r) => setTimeout(r, 700)));
		expect(stored()?.savingsNow).toEqual(before);
	});

	it("saves nothing for an over-limit first figure", async () => {
		saved();
		await visit("/map");
		const user = userEvent.setup();
		await user.type(field("Akaun Persaraan now"), "6000000");
		await user.tab();
		await act(() => new Promise((r) => setTimeout(r, 400)));
		expect(stored()?.savingsNow ?? null).toBeNull();
		expect(screen.queryByText(/^Entered/)).toBeNull();
	});

	it("takes the figure out when the field is emptied", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		await visit("/map");
		const user = userEvent.setup();
		await user.clear(field("Akaun Persaraan now"));
		await waitFor(() => expect(stored()?.savingsNow).toBeNull());
		expect(screen.queryByText(/^Entered/)).toBeNull();
		expect(stored()).toMatchObject({ salary: 500000, age: 30 });
	});

	it("keeps the figure when the Salary screen saves the Details again", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		await visit("/salary");
		const user = userEvent.setup();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		const salary = screen.getByRole("textbox", { name: "Monthly salary" });
		await user.clear(salary);
		await user.type(salary, "6000");
		await waitFor(() => expect(stored()?.salary).toBe(600000));
		expect(stored()?.savingsNow).toEqual({
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-12-01",
		});
	});
});

describe("Remembered on this device (#89): two tabs", () => {
	it("a Salary screen opened before the figure was saved keeps it when it saves (QA89-2)", async () => {
		saved();
		await visit("/salary");
		// Your map in another tab saves a figure while this Salary screen is open.
		const figure = {
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-12-07",
		};
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({ ...stored(), savingsNow: figure }),
		);
		const user = userEvent.setup();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		const age = screen.getByRole("textbox", { name: "Age" });
		await user.clear(age);
		await user.type(age, "31");
		await waitFor(() => expect(stored()?.age).toBe(31));
		expect(stored()?.savingsNow).toEqual(figure);
	});
});

describe("Remembered on this device (#89): its age", () => {
	const entered = (enteredOn: string, band = "under-55") =>
		saved({ savingsNow: { amount: 4500000, band, enteredOn } });
	const dated = () =>
		text(
			within(
				screen.getByRole("region", { name: "Your EPF retirement savings" }),
			).getByText(/^Entered/),
		);

	it("on the 6-month anniversary, the dated line alone", async () => {
		entered("2026-06-07");
		await visit("/map");
		expect(dated()).toBe("Entered 7 June 2026");
	});

	it("from the day after, the note that the statement may show a newer amount", async () => {
		entered("2026-06-06");
		const { container } = await visit("/map");
		expect(dated()).toBe(
			"Entered 6 June 2026. Your EPF statement may show a newer amount.",
		);
		// It's a note, not an error: the figure is still projected.
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the note goes once the figure is entered again", async () => {
		entered("2026-01-15");
		await visit("/map");
		expect(dated()).toMatch(/newer amount/);
		const user = userEvent.setup();
		const box = field("Akaun Persaraan now");
		await user.clear(box);
		await user.type(box, "47000");
		await waitFor(() => expect(dated()).toBe("Entered 7 December 2026"));
		await waitFor(() =>
			expect(stored()?.savingsNow).toEqual({
				amount: 4700000,
				band: "under-55",
				enteredOn: "2026-12-07",
			}),
		);
	});

	it("entered before 55 and now 55: the label switches, the figure stays, and the note says why", async () => {
		saved({
			age: 55,
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-10-01",
			},
		});
		const { container } = await visit("/map");
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		const section = screen.getByRole("region", {
			name: "Your EPF retirement savings",
		});
		// At 55 KWSP moved the three accounts into Akaun 55: shown as their total, with the note
		// (#279, 12), until they're updated on What you own.
		const figure = within(section).getByText("RM 45,000.00");
		expect(
			within(section).getByText(
				"At 55 KWSP moved your three accounts into Akaun 55. Update these from i\u2060-\u2060Akaun.",
			),
		).toBeInTheDocument();
		expect(dated()).toBe("Entered 1 October 2026");
		// Shown, not a field: a term, then the figure, the date, the note and where the rest is, as
		// its descriptions, read together (QA89-4, CR311-9).
		const shown = figure.closest("dl") as HTMLElement;
		expect(within(shown).getByRole("term")).toHaveTextContent(
			"Akaun 55 and Akaun Emas now",
		);
		expect(
			within(shown)
				.getAllByRole("definition")
				.map((each) => norm(each.textContent ?? "")),
		).toEqual([
			"RM 45,000.00",
			"Entered 1 October 2026",
			"At 55 KWSP moved your three accounts into Akaun 55. Update these from i\u2060-\u2060Akaun.",
			"Also shown on What you own, with your other EPF accounts.",
		]);
		expect(measure()).not.toBeNull();
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the note stays until What you own saves the accounts from 55 (#311)", async () => {
		saved({
			age: 56,
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-10-01",
			},
		});
		const { unmount } = await visit("/map");
		unmount();
		await visit("/map");
		const note = () =>
			screen.queryByText(
				"At 55 KWSP moved your three accounts into Akaun 55. Update these from i\u2060-\u2060Akaun.",
			);
		expect(note()).not.toBeNull();
		// Kept as typed under 55 until then: nothing is moved in storage by reading it.
		expect(stored()?.savingsNow).toEqual({
			amount: 4500000,
			band: "under-55",
			enteredOn: "2026-10-01",
		});
		await ownEpf({ akaun55: 4_000_000, emas: 600_000 });
		await waitFor(() => expect(note()).toBeNull());
		// The figure shown from 55 (the net worth card, #319, shows the same amount too).
		expect(document.querySelector('[data-figure="epf-now"]')?.textContent).toBe(
			"RM\u00a046,000.00",
		);
	});

	it.each([
		["at 54, entered before 55", 54, "under-55"],
		["at 55, entered from 55", 55, "55-to-59"],
		// The age lowered on Salary after saving from 55: #61 has words for crossing 55 only.
		["at 54, entered from 55", 54, "55-to-59"],
	])("no note %s", async (_, age, band) => {
		saved({
			age,
			savingsNow: { amount: 4500000, band, enteredOn: "2026-10-01" },
		});
		await visit("/map");
		expect(screen.queryByText(/This was your Akaun Persaraan/)).toBeNull();
	});
});

describe("Remembered on this device (#89): what's read back", () => {
	it("loads a record saved before #89, with no figure, as it was", async () => {
		saved();
		await visit("/map");
		expect(field("Akaun Persaraan now")).toHaveValue("");
		expect(screen.queryByText(/^Entered/)).toBeNull();
		expect(
			screen.getByText(
				"Add your Akaun Persaraan above to see where your EPF retirement savings could be by 60.",
			),
		).toBeInTheDocument();
	});

	it.each([
		["an amount over the limit", { amount: 500000001 }],
		["a negative amount", { amount: -1 }],
		["an amount in ringgit, not whole sen", { amount: 45000.5 }],
		["a text amount", { amount: "4500000" }],
		["an unknown band", { band: "60-or-over" }],
		["no band", { band: undefined }],
		["a date that isn't real", { enteredOn: "2026-02-30" }],
		["a date after today", { enteredOn: "2026-12-08" }],
		["no date", { enteredOn: undefined }],
	])("drops %s, keeping the Details", async (_, bad) => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-10-01",
				...bad,
			},
		});
		await visit("/map");
		expect(field("Akaun Persaraan now")).toHaveValue("");
		expect(screen.queryByText(/^Entered/)).toBeNull();
	});

	it.each([
		["a number", 4500000],
		["a list", [4500000, "under-55", "2026-10-01"]],
		["text", "RM45,000"],
	])("drops a figure saved as %s", async (_, savingsNow) => {
		saved({ savingsNow });
		await visit("/map");
		expect(field("Akaun Persaraan now")).toHaveValue("");
	});
});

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
	it("shows Salary's privacy note and Clear under the working", async () => {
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
		// Last in the page, after "How this is worked out" (#85 "The page").
		const working = screen.getByRole("button", {
			name: "How this is worked out",
		});
		expect(
			working.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING,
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
			screen.getByRole("heading", { name: "Your map starts from your salary" }),
		).toBeInTheDocument();
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(measure()).toBeNull();
		expect(clearButton()).toBeNull();
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
		// Nothing settles afterwards to write it back.
		await new Promise((r) => setTimeout(r, 400));
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
	});

	it("Clear on Your map takes a figure typed just before it too: nothing settles after", async () => {
		saved();
		await visit("/map");
		const user = userEvent.setup();
		await user.type(field("Akaun Persaraan now"), "45000");
		await clearSaved(user);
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
		expect(
			await screen.findByRole("textbox", { name: "Akaun Persaraan now" }),
		).toHaveValue("");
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
		await enter("Akaun Persaraan now", "45000");
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
		await waitFor(() =>
			expect(screen.getByText("Entered 7 December 2026")).toBeInTheDocument(),
		);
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
		expect(norm(field("Akaun Persaraan now").getAttribute("value") ?? "")).toBe(
			"RM 45,000.00",
		);
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
	});

	it("blocked: Salary saving again after Your map keeps the figure and its choice in this tab (RE182-3)", async () => {
		blockStorage();
		const choice = (name: string) =>
			within(
				screen.getByRole("radiogroup", { name: "Dividends for" }),
			).getByRole("radio", { name });
		const { router } = await visit("/salary");
		const user = userEvent.setup();
		await user.type(
			screen.getByRole("textbox", { name: "Monthly salary" }),
			"5000",
		);
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await user.click(await screen.findByRole("link", { name: "See Your map" }));
		await screen.findByRole("heading", { level: 1, name: "Your map" });
		await enter("Akaun Persaraan now", "45000");
		await user.click(choice("Syariah savings"));
		await user.click(screen.getByRole("link", { name: "Back to your salary" }));
		await screen.findByRole("heading", { level: 1, name: "Salary breakdown" });
		const edit = screen.queryAllByRole("button", { name: "Edit details" });
		if (edit[0]) await user.click(edit[0]);
		const age = screen.getByRole("textbox", { name: "Age" });
		await user.clear(age);
		await user.type(age, "31");
		// Salary saves once the age has settled.
		await act(() => new Promise((r) => setTimeout(r, 1500)));
		await user.click(screen.getByRole("link", { name: "See Your map" }));
		await screen.findByRole("heading", { level: 1, name: "Your map" });
		expect(routeId(router)).toBe("/map");
		expect(norm(field("Akaun Persaraan now").getAttribute("value") ?? "")).toBe(
			"RM 45,000.00",
		);
		expect(choice("Syariah savings")).toBeChecked();
	});

	it("blocked with nothing entered: the empty state, the blocked note, no Clear", async () => {
		blockStorage();
		const { container } = await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Your map starts from your salary" }),
		).toBeInTheDocument();
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		expect(clearButton()).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("full: the figure still works and holds in this tab, with no error", async () => {
		saved();
		const real = localStorage;
		const record = real.getItem(salaryStorageKey);
		// Full: reading and the small probe work, but saving the record is refused.
		// The figure is What you own's (#311): that record is the one refused.
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === whatYouOwnStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
			clear: () => real.clear(),
		});
		const { unmount } = await visit("/map");
		expect(screen.getByText(SAVED_NOTE)).toBeInTheDocument();
		await enter("Akaun Persaraan now", "45000");
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
		await act(() => new Promise((r) => setTimeout(r, 400)));
		// Salary's record keeps the copy for older builds (CR311-2), What you own's refused.
		expect(JSON.parse(real.getItem(salaryStorageKey) ?? "null")).toEqual({
			...JSON.parse(record ?? "null"),
			savingsType: "conventional",
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-07",
			},
		});
		expect(real.getItem(whatYouOwnStorageKey)).toBeNull();
		// The save was refused: the note says so, not "kept in this browser" (CR218-2).
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		unmount();
		await visit("/map");
		expect(norm(field("Akaun Persaraan now").getAttribute("value") ?? "")).toBe(
			"RM 45,000.00",
		);
		// Read again, it's this tab's copy, and still said so; Clear stays for what's kept (QA89-3).
		expect(screen.getByText(BLOCKED_NOTE)).toBeInTheDocument();
		expect(clearButton()).not.toBeNull();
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
		await enter("Akaun Persaraan now", "45000");
		await act(() => new Promise((r) => setTimeout(r, 400)));
		await clearSaved(userEvent.setup());
		unmount();
		await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Your map starts from your salary" }),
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
		expect(field("Akaun Persaraan now")).toBeInTheDocument();
	});

	it("not JSON: the empty state, the note and no crash", async () => {
		localStorage.setItem(salaryStorageKey, "{not json");
		await visit("/map");
		expect(
			screen.getByRole("heading", { name: "Your map starts from your salary" }),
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

	it("the breakdown's last card, before the sources, says what goes into EPF and links to Your map", async () => {
		saved();
		await visit("/salary");
		const breakdown = screen.getByRole("region", { name: "Your breakdown" });
		const heading = within(breakdown).getByRole("heading", {
			level: 2,
			name: "What this adds up to by 60",
		});
		const card = heading.parentElement as HTMLElement;
		expect(text(card)).toBe(
			"What this adds up to by 60 RM 1,200.00 a month goes into EPF. Your map shows where your EPF retirement savings could be by 60, next to EPF's Basic Savings. See Your map",
		);
		expect(
			within(card).getByRole("link", { name: "See Your map" }),
		).toHaveAttribute("href", "/map");
		// The last card: the sources follow it, and nothing else does.
		const headings = within(breakdown)
			.getAllByRole("heading", { level: 2 })
			.map((h) => h.textContent);
		expect(headings.slice(-2)).toEqual([
			"What this adds up to by 60",
			"Sources",
		]);
	});

	it.each([
		[59, true],
		[60, false],
		[75, false],
	])("at %i, the card shows: %s (Your map projects only before 60)", async (age, shows) => {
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
	});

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
				"Your map: EPF retirement savings at 60 · Petawang",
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
describe("Dividends for: conventional or Syariah savings (#90)", () => {
	const option = () =>
		screen.getByRole("radiogroup", { name: "Dividends for" });
	const choice = (name: string) =>
		within(option()).getByRole("radio", { name });
	/** The working's list and source notes, as they read. */
	const working = () => {
		const button = screen.getByRole("button", {
			name: "How this is worked out",
		});
		const panel = document.getElementById(
			button.getAttribute("aria-controls") as string,
		) as HTMLElement;
		return {
			items: within(panel)
				.getAllByRole("listitem")
				.map((li) => norm(li.textContent ?? "")),
			notes: [...panel.querySelectorAll("p")].map((p) =>
				norm(p.textContent ?? ""),
			),
		};
	};
	const CONVENTIONAL_DIVIDENDS =
		"Dividends of 5.20%, 5.90% and 6.90%: the lowest, median and highest EPF declared for conventional savings from 2016 to 2025. Past dividends don't promise future ones.";
	const SYARIAH_DIVIDENDS =
		"Dividends of 4.75%, 5.65% and 6.40%: the lowest, median and highest EPF declared for Syariah savings from 2017 to 2025. Past dividends don't promise future ones.";
	const CONVENTIONAL_NOTE =
		"Source: EPF, Dividend rates, 2016 to 2025 (opens in a new tab). Checked 7 December 2026.";
	const SYARIAH_NOTE =
		"Source: EPF, Dividend rates for Syariah savings, 2017 to 2025 (opens in a new tab). Checked 7 December 2026.";
	// The CPI's own years under either option, not the dividend record's (#85; QA90-1).
	const PRICES =
		"Prices rise 1.8% a year, the average of DOSM's consumer price index from 2016 to 2025. Today's ringgit takes that rise out.";
	const OTHER_NOTES = [
		"Source: EPF, Retirement Income Adequacy, 2026 (opens in a new tab). Checked 5 November 2026.",
		"Source: DOSM, Consumer Price Index, 2016 to 2025 (opens in a new tab). Checked 7 December 2026.",
	];

	it("sits in the field card under the field, conventional by default", async () => {
		saved();
		const { container } = await visit("/map");
		const section = screen.getByRole("region", {
			name: "Your EPF retirement savings",
		});
		const group = within(section).getByRole("radiogroup", {
			name: "Dividends for",
		});
		expect(
			within(group)
				.getAllByRole("radio")
				.map((r) => [
					r.closest("label")?.textContent,
					(r as HTMLInputElement).checked,
				]),
		).toEqual([
			["Conventional savings", true],
			["Syariah savings", false],
		]);
		expect(
			field("Akaun Persaraan now").compareDocumentPosition(group) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		[
			"above in all three, both ways: 30 on RM5,000 with RM45,000",
			{ salary: 500000, age: 30 },
			"45000",
			[
				"About RM 691,000 to RM 952,000",
				"Above EPF's Basic Savings at 60 in all three scenarios",
				"text-signal-clear",
			],
			[
				"About RM 637,000 to RM 865,000",
				"Above EPF's Basic Savings at 60 in all three scenarios",
				"text-signal-clear",
			],
		],
		[
			"above, then depending on dividends: 25 on RM2,000 with nothing yet",
			{ salary: 200000, age: 25 },
			"0",
			[
				"About RM 291,000 to RM 408,000",
				"Above EPF's Basic Savings at 60 in all three scenarios",
				"text-signal-clear",
			],
			[
				"About RM 267,000 to RM 369,000",
				"Above or below EPF's Basic Savings at 60, depending on dividends",
				null,
			],
		],
		[
			"depending on dividends, then below: 40 on RM3,000 with RM20,000",
			{ salary: 300000, age: 40 },
			"20000",
			[
				"About RM 233,000 to RM 284,000",
				"Above or below EPF's Basic Savings at 60, depending on dividends",
				null,
			],
			[
				"About RM 221,000 to RM 268,000",
				"Below EPF's Basic Savings at 60 in all three scenarios",
				"text-signal-concern",
			],
		],
	])("switching both ways: %s", async (_, details, typed, conventional, syariah) => {
		saved(details);
		const { container } = await visit("/map");
		const user = await enter("Akaun Persaraan now", typed);
		await openWorking();
		const expectShown = ([range, signal, tone]: (string | null)[]) => {
			expect(figureText()).toBe(range);
			expect(signalText()).toBe(signal);
			for (const cls of ["text-signal-clear", "text-signal-concern"])
				expect(container.querySelector(`.${cls}`) !== null, cls).toBe(
					cls === tone,
				);
		};
		const expectWorking = (dividends: string, note: string) => {
			const { items, notes } = working();
			expect(items[3]).toBe(dividends);
			expect(items[5]).toBe(PRICES);
			expect(items).toHaveLength(6);
			expect(notes).toEqual([note, ...OTHER_NOTES]);
		};
		expectShown(conventional);
		expectWorking(CONVENTIONAL_DIVIDENDS, CONVENTIONAL_NOTE);

		await user.click(choice("Syariah savings"));
		expect(choice("Syariah savings")).toBeChecked();
		expectShown(syariah);
		expectWorking(SYARIAH_DIVIDENDS, SYARIAH_NOTE);
		expect(await axe(container)).toHaveNoViolations();

		await user.click(choice("Conventional savings"));
		expect(choice("Conventional savings")).toBeChecked();
		expectShown(conventional);
		expectWorking(CONVENTIONAL_DIVIDENDS, CONVENTIONAL_NOTE);
	});

	it("is remembered with the Details: the record gains the choice, and a return shows the Syariah scenarios", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		const before = stored();
		const { unmount } = await visit("/map");
		await userEvent.setup().click(choice("Syariah savings"));
		await waitFor(() => expect(stored()?.savingsType).toBe("syariah"));
		// Everything else as it was, the date the Details were saved included.
		expect({ ...stored(), savingsType: undefined }).toEqual({
			...before,
			savingsType: undefined,
		});
		unmount();
		await visit("/map");
		expect(choice("Syariah savings")).toBeChecked();
		expect(figureText()).toBe("About RM 637,000 to RM 865,000");
		await openWorking();
		expect(working().items[3]).toBe(SYARIAH_DIVIDENDS);
		expect(working().notes[0]).toBe(SYARIAH_NOTE);
	});

	it("is remembered when chosen before any savings are entered, and stays once the figure is saved", async () => {
		saved();
		const first = await visit("/map");
		await userEvent.setup().click(choice("Syariah savings"));
		await waitFor(() => expect(stored()?.savingsType).toBe("syariah"));
		first.unmount();
		const second = await visit("/map");
		expect(choice("Syariah savings")).toBeChecked();
		await enter("Akaun Persaraan now", "45000");
		expect(figureText()).toBe("About RM 637,000 to RM 865,000");
		// Saving the figure keeps the choice (QA90-2).
		await waitFor(() =>
			expect(stored()?.savingsNow).toMatchObject({ amount: 4500000 }),
		);
		expect(stored()?.savingsType).toBe("syariah");
		second.unmount();
		await visit("/map");
		expect(choice("Syariah savings")).toBeChecked();
		expect(figureText()).toBe("About RM 637,000 to RM 865,000");
	});

	it.each([
		["a record saved before #90, with no choice", {}],
		["a choice that isn't one of the two", { savingsType: "islamic" }],
		["a choice that isn't text", { savingsType: true }],
		// Only the exact word counts (QA90-3).
		["a choice in another case", { savingsType: "Syariah" }],
		["a choice with a space before it", { savingsType: " syariah" }],
		["a choice with a space after it", { savingsType: "syariah " }],
	])("loads %s as conventional", async (_, more) => {
		saved({
			...more,
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		await visit("/map");
		expect(choice("Conventional savings")).toBeChecked();
		expect(choice("Syariah savings")).not.toBeChecked();
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
	});

	it("keeps the choice when the Salary screen saves the Details again", async () => {
		saved({ savingsType: "syariah" });
		await visit("/salary");
		const user = userEvent.setup();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		const salary = screen.getByRole("textbox", { name: "Monthly salary" });
		await user.clear(salary);
		await user.type(salary, "6000");
		await waitFor(() => expect(stored()?.salary).toBe(600000));
		expect(stored()?.savingsType).toBe("syariah");
	});

	it("keeps a choice made in another tab when this Salary screen saves (CR90-1)", async () => {
		saved();
		await visit("/salary");
		// Your map in another tab chooses Syariah while this Salary screen is open.
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({ ...stored(), savingsType: "syariah" }),
		);
		const user = userEvent.setup();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		const salary = screen.getByRole("textbox", { name: "Monthly salary" });
		await user.clear(salary);
		await user.type(salary, "6000");
		await waitFor(() => expect(stored()?.salary).toBe(600000));
		expect(stored()?.savingsType).toBe("syariah");
	});

	it("Clear on Your map clears the choice: Details entered again start from conventional", async () => {
		saved({ savingsType: "syariah" });
		const { unmount } = await visit("/map");
		await clearSaved(userEvent.setup());
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		unmount();
		await visit("/salary");
		const user = userEvent.setup();
		await user.type(
			screen.getByRole("textbox", { name: "Monthly salary" }),
			"5000",
		);
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await waitFor(() => expect(stored()).toMatchObject({ salary: 500000 }));
		expect(stored()?.savingsType).toBe("conventional");
		await user.click(await screen.findByRole("link", { name: "See Your map" }));
		await screen.findByRole("radiogroup", { name: "Dividends for" });
		expect(choice("Conventional savings")).toBeChecked();
	});

	it("Clear on the Salary screen clears the choice too", async () => {
		saved({ savingsType: "syariah" });
		await visit("/salary");
		const user = userEvent.setup();
		await clearSaved(user);
		await user.type(
			screen.getByRole("textbox", { name: "Monthly salary" }),
			"5000",
		);
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await waitFor(() => expect(stored()).toMatchObject({ salary: 500000 }));
		expect(stored()?.savingsType).toBe("conventional");
	});

	it("blocked storage: the choice holds in this tab between Your map and Salary", async () => {
		blockStorage();
		const { router } = await visit("/salary");
		const user = userEvent.setup();
		await user.type(
			screen.getByRole("textbox", { name: "Monthly salary" }),
			"5000",
		);
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		await user.click(await screen.findByRole("link", { name: "See Your map" }));
		await screen.findByRole("radiogroup", { name: "Dividends for" });
		await user.click(choice("Syariah savings"));
		await user.click(screen.getByRole("link", { name: "Back to your salary" }));
		await screen.findByRole("heading", { level: 1, name: "Salary breakdown" });
		await user.click(screen.getByRole("link", { name: "See Your map" }));
		await screen.findByRole("heading", { level: 1, name: "Your map" });
		expect(routeId(router)).toBe("/map");
		expect(choice("Syariah savings")).toBeChecked();
	});

	it("works by keyboard: Tab from the field reaches the chosen option, and the arrow keys choose", async () => {
		saved({
			savingsNow: {
				amount: 4500000,
				band: "under-55",
				enteredOn: "2026-12-01",
			},
		});
		await visit("/map");
		const user = userEvent.setup();
		field("Akaun Persaraan now").focus();
		await user.tab();
		expect(document.activeElement).toBe(choice("Conventional savings"));
		await user.keyboard("{ArrowRight}");
		expect(document.activeElement).toBe(choice("Syariah savings"));
		expect(choice("Syariah savings")).toBeChecked();
		expect(figureText()).toBe("About RM 637,000 to RM 865,000");
		await waitFor(() => expect(stored()?.savingsType).toBe("syariah"));
		await user.keyboard("{ArrowLeft}");
		expect(choice("Conventional savings")).toBeChecked();
		expect(figureText()).toBe("About RM 691,000 to RM 952,000");
		await waitFor(() => expect(stored()?.savingsType).toBe("conventional"));
		// One stop for the group: Tab leaves it for what follows.
		await user.tab();
		expect(document.activeElement?.closest('[role="radiogroup"]')).toBeNull();
	});

	it("isn't shown from 60, where there's no projection; an age under 60 on Salary brings back the saved choice", async () => {
		saved({ age: 62, savingsType: "syariah" });
		const { unmount } = await visit("/map");
		expect(screen.queryByRole("radiogroup")).toBeNull();
		unmount();
		await visit("/salary");
		const user = userEvent.setup();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		const age = screen.getByRole("textbox", { name: "Age" });
		await user.clear(age);
		await user.type(age, "45");
		await waitFor(() => expect(stored()?.age).toBe(45));
		await user.click(await screen.findByRole("link", { name: "See Your map" }));
		await screen.findByRole("radiogroup", { name: "Dividends for" });
		expect(choice("Syariah savings")).toBeChecked();
	});
});

describe("Your map: DSR and NDI from Commitments (#228, copy §12)", () => {
	const lines = (...each: Record<string, unknown>[]) =>
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({
				lines: each.map((line, i) => ({
					id: i + 1,
					name: "",
					enteredIn: "2026-12",
					...line,
				})),
			}),
		);
	const dsr = () =>
		screen.queryByRole("region", { name: "Debt service ratio (DSR)" });
	const ndi = () =>
		screen.queryByRole("region", { name: "Net disposable income (NDI)" });
	const NONE = "Add your loans and credit to see your DSR and NDI.";
	const follows = (a: Node, b: Node) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

	const SAVINGS = {
		savingsNow: {
			amount: 4_500_000,
			band: "under-55",
			enteredOn: "2026-12-01",
		},
	};

	it("shows Commitments' DSR and NDI cards after the working, with the way to Commitments", async () => {
		saved(SAVINGS);
		lines({ kind: "car", amount: 115_483 }, { kind: "rent", amount: 100_000 });
		const { container } = await visit("/map");
		const dsrCard = dsr() as HTMLElement;
		const ndiCard = ndi() as HTMLElement;
		// RM 5,000, age 30: take-home RM 4,268.20; loans RM 1,154.83 (the rent isn't counted).
		expect(
			dsrCard
				.querySelector('[data-figure="dsr"]')
				?.getAttribute("data-basis-points"),
		).toBe("2706");
		expect(text(dsrCard)).toMatch(
			/^Debt service ratio \(DSR\) 27\.06% 27\.06% of your take-home goes to loans and credit\. Below BNM's 60% high-DSR line /,
		);
		expect(
			within(dsrCard).getByRole("heading", {
				name: "Debt service ratio (DSR)",
				level: 2,
			}),
		).toBeInTheDocument();
		expect(
			ndiCard.querySelector('[data-figure="ndi"]')?.getAttribute("data-sen"),
		).toBe("311337");
		expect(text(ndiCard)).toMatch(
			/^Net disposable income \(NDI\) RM 3,113\.37 RM 3,113\.37 a month left after loans and credit\. Outside the group BNM's analysis flags /,
		);
		const link = screen.getByRole("link", { name: "See your commitments" });
		expect(link).toHaveAttribute("href", "/commitments");
		// After the measure and its working, before the privacy note; DSR, NDI, then the link.
		const working = screen.getByRole("button", {
			name: "How this is worked out",
		});
		expect(follows(measure() as HTMLElement, dsrCard)).toBe(true);
		expect(follows(working, dsrCard)).toBe(true);
		expect(follows(dsrCard, ndiCard)).toBe(true);
		expect(follows(ndiCard, link)).toBe(true);
		expect(follows(link, screen.getByText(SAVED_NOTE))).toBe(true);
		// No "Left after commitments" figure on Your map (spec #205). NDI's working still names it,
		// as on Commitments: the card is Commitments' own.
		expect(container.querySelector('[data-figure="left-after"]')).toBeNull();
		expect(document.body.textContent).not.toMatch(
			/Left after commitments a month/,
		);
		expect(screen.queryByText(NONE)).toBeNull();
		// With the working open: happy-dom doesn't hide a closed panel's links.
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("above BNM's 60%: the concern sides, as on Commitments", async () => {
		saved({ salary: 300_000 });
		lines({ kind: "house", amount: 180_000 });
		await visit("/map");
		expect(text(dsr())).toContain("Above BNM's 60% high-DSR line");
		expect(text(dsr())).toContain(
			"BNM's stress tests found borrowers with a DSR above 60% up to 5.5 times more likely to default in a severe downturn.",
		);
		expect(text(ndi())).toContain(
			"Under RM 1,000 with a DSR above 60%, the pair BNM's analysis flags",
		);
	});

	it("with no loans and credit counted, no cards, but a card saying how to see them", async () => {
		saved();
		for (const [each, link] of [
			[[], "Add your commitments"],
			// Payments only, and a loan whose last month was November, which isn't counted: there are
			// commitments to see (PM228-2).
			[[{ kind: "rent", amount: 100_000 }], "See your commitments"],
			[
				[{ kind: "car", amount: 115_483, monthsLeft: 2, enteredIn: "2026-10" }],
				"See your commitments",
			],
		] as const) {
			lines(...each);
			const { container, unmount } = await visit("/map");
			expect(dsr()).toBeNull();
			expect(ndi()).toBeNull();
			expect(container.querySelector("[data-figure='dsr']")).toBeNull();
			// An h2 like the cards it stands in for (CR228-3).
			const card = screen.getByRole("heading", {
				name: "Your commitments",
				level: 2,
			}).parentElement as HTMLElement;
			expect(card).toContainElement(screen.getByText(NONE));
			const links = within(card).getAllByRole("link");
			expect(links.map((a) => a.textContent)).toEqual([link]);
			expect(links[0]).toHaveAttribute("href", "/commitments");
			expect(
				screen.getAllByRole("link", { name: /your commitments$/ }),
			).toEqual(links);
			unmount();
		}
	});

	it("at 60 and over too: DSR and NDI don't depend on age", async () => {
		saved({ age: 62 });
		lines({ kind: "car", amount: 115_483 });
		await visit("/map");
		expect(text(measure())).toMatch(/60/);
		expect(
			screen.queryByRole("button", { name: "How this is worked out" }),
		).toBeNull();
		expect(dsr()).not.toBeNull();
		expect(ndi()).not.toBeNull();
	});

	it("nothing without a saved salary, and nothing once Clear saved details has cleared it", async () => {
		lines({ kind: "car", amount: 115_483 });
		const first = await visit("/map");
		expect(dsr()).toBeNull();
		expect(screen.queryByText(NONE)).toBeNull();
		first.unmount();

		saved();
		lines({ kind: "car", amount: 115_483 });
		await visit("/map");
		expect(dsr()).not.toBeNull();
		await clearSaved(userEvent.setup());
		await waitFor(() => expect(dsr()).toBeNull());
		expect(ndi()).toBeNull();
		expect(screen.queryByText(NONE)).toBeNull();
	});

	it("while a link's unsaved details show, from their take-home; the saved salary's after Discard (#229)", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 });
		await visit("/map#gross=8000&age=40&epf=45000");
		expect(measure()).not.toBeNull();
		// RM 8,000 at 40, single: take-home RM 6,519.53.
		expect(
			dsr()
				?.querySelector('[data-figure="dsr"]')
				?.getAttribute("data-basis-points"),
		).toBe("1771");
		expect(screen.queryByText(NONE)).toBeNull();
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Discard" }));
		await waitFor(() =>
			expect(
				dsr()
					?.querySelector('[data-figure="dsr"]')
					?.getAttribute("data-basis-points"),
			).toBe("2706"),
		);
	});

	it("after Save of a link's details: the cards, from the salary just saved (CR228-4)", async () => {
		lines({ kind: "car", amount: 115_483 });
		await visit("/map#gross=8000&age=40&epf=45000");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Save as my details" }));
		await screen.findByText("Saved as your details on this device");
		// RM 8,000, age 40, single: take-home RM 6,519.53, this year's rules.
		expect(
			dsr()
				?.querySelector('[data-figure="dsr"]')
				?.getAttribute("data-basis-points"),
		).toBe("1771");
		expect(
			ndi()?.querySelector('[data-figure="ndi"]')?.getAttribute("data-sen"),
		).toBe(String(651_953 - 115_483));
		expect(
			screen.getByRole("link", { name: "See your commitments" }),
		).toHaveAttribute("href", "/commitments");
	});
});

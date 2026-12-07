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
import { salaryStorageKey } from "#/salary/storage";
import { PAGES, type PageEntry } from "#/seo/pages";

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
	localStorage.clear();
});

/** One space for any run of white space, the no-break space after "RM" included. */
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3"))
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
		// No header navigation (spec #85 Out of Scope): the wordmark is the header's one link.
		expect(
			within(screen.getByRole("banner"))
				.queryAllByRole("link")
				.map((a) => a.getAttribute("href")),
		).toEqual(["/"]);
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
		expect(
			screen.getByText(
				"What you enter stays on this device. Petawang doesn't send it anywhere.",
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
async function enter(label: string, typed: string) {
	const user = userEvent.setup();
	await user.type(field(label), typed);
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
		// 59 on RM1,700: RM252,300 is below Basic Savings in all three scenarios, RM300,000 above.
		saved({ salary: 170000, age: 59 });
		await visit("/map");
		const user = await enter("Akaun 55 and Akaun Emas now", "252300");
		expect(signalText()).toBe(
			"Below EPF's Basic Savings at 60 in all three scenarios",
		);
		const chart = document.querySelector(CHART);
		const lines = document.querySelector(`${CHART} [data-lines]`);
		// Typed over, never emptied: an empty field rightly takes the chart away.
		await user.tripleClick(field("Akaun 55 and Akaun Emas now"));
		await user.keyboard("300000");
		await waitFor(() =>
			expect(signalText()).toBe(
				"Above EPF's Basic Savings at 60 in all three scenarios",
			),
		);
		expect(document.querySelector(CHART)).toBe(chart);
		expect(document.querySelector(`${CHART} [data-lines]`)).toBe(lines);
		expect(readout().figures[0]).toBe("Low dividend, 5.20% RM 315,000");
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
			"Shown in the KWSP app and i-Akaun.",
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

	it("from 55 to 59: asks for Akaun 55 and Akaun Emas together, and the label switches at 55", async () => {
		saved({ age: 55 });
		const { container } = await visit("/map");
		expect(
			screen.queryByRole("textbox", { name: "Akaun Persaraan now" }),
		).toBeNull();
		expect(field("Akaun 55 and Akaun Emas now")).toHaveAccessibleDescription(
			"Add the two together.",
		);
		expect(
			screen.getByText(
				"Add your Akaun 55 and Akaun Emas above to see where your EPF retirement savings could be by 60.",
			),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([59, 58])("at %i: still the 55 to 59 label", async (age) => {
		saved({ age });
		await visit("/map");
		expect(field("Akaun 55 and Akaun Emas now")).toBeInTheDocument();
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

	it("keeps the figure in this screen only: a reload starts empty (#89 remembers it)", async () => {
		saved();
		const { unmount } = await visit("/map");
		await enter("Akaun Persaraan now", "45000");
		unmount();
		await visit("/map");
		expect(field("Akaun Persaraan now")).toHaveValue("");
		expect(
			JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}"),
		).not.toHaveProperty("savings");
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

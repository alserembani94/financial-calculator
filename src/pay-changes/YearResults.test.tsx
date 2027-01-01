// Pay changes' results for the whole year: how the changes add up the month chart (#583), and
// "Check the details" (#584). The figures themselves are in year.test.ts and settle.test.ts.

import { act, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { text } from "#/design-system/test/text";
import {
	clearTax,
	loadTax,
	type PaidEntry,
	saveTax,
	taxStorageKey,
	withEntries,
	withYear,
} from "#/tax/storage";
import { clearPayChanges, type Entry } from "./storage";
import { button, choose, earlier, later, open, unpaid } from "./test/page";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clearPayChanges();
	clearTax();
});

const region = (name: string) => screen.queryByRole("region", { name });
const adds = () =>
	region("How your changes add up in 2026") as HTMLElement | null;
const chart = () => region("Your pay in 2026, month by month");
const sen = (figure: string) =>
	[...document.querySelectorAll(`[data-figure=${figure}]`)].map((el) =>
		Number(el.getAttribute("data-sen")),
	);

const raise = earlier(1, 500_000, 6);
const bonus: Entry = {
	type: "once",
	id: 9,
	kind: "bonus",
	amount: 1_000,
	month: 6,
};
/** The spec's worked example (#575): a raise, an allowance and a bonus. */
const example: Entry[] = [
	{ type: "once", id: 3, kind: "bonus", amount: 600_000, month: 12 },
	{
		type: "part",
		id: 2,
		from: 9,
		to: 12,
		item: {
			id: 1,
			kind: "allowance",
			amount: 30_000,
			epf: true,
			taxed: true,
		},
	},
	raise,
];

describe("how the changes add up (#583)", () => {
	it("starts from no change and lists each one in date order, summing to the year", async () => {
		await open(example);
		expect(sen("year-unchanged")).toEqual([5_121_840]);
		expect(sen("year-step")).toEqual([474_300, 93_600, 468_000]);
		expect(sen("year-take-home")).toEqual([6_157_740]);
		expect(text(adds() as HTMLElement)).toContain(
			"You take home RM 10,359.00 more this year",
		);
	});

	it("opens a change to show where its money goes", async () => {
		const user = await open(example);
		await user.click(
			within(adds() as HTMLElement).getByRole("button", {
				name: /^Raise, July/,
			}),
		);
		const said = text(adds() as HTMLElement);
		// Six months of RM1,000: EPF takes 11%.
		expect(said).toContain("RM 6,000.00 more pay for the year");
		expect(said).toContain("EPF +RM 660.00");
		expect(await axe(adds() as HTMLElement)).toHaveNoViolations();
	});

	it("says what goes into EPF, and how much more than with no change", async () => {
		await open([raise]);
		// 24% of RM5,000 and 23% of RM6,000, six months each; RM1,200 a month with no change.
		expect(text(adds() as HTMLElement)).toContain(
			"RM 15,480.00 goes into your EPF this year, RM 1,080.00 more than",
		);
	});

	it("isn't there with no changes", async () => {
		await open([]);
		expect(adds()).toBeNull();
	});

	it("compares a year left with no pay with the salary on Salary (#593)", async () => {
		await open([earlier(1, 0, 6), later(2, 0, 7)]);
		const said = text(adds() as HTMLElement);
		expect(sen("year-unchanged")).toEqual([6_055_440]);
		expect(sen("year-take-home")).toEqual([0]);
		expect(said).not.toContain("Your first pay");
	});

	it("doesn't call a year of RM0 the first pay, when RM0 on Salary has an allowance that starts later (#596)", async () => {
		await open(
			[{ type: "start", id: 1, item: 1, kind: "meal", from: 5 } as Entry],
			{
				salary: 0,
				otherPay: [
					{ id: 1, kind: "meal", amount: 50_000, epf: false, taxed: true },
				],
			},
		);
		expect(sen("year-unchanged")).toEqual([0]);
		expect(text(adds() as HTMLElement)).not.toContain("first pay");
	});

	it("compares a year that starts without pay with its first pay all year, and draws it (#593)", async () => {
		await open([unpaid(1, 1, 3)]);
		const said = text(adds() as HTMLElement);
		expect(said).toContain(
			"Your first pay of the year, April's, for 12 months",
		);
		expect(said).toContain("No pay, January to March -RM");
		expect(chart()).toBeVisible();
	});
});

describe("the month chart (#583)", () => {
	it("gives each month's figures as text, and take-home if nothing had changed", async () => {
		await open(example);
		const months = within(chart() as HTMLElement).getAllByRole("listitem");
		expect(months).toHaveLength(12);
		expect(text(months[0])).toBe(
			"January: take-home RM 4,268.20, EPF RM 550.00, SOCSO and EIS RM 71.80, PCB RM 110.00",
		);
		expect(text(chart() as HTMLElement)).toContain(
			"Take-home if nothing had changed: RM 4,268.20 a month",
		);
	});

	it("isn't there for one raise", async () => {
		await open([raise]);
		expect(chart()).toBeNull();
	});

	it("is there for one bonus", async () => {
		await open([example[0]]);
		expect(chart()).not.toBeNull();
	});
});

describe("Check the details (#584)", () => {
	const details = async (changes: Entry[], more = {}) => {
		const user = await open(changes, more);
		await user.click(button("Check the details"));
		return user;
	};

	it("is closed at first, and has no accessibility problems open", async () => {
		const user = await open([raise]);
		expect(button("Check the details")).toHaveAttribute(
			"aria-expanded",
			"false",
		);
		await user.click(button("Check the details"));
		expect(screen.getByText("Why your payslip can differ")).toBeVisible();
		expect(await axe(document.body)).toHaveNoViolations();
	});

	it("gives equal months one breakdown, with their months named", async () => {
		await details([raise]);
		const table = screen.getByRole("table", {
			name: "Each month's breakdown",
		});
		const months = within(table)
			.getAllByRole("rowheader")
			.map((cell) => text(cell));
		expect(months[0]).toBe("January to June");
		expect(months.at(-1)).toMatch(/December$/);
	});

	it("adds up the year to the month picked", async () => {
		const user = await details([raise]);
		expect(sen("to-date-pay")).toEqual([6_600_000]);
		await choose(user, "Up to the end of", "July");
		// RM5,000 for six months and RM6,000 for one, with 11% for EPF.
		expect(sen("to-date-pay")).toEqual([3_600_000]);
		expect(sen("to-date-epf")).toEqual([396_000]);
	});

	it("counts the reliefs saved on Tax relief for the year, and links there", async () => {
		await details([raise]);
		const [before] = sen("year-tax");
		expect(text(screen.getByRole("main"))).toContain(
			"You haven't added others",
		);
		act(() => {
			saveTax(
				withEntries(loadTax().record, 2026, [
					{ id: 1, relief: "lifestyle", amount: 100_000 } as PaidEntry,
				]),
			);
			window.dispatchEvent(new StorageEvent("storage", { key: taxStorageKey }));
		});
		// RM1,000 less taxed, at 11%.
		expect(sen("year-tax")).toEqual([before - 11_000]);
		expect(
			within(screen.getByRole("main")).getByRole("link", {
				name: "Tax relief",
			}),
		).toHaveAttribute("href", "/tax-relief");
	});

	/** Tax relief's record for 2026, before the page opens. */
	const onTaxRelief = (
		entry: object,
		answers: Parameters<typeof withYear>[2] = {},
	) =>
		saveTax(
			withYear(loadTax().record, 2026, {
				entries: [{ id: 1, ...entry } as PaidEntry],
				...answers,
			}),
		);
	const main = () => text(screen.getByRole("main"));

	it("counts a donation, and says something was added", async () => {
		onTaxRelief({
			relief: "donations",
			amount: 100_000,
			donation: "approvedBody",
		});
		await details([raise]);
		expect(main()).toContain("After the reliefs you've added for 2026");
	});

	it("says there's tax left to pay, when PCB under RM10 was never taken", async () => {
		onTaxRelief({ relief: "lifestyle", amount: 250_000 }, { tp1: "yes" });
		await details([bonus], { salary: 370_000 });
		expect(sen("refund")).toEqual([]);
		expect(sen("left-to-pay")[0]).toBeGreaterThan(0);
		expect(main()).toContain("Left to pay");
		expect(main()).toContain("With the reliefs on your Form TP1");
	});

	it("says zakat isn't counted here when the only zakat was paid once (#656)", async () => {
		onTaxRelief({ relief: "zakat", amount: 1_400, zakatKind: "fitrah" });
		await details([raise]);
		expect(main()).toContain("Your zakat isn't counted on this page");
	});

	it.each([
		["Salary takes it from pay", { zakat: true }, true],
		["there's none", {}, false],
	])(
		"says zakat isn't counted here only when there is some: %s",
		async (_, more, shows) => {
			await details([raise], more);
			expect(main().includes("Your zakat isn't counted on this page")).toBe(
				shows,
			);
		},
	);

	it.each([
		["do", [bonus], 370_000, true],
		["don't", [raise], 600_000, false],
	])(
		"explains equal pay with PCB a few sen apart only when months %s",
		async (_, changes, salary, shows) => {
			await details(changes, { salary });
			expect(main().includes("PCB a few sen apart")).toBe(shows);
		},
	);

	it("says LINDUNG 24 Jam started in June, unless Salary leaves it out", async () => {
		await details([raise]);
		expect(text(screen.getByRole("main"))).toContain("only started in June");
	});

	it("doesn't mention LINDUNG 24 Jam when Salary leaves it out", async () => {
		await details([raise], { skbbk: false });
		expect(text(screen.getByRole("main"))).not.toContain("LINDUNG");
	});
});

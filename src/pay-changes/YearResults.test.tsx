// Pay changes' results for the whole year: how the changes add up the month chart (#583), and
// "Check the details" (#584). The figures themselves are in year.test.ts and settle.test.ts.

import { act, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { text } from "#/design-system/test/text";
import {
	loadTax,
	type PaidEntry,
	saveTax,
	taxStorageKey,
	withEntries,
} from "#/tax/storage";
import { clearPayChanges, type Entry } from "./storage";
import { button, choose, earlier, open } from "./test/page";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clearPayChanges();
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

	it("isn't there with no changes, or in a year that only starts without pay", async () => {
		await open([earlier(1, 0, 3)]);
		expect(adds()).toBeNull();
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

	it("says LINDUNG 24 Jam started in June, unless Salary leaves it out", async () => {
		await details([raise]);
		expect(text(screen.getByRole("main"))).toContain("only started in June");
	});

	it("doesn't mention LINDUNG 24 Jam when Salary leaves it out", async () => {
		await details([raise], { skbbk: false });
		expect(text(screen.getByRole("main"))).not.toContain("LINDUNG");
	});
});

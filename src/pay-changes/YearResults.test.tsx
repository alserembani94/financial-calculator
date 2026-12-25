// Pay changes' results for the whole year: how the changes add up and the month chart (#583). The
// figures themselves are in year.test.ts.

import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { text } from "#/design-system/test/text";
import { clearPayChanges, type Entry } from "./storage";
import { earlier, open } from "./test/page";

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
		expect(await axe(document.body)).toHaveNoViolations();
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

// Saved allowances, overtime and commission reach every page that uses Salary's pay (#563): one
// record, opened on each page. What each deduction counts is tests/other-pay.test.ts's.

import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OtherPay } from "#/breakdown";
import { text } from "#/design-system/test/text";
import { arrive, dropUnsaved, saveUnsaved } from "#/prefill/unsaved";
import { visit } from "#/site/test/visit";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { shownInput } from "./shown";
import { clear, load, salaryStorageKey, save as saveSalary } from "./storage";

vi.mock("#/devtools", () => ({ default: () => null }));

/** With RM5,000.00, RM5,500.00 in all: EPF counts RM5,200.00 of it, PCB RM5,300.00. */
const OTHER_PAY: readonly OtherPay[] = [
	{ id: 1, kind: "meal", amount: 20_000, epf: true, taxed: false },
	{ id: 2, kind: "overtime", amount: 30_000 },
];

/** Saves Salary's record as the app does, and an EPF item for the estimates to start from. */
const save = (salary: number, otherPay: readonly OtherPay[] = []) => {
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({
			version: 5,
			items: [
				{
					id: 1,
					kind: "epf",
					name: "",
					asAt: "2026-12",
					epf: { persaraan: 3_000_000, sejahtera: 0, fleksibel: 0 },
					enteredOn: "2026-12-01",
				},
			],
		}),
	);
	saveSalary({
		salary,
		otherPay,
		age: 30,
		status: "single",
		children: 0,
		skbbk: true,
		zakat: true,
		wifeDeduction: false,
		savedOn: "2026-12-01",
		savingsNow: null,
		savingsType: "conventional",
	});
};
const stored = () =>
	JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null");

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

/** The text of the page, or of part of it, with this record saved. */
async function read(
	path: string,
	salary: number,
	otherPay: readonly OtherPay[] = [],
	part = "main",
) {
	save(salary, otherPay);
	await visit(path);
	await screen.findByRole("main");
	const found = text(document.querySelector(part) as HTMLElement);
	cleanup();
	return found;
}

describe("take-home and zakat, the same on every page", () => {
	// 5,500 - 572 EPF - 68.10 SOCSO - 10.90 EIS - 130.50 PCB. Zakat: 66,000 - 12,000 - 6,864 EPF
	// = 47,136, at 2.5%, a twelfth.
	it.each([
		["/salary", ["RM 4,718.50", "Zakat a month RM 98.20"]],
		[
			"/commitments",
			["From RM 4,718.50 take-home, after RM 98.20 of commitments"],
		],
		["/map", ["Take-home RM 4,718.50 a month"]],
	])("%s", async (path, expected) => {
		const page = await read(path, 500_000, OTHER_PAY);
		for (const words of expected) expect(page).toContain(words);
	});
});

describe("EPF estimates use the pay EPF counts: the same as a salary of RM5,200", () => {
	it.each([
		["/what-you-own", "main section table"],
		["/simulator", "main"],
		["/map", '[data-tile="retire"] [data-figure]'],
	])("%s", async (path, part) => {
		const withOtherPay = await read(path, 500_000, OTHER_PAY, part);
		expect(withOtherPay).toMatch(/RM \d{3},\d{3}/);
		expect(withOtherPay).toBe(await read(path, 520_000, [], part));
		expect(withOtherPay).not.toBe(await read(path, 500_000, [], part));
	});
});

it("Tax relief's year is taxed pay x 12, and its donation limit follows", async () => {
	save(500_000, OTHER_PAY);
	await visit("/tax-relief");
	expect(text(await screen.findByRole("main"))).toContain(
		"(RM 5,300.00 × 12) RM 63,600.00",
	);
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Add a relief" }));
	const sheet = screen.getByRole("dialog");
	await user.click(within(sheet).getByRole("button", { name: /^Donations/ }));
	await user.click(
		within(sheet).getByRole("radio", { name: /^To an LHDN-approved body/ }),
	);
	expect(text(sheet)).toContain("10% of RM 63,600.00 is RM 6,360.00");
});

describe("the saved record", () => {
	it("an edit on Salary keeps the other pay", async () => {
		save(500_000, OTHER_PAY);
		await visit("/salary");
		const user = userEvent.setup();
		await user.click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		const age = screen.getByRole("textbox", { name: "Age" });
		await user.clear(age);
		await user.type(age, "31");
		await user.tab();
		expect(stored()).toMatchObject({ age: 31, otherPay: OTHER_PAY });
	});

	it("a link shows its salary alone; saving it takes the other pay out, and Discard leaves it", () => {
		save(500_000, OTHER_PAY);
		arrive("#gross=6000&age=30&status=single", load());
		expect(shownInput({ saved: load(), unsaved: null })?.otherPay).toEqual(
			OTHER_PAY,
		);
		dropUnsaved();
		expect(stored().otherPay).toEqual(OTHER_PAY);
		arrive("#gross=6000&age=30&status=single", load());
		saveUnsaved();
		expect(stored()).toMatchObject({ salary: 600_000, otherPay: [] });
	});
});

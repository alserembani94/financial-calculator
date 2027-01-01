// Unsaved details with commitments (#229, decided on #193): what a link's two parts hold in the
// tab, and what Save writes. Through the module's own functions, with storage as the browser has it.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	clearCommitments,
	commitmentsStorageKey,
	loadCommitments,
	saveSalaryPaid,
} from "#/commitments/storage";
import { shownDetails } from "#/salary/shown";
import { clear, load, salaryStorageKey } from "#/salary/storage";
import {
	arrive,
	dropUnsaved,
	editUnsaved,
	editUnsavedCommitments,
	editUnsavedSalaryPaid,
	readUnsaved,
	saveUnsaved,
	unsavedStorageKey,
} from "./unsaved";

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	clearCommitments();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const SALARY = {
	salary: 500_000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-06-05",
	savingsNow: null,
	savingsType: "conventional",
};
const savedSalary = () =>
	localStorage.setItem(salaryStorageKey, JSON.stringify(SALARY));
const savedLines = (lines: Record<string, unknown>[], more = {}) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({ lines, ...more }),
	);
const car = { kind: "car", amount: 50_000, name: "", enteredIn: "2026-12" };

describe("arriving with commitments (#229)", () => {
	it("a link of commitments only holds them, with no details: the saved Details show", () => {
		savedSalary();
		expect(arrive("#loan=car:500&pay=rent:900", load())).toEqual({
			kind: "unsaved",
		});
		expect(readUnsaved()).toMatchObject({
			details: false,
			commitments: [
				{ id: 1, ...car },
				{ id: 2, kind: "rent", amount: 90_000, name: "", enteredIn: "2026-12" },
			],
		});
		expect(shownDetails().unsaved).toBeNull();
	});

	it("a link of details only holds no commitments: the saved list shows", () => {
		arrive("#gross=8000&age=40", load());
		const unsaved = readUnsaved();
		expect(unsaved?.values.salary).toBe(800_000);
		expect(unsaved?.details).toBeUndefined();
		expect(unsaved?.commitments).toBeUndefined();
		expect(shownDetails().unsaved?.values.salary).toBe(800_000);
	});

	it("details the same as what's saved, and new lines: only the lines are held", () => {
		savedSalary();
		arrive("#gross=5000&age=30&status=single&bnpl=89", load());
		expect(readUnsaved()).toMatchObject({
			details: false,
			commitments: [{ kind: "bnpl", amount: 8_900 }],
		});
	});

	it("both parts the same as what's saved: nothing held, earlier unsaved details dropped", () => {
		savedSalary();
		savedLines([{ id: 7, ...car }]);
		arrive("#bnpl=1", load());
		expect(arrive("#gross=5000&age=30&loan=car:500", load())).toEqual({
			kind: "same",
		});
		expect(readUnsaved()).toBeNull();
	});

	it("a list of the same lines in another order isn't the same", () => {
		savedLines([
			{ id: 1, ...car },
			{ id: 2, kind: "rent", amount: 90_000, name: "", enteredIn: "2026-12" },
		]);
		expect(arrive("#pay=rent:900&loan=car:500", load())).toEqual({
			kind: "unsaved",
		});
	});
});

describe("holding and saving them (#229)", () => {
	it("reads back the lines through Commitments' own checks: a bad line is dropped", () => {
		sessionStorage.setItem(
			unsavedStorageKey,
			JSON.stringify({
				link: "",
				unusable: false,
				askedYear: null,
				details: false,
				commitments: [
					{ id: 1, ...car },
					{ id: 2, kind: "boat", amount: 1, name: "", enteredIn: "2026-12" },
					{ id: 3, kind: "card", amount: -5, name: "", enteredIn: "2026-12" },
				],
			}),
		);
		expect(readUnsaved()?.commitments).toEqual([{ id: 1, ...car }]);
	});

	it("a held link of commitments only whose lines don't read back holds nothing", () => {
		sessionStorage.setItem(
			unsavedStorageKey,
			JSON.stringify({ link: "", details: false, commitments: "lines" }),
		);
		expect(readUnsaved()).toBeNull();
	});

	it("held lines of which none read back are no lines, never an empty list: Save leaves the saved list (CR229-2)", () => {
		savedLines([{ id: 3, ...car, name: "Myvi" }]);
		const saved = localStorage.getItem(commitmentsStorageKey);
		const held = (commitments: unknown[], details?: false) =>
			sessionStorage.setItem(
				unsavedStorageKey,
				JSON.stringify({
					link: "gross=8000&age=40",
					...(details === false && { details }),
					commitments,
				}),
			);
		const bad = [
			{ id: 1, kind: "boat", amount: 1, name: "", enteredIn: "2026-12" },
		];
		held(bad);
		expect(readUnsaved()).toMatchObject({ values: { salary: 800_000 } });
		expect(readUnsaved()?.commitments).toBeUndefined();
		saveUnsaved();
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(saved);
		held(bad, false);
		expect(readUnsaved()).toBeNull();
		// Remove all on the page holds [], and Replace then empties the list on purpose.
		held([]);
		expect(readUnsaved()?.commitments).toEqual([]);
		saveUnsaved();
		expect(loadCommitments().lines).toEqual([]);
	});

	it("edits to the details keep the lines, and edits to the lines keep the details", () => {
		arrive("#gross=8000&age=40&loan=car:500", load());
		editUnsaved({ salary: 900_000 });
		expect(readUnsaved()?.commitments).toHaveLength(1);
		editUnsavedCommitments([]);
		expect(readUnsaved()).toMatchObject({
			values: { salary: 900_000 },
			commitments: [],
		});
	});

	it("edits to lines do nothing without a link's lines in the tab", () => {
		arrive("#gross=8000&age=40", load());
		editUnsavedCommitments([{ id: 1, ...car } as never]);
		expect(readUnsaved()?.commitments).toBeUndefined();
	});

	it("how the link's Salary zakat is paid stays with the link until Save (#653)", () => {
		saveSalaryPaid("self");
		arrive("#gross=8000&age=40", load());
		// The saved answer was about the saved salary's.
		expect(readUnsaved()).not.toHaveProperty("salaryPaid");
		editUnsavedSalaryPaid("payroll");
		expect(readUnsaved()?.salaryPaid).toBe("payroll");
		expect(loadCommitments().salaryPaid).toBe("self");
		// Once a year too, with its due month (#657).
		const yearly = {
			paid: "self",
			often: "yearly",
			nextDue: "2027-02",
		} as const;
		editUnsavedSalaryPaid(yearly);
		expect(readUnsaved()?.salaryPaid).toEqual(yearly);
		saveUnsaved();
		expect(loadCommitments().salaryPaid).toEqual(yearly);
	});

	it("a link saved without that answer is asked it, not given the replaced salary's (#653)", () => {
		savedLines([{ id: 3, ...car }]);
		saveSalaryPaid("self");
		arrive("#gross=8000&age=40", load());
		saveUnsaved();
		expect(loadCommitments()).not.toHaveProperty("salaryPaid");
		expect(loadCommitments().lines).toHaveLength(1);
	});

	it("Save writes only the parts the link carried; the guarantor's answer stays", () => {
		savedSalary();
		savedLines([{ id: 3, ...car, name: "Myvi" }], { guarantor: "no" });
		const salary = localStorage.getItem(salaryStorageKey);
		arrive("#pay=insurance:100", load());
		saveUnsaved();
		expect(localStorage.getItem(salaryStorageKey)).toBe(salary);
		// Numbered past the replaced list's ids, so none is given again (QA330-1).
		expect(loadCommitments()).toEqual({
			lines: [
				{
					id: 4,
					kind: "insurance",
					amount: 10_000,
					name: "",
					enteredIn: "2026-12",
				},
			],
			blocked: false,
			guarantor: "no",
		});
		expect(readUnsaved()).toBeNull();
	});

	it("Save of a link of details only leaves the saved list as it was", () => {
		savedLines([{ id: 3, ...car, name: "Myvi" }]);
		const lines = localStorage.getItem(commitmentsStorageKey);
		arrive("#gross=8000&age=40", load());
		saveUnsaved();
		expect(localStorage.getItem(commitmentsStorageKey)).toBe(lines);
		expect(load()).toMatchObject({ saved: { salary: 800_000 } });
	});

	it("married without the spouse: nothing is saved, the lines included", () => {
		arrive("#status=married&loan=car:500", load());
		saveUnsaved();
		expect(localStorage.getItem(commitmentsStorageKey)).toBeNull();
		expect(readUnsaved()?.commitments).toHaveLength(1);
	});
});

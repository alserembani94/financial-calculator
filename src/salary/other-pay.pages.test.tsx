// Saved allowances, overtime and commission reach every page that uses Salary's pay (#563): one
// record, opened on each page. What each deduction counts is tests/other-pay.test.ts's.

import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OtherPay } from "#/breakdown";
import { commitmentsStorageKey } from "#/commitments/storage";
import { shownPay } from "#/commitments/take-home";
import { text } from "#/design-system/test/text";
import {
	arrive,
	dropUnsaved,
	editUnsaved,
	editUnsavedOtherPay,
	saveUnsaved,
} from "#/prefill/unsaved";
import { clearSaved } from "#/salary/shared/test/clear-saved";
import { simulatorStorageKey } from "#/simulator/storage";
import { visit } from "#/site/test/visit";
import { salaryFrom } from "#/tax/figures";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { shownDetails, shownInput } from "./shown";
import { load, type Saved, salaryStorageKey } from "./storage";
import { freshSalary, saved } from "./test/salary-screen";

freshSalary();

vi.mock("#/devtools", () => ({ default: () => null }));

/** With RM5,000.00, RM5,500.00 in all: EPF counts RM5,200.00 of it, PCB RM5,300.00. */
const OTHER_PAY: readonly OtherPay[] = [
	{ id: 1, kind: "meal", amount: 20_000, epf: true, taxed: false },
	{ id: 2, kind: "overtime", amount: 30_000 },
];

/** What is saved over the usual single person of 30. */
type Pay = Partial<Pick<Saved, "salary" | "otherPay" | "age">>;

/** Saves Salary's record, and an EPF item for the estimates to start from. */
const save = (pay: Pay) => {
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
	saved({ zakat: true, ...pay });
};
const stored = () =>
	JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null");

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	dropUnsaved();
	sessionStorage.clear();
});

/** The text of the page, or of part of it, with this record saved. */
async function read(path: string, pay: Pay, part = "main") {
	save(pay);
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
		const page = await read(path, { salary: 500_000, otherPay: OTHER_PAY });
		for (const words of expected) expect(page).toContain(words);
	});
});

describe("EPF estimates use the pay EPF counts: the same as a salary of RM5,200", () => {
	it.each([
		["/what-you-own", "main section table"],
		["/simulator", "main"],
		["/map", '[data-tile="retire"] [data-figure]'],
	])("%s", async (path, part) => {
		const withOtherPay = await read(
			path,
			{ salary: 500_000, otherPay: OTHER_PAY },
			part,
		);
		expect(withOtherPay).toMatch(/RM \d{3},\d{3}/);
		expect(withOtherPay).toBe(
			await read(path, { salary: 520_000, otherPay: [] }, part),
		);
		expect(withOtherPay).not.toBe(
			await read(path, { salary: 500_000, otherPay: [] }, part),
		);
	});
});

it("Tax relief's year is taxed pay x 12, and its donation limit follows", async () => {
	save({ salary: 500_000, otherPay: OTHER_PAY });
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
		save({ salary: 500_000, otherPay: OTHER_PAY });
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
});

describe("says what the figures are (#566)", () => {
	it("Salary lists the salary, each other pay and the total, for a usual month", async () => {
		const page = await read("/salary", {
			salary: 500_000,
			otherPay: [
				...OTHER_PAY,
				{
					id: 3,
					kind: "allowance",
					amount: 10_000,
					epf: false,
					taxed: true,
					name: "Site",
				},
			],
		});
		expect(page).toContain("Take-home in a usual month");
		expect(page).toContain("of RM 5,600.00");
		expect(page).toMatch(
			/Where your pay goes in a usual month .* Gross salary RM 5,000\.00 Before deductions Meal allowance RM 200\.00 Not taxed Overtime RM 300\.00 No EPF Site RM 100\.00 No EPF, SOCSO or EIS Total pay RM 5,600\.00 Employees Provident Fund \(EPF\) RM 572\.00 11% of RM 5,200\.00, the pay EPF counts/,
		);
		expect(page).toContain("Your other pay as you entered it");
		expect(page).not.toMatch(/No allowances|without allowances/);
	});

	it("Your map gives the total pay, and the pay EPF counts", async () => {
		const page = await read("/map", { salary: 500_000, otherPay: OTHER_PAY });
		expect(page).toContain("From RM 5,500.00 total pay");
		expect(page).toContain(
			"Assumes the RM 5,200.00 a month of your pay that EPF counts rises only with prices",
		);
	});

	it("Tax relief doesn't say allowances are left out", async () => {
		save({ salary: 500_000, otherPay: OTHER_PAY });
		await visit("/tax-relief");
		const page = text(await screen.findByRole("main"));
		expect(page).toContain("Taxed pay for the year (RM 5,300.00 × 12)");
		expect(page).toContain("Your salary and other pay only");
		expect(page).not.toMatch(/no bonus, allowances|a bonus, allowances/);
	});
});

describe("a prefilled link over saved other pay (#565)", () => {
	const LINK = "#gross=6000&age=30&status=single";
	const CLEARS =
		"Saving also clears any allowances, overtime and commission you've saved.";
	/** The other pay each page reads: Salary and the header, Commitments, Tax relief. */
	const used = () => {
		const shown = shownDetails();
		return [
			shownInput(shown)?.otherPay,
			salaryFrom(shown)?.details.otherPay,
			shownPay(shown)?.breakdown.pay.total,
		];
	};

	it("shows the link's salary alone, and says saving clears the other pay before it does", async () => {
		save({ salary: 500_000, otherPay: OTHER_PAY });
		await visit(`/salary${LINK}`);
		expect(await screen.findByText(CLEARS)).toBeInTheDocument();
		expect(used()).toEqual([[], [], 600_000]);
		expect(stored().otherPay).toEqual(OTHER_PAY);
		await userEvent.click(
			screen.getByRole("button", { name: "Replace my details" }),
		);
		expect(stored()).toMatchObject({ salary: 600_000, otherPay: [] });
	});

	it("Discard brings the saved details and other pay back", async () => {
		save({ salary: 500_000, otherPay: OTHER_PAY });
		await visit(`/salary${LINK}`);
		await userEvent.click(
			await screen.findByRole("button", { name: "Discard" }),
		);
		expect(text(screen.getByRole("main"))).toContain("RM 4,718.50");
		expect(stored().otherPay).toEqual(OTHER_PAY);
	});

	it("with no other pay saved, says nothing about it", async () => {
		save({ salary: 500_000 });
		await visit(`/salary${LINK}`);
		await screen.findByRole("button", { name: "Replace my details" });
		expect(screen.queryByText(CLEARS)).toBeNull();
	});

	it("a link of what's saved already holds nothing, and the other pay stays in use", () => {
		save({ salary: 600_000, otherPay: OTHER_PAY });
		expect(arrive(LINK, load())).toEqual({ kind: "same" });
		expect(used()).toEqual([OTHER_PAY, OTHER_PAY, 650_000]);
	});

	it("keeps other pay added to the link's details in the tab, on every page, and saves it with them", () => {
		save({
			salary: 500_000,
			otherPay: [{ id: 1, kind: "commission", amount: 10_000 }],
		});
		arrive(LINK, load());
		editUnsavedOtherPay(OTHER_PAY);
		expect(used()).toEqual([OTHER_PAY, OTHER_PAY, 650_000]);
		// An edit to another detail doesn't lose it, and nothing is saved yet.
		editUnsaved({ age: 31 });
		expect(stored()).toMatchObject({ salary: 500_000, age: 30 });
		saveUnsaved();
		expect(stored()).toMatchObject({
			salary: 600_000,
			age: 31,
			otherPay: OTHER_PAY,
		});
	});
});

describe("says overtime and commission can change (#568)", () => {
	const COMMISSION: OtherPay = { id: 3, kind: "commission", amount: 10_000 };
	const VARIES = "Includes your usual overtime, which can change each month.";
	const EPF_NOTE =
		"This counts your commission as if you get your usual amount every month.";
	const loan = () =>
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "car",
						amount: 100_000,
						name: "",
						enteredIn: "2026-12",
					},
				],
			}),
		);

	// Without the overtime: 5,200 - 572 EPF - 64.40 SOCSO - 10.30 EIS - 110 PCB = 4,443.30.
	it("Commitments gives DSR and NDI without them, and keeps the signal to the usual figure", async () => {
		loan();
		save({ salary: 500_000, otherPay: OTHER_PAY });
		await visit("/commitments");
		await screen.findByRole("main");
		const card = (measure: string) => {
			const section = document.querySelector(`[data-measure="${measure}"]`);
			return text(section as HTMLElement);
		};
		expect(card("dsr")).toMatch(/^Debt service ratio \(DSR\) 21\.19%/);
		expect(card("dsr")).toContain("In a month without overtime: 22.51%.");
		expect(card("ndi")).toContain("In a month without overtime: RM 3,443.30.");
		expect(card("dsr").match(/BNM's 60% high-DSR line/g)).toHaveLength(1);
	});

	it.each([
		["Your map's take-home", "/map", '[data-tile="takehome"]'],
		["Your map's left after commitments", "/map", '[data-tile="left"]'],
		["What you own's left after saving", "/what-you-own", "main"],
	])("%s says so", async (_, path, part) => {
		loan();
		const page = await read(
			path,
			{ salary: 500_000, otherPay: OTHER_PAY },
			part,
		);
		expect(page).toContain(VARIES);
	});

	it.each(["/map", "/what-you-own", "/simulator"])(
		"%s says its EPF estimate counts commission as the same each month",
		async (path) => {
			const page = await read(path, {
				salary: 500_000,
				otherPay: [COMMISSION],
			});
			expect(page).toContain(EPF_NOTE);
		},
	);

	it.each(["/commitments", "/map", "/what-you-own", "/simulator"])(
		"%s says none of this with allowances only",
		async (path) => {
			loan();
			const page = await read(path, {
				salary: 500_000,
				otherPay: [OTHER_PAY[0]],
			});
			expect(page).not.toMatch(/can change each month|In a month without/);
			expect(page).not.toContain(EPF_NOTE);
		},
	);

	it("EPF's note leaves overtime out, because EPF doesn't count it", async () => {
		const page = await read("/simulator", {
			salary: 500_000,
			otherPay: OTHER_PAY,
		});
		expect(page).not.toContain(EPF_NOTE);
	});
});

describe("what this tab holds follows what's saved (#563, #565)", () => {
	const user = () => userEvent.setup();
	const elsewhere = () =>
		act(() => {
			window.dispatchEvent(
				new StorageEvent("storage", { key: salaryStorageKey }),
			);
		});
	const type = async (name: string, value: string) => {
		const field = screen.getByRole("textbox", { name });
		await userEvent.clear(field);
		await userEvent.type(field, value);
		await userEvent.tab();
	};

	it("a salary typed after Clear saved details doesn't bring the other pay back", async () => {
		save({ salary: 500_000, otherPay: OTHER_PAY });
		await visit("/salary");
		await clearSaved(user());
		await type("Monthly salary", "6000");
		await type("Age", "30");
		expect(stored()).toMatchObject({ salary: 600_000, otherPay: [] });
	});

	it("writes nothing when another tab only tries storage out, so two tabs never answer each other (#565)", async () => {
		// With no salary saved, reading it tries storage out.
		await visit("/tax-relief");
		const write = vi.spyOn(localStorage, "setItem");
		const event = (key: string) =>
			act(() => {
				window.dispatchEvent(new StorageEvent("storage", { key }));
			});
		// Shows the page does read, and so write, when the salary itself changes.
		event(salaryStorageKey);
		expect(write).toHaveBeenCalled();
		write.mockClear();
		event(`${salaryStorageKey}-probe`);
		expect(write).not.toHaveBeenCalled();
		write.mockRestore();
	});

	it("an edit after another tab took the other pay out keeps it out", async () => {
		save({ salary: 500_000, otherPay: OTHER_PAY });
		await visit("/salary");
		save({ salary: 500_000 });
		elsewhere();
		await user().click(
			screen.getAllByRole("button", { name: "Edit details" })[0],
		);
		await type("Age", "31");
		expect(stored()).toMatchObject({ age: 31, otherPay: [] });
	});

	it("a link's band says saving clears other pay saved since in another tab", async () => {
		save({ salary: 500_000 });
		await visit("/salary#gross=6000&age=30&status=single");
		await screen.findByRole("button", { name: "Replace my details" });
		save({ salary: 500_000, otherPay: OTHER_PAY });
		elsewhere();
		expect(text(document.body)).toContain("Saving also clears any allowances");
	});

	it("a link of commitments only, which leaves the details alone, says nothing about it", async () => {
		save({ salary: 500_000, otherPay: OTHER_PAY });
		await visit("/commitments#loan=car:950:60");
		await screen.findByText(/link/i, { selector: "h2" });
		expect(text(document.body)).not.toContain("Saving also clears");
	});
});

it("the details on a phone give the other pay, and a usual month's take-home (#566)", async () => {
	save({ salary: 500_000, otherPay: OTHER_PAY });
	await visit("/salary");
	const main = screen.getByRole("main");
	expect(text(main)).toContain("RM 500.00 other pay");
	// The way to Pay changes isn't only in the closed form (#586).
	expect(within(main).getByRole("link", { name: "Pay changes" })).toBeVisible();
	await userEvent.click(
		screen.getAllByRole("button", { name: "Edit details" })[0],
	);
	expect(
		within(main).getAllByText("Take-home in a usual month").length,
	).toBeGreaterThan(1);
});

it("from 75, when EPF stops, no page says its estimate counts commission (#568)", async () => {
	save({
		salary: 500_000,
		otherPay: [{ id: 1, kind: "commission", amount: 10_000 }],
		age: 75,
	});
	localStorage.setItem(
		simulatorStorageKey,
		JSON.stringify({ version: 1, retire: 80 }),
	);
	for (const path of ["/what-you-own", "/simulator"]) {
		await visit(path);
		await screen.findByRole("main");
		expect(text(document.body)).toMatch(/at 80/i);
		expect(text(document.body)).not.toContain("counts your commission");
		cleanup();
	}
});

describe("in Malay", () => {
	it("Salary's list and total, for a usual month (#566)", async () => {
		const page = await read("/ms/salary", {
			salary: 500_000,
			otherPay: OTHER_PAY,
		});
		expect(page).toContain("Gaji bersih pada bulan biasa");
		expect(page).toMatch(
			/Elaun makan RM 200\.00 Tidak dikenakan cukai Kerja lebih masa RM 300\.00 Tiada KWSP Jumlah gaji RM 5,500\.00/,
		);
		expect(page).toContain("zakat atas jumlah gaji anda");
	});

	it("Commitments' DSR and NDI without overtime (#568)", async () => {
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "car",
						amount: 100_000,
						name: "",
						enteredIn: "2026-12",
					},
				],
			}),
		);
		const page = await read("/ms/commitments", {
			salary: 500_000,
			otherPay: OTHER_PAY,
		});
		expect(page).toContain(
			"Pada bulan tanpa bayaran kerja lebih masa: 22.51%.",
		);
		expect(page).toContain(
			"Pada bulan tanpa bayaran kerja lebih masa: RM 3,443.30.",
		);
	});
});

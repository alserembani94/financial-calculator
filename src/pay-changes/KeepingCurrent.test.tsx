// Pay changes when something else changes (#585): the salary on Salary, the year, a prefilled link
// and another tab. What the old salary is filled with is salary-changed.test.ts's.

import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { text } from "#/design-system/test/text";
import { dropUnsaved } from "#/prefill/unsaved";
import { salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { englishIn } from "#/site/test/english-in";
import * as siteMs from "#/site/wording.ms";
import { salaryIdsNamed } from "./shown";
import {
	clearPayChanges,
	type Entry,
	payChangesStorageKey,
	savePayChanges,
} from "./storage";
import {
	button,
	choose,
	closed,
	dialog,
	earlier,
	kept,
	later,
	open,
} from "./test/page";

vi.mock("#/devtools", () => ({ default: () => null }));

const on = (date: string) => vi.setSystemTime(new Date(`${date}T09:00:00`));
beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	on("2026-12-10");
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearPayChanges();
	dropUnsaved();
});

const main = () => text(screen.getByRole("main"));
const record = () =>
	JSON.parse(localStorage.getItem(payChangesStorageKey) ?? "null");
/** Changes entered while Salary had RM6,000, opened with another salary there. */
const openWith = (salary: number, changes: readonly Entry[], more = {}) =>
	open(changes, { salary, ...more });
const asked = () =>
	screen.queryByRole("heading", { name: "Did your salary change in 2026?" });

describe("After the salary on Salary changes (#585)", () => {
	it("keeps the old salary as an earlier one, and asks only once", async () => {
		const user = await openWith(650_000, [earlier(1, 500_000, 3)]);
		expect(asked()).toBeVisible();
		expect(main()).toContain(
			"Your pay on Salary is RM 6,500.00 now. It was RM 6,000.00 when you added the changes here.",
		);
		await user.click(button("Yes, it changed"));
		expect(dialog().getByRole("textbox")).toHaveValue("RM\u00a06,000.00");
		await choose(user, "Last month at that salary", /^August/);
		await user.click(dialog().getByRole("button", { name: "Add" }));
		await closed();
		expect(kept()).toEqual([earlier(1, 500_000, 3), earlier(2, 600_000, 8)]);
		expect(record().pay).toBe(650_000);
		expect(asked()).toBeNull();
	});

	it.each([0, 150_000])(
		"takes a salary on Salary below the minimum wage, %i sen (#595)",
		async (salary) => {
			const user = await openWith(salary, [earlier(1, 500_000, 3)]);
			expect(asked()).toBeVisible();
			expect(main()).not.toMatch(/NaN|Infinity/);
			await user.click(button("No, add nothing"));
			expect(asked()).toBeNull();
			// Kept with the changes, so it isn't asked again.
			expect(record().pay).toBe(salary);
		},
	);

	it.each([
		[
			150_000,
			"RM 1,500.00 can stay here as an earlier salary",
			"RM\u00a01,500.00",
		],
		[
			0,
			"the months before can stay here as months without pay",
			"RM\u00a00.00",
		],
	])(
		"keeps an old salary of %i sen, below the minimum wage (#596)",
		async (was, says, shown) => {
			savePayChanges([later(1, 700_000, 10)], { year: 2026, pay: was });
			const user = await open();
			expect(main()).toContain(says);
			await user.click(button("Yes, it changed"));
			expect(dialog().getByRole("textbox")).toHaveValue(shown);
			await choose(user, "Last month at that salary", /^June/);
			await user.click(dialog().getByRole("button", { name: "Add" }));
			await closed();
			expect(kept()).toEqual([later(1, 700_000, 10), earlier(2, was, 6)]);
			expect(record().pay).toBe(600_000);
		},
	);

	it("keeps an old year without a job free of the other pay Salary has now (#596)", async () => {
		const start: Entry = {
			type: "start",
			id: 2,
			item: 1,
			kind: "meal",
			from: 5,
		};
		savePayChanges([start, earlier(1, 500_000, 6)], { year: 2026, pay: 0 });
		on("2027-01-02");
		const user = await open([], {
			otherPay: [
				{ id: 1, kind: "meal", amount: 30_000, epf: false, taxed: true },
			],
		});
		expect(main()).toContain("No pay July to December, 6 months RM 0.00");
		// Its first month stays saved, though nothing here shows it.
		await user.click(button(/^Edit earlier salary/));
		await user.click(dialog().getByRole("button", { name: "Save changes" }));
		await closed();
		expect(kept()).toContainEqual(start);
	});

	it("takes the month from a planned salary of the same amount, which then goes", async () => {
		const user = await openWith(650_000, [later(1, 650_000, 10)]);
		await user.click(button("Yes, it changed"));
		expect(text(screen.getByRole("dialog"))).toContain(
			"This takes the place of the new salary you planned from October",
		);
		expect(dialog().getByRole("button", { name: /^September/ })).toBeVisible();
		await user.click(dialog().getByRole("button", { name: "Add" }));
		await closed();
		expect(kept()).toEqual([earlier(2, 600_000, 9)]);
	});

	it("adds nothing on No, and doesn't ask again", async () => {
		const changes = [earlier(1, 500_000, 3)];
		const user = await openWith(650_000, changes);
		await user.click(button("No, add nothing"));
		expect(asked()).toBeNull();
		expect(kept()).toEqual(changes);
		expect(record().pay).toBe(650_000);
		await waitFor(() => expect(button("Add a change")).toHaveFocus());
	});

	it("still asks after the form is cancelled or another change is made", async () => {
		const user = await openWith(650_000, [
			earlier(1, 500_000, 3),
			later(2, 700_000, 10),
		]);
		await user.click(button("Yes, it changed"));
		await user.click(dialog().getByRole("button", { name: "Cancel" }));
		await closed();
		await user.click(button(/^Edit new salary/));
		await user.click(dialog().getByRole("button", { name: /^Remove/ }));
		await user.click(dialog().getByRole("button", { name: /^Remove/ }));
		await closed();
		expect(asked()).toBeVisible();
	});

	it("offers only No when the list holds no more salaries", async () => {
		await openWith(
			650_000,
			[2, 3, 4, 5, 6, 7].map((until, i) => earlier(i + 1, 500_000 + i, until)),
		);
		expect(asked()).toBeVisible();
		expect(
			screen.queryByRole("button", { name: "Yes, it changed" }),
		).toBeNull();
		expect(button("No, add nothing")).toBeVisible();
	});

	it("goes when it's answered in another tab, with its form", async () => {
		const user = await openWith(650_000, [earlier(1, 500_000, 3)]);
		await user.click(button("Yes, it changed"));
		localStorage.setItem(
			payChangesStorageKey,
			JSON.stringify({ ...record(), pay: 650_000 }),
		);
		await act(async () => {
			window.dispatchEvent(
				new StorageEvent("storage", { key: payChangesStorageKey }),
			);
		});
		await closed();
		expect(asked()).toBeNull();
	});
});

describe("Another tab (#585)", () => {
	it("isn't answered with a write, which would go back and forth without end", async () => {
		await open([earlier(1, 500_000, 3)]);
		const real = localStorage;
		const write = vi.fn();
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: write,
			removeItem: (key: string) => real.removeItem(key),
		});
		await act(async () => {
			window.dispatchEvent(
				new StorageEvent("storage", { key: `${salaryStorageKey}-probe` }),
			);
		});
		expect(write).not.toHaveBeenCalled();
		// The stub sees the page's own writes: the salary's key is read, and its test key written.
		await act(async () => {
			window.dispatchEvent(
				new StorageEvent("storage", { key: salaryStorageKey }),
			);
		});
		expect(write).toHaveBeenCalled();
	});
});

describe("From 1 January (#585)", () => {
	it("stays on the old year and its salary until a reset, once the next year is ready", async () => {
		const user = await openWith(650_000, []);
		localStorage.setItem(
			payChangesStorageKey,
			JSON.stringify({
				version: 1,
				year: 2025,
				pay: 600_000,
				changes: [earlier(1, 500_000, 6)],
			}),
		);
		await act(async () => {
			window.dispatchEvent(new StorageEvent("storage", { key: null }));
		});
		expect(
			screen.getByRole("heading", { name: "This page is still for 2025" }),
		).toBeVisible();
		expect(main()).toContain("Your changes stay here until you choose");
		expect(main()).toContain(
			"This page uses RM 6,000.00, your salary when you added these changes. Your pay on Salary is RM 6,500.00 now.",
		);
		expect(main()).toContain("Your salary then");
		expect(
			screen.queryByRole("heading", { name: /Did your salary/ }),
		).toBeNull();
		await user.click(button("Reset your changes"));
		await user.click(button("Reset"));
		expect(
			screen.getByRole("heading", { name: "Your pay in 2026" }),
		).toBeVisible();
		expect(main()).not.toContain("still for");
	});

	it("says when the next year's rules aren't in Petawang yet", async () => {
		on("2028-01-02");
		localStorage.setItem(
			payChangesStorageKey,
			JSON.stringify({
				version: 1,
				year: 2027,
				pay: 600_000,
				changes: [earlier(1, 500_000, 6)],
			}),
		);
		await open();
		expect(main()).toContain("This page is still for 2027");
		expect(main()).toContain("Petawang doesn't have the rules for 2028 yet.");
	});
});

describe("With a prefilled link's unsaved details (#585)", () => {
	const LINK = "/pay-changes#gross=5000&age=30&status=single";
	const addBonus = async (user: Awaited<ReturnType<typeof open>>) => {
		await user.click(button("Add a change"));
		await user.click(dialog().getByRole("button", { name: /A bonus/ }));
		await user.type(dialog().getByRole("textbox"), "3000");
		await choose(user, "Month", "December");
		await user.click(dialog().getByRole("button", { name: "Add" }));
		await closed();
	};
	const bonus = {
		type: "once",
		id: 2,
		kind: "bonus",
		amount: 300_000,
		month: 12,
	};

	it("uses the link's pay, and saves changes only with it", async () => {
		const june = earlier(1, 400_000, 6);
		const user = await open([june], { path: LINK });
		expect(asked()).toBeNull();
		expect(main()).toContain("This starts from the pay in the link you opened");
		expect(main()).toContain("RM 5,000.00");
		await addBonus(user);
		expect(kept()).toEqual([june]);
		expect(main()).not.toContain("Saved on this device");
		// A different tab saves one meanwhile: it stays, and the bonus takes the next id.
		const theirs = later(2, 700_000, 10);
		localStorage.setItem(
			payChangesStorageKey,
			JSON.stringify({ ...record(), changes: [june, theirs] }),
		);
		await user.click(button("Replace my details"));
		await waitFor(() =>
			expect(kept()).toEqual([june, { ...bonus, id: 3 }, theirs]),
		);
		expect(
			JSON.parse(localStorage.getItem(salaryStorageKey) ?? "").salary,
		).toBe(500_000);
	});

	it("leaves the saved changes alone after a reset, once the link is discarded", async () => {
		const june = earlier(1, 400_000, 6);
		const user = await open([june], { path: LINK });
		await user.click(button("Reset your changes"));
		await user.click(button("Reset"));
		expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
		await user.click(button("Discard"));
		expect(button(/^Edit earlier salary/)).toBeVisible();
		expect(kept()).toEqual([june]);
		expect(main()).toContain("RM 6,000.00");
	});

	it("keeps an allowance's id on the link's details from being used again", async () => {
		const start: Entry = {
			type: "start",
			id: 1,
			item: 4,
			kind: "travel",
			from: 7,
		};
		await open([start], { path: LINK });
		expect(salaryIdsNamed()).toEqual(new Set([4]));
	});
});

describe("Perubahan gaji, in Malay (#585)", () => {
	supplyReactAriaStrings("ms", siteMs.REACT_ARIA);
	const allMalay = async () => {
		expect(englishIn(text(document.body))).toEqual([]);
		expect(await axe(document.body)).toHaveNoViolations();
	};

	it("asks about the salary", async () => {
		const user = await openWith(650_000, [later(1, 650_000, 10)], {
			path: "/ms/pay-changes",
		});
		const question = within(
			screen.getByRole("region", {
				name: "Adakah gaji anda berubah pada tahun 2026?",
			}),
		);
		await allMalay();
		await user.click(
			question.getByRole("button", { name: "Ya, gaji berubah" }),
		);
		expect(text(screen.getByRole("dialog"))).toContain(
			"Gaji ini menggantikan gaji baharu yang anda rancang mulai Oktober",
		);
		await allMalay();
	});

	it("says which year it's for", async () => {
		on("2027-01-02");
		await openWith(650_000, [earlier(1, 500_000, 6)], {
			path: "/ms/pay-changes",
		});
		expect(main()).toContain("Halaman ini masih untuk tahun 2026");
		expect(main()).toContain("Gaji ketika itu");
		await allMalay();
	});

	it("says a link's pay isn't saved", async () => {
		await open([], { path: "/ms/pay-changes#gross=5000&age=30&status=single" });
		expect(main()).toContain(
			"Senarai ini bermula daripada gaji dalam pautan yang anda buka",
		);
		await allMalay();
	});
});

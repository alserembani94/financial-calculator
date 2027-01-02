// Tests only (#332): the whole Tax relief page opened from a prefilled link, in one language. The
// link's unsaved salary and commitments show with the band (spec #305 stories 73 and 75); answers
// to the link's lines stay in the tab until Save, which keeps them under the lines' saved ids, and
// Discard drops them (story 74, #295.5); the page's own entries and answers for the year are saved
// as ever; zakat from the link's lines counts. TaxReliefScreen.prefill.test.tsx runs it in English
// and TaxReliefScreen.prefill.ms.test.tsx in Malay, each with every expected word typed from the
// band's words (#180, copy §13) and docs/research/tax-relief-copy.md in its language.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { YEARS } from "#/breakdown/years";
import type { Line } from "#/commitments";
import {
	clearCommitments,
	commitmentsStorageKey,
	loadCommitments,
	saveSalaryPaid,
} from "#/commitments/storage";
import { norm, read } from "#/design-system/test/text";
import { NO_VALUES } from "#/prefill/link";
import {
	dropUnsaved,
	editUnsaved,
	editUnsavedSalaryZakat,
	keepUnsaved,
	readUnsaved,
	saveUnsaved,
	unsavedStorageKey,
} from "#/prefill/unsaved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit } from "#/site/test/visit";
import { on2026Rules } from "#/tax/test/rules-year";
import {
	clearTax,
	emptyRecord,
	loadTax,
	saveTax,
	taxStorageKey,
	withYear,
} from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface PrefillWords {
	path: string;
	commitmentsPath: string;
	bandTitle: string;
	lineNew: string;
	lineReplace: string;
	lineCommitments: string;
	replaceCommitments: string;
	seeCommitments: string;
	save: string;
	replace: string;
	discard: string;
	saved: string;
	discarded: string;
	showingSaved: string;
	heading: string;
	countsAs: string;
	lifeAnswer: string;
	medicalAnswer: string;
	toCheck: (n: number) => string;
	tp1Yes: string;
	/** The result card's rules line, from the saved salary and from a link's (PM332-1). */
	rules: (year: number) => string;
	rulesFromLink: (year: number) => string;
	/** How PCB for the year starts while a link's salary shows (PM332-4). */
	pcbFromLink: string;
	/** From Commitments' line while a link's lines show (PM332-2). */
	answersFromLink: string;
	englishIn?: (text: string) => string[];
}

/** Saved Salary details: RM5,000 a month, single. */
const savedSalary = (zakat = false) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat,
			wifeDeduction: false,
			savedOn: "2026-06-05",
		}),
	);
/** Saved: a life policy (1), answered as life insurance, the last id given. */
const SAVED_LINE: Line = {
	id: 1,
	kind: "insurance",
	amount: 25_000,
	name: "Life policy",
	enteredIn: "2026-11",
};
const SAVED_ANSWER = { line: 1, kind: "insurance", countsAs: "lifeInsurance" };
const savedLines = () =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({ lines: [SAVED_LINE] }),
	);
const savedTax = () =>
	localStorage.setItem(
		taxStorageKey,
		JSON.stringify({ version: 1, years: {}, lines: [SAVED_ANSWER] }),
	);
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");

/** RM6,000 a month, single, with an insurance (1) and a house loan (2): spec #305's golden case. */
const LINK =
	"gross=6000&age=30&status=single&pay=insurance:250&loan=house:1850";

const sen = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");
const note = (name: string) =>
	read(document.querySelector(`[data-note="${name}"]`));
/** PCB for the year's row, its name, amount and how it's worked out. */
const pcbRow = () =>
	read(
		document.querySelector('[data-figure="pcb-year"]')?.parentElement ?? null,
	);

export function prefillCases(W: PrefillWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
		on2026Rules();
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearTax();
		clearCommitments();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	const band = () =>
		screen
			.getByRole("heading", { level: 2, name: W.bandTitle })
			.closest("section") as HTMLElement;
	const group = () =>
		screen
			.getByRole("heading", { level: 3, name: W.heading })
			.closest("section") as HTMLElement;
	const row = (id: number) =>
		document.querySelector(`[data-row="${id}"]`) as HTMLElement | null;
	const rowsIn = (list: string) =>
		[...document.querySelectorAll(`[data-list="${list}"] [data-row]`)].map(
			(el) => Number(el.getAttribute("data-row")),
		);
	const countsAs = (id: number) =>
		within(row(id) as HTMLElement).getByRole("button", {
			name: new RegExp(W.countsAs),
		});
	const option = (name: string) => {
		const found = screen.getAllByRole("option").find((o) => read(o) === name);
		if (!found) throw new Error(`No option ${name}`);
		return found;
	};

	describe(`${W.path}: from a prefilled link (#332)`, () => {
		it("a link with salary and commitments keys shows their figures and the band, and writes nothing", async () => {
			savedSalary();
			savedLines();
			savedTax();
			const before = localStorage.getItem(taxStorageKey);
			const { router, container } = await visit(`${W.path}#${LINK}`);
			// The band, as on Commitments: Replace, since saved details and lines exist.
			expect(read(band())).toBe(
				norm(
					`${W.bandTitle} ${W.lineReplace} ${W.replaceCommitments} ${W.replace} ${W.discard}`,
				),
			);
			// The link's salary: RM6,000 single, spec #305's golden case (../calculate.test.ts): PCB
			// RM2,490 for the year, RM2,451.50 after reliefs.
			expect(sen("pcb-year")).toBe("249000");
			expect(sen("tax-after")).toBe("245150");
			// The link's lines, not the saved one, all to check: the saved answer about the saved line
			// 1 isn't the link's line 1's, though both are insurance (#295.5).
			expect(rowsIn("to-check")).toEqual([1, 2]);
			expect(read(group())).not.toContain("Life policy");
			// Said to be the link's salary, and the answers here to stay with the link (PM332-1, -2, -4).
			expect(note("rules")).toBe(W.rulesFromLink(2026));
			expect(pcbRow()).toContain(W.pcbFromLink);
			expect(note("commitments-from-link")).toBe(W.answersFromLink);
			// Nothing written: the saved answer isn't dropped because the link's lines show.
			expect(localStorage.getItem(taxStorageKey)).toBe(before);
			// The link is cleared from the address.
			await waitFor(() => expect(router.state.location.hash).toBe(""));
			const page = read(container);
			if (W.englishIn) expect(W.englishIn(page)).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("an answer to a link's line stays in this tab; Discard drops it, and the saved line and answer show again", async () => {
			savedSalary();
			savedLines();
			savedTax();
			const before = localStorage.getItem(taxStorageKey);
			await visit(`${W.path}#${LINK}`);
			const user = userEvent.setup();
			const refund = Number(sen("refund"));
			await user.click(countsAs(1));
			await user.click(option(W.medicalAnswer));
			await waitFor(() => expect(rowsIn("checked")).toEqual([1]));
			expect(read(countsAs(1))).toContain(W.medicalAnswer);
			// It counts: RM3,000 of medical insurance at 11% (chargeable RM58,650) is RM330.
			expect(Number(sen("refund"))).toBe(refund + 33_000);
			expect(localStorage.getItem(taxStorageKey)).toBe(before);
			expect(sessionStorage.getItem(unsavedStorageKey)).toContain(
				"educationMedicalInsurance",
			);
			await user.click(within(band()).getByRole("button", { name: W.discard }));
			expect(
				await screen.findByText(W.discarded, { exact: false }),
			).toBeTruthy();
			expect(screen.getByText(W.showingSaved)).toBeTruthy();
			expect(sessionStorage.getItem(unsavedStorageKey)).toBeNull();
			expect(localStorage.getItem(taxStorageKey)).toBe(before);
			// The saved line, with its own answer.
			expect(rowsIn("checked")).toEqual([1]);
			expect(read(row(1))).toContain("Life policy");
			expect(read(countsAs(1))).toContain(W.lifeAnswer);
			expect(sen("pcb-year")).not.toBe("249000");
			expect(note("rules")).toBe(W.rules(2026));
			expect(pcbRow()).not.toContain(W.pcbFromLink);
			expect(
				document.querySelector('[data-note="commitments-from-link"]'),
			).toBeNull();
		});

		behaviour(
			"Replace keeps an answer under its line's saved id, above every id given",
			async () => {
				savedSalary();
				savedLines();
				savedTax();
				const { container } = await visit(`${W.path}#${LINK}`);
				const user = userEvent.setup();
				await user.click(countsAs(1));
				await user.click(option(W.medicalAnswer));
				await waitFor(() => expect(rowsIn("checked")).toEqual([1]));
				await user.click(
					within(band()).getByRole("button", { name: W.replace }),
				);
				expect(await screen.findByText(W.saved)).toBeTruthy();
				// The link's lines are saved as 2 and 3: 1 was given.
				expect(
					loadCommitments().lines.map(({ id, kind }) => [id, kind]),
				).toEqual([
					[2, "insurance"],
					[3, "house"],
				]);
				// The answer is kept under 2; the replaced line's answer is dropped, as on opening.
				await waitFor(() =>
					expect(kept().lines).toEqual([
						{
							line: 2,
							kind: "insurance",
							countsAs: "educationMedicalInsurance",
						},
					]),
				);
				expect(rowsIn("checked")).toEqual([2]);
				expect(rowsIn("to-check")).toEqual([3]);
				expect(read(countsAs(2))).toContain(W.medicalAnswer);
				// RM55,650.00 taxable: RM59,000.00 less RM350 of SOCSO and EIS and RM3,000 of insurance.
				expect(sen("tax-after")).toBe("212150");
				expect(sessionStorage.getItem(unsavedStorageKey)).toBeNull();
				expect(await axe(container)).toHaveNoViolations();
			},
		);

		it("with nothing saved: Save, and the page's own TP1 answer was saved all along", async () => {
			await visit(`${W.path}#${LINK}`);
			expect(read(band())).toBe(
				norm(`${W.bandTitle} ${W.lineNew} ${W.save} ${W.discard}`),
			);
			const user = userEvent.setup();
			// TP1 is the page's own, not the link's: saved as on any visit.
			await user.click(screen.getByRole("radio", { name: W.tp1Yes }));
			await waitFor(() => expect(kept().years[2026].tp1).toBe("yes"));
			await user.click(countsAs(2));
			const first = screen.getAllByRole("option")[0];
			await user.click(first);
			await waitFor(() => expect(rowsIn("checked")).toEqual([2]));
			expect(kept().lines).toBeUndefined();
			const figures = [sen("pcb-year"), sen("tax-after"), sen("refund")];
			await user.click(within(band()).getByRole("button", { name: W.save }));
			expect(await screen.findByText(W.saved)).toBeTruthy();
			expect(loadCommitments().lines.map(({ id }) => id)).toEqual([1, 2]);
			expect(kept().lines).toEqual([
				{ line: 2, kind: "house", countsAs: "firstHomeLoanInterest" },
			]);
			expect(kept().years[2026].tp1).toBe("yes");
			// Saved, the same figures: the salary, the lines and the answer are all kept.
			expect([sen("pcb-year"), sen("tax-after"), sen("refund")]).toEqual(
				figures,
			);
		});

		it("a link of commitments only: the saved salary's figures; with nothing asked here, the band points to Commitments", async () => {
			savedSalary();
			await visit(`${W.path}#loan=car:700`);
			expect(read(band())).toBe(
				norm(
					`${W.bandTitle} ${W.lineCommitments} ${W.seeCommitments} ${W.save} ${W.discard}`,
				),
			);
			expect(
				within(band()).getByRole("link", { name: W.seeCommitments }),
			).toHaveAttribute("href", W.commitmentsPath);
			// RM350 of SOCSO and EIS at the saved RM5,000's 6%: the car loan adds nothing.
			expect(sen("refund")).toBe("2100");
		});

		behaviour(
			"zakat that isn't the link's doesn't hide the way to its commitments (#656)",
			async () => {
				savedSalary(true);
				saveTax({
					version: 1,
					years: {
						2026: {
							entries: [
								{
									id: 1,
									relief: "zakat",
									amount: 1_400,
									name: "",
									zakatKind: "fitrah",
								},
							],
						},
					},
				});
				await visit(`${W.path}#loan=car:700`);
				within(band()).getByRole("link", { name: W.seeCommitments });
			},
		);

		behaviour(
			"opens on the link's year when the page offers it, never saved; Discard goes back to the default (CR332-2)",
			async () => {
				const { container } = await visit(
					`${W.path}#gross=6000&age=30&status=single&year=2025&loan=car:500`,
				);
				expect(screen.getByRole("radio", { name: "2025" })).toBeChecked();
				expect(note("rules")).toBe(W.rulesFromLink(2025));
				await userEvent
					.setup()
					.click(within(band()).getByRole("button", { name: W.discard }));
				expect(
					await screen.findByText(W.discarded, { exact: false }),
				).toBeTruthy();
				expect(screen.getByRole("radio", { name: "2026" })).toBeChecked();
				expect(await axe(container)).toHaveNoViolations();
			},
		);

		behaviour(
			"a link's year comes before the year chosen in this tab; Discard goes back to that one (#449)",
			async () => {
				// In the filing season, the default is 2025: the link's year too, and 2026 chosen earlier.
				vi.setSystemTime(new Date("2026-02-15T09:00:00"));
				sessionStorage.setItem("petawang-tax-year", "2026");
				await visit(`${W.path}#gross=6000&age=30&status=single&year=2025`);
				expect(screen.getByRole("radio", { name: "2025" })).toBeChecked();
				// Not kept until the person chooses it.
				expect(sessionStorage.getItem("petawang-tax-year")).toBe("2026");
				await userEvent
					.setup()
					.click(within(band()).getByRole("button", { name: W.discard }));
				expect(
					await screen.findByText(W.discarded, { exact: false }),
				).toBeTruthy();
				expect(screen.getByRole("radio", { name: "2026" })).toBeChecked();
			},
		);

		behaviour(
			"Save keeps the link's year for the visit, and writes no year",
			async () => {
				await visit(`${W.path}#gross=6000&age=30&status=single&year=2025`);
				await userEvent
					.setup()
					.click(within(band()).getByRole("button", { name: W.save }));
				expect(await screen.findByText(W.saved)).toBeTruthy();
				expect(screen.getByRole("radio", { name: "2025" })).toBeChecked();
				expect(note("rules")).toBe(W.rules(2025));
				expect(localStorage.getItem(salaryStorageKey)).not.toContain("2025");
				// For the visit: in this tab's sessionStorage, read again on the next visit (#449).
				expect(sessionStorage.getItem("petawang-tax-year")).toBe("2025");
			},
		);

		behaviour(
			"a year the page doesn't offer opens on the default",
			async () => {
				await visit(`${W.path}#gross=6000&age=30&status=single&year=2028`);
				expect(screen.getByRole("radio", { name: "2026" })).toBeChecked();
			},
		);

		behaviour(
			"zakat from the link's lines counts, once, and its answer stays with the link until Save (#653)",
			async () => {
				// A link's lines as edited on Commitments in this tab: a zakat payment of RM100 a month.
				keepUnsaved({
					values: { ...NO_VALUES, salary: 600_000, age: 30, status: "single" },
					notes: { unusable: false, askedYear: null },
					commitments: [
						{
							id: 1,
							kind: "otherPayment",
							purpose: "zakat",
							amount: 10_000,
							name: "",
							enteredIn: "2026-01",
						},
					],
				});
				await visit(W.path);
				expect(sen("zakat")).toBe("120000");
				const user = userEvent.setup();
				await user.click(
					screen.getByRole("button", { name: /How is it paid/ }),
				);
				await user.click(
					screen.getByRole("option", { name: "I pay it myself" }),
				);
				expect(sen("zakat-self")).toBe("120000");
				expect(loadCommitments().lines).toEqual([]);
				await user.click(within(band()).getByRole("button", { name: W.save }));
				expect(loadCommitments().lines).toMatchObject([{ zakatPaid: "self" }]);
			},
		);

		behaviour(
			"how the link's Salary zakat is paid is asked, and doesn't touch the saved answer until Save (#653)",
			async () => {
				saveSalaryPaid("payroll");
				keepUnsaved({
					values: {
						...NO_VALUES,
						salary: 600_000,
						age: 30,
						status: "single",
						zakat: true,
					},
					notes: { unusable: false, askedYear: null },
				});
				await visit(W.path);
				// RM108.50 a month; the saved answer was about the saved salary's.
				expect(sen("zakat")).toBe("130200");
				expect(
					document.querySelector('[data-note="zakat-unanswered"]'),
				).toBeTruthy();
				const user = userEvent.setup();
				await user.click(
					screen.getByRole("button", { name: /How is it paid/ }),
				);
				await user.click(
					screen.getByRole("option", { name: "I pay it myself" }),
				);
				expect(sen("zakat-self")).toBe("130200");
				expect(loadCommitments().salaryPaid).toBe("payroll");
				await user.click(within(band()).getByRole("button", { name: W.save }));
				expect(loadCommitments().salaryPaid).toBe("self");
			},
		);

		behaviour(
			"a year's own figure for the link's Salary zakat stays with the link until Save, then takes the saved one's place (#655)",
			async () => {
				savedSalary(true);
				const figures = () =>
					YEARS.map((year) => loadTax().record.years[year]?.salaryZakat);
				saveTax(
					YEARS.reduce(
						(record, year) => withYear(record, year, { salaryZakat: 10_000 }),
						emptyRecord(),
					),
				);
				keepUnsaved({
					values: {
						...NO_VALUES,
						salary: 600_000,
						age: 30,
						status: "single",
						zakat: true,
					},
					notes: { unusable: false, askedYear: null },
				});
				const { unmount } = await visit(W.path);
				// The link's own RM108.50 a month, not the saved figure.
				expect(sen("zakat")).toBe("130200");
				const user = userEvent.setup();
				await user.click(
					screen.getByRole("button", { name: /: Change the figure/ }),
				);
				const field = screen.getByRole("textbox", { name: /^Paid in/ });
				await user.clear(field);
				await user.type(field, "500{Enter}");
				expect(sen("zakat")).toBe("50000");
				expect(figures()).toEqual(YEARS.map(() => 10_000));
				unmount();
				await visit(W.path);
				expect(sen("zakat")).toBe("50000");
				await user.click(
					within(band()).getByRole("button", { name: W.replace }),
				);
				expect(sen("zakat")).toBe("50000");
				expect(figures().filter((figure) => figure !== undefined)).toEqual([
					50_000,
				]);
			},
		);

		behaviour(
			"a year's own figure for the link's Salary zakat goes when its option is turned off (#655)",
			async () => {
				keepUnsaved({
					values: {
						...NO_VALUES,
						salary: 600_000,
						age: 30,
						status: "single",
						zakat: true,
					},
					notes: { unusable: false, askedYear: null },
				});
				editUnsavedSalaryZakat({ 2026: 50_000 });
				expect(readUnsaved()?.salaryZakat?.[2026]).toBe(50_000);
				editUnsaved({ zakat: false });
				editUnsaved({ zakat: true });
				expect(readUnsaved()?.salaryZakat).toBeUndefined();
			},
		);

		behaviour(
			"a link that keeps the saved salary keeps what was said about its zakat (#655)",
			async () => {
				savedSalary(true);
				saveSalaryPaid("self");
				saveTax(withYear(emptyRecord(), 2026, { salaryZakat: 10_000 }));
				keepUnsaved({
					values: { ...NO_VALUES, age: 31 },
					notes: { unusable: false, askedYear: null },
				});
				saveUnsaved();
				expect(loadCommitments().salaryPaid).toBe("self");
				expect(loadTax().record.years[2026]?.salaryZakat).toBe(10_000);
			},
		);
	});
}

// Tests only (#329): the whole Tax relief page with donations, the TP1 question and zakat, in one
// language: the donation tile's two choices and its 10% limit, Limits used's donation rows, TP1 Yes,
// No and Not sure, zakat counted once and how it's paid, "How this is worked out", each answer kept
// per year, and the page without a salary. TaxReliefScreen.answers.test.tsx runs it in English and
// TaxReliefScreen.answers.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/tax-relief-copy.md (§3, §4, §5, §8, §9, §10) in its language. Every figure is
// worked by hand (../calculate.test.ts has the working).

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import {
	commitmentsStorageKey,
	loadCommitments,
	saveCommitments,
	saveSalaryPaid,
} from "#/commitments/storage";
import { norm, read } from "#/design-system/test/text";
import { recordState, TELLS_THE_PERSON } from "#/guides/test/names";
import { shownDetails } from "#/salary/shown";
import { clear, type Saved, salaryStorageKey, save } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
import {
	clearTax,
	loadTax,
	saveTax,
	taxStorageKey,
	withOverride,
	withYear,
} from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface AnswersWords {
	path: string;
	add: string;
	save: string;
	saveChanges: string;
	amount: (year: number) => string;
	edit: (name: string) => string;
	year: string;
	limitsTitle: string;
	donations: string;
	donationsHint: string;
	donationsNote: string;
	kind: string;
	approved: string;
	government: string;
	errorKind: string;
	errorEmpty: string;
	/** "10% of {salaryYear} is {cap}". */
	donationLimit: (salaryYear: string, cap: string) => string;
	donationNoSalary: string;
	limitsDonations: (used: string, cap: string) => string;
	limitsDonationsNoSalary: (amount: string) => string;
	limitsDonationsGov: (amount: string) => string;
	reached: string;
	over: (over: string) => string;
	here: (name: string, amount: string) => string;
	tp1Question: string;
	tp1Yes: string;
	tp1No: string;
	tp1NotSure: string;
	tp1What: string;
	tp1NotSureNote: string;
	tp1Donations: string;
	resultTp1Yes: string;
	resultNone: string;
	pcbYear: string;
	pcbSalary: (pcb: string) => string;
	pcbTp1: (pcb: string) => string;
	pcbZakat: (pcb: string, zakat: string) => string;
	/** The Zakat card's heading, its line, and its words for how one is paid (zakat-copy.md). */
	zakat: string;
	zakatIntro: string;
	zakatQuestion: string;
	zakatPayroll: string;
	zakatSelf: string;
	/** Salary's zakat as its row reads, and as its question names it. */
	zakatSalaryRow: string;
	zakatSalaryName: string;
	/** The card's totals for Salary's RM1,302, by how it's paid, and while it isn't answered. */
	zakatTotals: { payroll: string; self: string; unanswered: string };
	/** The whole card with every kind of row, more than the tax, one through the employer yearly. */
	zakatMany: string[];
	/** Zakat paid once (#656): its tile and form, and its row on the Zakat card. */
	zakatOnce: {
		tile: string;
		hint: string;
		regular: string;
		which: string;
		kinds: string[];
		asnbHint: string;
		kwsp: string;
		tabungHaji: string;
		cardRow: string;
	};
	/** A zakat's figure changed for one year (#655): Salary's, unless a name is given. */
	zakatChange: {
		button: string;
		field: string;
		zero: string;
		doneSalary: string;
		doneLine: string;
		toSalary: string;
		toCommitments: string;
	};
	taxAfterNote: string;
	taxAfterNoteZakat: string;
	sourcesChecked: string;
	ppzSource: string;
	ppzChecked: string;
	/** LHDN's Form BE notes, as listed, with their checked day (#653). */
	formBe: string;
	working: string;
	/** The rebates row's label, by the rebates in it (CR329-4). */
	rebates: {
		none: string;
		self: string;
		withSpouse: string;
		zakat: string;
	};
	/** Each row of "How this is worked out" with its amount, in order, then the salary-only line. */
	workingRows: (amounts: string[], rebates: string) => string;
	advice: RegExp;
	/** On a Malay page, the English strings of the wording modules found in its text. */
	englishIn?: (text: string) => string[];
}

const savedSalary = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 600_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
			...record,
		}),
	);
const savedTax = (years: Record<string, unknown>) =>
	localStorage.setItem(taxStorageKey, JSON.stringify({ version: 1, years }));

/** The golden's entries: RM3,000 of life insurance and RM1,000 to an approved body. */
const GOLDEN = [
	{ id: 1, relief: "lifeInsurance", amount: 300_000, name: "" },
	{
		id: 2,
		relief: "donations",
		amount: 100_000,
		name: "",
		donation: "approvedBody",
	},
];

const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);
const sen = (name: string) => figure(name)?.getAttribute("data-sen");
/** A field's accessible description, with the money's no-break space read as a space. */
const description = (field: HTMLElement) =>
	norm(
		(field.getAttribute("aria-describedby") ?? "")
			.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" "),
	).replaceAll("⁠", "");

export function answersCases(W: AnswersWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearTax();
		localStorage.clear();
	});

	const visit = () => openPage(W.path);

	const tp1Group = () =>
		screen.getByRole("radiogroup", { name: W.tp1Question });
	/** A radio group's card: the group and the lines beside it. */
	const cardOf = (group: HTMLElement) =>
		group.parentElement?.closest("div") as HTMLElement;
	/** The Zakat card, when it shows. */
	const zakatCard = () =>
		screen
			.queryByRole("heading", { level: 3, name: W.zakat })
			?.closest("section") ?? null;
	/** What the card comes to, under its list. */
	const totals = () =>
		read(zakatCard()?.querySelector("ul")?.nextElementSibling);
	/** A zakat's button for how it's paid, by the name it goes by. */
	const paidButton = (name: string) =>
		within(zakatCard() as HTMLElement).getByRole("button", {
			name: new RegExp(`${name}: ${W.zakatQuestion.replace("?", "\\?")}`),
		});
	const payBy = async (
		user: ReturnType<typeof userEvent.setup>,
		name: string,
		how: string,
	) => {
		await user.click(paidButton(name));
		await user.click(screen.getByRole("option", { name: how }));
	};
	const zakatLine = (more: Partial<Line> = {}): Line => ({
		id: 1,
		kind: "otherPayment",
		amount: 12_000,
		name: "",
		enteredIn: "2026-01",
		purpose: "zakat",
		...more,
	});
	const sheet = () => screen.getByRole("dialog");
	const pcbNote = () =>
		read(figure("pcb-year")?.parentElement ?? null).replace(
			/^.*?RM\s\S+\s/,
			"",
		);
	const pageText = () => read(document.body);
	const taxAfterNote = () =>
		read(figure("tax-after")?.parentElement ?? null).replace(
			/^.*?RM\s\S+\s/,
			"",
		);
	const working = () => document.querySelector("[data-working]");
	const label = (id: string) => read(figure(id)?.firstElementChild ?? null);

	async function openDonation(user: ReturnType<typeof userEvent.setup>) {
		await user.click(screen.getByRole("button", { name: W.add }));
		await user.click(
			within(sheet()).getByRole("button", { name: W.donations }),
		);
	}

	describe(`${W.path}: donations, TP1 and zakat (#329)`, () => {
		it("golden: RM6,000 single, SOCSO and EIS, RM3,000 life insurance and RM1,000 donated: RM2,011.50, and How this is worked out", async () => {
			savedSalary();
			savedTax({ 2026: { entries: GOLDEN } });
			const { container } = await visit();
			expect(sen("tax-after")).toBe("201150");
			expect(sen("pcb-year")).toBe("249000");
			expect(sen("refund")).toBe("47850");
			expect(pcbNote()).toBe(W.pcbSalary("RM 207.50"));
			const user = userEvent.setup();
			await user.click(screen.getByRole("button", { name: W.working }));
			expect(read(working()?.parentElement ?? null)).toBe(
				norm(
					W.workingRows(
						[
							"RM 72,000.00",
							"RM 1,000.00",
							"RM 71,000.00",
							"RM 16,350.00",
							"RM 54,650.00",
							"RM 2,011.50",
							"RM 0.00",
							"RM 2,011.50",
							"RM 2,490.00",
							"RM 478.50",
						],
						W.rebates.none,
					),
				),
			);
			// Each number is kept whole: it never breaks inside (QA329-1).
			const numbers = [...(working()?.querySelectorAll("[data-number]") ?? [])];
			expect(numbers).toHaveLength(10);
			for (const number of numbers)
				expect(number.className).toContain("whitespace-nowrap");
			const page = read(container);
			expect(page).not.toMatch(TELLS_THE_PERSON);
			expect(page).not.toMatch(W.advice);
			expect(recordState(page)).toEqual([]);
			if (W.englishIn) expect(W.englishIn(page)).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("the RM35,000 edge in How this is worked out: RM660 becomes RM200, the RM400 rebate shown apart", async () => {
			savedSalary({ salary: 375_000, age: 62 });
			savedTax({
				2026: {
					entries: [
						{
							id: 1,
							relief: "donations",
							amount: 100_000,
							name: "",
							donation: "government",
						},
					],
				},
			});
			await visit();
			expect(sen("chargeable")).toBe("3500000");
			expect(sen("tax-at-rates")).toBe("60000");
			expect(sen("rebates")).toBe("40000");
			expect(sen("tax-after")).toBe("20000");
			// PCB RM55.00 a month on RM36,000 chargeable: RM660 a year, so RM460 back.
			expect(sen("refund")).toBe("46000");
			expect(label("rebates")).toBe(W.rebates.self);
		});

		it("the donation tile: its choice is asked first and needed, the 10% limit shows, and both kinds go to Limits used", async () => {
			savedSalary();
			const { container } = await visit();
			const user = userEvent.setup();
			await openDonation(user);
			const form = sheet();
			expect(form).toHaveAccessibleName(W.donations);
			const choices = within(form).getByRole("radiogroup", { name: W.kind });
			expect(
				within(choices)
					.getAllByRole("radio")
					.map((r) => r.closest("label")?.textContent),
			).toEqual([W.approved, W.government]);
			// Focus starts on the choice; the note says donations only count at filing.
			await waitFor(() =>
				expect(
					within(choices).getByRole("radio", { name: W.approved }),
				).toHaveFocus(),
			);
			expect(read(form)).toContain(W.donationsNote);
			const amount = within(form).getByRole("textbox", {
				name: W.amount(2026),
			});
			expect(description(amount)).toContain(W.donationsHint);
			// Save with nothing: the choice is asked for first, then the amount.
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(read(choices)).toContain(W.errorKind);
			expect(
				within(choices).getByRole("radio", { name: W.approved }),
			).toHaveFocus();
			expect(localStorage.getItem(taxStorageKey)).toBeNull();
			await user.click(
				within(choices).getByRole("radio", { name: W.approved }),
			);
			expect(read(choices)).not.toContain(W.errorKind);
			expect(read(form)).toContain(
				W.donationLimit("RM 72,000.00", "RM 7,200.00"),
			);
			expect(description(amount)).toContain(
				W.donationLimit("RM 72,000.00", "RM 7,200.00"),
			);
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(description(amount)).toContain(W.errorEmpty);
			await user.type(amount, "8000");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			// To the government: no limit line.
			await openDonation(user);
			const second = sheet();
			await user.click(
				within(second).getByRole("radio", { name: W.government }),
			);
			expect(second.querySelector('[data-note^="donation"]')).toBeNull();
			await user.type(
				within(second).getByRole("textbox", { name: W.amount(2026) }),
				"500",
			);
			await user.click(within(second).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

			const list = screen
				.getAllByRole("listitem")
				.filter((li) => li.hasAttribute("data-relief"))
				.map(read);
			expect(list).toEqual([
				`${W.donations} ${W.approved} RM 8,000.00`,
				`${W.donations} ${W.government} RM 500.00`,
			]);
			const limits = screen.getByRole("region", { name: W.limitsTitle });
			expect(within(limits).getAllByRole("listitem").map(read)).toEqual([
				norm(
					`${W.limitsDonations("RM 7,200.00", "RM 7,200.00")} ${W.reached} ${W.over("RM 800.00")} ${W.here(W.donations, "RM 8,000.00")}`,
				),
				norm(
					`${W.limitsDonationsGov("RM 500.00")} ${W.here(W.donations, "RM 500.00")}`,
				),
			]);
			// RM72,000 less RM7,700 donated and RM13,350 of reliefs: RM50,950, so RM1,604.50.
			expect(sen("tax-after")).toBe("160450");
			expect(kept().years[2026].entries).toEqual([
				{
					id: 1,
					relief: "donations",
					amount: 800_000,
					name: "",
					donation: "approvedBody",
				},
				{
					id: 2,
					relief: "donations",
					amount: 50_000,
					name: "",
					donation: "government",
				},
			]);
			// Edit: the choice comes back as saved, and can change.
			await user.click(
				screen.getAllByRole("button", { name: W.edit(W.donations) })[1],
			);
			const edit = sheet();
			expect(
				within(edit).getByRole("radio", { name: W.government }),
			).toBeChecked();
			await waitFor(() =>
				expect(
					within(edit).getByRole("radio", { name: W.government }),
				).toHaveFocus(),
			);
			await user.click(within(edit).getByRole("radio", { name: W.approved }));
			await user.click(
				within(edit).getByRole("button", { name: W.saveChanges }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept().years[2026].entries[1].donation).toBe("approvedBody");
			const page = read(container);
			expect(page).not.toMatch(W.advice);
			if (W.englishIn) expect(W.englishIn(page)).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("TP1: the question; Yes puts every relief but donations in PCB, so only the donation comes back; Not sure is No; kept per year", async () => {
			savedSalary();
			savedTax({ 2026: { entries: GOLDEN } });
			const { container } = await visit();
			const group = tp1Group();
			expect(
				within(group)
					.getAllByRole("radio")
					.map((r) => [
						r.closest("label")?.textContent,
						(r as HTMLInputElement).checked,
					]),
			).toEqual([
				[W.tp1Yes, false],
				[W.tp1No, false],
				[W.tp1NotSure, false],
			]);
			expect(description(group)).toBe(W.tp1What);
			expect(read(cardOf(group))).toBe(
				norm(
					`${W.tp1Question} ${W.tp1Yes} ${W.tp1No} ${W.tp1NotSure} ${W.tp1What} ${W.tp1Donations}`,
				),
			);
			// The question is the card's heading (QA329-3), and names the group.
			expect(
				screen.getByRole("heading", { level: 3, name: W.tp1Question }),
			).toBeInTheDocument();
			const user = userEvent.setup();
			await user.click(within(group).getByRole("radio", { name: W.tp1Yes }));
			// PCB RM2,121.50 ÷ 12 = RM176.79, up to RM176.80 a month (#443); the 12 months come to
			// RM2,121.50 (CR443-2); tax RM2,011.50.
			expect(sen("pcb-year")).toBe("212150");
			expect(sen("tax-after")).toBe("201150");
			expect(sen("refund")).toBe("11000");
			expect(pcbNote()).toBe(W.pcbTp1("RM 176.80"));
			expect(pageText()).toContain(W.resultTp1Yes);
			expect(kept().years[2026].tp1).toBe("yes");
			expect(await axe(container)).toHaveNoViolations();

			await user.click(
				within(group).getByRole("radio", { name: W.tp1NotSure }),
			);
			expect(read(cardOf(group))).toContain(W.tp1NotSureNote);
			expect(sen("pcb-year")).toBe("249000");
			expect(pageText()).not.toContain(W.resultTp1Yes);
			expect(kept().years[2026].tp1).toBe("notSure");

			// 2025 is its own year: unanswered, so worked out as No.
			await user.click(
				within(screen.getByRole("radiogroup", { name: W.year })).getByRole(
					"radio",
					{ name: "2025" },
				),
			);
			expect(
				within(tp1Group())
					.getAllByRole("radio")
					.some((r) => (r as HTMLInputElement).checked),
			).toBe(false);
			expect(read(cardOf(tp1Group()))).not.toContain(W.tp1NotSureNote);
			await user.click(
				within(tp1Group()).getByRole("radio", { name: W.tp1Yes }),
			);
			expect(kept().years[2025]).toEqual({ entries: [], tp1: "yes" });
			expect(kept().years[2026].tp1).toBe("notSure");
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
		});

		behaviour(
			"TP1 Yes with nothing to file for: the TP1 line, not 'No refund'",
			async () => {
				savedSalary();
				savedTax({
					2026: {
						tp1: "yes",
						entries: [
							{ id: 1, relief: "lifeInsurance", amount: 300_000, name: "" },
						],
					},
				});
				await visit();
				// PCB's round-up to 5 sen evens out over the year (CR443-2): nothing back.
				expect(sen("refund")).toBe("0");
				expect(pageText()).toContain(W.resultTp1Yes);
				expect(pageText()).not.toContain(W.resultNone);
			},
		);

		it("zakat from Salary: unanswered counts nothing, through the employer adds nothing, paid by the person comes back (#653)", async () => {
			savedSalary({ zakat: true });
			const { container } = await visit();
			expect(read(zakatCard())).toContain(W.zakatIntro);
			expect(read(zakatCard())).toContain(W.zakatSalaryRow);
			expect(totals()).toBe(W.zakatTotals.unanswered);
			expect(sen("refund")).toBe("3850");
			expect(sen("pcb-year")).toBe("249000");
			// Unanswered, zakat counts nothing, so the note doesn't name it (PM329-1).
			expect(taxAfterNote()).toBe(W.taxAfterNote);
			// With zakat, PPZ's source shows, with its own checked day (PM329-3).
			expect(pageText()).toContain(
				`${W.sourcesChecked} ${W.ppzSource} ${W.ppzChecked} ${W.formBe}`,
			);
			const user = userEvent.setup();
			await payBy(user, W.zakatSalaryName, W.zakatPayroll);
			// (RM207.50 − RM108.50) a month: RM1,188 in the year; RM2,451.50 − RM1,302 = RM1,149.50.
			expect(sen("pcb-year")).toBe("118800");
			expect(sen("tax-after")).toBe("114950");
			expect(sen("refund")).toBe("3850");
			expect(pcbNote()).toBe(W.pcbZakat("RM 207.50", "RM 108.50"));
			expect(taxAfterNote()).toBe(W.taxAfterNoteZakat);
			expect(totals()).toBe(W.zakatTotals.payroll);
			expect(loadCommitments().salaryPaid).toBe("payroll");
			expect(await axe(container)).toHaveNoViolations();
			await payBy(user, W.zakatSalaryName, W.zakatSelf);
			expect(sen("pcb-year")).toBe("249000");
			expect(sen("tax-after")).toBe("114950");
			expect(sen("refund")).toBe("134050");
			expect(totals()).toBe(W.zakatTotals.self);
			expect(loadCommitments().salaryPaid).toBe("self");
			// How this is worked out: the rebates are the zakat, and the row says so.
			expect(sen("rebates")).toBe("130200");
			expect(label("rebates")).toBe(W.rebates.zakat);
			// The same figure both ways (QA329-2).
			expect(sen("zakat")).toBe("130200");
			const page = read(container);
			expect(page).not.toMatch(TELLS_THE_PERSON);
			if (W.englishIn) expect(W.englishIn(page)).toEqual([]);
			// The other year has the same answer, in place of one answer a year.
			await user.click(screen.getByRole("radio", { name: "2025" }));
			expect(read(paidButton(W.zakatSalaryName))).toContain(W.zakatSelf);
		});

		it("lists each zakat, with its year and how it's paid; says so above the tax, and when the employer's isn't monthly (#653)", async () => {
			savedSalary();
			// RM3,000 + RM600 + RM120 = RM3,720 a year, above the RM2,451.50 tax.
			saveCommitments([
				zakatLine({
					zakatKind: "savings",
					name: "Tabung",
					often: "yearly",
					amount: 300_000,
					zakatPaid: "self",
				}),
				zakatLine({
					id: 2,
					zakatKind: "business",
					often: "quarterly",
					amount: 15_000,
					zakatPaid: "payroll",
				}),
				zakatLine({ id: 3, zakatKind: "fitrah", often: "yearly" }),
			]);
			const { container } = await visit();
			expect(read(zakatCard())).toBe(norm(W.zakatMany.join(" ")));
			// Fitrah is always the person's own, so it isn't asked.
			expect(
				within(zakatCard() as HTMLElement).getAllByRole("button", {
					name: new RegExp(W.zakatQuestion.replace("?", "\\?")),
				}),
			).toHaveLength(2);
			expect(sen("tax-after")).toBe("0");
			expect(await axe(container)).toHaveNoViolations();
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
		});

		it("a zakat's figure is changed for one year, RM 0 when it wasn't paid, and put back; the other year and what's saved elsewhere don't change (#655)", async () => {
			const gold = zakatLine({
				zakatKind: "gold",
				name: "Tabung",
				zakatPaid: "self",
			});
			savedSalary({ zakat: true });
			saveSalaryPaid("payroll");
			saveCommitments([gold]);
			const kept = localStorage.getItem(commitmentsStorageKey);
			const { container } = await visit();
			const user = userEvent.setup();
			const C = W.zakatChange;
			const change = (name: string, button: string) =>
				within(zakatCard() as HTMLElement).getByRole("button", {
					name: new RegExp(`^${name}: ${button}$`),
				});
			const set = async (name: string, ringgit: string) => {
				await user.click(change(name, C.button));
				const field = screen.getByRole("textbox", { name: C.field });
				expect(description(field)).toContain(C.zero);
				await user.clear(field);
				await user.type(field, ringgit);
				expect(await axe(container)).toHaveNoViolations();
				await user.click(screen.getByRole("button", { name: W.save }));
			};
			// RM600 through the employer is RM50 a month: PCB is (RM207.50 − RM50) × 12 = RM1,890. Tax
			// is RM2,451.50 − RM600 − RM1,440 = RM411.50, so RM1,478.50 comes back.
			await set(W.zakatSalaryName, "600");
			expect(sen("zakat-payroll")).toBe("60000");
			expect(sen("pcb-year")).toBe("189000");
			expect(sen("refund")).toBe("147850");
			expect(read(zakatCard())).toContain(C.doneSalary);
			// The gold wasn't paid: RM1,890 − (RM2,451.50 − RM600) = RM38.50. It stays listed.
			await set("Tabung", "0");
			expect(sen("zakat")).toBe("60000");
			expect(sen("refund")).toBe("3850");
			expect(read(zakatCard())).toContain(C.doneLine);
			expect(await axe(container)).toHaveNoViolations();
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
			// The other year is as it was, and so is what Commitments and Salary keep.
			await user.click(screen.getByRole("radio", { name: "2025" }));
			expect(sen("zakat")).toBe(String(130_200 + 144_000));
			expect(localStorage.getItem(commitmentsStorageKey)).toBe(kept);
			await user.click(screen.getByRole("radio", { name: "2026" }));
			await user.click(change("Tabung", C.toCommitments));
			await user.click(change(W.zakatSalaryName, C.toSalary));
			expect(sen("zakat")).toBe(String(130_200 + 144_000));
			// PCB RM99 a month; zakat is above the tax, so all of it comes back.
			expect(sen("refund")).toBe("118800");
		});

		behaviour(
			"a zakat's own figure for the year goes as soon as the zakat does, so it isn't there when it comes back (#655)",
			async () => {
				const gold = zakatLine({ zakatKind: "gold", zakatPaid: "self" });
				savedSalary({ zakat: true });
				saveSalaryPaid("self");
				saveCommitments([gold]);
				const change = () =>
					saveTax(
						withYear(withOverride(loadTax().record, 2026, gold, 0), 2026, {
							salaryZakat: 50_000,
						}),
					);
				change();
				const changed = await visit();
				expect(sen("zakat")).toBe("50000");
				changed.unmount();
				// Its option off and on again in Salary, with Tax relief not opened between.
				const { saved } = shownDetails().saved as { saved: Saved };
				save({ ...saved, zakat: false });
				save(saved);
				const back = await visit();
				expect(sen("zakat")).toBe("130200");
				back.unmount();
				// A zakat pendapatan typed in Commitments and removed again.
				change();
				saveCommitments([gold, zakatLine({ id: 2, zakatKind: "pendapatan" })]);
				saveCommitments([]);
				const without = await visit();
				expect(sen("zakat")).toBe("130200");
				without.unmount();
				saveCommitments([gold]);
				await visit();
				expect(sen("zakat")).toBe(String(130_200 + 144_000));
			},
		);

		it("zakat paid once is added with nothing in Commitments, asks how it's paid only where it can differ, and shows on the card (#656)", async () => {
			savedSalary();
			const O = W.zakatOnce;
			const { container } = await visit();
			const user = userEvent.setup();
			await user.click(screen.getByRole("button", { name: W.add }));
			const tile = within(sheet()).getByRole("button", { name: O.tile });
			expect(description(tile)).toBe(O.hint);
			await user.click(tile);
			expect(
				within(sheet()).getByRole("heading", { name: O.tile }),
			).toBeInTheDocument();
			for (const note of [O.regular, O.kwsp, O.tabungHaji])
				expect(read(sheet())).toContain(note);
			const kinds = within(sheet()).getByRole("radiogroup", { name: O.which });
			expect(
				within(kinds)
					.getAllByRole("radio")
					.map((radio) => read(radio.closest("label"))),
			).toEqual(O.kinds);
			const save = () =>
				user.click(within(sheet()).getByRole("button", { name: W.save }));
			await save();
			expect(read(sheet())).toContain(W.errorKind);
			expect(read(sheet())).toContain(W.errorEmpty);
			expect(within(kinds).getAllByRole("radio")[0]).toHaveFocus();
			expect(await axe(sheet())).toHaveNoViolations();
			if (W.englishIn) expect(W.englishIn(read(sheet()))).toEqual([]);
			const pick = (name: string) =>
				user.click(within(sheet()).getByRole("radio", { name }));
			const asked = () =>
				within(sheet()).queryByRole("radiogroup", { name: W.zakatQuestion });
			await pick(O.kinds[0]);
			expect(asked()).toBeNull();
			await pick(O.kinds[8]);
			expect(asked()).toBeNull();
			expect(read(sheet())).toContain(O.asnbHint);
			await pick(O.kinds[6]);
			expect(read(sheet())).not.toContain(O.asnbHint);
			expect(asked()).not.toBeNull();
			await pick(W.zakatPayroll);
			const amount = () =>
				within(sheet()).getByRole("textbox", { name: W.amount(2026) });
			await user.type(amount(), "600");
			await save();
			// RM50 a month through the employer: PCB (RM207.50 − RM50) × 12; tax RM2,451.50 − RM600.
			expect(sen("zakat-payroll")).toBe("60000");
			expect(sen("pcb-year")).toBe("189000");
			expect(sen("refund")).toBe("3850");
			expect(read(zakatCard()?.querySelector("li") ?? null)).toBe(O.cardRow);
			expect(await axe(container)).toHaveNoViolations();
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
			// Edited: the notes for adding are gone. Paid by the person: RM2,490 − RM1,851.50.
			await user.click(
				screen.getByRole("button", { name: W.edit(O.kinds[6]) }),
			);
			for (const note of [O.regular, O.kwsp, O.tabungHaji])
				expect(read(sheet())).not.toContain(note);
			await pick(W.zakatSelf);
			await user.click(
				within(sheet()).getByRole("button", { name: W.saveChanges }),
			);
			expect(sen("refund")).toBe("63850");
			expect(kept().years[2026].entries).toEqual([
				{
					id: 1,
					relief: "zakat",
					amount: 60_000,
					name: "",
					zakatKind: "epfWithdrawal",
					zakatPaid: "self",
				},
			]);
		});

		behaviour(
			"zakat paid once without a salary is listed, with no card, and is removed where it was added (#656)",
			async () => {
				savedTax({
					2026: {
						entries: [
							{
								id: 1,
								relief: "zakat",
								amount: 1_400,
								name: "Ramadan",
								zakatKind: "fitrah",
							},
						],
					},
				});
				await visit();
				expect(zakatCard()).toBeNull();
				expect(read(document.getElementById("relief-entry-1"))).toBe(
					"Ramadan Fitrah Zakat paid once RM 14.00",
				);
				const user = userEvent.setup();
				await user.click(screen.getByRole("button", { name: "Edit Ramadan" }));
				await user.click(
					screen.getByRole("button", { name: "Remove this entry" }),
				);
				expect(read(sheet())).toContain("Remove Ramadan?");
				await user.click(screen.getByRole("button", { name: "Remove" }));
				expect(document.getElementById("relief-entry-1")).toBeNull();
				expect(screen.getByRole("button", { name: W.add })).toHaveFocus();
			},
		);

		behaviour(
			"zakat paid once, saved with no answer, asks how it's paid before it saves; its form closes when another tab removes it (#656)",
			async () => {
				savedSalary();
				const arrears = {
					id: 1,
					relief: "zakat",
					amount: 12_000,
					name: "",
					zakatKind: "arrears",
				};
				savedTax({ 2026: { entries: [arrears] } });
				await visit();
				expect(read(zakatCard())).toContain(
					"RM 120.00, not counted until you choose how it's paid",
				);
				const user = userEvent.setup();
				const edit = () =>
					user.click(
						screen.getByRole("button", { name: "Edit Arrears (qadha)" }),
					);
				const save = () =>
					user.click(
						within(sheet()).getByRole("button", { name: W.saveChanges }),
					);
				await edit();
				await save();
				expect(read(sheet())).toContain("Please choose how it's paid");
				const payroll = within(sheet()).getByRole("radio", {
					name: W.zakatPayroll,
				});
				expect(payroll).toHaveFocus();
				await user.click(payroll);
				await save();
				expect(sen("zakat-payroll")).toBe("12000");
				expect(read(zakatCard())).toContain("If you declared this late");
				await edit();
				savedTax({ 2026: { entries: [] } });
				act(() => {
					window.dispatchEvent(
						new StorageEvent("storage", { key: taxStorageKey }),
					);
				});
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(zakatCard()).toBeNull();
			},
		);

		behaviour(
			"Back from zakat paid once goes to its choice in the list (#656)",
			async () => {
				await visit();
				const user = userEvent.setup();
				await user.click(screen.getByRole("button", { name: W.add }));
				const tile = () =>
					within(sheet()).getByRole("button", { name: W.zakatOnce.tile });
				await user.click(tile());
				await user.click(
					within(sheet()).getByRole("button", { name: "Back to the reliefs" }),
				);
				expect(tile()).toHaveFocus();
			},
		);

		behaviour(
			"a zakat pendapatan line is counted, not Salary's as well, and its answer is kept with it in Commitments (#653)",
			async () => {
				savedSalary({ zakat: true });
				saveCommitments([zakatLine({ zakatKind: "pendapatan" })]);
				await visit();
				expect(
					within(zakatCard() as HTMLElement).getAllByRole("listitem"),
				).toHaveLength(1);
				expect(sen("zakat")).toBe("144000");
				await payBy(userEvent.setup(), W.zakatSalaryName, W.zakatSelf);
				expect(sen("tax-after")).toBe(String(245_150 - 144_000));
				expect(loadCommitments().lines).toEqual([
					zakatLine({ zakatKind: "pendapatan", zakatPaid: "self" }),
				]);
				expect(loadCommitments().salaryPaid).toBeUndefined();
			},
		);

		behaviour(
			"yearly zakat the person pays, beside a monthly one through the employer, says nothing about declaring it late (#653)",
			async () => {
				savedSalary();
				saveCommitments([
					zakatLine({
						zakatKind: "gold",
						often: "yearly",
						zakatPaid: "self",
					}),
					zakatLine({ id: 2, zakatKind: "other", zakatPaid: "payroll" }),
				]);
				await visit();
				expect(sen("zakat-self")).toBe("12000");
				expect(sen("zakat-payroll")).toBe("144000");
				expect(read(zakatCard())).not.toContain("declared this late");
			},
		);

		behaviour(
			"yearly zakat through the employer that wasn't paid that year says nothing about declaring it late (#655)",
			async () => {
				savedSalary();
				const yearly = zakatLine({
					zakatKind: "gold",
					often: "yearly",
					zakatPaid: "payroll",
				});
				saveCommitments([
					yearly,
					zakatLine({ id: 2, zakatKind: "other", zakatPaid: "payroll" }),
				]);
				const { unmount } = await visit();
				expect(read(zakatCard())).toContain("declared this late");
				unmount();
				saveTax(withOverride(loadTax().record, 2026, yearly, 0));
				await visit();
				expect(read(zakatCard())).not.toContain("declared this late");
			},
		);

		behaviour(
			"an answer the browser won't keep shows, and the page says it isn't kept (#653)",
			async () => {
				savedSalary({ zakat: true });
				saveCommitments([zakatLine({ zakatKind: "gold", zakatPaid: "self" })]);
				await visit();
				const write = vi
					.spyOn(localStorage, "setItem")
					.mockImplementation(() => {
						throw new DOMException("Full", "QuotaExceededError");
					});
				await payBy(userEvent.setup(), W.zakatSalaryName, W.zakatSelf);
				expect(sen("zakat-self")).toBe(String(130_200 + 144_000));
				expect(pageText()).toContain("This browser isn't saving details");
				write.mockRestore();
			},
		);

		behaviour(
			"zakat put on Form TP1: the employer's answer, so with TP1 Yes it adds nothing to the refund (CR329-1)",
			async () => {
				savedSalary();
				// Paid straight to the zakat body, RM108.50 a month, and declared on Form TP1.
				saveCommitments([
					zakatLine({ zakatKind: "pendapatan", amount: 10_850 }),
				]);
				savedTax({ 2026: { entries: [], tp1: "yes" } });
				await visit();
				const before = sen("refund");
				await payBy(userEvent.setup(), W.zakatSalaryName, W.zakatPayroll);
				expect(sen("refund")).toBe(before);
			},
		);

		behaviour("no zakat, no card, and no PPZ source", async () => {
			savedSalary();
			await visit();
			expect(zakatCard()).toBeNull();
			expect(figure("zakat")).toBeNull();
			expect(pageText()).not.toContain(W.ppzSource);
			expect(pageText()).toContain(W.sourcesChecked);
			expect(taxAfterNote()).toBe(W.taxAfterNote);
		});

		it("a spouse at home under RM35,000 chargeable: the rebates row names the RM800 (CR329-4)", async () => {
			savedSalary({ salary: 350_000, status: "married-spouse-not-working" });
			await visit();
			expect(label("rebates")).toBe(W.rebates.withSpouse);
			expect(Number(sen("rebates"))).toBeGreaterThan(0);
		});

		it("without a salary: no TP1 question or Zakat card, and the donation's limit waits for the salary", async () => {
			const { container } = await visit();
			expect(
				screen.queryByRole("radiogroup", { name: W.tp1Question }),
			).toBeNull();
			expect(zakatCard()).toBeNull();
			const user = userEvent.setup();
			await openDonation(user);
			const form = sheet();
			await user.click(within(form).getByRole("radio", { name: W.approved }));
			expect(read(form)).toContain(W.donationNoSalary);
			await user.type(
				within(form).getByRole("textbox", { name: W.amount(2026) }),
				"1000",
			);
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			const limits = screen.getByRole("region", { name: W.limitsTitle });
			expect(within(limits).getAllByRole("listitem").map(read)).toEqual([
				norm(
					`${W.limitsDonationsNoSalary("RM 1,000.00")} ${W.donationNoSalary} ${W.here(W.donations, "RM 1,000.00")}`,
				),
			]);
			expect(figure("refund")).toBeNull();
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});
	});
}

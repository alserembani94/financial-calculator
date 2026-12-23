// Tests only (#328): the whole Tax relief page with Other reliefs, a relief's kinds and their
// sub-limits, a yes for a registered disabled person, alimony beside the spouse relief, and an
// entry that isn't a relief in the chosen year. TaxReliefScreen.other.test.tsx runs it in English
// and TaxReliefScreen.other.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/tax-relief-copy.md (§7, §8, §9) in its language. Every figure is worked by hand
// (../calculate.test.ts has the working).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { TELLS_THE_PERSON } from "#/guides/test/names";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { clearTax, taxStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface OtherWords {
	path: string;
	heading: (year: number) => string;
	add: string;
	question: string;
	other: string;
	back: string;
	/** The Other reliefs tiles' names, in order, for each year. */
	otherTiles: { 2025: string[]; 2026: string[] };
	amount: (year: number) => string;
	save: string;
	cancel: string;
	edit: (name: string) => string;
	remove: string;
	removeYes: string;
	kind: string;
	errorKind: string;
	/** An amount of RM 0.00 or less (#436). */
	errorZero: string;
	medical: string;
	/** The dental kind's choice, and its short name. */
	dental: RegExp;
	dentalShort: string;
	vaccination: RegExp;
	vaccinationShort: string;
	subLimit: string;
	subReached: string;
	disabledSelf: string;
	yes: string;
	/** A yes or no relief's amount on its tile and form (CR328-6). */
	fixed: string;
	disabledInPcb: string;
	disabledSpouse: string;
	yesSpouse: string;
	/** The disabled spouse's form, with a status that has no spouse relief (CR328-1). */
	spouseNotApplied: string;
	/** Limits used's line, and now the list's, for the same answer. */
	notApplied: string;
	tourism: string;
	notThisYear: (year: number) => string;
	notThisYearNote: (year: number) => string;
	alimony: string;
	spouseFromSalary: string;
	/** Alimony's form, with a spouse at home on Salary (PM328-4). */
	sheetSpouseFromSalary: string;
	limitsTitle: string;
	limitsEmpty: string;
	row: (used: string, cap: string) => string;
	reached: string;
	over: (over: string) => string;
	here: (name: string, amount: string) => string;
	year: string;
	/** Words that would tell the person to spend up to a limit. */
	advice: RegExp;
	/** On a Malay page, the English strings of the wording modules found in its text. */
	englishIn?: (text: string) => string[];
}

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each part apart from the next, without the word joiners. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"span, p, li, div, h1, h2, h3, label, button, a, legend",
	))
		part.append(" ");
	return norm(copy.textContent ?? "").replaceAll("⁠", "");
};

const savedSalary = (status = "single") =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 600_000,
			age: 30,
			status,
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
		}),
	);
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);

export function otherCases(W: OtherWords) {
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

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		await act(async () => {});
		return view;
	}

	const paidList = (year = 2026) =>
		screen.getByRole("region", { name: W.heading(year) });
	const limitsCard = () => screen.getByRole("region", { name: W.limitsTitle });
	const addButton = () => screen.getByRole("button", { name: W.add });
	const sheet = () => screen.getByRole("dialog");
	const rows = (year = 2026) =>
		within(paidList(year)).queryAllByRole("listitem").map(read);
	const limitRows = () =>
		within(limitsCard()).queryAllByRole("listitem").map(read);
	const tiles = () =>
		within(sheet())
			.getAllByRole("button")
			.filter((b) => b.hasAttribute("data-relief"));

	/** Adds a medical entry of a kind through the sheet. */
	async function addMedical(
		user: ReturnType<typeof userEvent.setup>,
		kind: RegExp,
		amount: string,
	) {
		await user.click(addButton());
		await user.click(within(sheet()).getByRole("button", { name: W.medical }));
		const form = sheet();
		await user.click(within(form).getByRole("radio", { name: kind }));
		await user.type(
			within(form).getByRole("textbox", { name: W.amount(2026) }),
			amount,
		);
		await user.click(within(form).getByRole("button", { name: W.save }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	}

	describe(`${W.path}: other reliefs, kinds and year changes (#328)`, () => {
		it("Other reliefs: seven in 2026, six in 2025 (no tourist attractions); Back returns to Other reliefs, focused", async () => {
			savedSalary();
			const { container } = await visit();
			const user = userEvent.setup();
			await user.click(addButton());
			const other = within(sheet()).getByRole("button", { name: W.other });
			await user.click(other);
			expect(sheet()).toHaveAccessibleName(W.other);
			// The button pressed is gone: the sheet takes focus, as on opening, not Close (CR328-5).
			await waitFor(() => expect(sheet()).toHaveFocus());
			expect(
				tiles().map((t) => t.getAttribute("aria-labelledby")),
			).toHaveLength(W.otherTiles[2026].length);
			expect(tiles().map(read)[0]).toContain(W.otherTiles[2026][0]);
			for (const [i, name] of W.otherTiles[2026].entries())
				expect(tiles()[i]).toHaveAccessibleName(name);
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
			await user.click(within(sheet()).getByRole("button", { name: W.back }));
			await waitFor(() =>
				expect(
					within(sheet()).getByRole("button", { name: W.other }),
				).toHaveFocus(),
			);
			expect(within(sheet()).getByText(W.question)).toBeInTheDocument();
			await user.click(within(sheet()).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			// 2025: no tourist attractions.
			const yearGroup = screen.getByRole("radiogroup", { name: W.year });
			await user.click(within(yearGroup).getByRole("radio", { name: "2025" }));
			await user.click(addButton());
			await user.click(within(sheet()).getByRole("button", { name: W.other }));
			expect(tiles()).toHaveLength(W.otherTiles[2025].length);
			for (const [i, name] of W.otherTiles[2025].entries())
				expect(tiles()[i]).toHaveAccessibleName(name);
			expect(
				within(sheet()).queryByRole("button", { name: W.tourism }),
			).toBeNull();
		});

		it("medical asks the kind first; dental's sub-limit applies, and shows in Limits used only once reached", async () => {
			savedSalary();
			const { container } = await visit();
			const user = userEvent.setup();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: W.medical }),
			);
			const form = sheet();
			// The kind is asked first, and needed.
			const kinds = within(form).getByRole("radiogroup", { name: W.kind });
			await waitFor(() =>
				expect(within(kinds).getAllByRole("radio")[0]).toHaveFocus(),
			);
			await user.type(
				within(form).getByRole("textbox", { name: W.amount(2026) }),
				"1500",
			);
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(read(form)).toContain(W.errorKind);
			await user.click(within(form).getByRole("radio", { name: W.dental }));
			expect(read(form)).toContain(norm(W.subLimit));
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(rows()).toEqual([`${W.medical} ${W.dentalShort} RM 1,500.00`]);
			expect(kept().years[2026].entries).toEqual([
				{
					id: 1,
					relief: "medical",
					amount: 150_000,
					name: "",
					kind: "dental",
				},
			]);
			// RM1,000 of it counts: the sub-limit, reached, then the RM500 above it that isn't counted;
			// the entry is named by its kind (PM328-2).
			expect(limitRows()).toEqual([
				norm(
					`${W.medical} ${W.row("RM 1,000.00", "RM 10,000.00")} ${W.subReached} ${W.over("RM 500.00")} ${W.here(W.dentalShort, "RM 1,500.00")}`,
				),
			]);
			// A vaccination under its own RM1,000: its sub-limit isn't shown.
			await addMedical(user, W.vaccination, "300");
			expect(
				limitsCard().querySelector('[data-sub-limit="vaccination"]'),
			).toBeNull();
			expect(read(limitsCard())).toContain(
				W.here(W.vaccinationShort, "RM 300.00"),
			);
			// RM59,000 less RM1,300 and the RM350 SOCSO and EIS: RM57,350, so RM1,500 + 11% of RM7,350.
			expect(figure("tax-after")).toHaveAttribute("data-sen", "230850");
			const page = read(container);
			expect(page).not.toMatch(TELLS_THE_PERSON);
			expect(page).not.toMatch(W.advice);
		});

		behaviour(
			"medical relief of -100: the minus stays, the error shows and nothing is saved (#436)",
			async () => {
				savedSalary();
				await visit();
				const user = userEvent.setup();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: W.medical }),
				);
				const form = sheet();
				await user.click(within(form).getByRole("radio", { name: W.dental }));
				const amount = within(form).getByRole("textbox", {
					name: W.amount(2026),
				});
				await user.type(amount, "-100");
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(amount).toHaveValue("-RM\u00a0100.00");
				expect(amount).toHaveAttribute("aria-invalid", "true");
				expect(read(form)).toContain(norm(W.errorZero));
				expect(screen.getByRole("dialog")).toBeTruthy();
				expect(kept()?.years?.[2026]?.entries ?? []).toEqual([]);
			},
		);

		it("registered disabled (OKU): a yes, RM 7,000.00, in PCB as payroll counts it; picking it again opens it", async () => {
			savedSalary();
			const { container } = await visit();
			const user = userEvent.setup();
			await user.click(addButton());
			await user.click(within(sheet()).getByRole("button", { name: W.other }));
			// A fixed amount, not a limit (CR328-6).
			expect(
				read(within(sheet()).getByRole("button", { name: W.disabledSelf })),
			).toContain(W.fixed);
			await user.click(
				within(sheet()).getByRole("button", { name: W.disabledSelf }),
			);
			const form = sheet();
			expect(read(form)).toContain(W.fixed);
			expect(within(form).queryByRole("textbox")).toBeNull();
			await user.click(within(form).getByRole("button", { name: W.yes }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(rows()).toEqual([`${W.disabledSelf} ${W.yes} RM 7,000.00`]);
			expect(limitRows()).toEqual([norm(`${W.disabledSelf} RM 7,000.00`)]);
			expect(read(container)).toContain(W.disabledInPcb);
			// PCB counts it, so no refund comes from it: only SOCSO and EIS's.
			expect(figure("pcb-year")).not.toHaveAttribute("data-sen", "249000");
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
			// Picked again: the same yes, with Remove, not a second one.
			await user.click(addButton());
			await user.click(within(sheet()).getByRole("button", { name: W.other }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.disabledSelf }),
			);
			expect(
				within(sheet()).getByRole("button", { name: W.remove }),
			).toBeInTheDocument();
			expect(within(sheet()).queryByRole("button", { name: W.yes })).toBeNull();
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"OKU with TP1 Yes: still in PCB only as payroll counts it, so the note shows (CR328-2)",
			async () => {
				savedSalary();
				localStorage.setItem(
					taxStorageKey,
					JSON.stringify({
						version: 1,
						years: {
							2026: {
								entries: [
									{ id: 1, relief: "disabledSelf", amount: 700_000, name: "" },
								],
								tp1: "yes",
							},
						},
					}),
				);
				const { container } = await visit();
				expect(read(container)).toContain(W.disabledInPcb);
			},
		);

		it("a disabled spouse answered yes where Salary's status has no spouse relief: the form says so, and the list and Limits used both count RM 0.00 (CR328-1)", async () => {
			savedSalary();
			const { container } = await visit();
			const user = userEvent.setup();
			await user.click(addButton());
			await user.click(within(sheet()).getByRole("button", { name: W.other }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.disabledSpouse }),
			);
			expect(read(sheet())).toContain(W.spouseNotApplied);
			if (W.englishIn) expect(W.englishIn(read(sheet()))).toEqual([]);
			await user.click(
				within(sheet()).getByRole("button", { name: W.yesSpouse }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(rows()).toEqual([
				norm(`${W.disabledSpouse} ${W.yesSpouse} ${W.notApplied} RM 0.00`),
			]);
			expect(limitRows()).toEqual([
				norm(`${W.disabledSpouse} RM 0.00 ${W.notApplied}`),
			]);
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("alimony shares the spouse relief's limit: with a spouse at home, Salary's spouse relief already uses it", async () => {
			savedSalary("married-spouse-not-working");
			await visit();
			const user = userEvent.setup();
			await user.click(addButton());
			await user.click(within(sheet()).getByRole("button", { name: W.other }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.alimony }),
			);
			// The form says so before anything is typed (PM328-4).
			expect(read(sheet())).toContain(W.sheetSpouseFromSalary);
			if (W.englishIn) expect(W.englishIn(read(sheet()))).toEqual([]);
			await user.type(
				within(sheet()).getByRole("textbox", { name: W.amount(2026) }),
				"3000",
			);
			await user.click(within(sheet()).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(limitRows()).toEqual([
				norm(
					`${W.alimony} ${W.row("RM 4,000.00", "RM 4,000.00")} ${W.reached} ${W.over("RM 3,000.00")} ${W.spouseFromSalary} ${W.here(W.alimony, "RM 3,000.00")}`,
				),
			]);
		});

		it("an entry that isn't a relief in the chosen year: Not a relief in 2025, kept, counting nothing", async () => {
			savedSalary();
			localStorage.setItem(
				taxStorageKey,
				JSON.stringify({
					version: 1,
					years: {
						2025: {
							entries: [
								{ id: 1, relief: "tourismAdmission", amount: 40_000, name: "" },
							],
						},
					},
				}),
			);
			const { container } = await visit();
			const user = userEvent.setup();
			const yearGroup = screen.getByRole("radiogroup", { name: W.year });
			await user.click(within(yearGroup).getByRole("radio", { name: "2025" }));
			expect(rows(2025)).toEqual([
				norm(
					`${W.tourism} ${W.notThisYear(2025)} ${W.notThisYearNote(2025)} RM 400.00`,
				),
			]);
			expect(read(limitsCard())).toBe(
				norm(`${W.limitsTitle} ${W.limitsEmpty}`),
			);
			if (W.englishIn) expect(W.englishIn(read(container))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
			// Its form says so, and offers Remove.
			await user.click(screen.getByRole("button", { name: W.edit(W.tourism) }));
			expect(read(sheet())).toContain(W.notThisYear(2025));
			await user.click(within(sheet()).getByRole("button", { name: W.remove }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.removeYes }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(rows(2025)).toEqual([]);
			expect(kept().years[2025].entries).toEqual([]);
		});
	});
}

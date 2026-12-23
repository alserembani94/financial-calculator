// Tests only (#439): the whole Tax relief page with What you own's amounts, in one language: the
// "From What you own" block shown only with a figure for the chosen year, SSPN's "For your own
// child?", What you own's figure counted in place of an entry typed for the same relief (Atif,
// never both), and the line under the result once zakat alone brings the tax to RM 0.
// TaxReliefScreen.own.test.tsx runs it in English and TaxReliefScreen.own.ms.test.tsx in Malay.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { clearCommitments, saveCommitments } from "#/commitments/storage";
import { NO_VALUES } from "#/prefill/link";
import { dropUnsaved, keepUnsaved, unsavedStorageKey } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import type { EpfItem, ValueItem } from "#/what-you-own/index";
import { clearWhatYouOwn, saveWhatYouOwn } from "#/what-you-own/storage";
import { clearTax, taxStorageKey } from "../storage";

/** The words a language's run expects. */
export interface OwnWords {
	/** The English strings a Malay page still shows; none are expected. */
	englishIn?: (text: string) => string[];
	path: string;
	ownPath: string;
	heading: string;
	names: { sspn: string; prs: string; epfVoluntary: string };
	yearFigure: (amount: string, year: number) => string;
	sspnNet: (paidIn: string, takenOut: string) => string;
	ownChild: string;
	yes: string;
	no: string;
	unanswered: string;
	notOwnChild: string;
	/** SSPN brought to RM 0 by withdrawals: not counted, a typed amount counts instead. */
	withdrawnToZero: string;
	/** The link's name, with the scheme's name for screen readers; `changeShown` is what shows. */
	change: (name: string) => string;
	changeShown: string;
	setAside: string;
	/** The add sheet's button, and the relief form's line once What you own's figure counts. */
	add: string;
	sheetOwn: string;
	limitsOwn: (name: string, amount: string) => string;
	zakatCoversTax: string;
	year: string;
	/** Life insurance's line for voluntary EPF above the EPF relief's limit. */
	spilled: (amount: string) => string;
	/** The link band's buttons and confirmations. */
	save: string;
	discard: string;
	saved: string;
	discarded: string;
}

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("⁠", "").trim();

const savedSalary = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 600_000,
			age: 32,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
			...record,
		}),
	);
const savedTax = (record: Record<string, unknown>) =>
	localStorage.setItem(
		taxStorageKey,
		JSON.stringify({ version: 1, years: {}, ...record }),
	);
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");

const SSPN: ValueItem = {
	id: 2,
	kind: "sspn",
	name: "",
	asAt: "2026-12",
	value: 1_200_000,
	paidThisYear: { year: 2026, amount: 300_000 },
	takenOutThisYear: { year: 2026, amount: 50_000 },
};
const PRS: ValueItem = {
	id: 4,
	kind: "prs",
	name: "",
	asAt: "2026-12",
	value: 800_000,
	paidThisYear: { year: 2026, amount: 200_000 },
};
const EPF: EpfItem = {
	id: 3,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
	enteredOn: "2026-12-01",
	paidThisYear: { year: 2026, amount: 100_000 },
};
/** A typed SSPN entry for 2026 and a medical one. */
const ENTRIES = [
	{ id: 1, relief: "sspn", amount: 400_000, name: "Typed SSPN" },
	{ id: 2, relief: "medical", amount: 80_000, name: "Dental" },
];

export function ownCases(W: OwnWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearTax();
		clearCommitments();
		clearWhatYouOwn();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		await act(async () => {});
		return view;
	}
	const block = () =>
		screen
			.queryByRole("heading", { level: 2, name: W.heading })
			?.closest("section") ?? null;
	const row = (scheme: string) =>
		document.querySelector(`[data-own="${scheme}"]`) as HTMLElement;
	const ownSources = () =>
		[...document.querySelectorAll('[data-source="what-you-own"]')].map((s) =>
			norm(s.textContent ?? ""),
		);
	const entryRow = (relief: string) =>
		document.querySelector(`li[data-relief="${relief}"]`) as HTMLElement;
	const sen = (name: string) =>
		document.querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen");
	const limit = (relief: string) =>
		document.querySelector(`[data-limit="${relief}"]`) as HTMLElement | null;
	const limitUsed = (relief: string) =>
		limit(relief)
			?.querySelector('[data-figure="limit-used"]')
			?.getAttribute("data-sen");
	/** A link's What you own part, as held in the tab: these items, nothing else. */
	const linkOwn = (items: ValueItem[]) =>
		keepUnsaved({
			values: NO_VALUES,
			notes: { unusable: false, askedYear: null },
			details: false,
			own: { items, epf: null },
		});
	const band = () =>
		screen
			.getByRole("button", { name: W.discard })
			.closest("section") as HTMLElement;
	const held = () =>
		JSON.parse(sessionStorage.getItem(unsavedStorageKey) ?? "null");

	describe(`${W.path}: From What you own (#439)`, () => {
		behaviour(
			"isn't shown without a figure for the year on What you own",
			async () => {
				savedSalary();
				saveWhatYouOwn([{ ...PRS, paidThisYear: undefined }]);
				await visit();
				expect(block()).toBeNull();
			},
		);

		it("lists each scheme with its figure for the year and a link to What you own; SSPN asks first and counts nothing until answered", async () => {
			savedSalary();
			saveWhatYouOwn([EPF, SSPN, PRS]);
			const { container } = await visit();
			const section = block();
			expect(section).not.toBeNull();
			expect(
				[...(section?.querySelectorAll("[data-own]") ?? [])].map((r) =>
					r.getAttribute("data-own"),
				),
			).toEqual(["sspn", "prs", "epfVoluntary"]);
			expect(norm(row("sspn").textContent ?? "")).toContain(
				norm(
					`${W.names.sspn}${W.yearFigure("RM 2,500.00", 2026)}${W.sspnNet("RM 3,000.00", "RM 500.00")}`,
				),
			);
			expect(row("prs").textContent).toContain(W.names.prs);
			expect(norm(row("prs").textContent ?? "")).toContain(
				norm(W.yearFigure("RM 2,000.00", 2026)),
			);
			expect(row("epfVoluntary").textContent).toContain(W.names.epfVoluntary);
			// Each link names its scheme for screen readers, and shows the same words (QA439-2).
			for (const scheme of ["sspn", "prs", "epfVoluntary"] as const) {
				const link = within(row(scheme)).getByRole("link", {
					name: W.change(W.names[scheme]),
				});
				expect(link).toHaveAttribute("href", W.ownPath);
				const shown = link.cloneNode(true) as HTMLElement;
				for (const hidden of shown.querySelectorAll(".sr-only"))
					hidden.remove();
				expect(norm(shown.textContent ?? "")).toBe(W.changeShown);
			}
			// SSPN's question, unanswered: not counted. It's described by the scheme's name.
			const question = within(row("sspn")).getByRole("radiogroup", {
				name: W.ownChild,
			});
			expect(question).toHaveAccessibleDescription(W.names.sspn);
			expect(
				within(question).getByRole("radio", { name: W.yes }),
			).not.toBeChecked();
			expect(row("sspn").textContent).toContain(W.unanswered);
			// PRS's has no question and no SSPN line.
			expect(within(row("prs")).queryByRole("radiogroup")).toBeNull();
			expect(row("prs").textContent).not.toContain(W.unanswered);
			// Limits used: PRS and voluntary EPF from What you own, not SSPN yet.
			expect(ownSources()).toEqual([
				norm(W.limitsOwn(W.names.prs, "RM 2,000.00")),
				norm(W.limitsOwn(W.names.epfVoluntary, "RM 1,000.00")),
			]);
			if (W.englishIn)
				expect(W.englishIn(norm(container.textContent ?? ""))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"Yes counts SSPN's figure, saved once; a typed SSPN entry stays listed but isn't counted, with a line saying so",
			async () => {
				const user = userEvent.setup();
				savedSalary();
				saveWhatYouOwn([SSPN]);
				savedTax({ years: { 2026: { entries: ENTRIES } } });
				await visit();
				const reliefsBefore = sen("reliefs");
				// Unanswered: the typed entry counts, with no line.
				expect(entryRow("sspn").textContent).not.toContain(W.setAside);
				await user.click(
					within(row("sspn")).getByRole("radio", { name: W.yes }),
				);
				expect(kept().sspnOwnChild).toBe("yes");
				expect(row("sspn").textContent).not.toContain(W.unanswered);
				expect(ownSources()).toEqual([
					norm(W.limitsOwn(W.names.sspn, "RM 2,500.00")),
				]);
				// Listed with its own amount, not counted: never both.
				expect(entryRow("sspn").textContent).toContain(W.setAside);
				expect(entryRow("sspn").textContent).toContain("Typed SSPN");
				expect(entryRow("medical").textContent).not.toContain(W.setAside);
				expect(
					document.querySelector('[data-limit="sspn"]')?.textContent,
				).not.toContain("Typed SSPN");
				// RM4,000 typed out, RM2,500 in: reliefs RM1,500 lower.
				expect(Number(sen("reliefs"))).toBe(Number(reliefsBefore) - 150_000);
			},
		);

		it("the add sheet's SSPN, PRS and voluntary EPF forms say when What you own's figure already counts (QA439-1)", async () => {
			const user = userEvent.setup();
			savedSalary();
			saveWhatYouOwn([EPF, SSPN, PRS]);
			await visit();
			const ownNote = () =>
				document.querySelector('[data-note="from-what-you-own"]');
			const openForm = async (relief: string) => {
				await user.click(screen.getByRole("button", { name: W.add }));
				const dialog = screen.getByRole("dialog");
				await user.click(
					dialog.querySelector(
						`button[data-relief="${relief}"]`,
					) as HTMLElement,
				);
			};
			const close = async () => {
				await user.keyboard("{Escape}");
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			};
			// SSPN unanswered: What you own's figure doesn't count yet, so nothing to say.
			await openForm("sspn");
			expect(ownNote()).toBeNull();
			await close();
			for (const relief of ["prsDeferredAnnuity", "voluntaryEpf"]) {
				await openForm(relief);
				expect(ownNote()?.textContent).toBe(W.sheetOwn);
				await close();
			}
			await user.click(within(row("sspn")).getByRole("radio", { name: W.yes }));
			await openForm("sspn");
			expect(ownNote()?.textContent).toBe(W.sheetOwn);
			await close();
			// No figure for medical on What you own.
			await openForm("medical");
			expect(ownNote()).toBeNull();
		});

		it("No: SSPN's figure isn't counted, said so, and the typed entry counts as before", async () => {
			const user = userEvent.setup();
			savedSalary();
			saveWhatYouOwn([SSPN]);
			savedTax({ years: { 2026: { entries: ENTRIES } } });
			await visit();
			await user.click(within(row("sspn")).getByRole("radio", { name: W.no }));
			expect(kept().sspnOwnChild).toBe("no");
			expect(row("sspn").textContent).toContain(W.notOwnChild);
			expect(ownSources()).toEqual([]);
			expect(entryRow("sspn").textContent).not.toContain(W.setAside);
		});

		it("Yes, but withdrawals bring SSPN to RM 0: it isn't counted, said so, and the typed entry counts (Atif, 2026-12-21)", async () => {
			const user = userEvent.setup();
			savedSalary();
			saveWhatYouOwn([
				{
					...SSPN,
					paidThisYear: { year: 2026, amount: 100_000 },
					takenOutThisYear: { year: 2026, amount: 300_000 },
				},
			]);
			savedTax({ years: { 2026: { entries: ENTRIES } } });
			await visit();
			await user.click(within(row("sspn")).getByRole("radio", { name: W.yes }));
			expect(row("sspn").textContent).toContain(W.withdrawnToZero);
			expect(ownSources()).toEqual([]);
			expect(entryRow("sspn").textContent).not.toContain(W.setAside);
		});

		behaviour(
			"a Commitments line answered as the same relief stays listed but isn't counted, with a line saying so (CR439-1)",
			async () => {
				savedSalary();
				// RM100 a month since January, answered as PRS: RM1,200 for 2026.
				saveCommitments([
					{
						id: 1,
						kind: "otherPayment",
						amount: 10_000,
						name: "PRS monthly",
						enteredIn: "2026-01",
					},
				]);
				savedTax({
					lines: [
						{ line: 1, kind: "otherPayment", countsAs: "prsDeferredAnnuity" },
					],
				});
				const line = () => document.querySelector('[data-line="1"]');
				// Without What you own's PRS, the line counts, with no line under it.
				const first = await visit();
				expect(line()?.textContent).not.toContain(W.setAside);
				expect(limitUsed("prsDeferredAnnuity")).toBe("120000");
				first.unmount();
				saveWhatYouOwn([
					{ ...PRS, paidThisYear: { year: 2026, amount: 120_000 } },
				]);
				await visit();
				expect(line()?.textContent).toContain(W.setAside);
				// Only What you own's RM1,200 is counted: never both.
				expect(limitUsed("prsDeferredAnnuity")).toBe("120000");
				expect(
					limit("prsDeferredAnnuity")?.querySelector(
						'[data-source="commitments"]',
					),
				).toBeNull();
				expect(ownSources()).toEqual([
					norm(W.limitsOwn(W.names.prs, "RM 1,200.00")),
				]);
			},
		);

		it("voluntary EPF shares salary EPF's limit: with that limit full from the salary, it goes into life insurance's", async () => {
			savedSalary();
			saveWhatYouOwn([EPF]);
			await visit();
			// RM6,000 a month: the salary's EPF fills the RM4,000 limit.
			expect(limitUsed("voluntaryEpf")).toBe("400000");
			expect(limitUsed("lifeInsurance")).toBe("100000");
			expect(norm(limit("lifeInsurance")?.textContent ?? "")).toContain(
				norm(W.spilled("RM 1,000.00")),
			);
		});

		behaviour(
			"a link's What you own part counts while it shows; Save keeps it, and it still counts",
			async () => {
				const user = userEvent.setup();
				savedSalary();
				linkOwn([PRS]);
				await visit();
				expect(row("prs")).not.toBeNull();
				expect(limitUsed("prsDeferredAnnuity")).toBe("200000");
				await user.click(within(band()).getByRole("button", { name: W.save }));
				expect(await screen.findByText(W.saved)).toBeTruthy();
				expect(row("prs")).not.toBeNull();
				expect(limitUsed("prsDeferredAnnuity")).toBe("200000");
			},
		);

		behaviour(
			"a link's What you own part: Discard goes back to the saved list",
			async () => {
				const user = userEvent.setup();
				savedSalary();
				saveWhatYouOwn([SSPN]);
				linkOwn([PRS]);
				await visit();
				expect(row("prs")).not.toBeNull();
				expect(row("sspn")).toBeNull();
				await user.click(
					within(band()).getByRole("button", { name: W.discard }),
				);
				expect(await screen.findByText(W.discarded)).toBeTruthy();
				expect(row("prs")).toBeNull();
				expect(row("sspn")).not.toBeNull();
				expect(limitUsed("prsDeferredAnnuity")).toBeUndefined();
			},
		);

		behaviour(
			"SSPN's answer, given while a link's What you own part shows, stays with the link until Save (CR439-4)",
			async () => {
				const user = userEvent.setup();
				savedSalary();
				linkOwn([SSPN]);
				await visit();
				await user.click(
					within(row("sspn")).getByRole("radio", { name: W.yes }),
				);
				expect(ownSources()).toEqual([
					norm(W.limitsOwn(W.names.sspn, "RM 2,500.00")),
				]);
				expect(kept()?.sspnOwnChild).toBeUndefined();
				expect(held().ownChild).toBe("yes");
				await user.click(within(band()).getByRole("button", { name: W.save }));
				expect(await screen.findByText(W.saved)).toBeTruthy();
				expect(kept().sspnOwnChild).toBe("yes");
				expect(ownSources()).toEqual([
					norm(W.limitsOwn(W.names.sspn, "RM 2,500.00")),
				]);
			},
		);

		behaviour(
			"Discard drops SSPN's answer given with the link: the saved answer stands (CR439-4)",
			async () => {
				const user = userEvent.setup();
				savedSalary();
				saveWhatYouOwn([SSPN]);
				savedTax({ sspnOwnChild: "no" });
				linkOwn([SSPN]);
				await visit();
				// The saved answer shows until this tab answers.
				expect(
					within(row("sspn")).getByRole("radio", { name: W.no }),
				).toBeChecked();
				await user.click(
					within(row("sspn")).getByRole("radio", { name: W.yes }),
				);
				expect(kept().sspnOwnChild).toBe("no");
				await user.click(
					within(band()).getByRole("button", { name: W.discard }),
				);
				expect(await screen.findByText(W.discarded)).toBeTruthy();
				expect(kept().sspnOwnChild).toBe("no");
				expect(
					within(row("sspn")).getByRole("radio", { name: W.no }),
				).toBeChecked();
				expect(ownSources()).toEqual([]);
			},
		);

		behaviour(
			"shows only for the year the figures are for: gone for 2025",
			async () => {
				const user = userEvent.setup();
				savedSalary();
				saveWhatYouOwn([PRS]);
				savedTax({ years: { 2025: { entries: [ENTRIES[0]] } } });
				await visit();
				expect(block()).not.toBeNull();
				const years = screen.getByRole("radiogroup", { name: W.year });
				await user.click(within(years).getByRole("radio", { name: "2025" }));
				expect(block()).toBeNull();
				expect(ownSources()).toEqual([]);
			},
		);
	});

	describe(`${W.path}: zakat already brings the tax to RM 0 (#439)`, () => {
		const zakatLine = (amount: number) =>
			saveCommitments([
				{
					id: 1,
					kind: "otherPayment",
					purpose: "zakat",
					amount,
					name: "",
					enteredIn: "2026-12",
				},
			]);
		const note = () => document.querySelector('[data-note="zakat-covers-tax"]');

		it("says so under the result once zakat is at least the tax before it", async () => {
			savedSalary();
			// RM300 a month, RM3,600 a year, above the RM2,451.50 tax.
			zakatLine(30_000);
			savedTax({ years: { 2026: { entries: [], zakat: "self" } } });
			await visit();
			expect(sen("tax-after")).toBe("0");
			expect(note()?.textContent).toBe(W.zakatCoversTax);
		});

		behaviour("not with zakat below the tax, or unanswered", async () => {
			savedSalary();
			zakatLine(10_000);
			savedTax({ years: { 2026: { entries: [], zakat: "self" } } });
			const first = await visit();
			expect(note()).toBeNull();
			first.unmount();
			zakatLine(30_000);
			savedTax({ years: { 2026: { entries: [] } } });
			await visit();
			expect(note()).toBeNull();
		});
	});
}

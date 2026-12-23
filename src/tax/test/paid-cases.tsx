// Tests only (#327): the whole Tax relief page with what was paid in the year, in one language:
// adding from the sheet's tiles, editing, removing, Limits used, each year apart, Clear saved
// details, and storage blocked. TaxReliefScreen.paid.test.tsx runs it in English and
// TaxReliefScreen.paid.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/tax-relief-copy.md (§7, §8, §9, §13) in its language. Every figure is worked by
// hand (../calculate.test.ts has the working).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { recordState, TELLS_THE_PERSON } from "#/guides/test/names";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { clearTax, taxStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface PaidWords {
	path: string;
	heading: (year: number) => string;
	empty: (year: number) => string;
	add: string;
	sheetTitle: string;
	question: string;
	/** Each main tile in order: its name, then its hint and limit line as its description. */
	tiles: [string, string][];
	amount: (year: number) => string;
	name: string;
	save: string;
	saveChanges: string;
	cancel: string;
	back: string;
	edit: (name: string) => string;
	remove: string;
	removeConfirm: (name: string) => string;
	removeYes: string;
	removeKeep: string;
	errorEmpty: string;
	errorZero: string;
	saved: string;
	blocked: string;
	limitsTitle: string;
	limitsEmpty: string;
	/** "{used} of {cap}". */
	row: (used: string, cap: string) => string;
	reached: string;
	over: (over: string) => string;
	shared: string;
	here: (name: string, amount: string) => string;
	spilled: (amount: string) => string;
	/** The sheet's line: what the salary's EPF uses, the limit in whole ringgit. */
	epfFromSalary: string;
	/** Limits used's line: the same, in the card's one format. */
	limitsFromSalary: string;
	/** Without a salary: what voluntary EPF's split assumes. */
	epfNoSalary: string;
	/** The EPF relief's row in Limits used. */
	epfRow: string;
	/** Voluntary EPF's limit line in the sheet. */
	epfLimit: string;
	life: string;
	medicalInsurance: string;
	sports: string;
	voluntaryEpf: string;
	year: string;
	noSalary: string;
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

const savedSalary = () =>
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
		}),
	);

/** A field's accessible description, with the money's no-break space read as a space. */
const description = (field: HTMLElement) =>
	norm(
		(field.getAttribute("aria-describedby") ?? "")
			.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" "),
	).replaceAll("⁠", "");
const kept = () => JSON.parse(localStorage.getItem(taxStorageKey) ?? "null");
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);

export function paidCases(W: PaidWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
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
	const amountIn = (dialog: HTMLElement, year = 2026) =>
		within(dialog).getByRole("textbox", { name: W.amount(year) });

	/** Adds an entry through the sheet: the tile, the amount, and a name if given. */
	async function add(
		user: ReturnType<typeof userEvent.setup>,
		tile: string,
		amount: string,
		name?: string,
		year = 2026,
	) {
		await user.click(addButton());
		await user.click(within(sheet()).getByRole("button", { name: tile }));
		const form = sheet();
		await waitFor(() => expect(amountIn(form, year)).toHaveFocus());
		await user.type(amountIn(form, year), amount);
		if (name)
			await user.type(
				within(form).getByRole("textbox", { name: W.name }),
				name,
			);
		await user.click(within(form).getByRole("button", { name: W.save }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	}

	describe(`${W.path}: paid in the year (#327)`, () => {
		it("starts empty: the list, Limits used, and the sheet's twelve main tiles, donations last (#329)", async () => {
			savedSalary();
			const { container } = await visit();
			expect(read(paidList())).toBe(
				norm(`${W.heading(2026)} ${W.empty(2026)} ${W.add}`),
			);
			expect(read(limitsCard())).toBe(
				norm(`${W.limitsTitle} ${W.limitsEmpty}`),
			);
			const user = userEvent.setup();
			await user.click(addButton());
			const dialog = sheet();
			expect(dialog).toHaveAccessibleName(W.sheetTitle);
			expect(within(dialog).getByText(W.question)).toBeInTheDocument();
			const tiles = within(dialog)
				.getAllByRole("button")
				.filter((b) => b.hasAttribute("data-relief"));
			expect(tiles).toHaveLength(W.tiles.length);
			for (const [i, [name, description]] of W.tiles.entries()) {
				expect(tiles[i]).toHaveAccessibleName(name);
				expect(norm(tiles[i].getAttribute("aria-describedby") ?? "")).not.toBe(
					"",
				);
				expect(
					norm(
						(tiles[i].getAttribute("aria-describedby") ?? "")
							.split(" ")
							.map((id) => document.getElementById(id)?.textContent ?? "")
							.join(" "),
					),
				).toBe(norm(description));
			}
			expect(tiles.map((t) => t.getAttribute("data-relief")).at(-1)).toBe(
				"donations",
			);
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
			// Cancel closes it, and focus goes back to Add.
			await user.click(within(dialog).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(addButton()).toHaveFocus());
		});

		it("golden: RM7,000 of insurance on RM6,000 single, 2026: listed, in Limits used, in the tax, and saved", async () => {
			savedSalary();
			const { container } = await visit();
			const user = userEvent.setup();
			await add(user, W.life, "3000", "Polisi keluarga");
			await waitFor(() => expect(addButton()).toHaveFocus());
			await add(user, W.medicalInsurance, "4000");
			expect(rows()).toEqual([
				`Polisi keluarga ${W.life} RM 3,000.00`,
				`${W.medicalInsurance} RM 4,000.00`,
			]);
			expect(read(paidList())).toContain(W.saved);
			// RM52,000 less the RM350 SOCSO and EIS relief: RM1,681.50 tax, so RM808.50 back.
			expect(figure("tax-after")).toHaveAttribute("data-sen", "168150");
			expect(figure("refund")).toHaveAttribute("data-sen", "80850");
			expect(limitRows()).toEqual([
				norm(
					`${W.life} ${W.row("RM 3,000.00", "RM 3,000.00")} ${W.reached} ${W.here("Polisi keluarga", "RM 3,000.00")}`,
				),
				norm(
					`${W.medicalInsurance} ${W.row("RM 4,000.00", "RM 4,000.00")} ${W.reached} ${W.here(W.medicalInsurance, "RM 4,000.00")}`,
				),
			]);
			expect(kept()).toEqual({
				version: 1,
				years: {
					2026: {
						entries: [
							{
								id: 1,
								relief: "lifeInsurance",
								amount: 300_000,
								name: "Polisi keluarga",
							},
							{
								id: 2,
								relief: "educationMedicalInsurance",
								amount: 400_000,
								name: "",
							},
						],
					},
				},
			});
			const page = read(container);
			expect(page).not.toMatch(TELLS_THE_PERSON);
			expect(page).not.toMatch(W.advice);
			expect(recordState(page)).toEqual([]);
			if (W.englishIn) expect(W.englishIn(page)).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
			// The form, open from an entry, in the page's language too.
			await user.click(
				screen.getByRole("button", { name: W.edit("Polisi keluarga") }),
			);
			await user.click(within(sheet()).getByRole("button", { name: W.remove }));
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(read(document.body)).not.toMatch(TELLS_THE_PERSON);
		});

		it("above a limit is accepted, and only the limit counts", async () => {
			savedSalary();
			await visit();
			const user = userEvent.setup();
			await add(user, W.sports, "1800");
			expect(rows()).toEqual([`${W.sports} RM 1,800.00`]);
			expect(limitRows()).toEqual([
				norm(
					`${W.sports} ${W.row("RM 1,000.00", "RM 1,000.00")} ${W.reached} ${W.over("RM 800.00")} ${W.here(W.sports, "RM 1,800.00")}`,
				),
			]);
			// RM58,000 less RM350: RM1,500 + 11% of RM7,650 is RM2,341.50.
			expect(figure("tax-after")).toHaveAttribute("data-sen", "234150");
		});

		it("edit: the same form with its figures, Save changes, and focus back on the entry", async () => {
			savedSalary();
			await visit();
			const user = userEvent.setup();
			await add(user, W.sports, "500", "Gym");
			await user.click(screen.getByRole("button", { name: W.edit("Gym") }));
			const form = sheet();
			expect(form).toHaveAccessibleName(W.sports);
			// No way back to the tiles: the relief stays as it is.
			expect(within(form).queryByRole("button", { name: W.back })).toBeNull();
			await waitFor(() => expect(amountIn(form)).toHaveFocus());
			expect(norm((amountIn(form) as HTMLInputElement).value)).toBe(
				"RM 500.00",
			);
			expect(within(form).getByRole("textbox", { name: W.name })).toHaveValue(
				"Gym",
			);
			await user.clear(amountIn(form));
			await user.type(amountIn(form), "750.50");
			await user.click(
				within(form).getByRole("button", { name: W.saveChanges }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() =>
				expect(
					screen.getByRole("button", { name: W.edit("Gym") }),
				).toHaveFocus(),
			);
			expect(rows()).toEqual([`Gym ${W.sports} RM 750.50`]);
			expect(figure("limit-used")).toHaveAttribute("data-sen", "75050");
			expect(kept().years[2026].entries).toEqual([
				{ id: 1, relief: "sports", amount: 75_050, name: "Gym" },
			]);
		});

		it("remove: asked inline first, Keep keeps it, Remove takes it off the list, Limits used and the record", async () => {
			savedSalary();
			await visit();
			const user = userEvent.setup();
			await add(user, W.sports, "500", "Gym");
			await user.click(screen.getByRole("button", { name: W.edit("Gym") }));
			await user.click(within(sheet()).getByRole("button", { name: W.remove }));
			const question = within(sheet()).getByRole("group", {
				name: W.removeConfirm("Gym"),
			});
			await waitFor(() =>
				expect(
					within(question).getByRole("button", { name: W.removeKeep }),
				).toHaveFocus(),
			);
			await user.click(
				within(question).getByRole("button", { name: W.removeKeep }),
			);
			await waitFor(() =>
				expect(
					within(sheet()).getByRole("button", { name: W.remove }),
				).toHaveFocus(),
			);
			await user.click(within(sheet()).getByRole("button", { name: W.remove }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.removeYes }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(addButton()).toHaveFocus());
			expect(rows()).toEqual([]);
			expect(read(limitsCard())).toBe(
				norm(`${W.limitsTitle} ${W.limitsEmpty}`),
			);
			expect(kept().years[2026].entries).toEqual([]);
			expect(figure("tax-after")).toHaveAttribute("data-sen", "245150");
		});

		it("the amount is asked for: empty and RM 0.00 aren't saved", async () => {
			await visit();
			const user = userEvent.setup();
			await user.click(addButton());
			await user.click(within(sheet()).getByRole("button", { name: W.sports }));
			const form = sheet();
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(description(amountIn(form))).toContain(W.errorEmpty);
			expect(amountIn(form)).toHaveFocus();
			await user.type(amountIn(form), "0");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(description(amountIn(form))).toContain(W.errorZero);
			// Back goes to the tiles, with Sports focused.
			await user.click(within(form).getByRole("button", { name: W.back }));
			await waitFor(() =>
				expect(
					within(sheet()).getByRole("button", { name: W.sports }),
				).toHaveFocus(),
			);
			expect(localStorage.getItem(taxStorageKey)).toBeNull();
		});

		it("s.49: voluntary EPF says what the salary's EPF uses, and spills into life insurance's limit", async () => {
			savedSalary();
			await visit();
			const user = userEvent.setup();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: W.voluntaryEpf }),
			);
			expect(read(sheet())).toContain(W.epfFromSalary);
			// QA327-1: the amount field is read with its limit and the salary's EPF.
			expect(description(amountIn(sheet()))).toContain(
				`${W.epfLimit} ${W.epfFromSalary}`,
			);
			expect(read(sheet())).not.toContain(W.epfNoSalary);
			await user.click(within(sheet()).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await add(user, W.voluntaryEpf, "2000");
			expect(limitRows()).toEqual([
				norm(
					`${W.life} ${W.row("RM 2,000.00", "RM 3,000.00")} ${W.shared} ${W.spilled("RM 2,000.00")}`,
				),
				norm(
					`${W.epfRow} ${W.row("RM 4,000.00", "RM 4,000.00")} ${W.reached} ${W.shared} ${W.limitsFromSalary} ${W.here(W.voluntaryEpf, "RM 2,000.00")}`,
				),
			]);
			// RM57,000 less RM350: RM1,500 + 11% of RM6,650 is RM2,231.50.
			expect(figure("tax-after")).toHaveAttribute("data-sen", "223150");
		});

		behaviour(
			"each year apart: 2025's entries aren't 2026's, and both are kept",
			async () => {
				savedSalary();
				await visit();
				const user = userEvent.setup();
				await add(user, W.sports, "300");
				const yearGroup = screen.getByRole("radiogroup", { name: W.year });
				await user.click(
					within(yearGroup).getByRole("radio", { name: "2025" }),
				);
				expect(rows(2025)).toEqual([]);
				expect(read(paidList(2025))).toContain(W.empty(2025));
				expect(read(limitsCard())).toContain(W.limitsEmpty);
				await add(user, W.life, "1000", undefined, 2025);
				expect(rows(2025)).toEqual([`${W.life} RM 1,000.00`]);
				await user.click(
					within(yearGroup).getByRole("radio", { name: "2026" }),
				);
				expect(rows(2026)).toEqual([`${W.sports} RM 300.00`]);
				expect(kept().years).toEqual({
					2025: {
						entries: [
							{ id: 1, relief: "lifeInsurance", amount: 100_000, name: "" },
						],
					},
					2026: {
						entries: [{ id: 1, relief: "sports", amount: 30_000, name: "" }],
					},
				});
			},
		);

		behaviour(
			"a return visit reads the saved entries; Clear saved details clears them",
			async () => {
				savedSalary();
				localStorage.setItem(
					taxStorageKey,
					JSON.stringify({
						version: 1,
						years: {
							2026: {
								entries: [
									{ id: 3, relief: "lifestyle", amount: 120_000, name: "" },
								],
							},
						},
					}),
				);
				const { unmount } = await visit();
				expect(rows()).toEqual([`${W.tiles[3][0]} RM 1,200.00`]);
				unmount();
				clear();
				await visit();
				expect(rows()).toEqual([]);
			},
		);

		behaviour(
			"two tabs: Clear saved details in tab B, then an add in tab A brings nothing back (#351)",
			async () => {
				savedSalary();
				localStorage.setItem(
					taxStorageKey,
					JSON.stringify({
						version: 1,
						years: {
							2025: {
								entries: [
									{ id: 1, relief: "sports", amount: 20_000, name: "" },
								],
							},
							2026: {
								entries: [
									{ id: 1, relief: "sports", amount: 30_000, name: "" },
								],
							},
						},
					}),
				);
				await visit();
				// Tab B, with its own copy of the page's modules, clears what's stored.
				localStorage.removeItem(taxStorageKey);
				localStorage.removeItem(salaryStorageKey);
				const user = userEvent.setup();
				await add(user, W.life, "1000");
				expect(kept().years).toEqual({
					2026: {
						entries: [
							{ id: 1, relief: "lifeInsurance", amount: 100_000, name: "" },
						],
					},
				});
			},
		);

		/** Another tab changed the saved record, and the browser says so. */
		const elsewhere = (key: string, value: unknown) =>
			act(() => {
				if (value === null) localStorage.removeItem(key);
				else localStorage.setItem(key, JSON.stringify(value));
				window.dispatchEvent(
					new StorageEvent("storage", { key, storageArea: localStorage }),
				);
			});
		const sports = (id: number, amount: number) => ({
			id,
			relief: "sports",
			amount,
			name: "",
		});
		const in2026 = (entries: unknown[]) => ({
			version: 1,
			years: { 2026: { entries } },
		});

		behaviour(
			"two tabs: shows what another tab added, and adding here keeps both (#351)",
			async () => {
				await visit();
				await elsewhere(taxStorageKey, in2026([sports(1, 30_000)]));
				expect(rows()).toHaveLength(1);
				const user = userEvent.setup();
				await add(user, W.life, "1000");
				expect(rows()).toHaveLength(2);
				expect(kept().years[2026].entries).toEqual([
					sports(1, 30_000),
					{ id: 2, relief: "lifeInsurance", amount: 100_000, name: "" },
				]);
			},
		);

		behaviour(
			"two tabs: an entry's form closes when another tab removed the entry, with focus on Add (#351)",
			async () => {
				localStorage.setItem(
					taxStorageKey,
					JSON.stringify(in2026([sports(1, 30_000)])),
				);
				const user = userEvent.setup();
				await visit();
				await user.click(
					screen.getByRole("button", { name: W.edit(W.sports) }),
				);
				expect(sheet()).toBeInTheDocument();
				await elsewhere(taxStorageKey, in2026([]));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() => expect(addButton()).toHaveFocus());
				expect(rows()).toEqual([]);
			},
		);

		behaviour(
			"keeps an entry this build can't read through a save, and doesn't give its id again (#351)",
			async () => {
				const later = {
					id: 2,
					relief: "a-later-relief",
					amount: 5,
					more: true,
				};
				localStorage.setItem(
					taxStorageKey,
					JSON.stringify(in2026([sports(1, 30_000), later])),
				);
				const user = userEvent.setup();
				await visit();
				expect(rows()).toHaveLength(1);
				await add(user, W.life, "1000");
				expect(kept().years[2026].entries).toEqual([
					sports(1, 30_000),
					{ id: 3, relief: "lifeInsurance", amount: 100_000, name: "" },
					later,
				]);
			},
		);

		behaviour(
			"full, then cleared in another tab: the list empties, and an add brings nothing back (#351)",
			async () => {
				localStorage.setItem(
					taxStorageKey,
					JSON.stringify(in2026([sports(1, 30_000)])),
				);
				const real = localStorage;
				vi.stubGlobal("localStorage", {
					getItem: (key: string) => real.getItem(key),
					setItem: (key: string, value: string) => {
						if (key === taxStorageKey)
							throw new DOMException("Full", "QuotaExceededError");
						real.setItem(key, value);
					},
					removeItem: (key: string) => real.removeItem(key),
				});
				const user = userEvent.setup();
				await visit();
				await add(user, W.life, "1000");
				expect(rows()).toHaveLength(2);
				vi.unstubAllGlobals();
				await elsewhere(taxStorageKey, null);
				expect(rows()).toEqual([]);
				await add(user, W.life, "500");
				expect(kept().years[2026].entries).toEqual([
					{ id: 1, relief: "lifeInsurance", amount: 50_000, name: "" },
				]);
			},
		);

		it("without a salary, the list and Limits used still work, with no figure from Salary", async () => {
			await visit();
			expect(
				screen.getByRole("heading", { name: W.noSalary }),
			).toBeInTheDocument();
			const user = userEvent.setup();
			// CR327-1: the sheet says the split assumes no EPF from a salary, and the field reads it.
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: W.voluntaryEpf }),
			);
			expect(read(sheet())).toContain(W.epfNoSalary);
			expect(description(amountIn(sheet()))).toContain(
				`${W.epfLimit} ${W.epfNoSalary}`,
			);
			await user.click(within(sheet()).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await add(user, W.voluntaryEpf, "5000");
			expect(limitRows()).toEqual([
				norm(
					`${W.life} ${W.row("RM 1,000.00", "RM 3,000.00")} ${W.shared} ${W.spilled("RM 1,000.00")}`,
				),
				norm(
					`${W.epfRow} ${W.row("RM 4,000.00", "RM 4,000.00")} ${W.reached} ${W.shared} ${W.epfNoSalary} ${W.here(W.voluntaryEpf, "RM 5,000.00")}`,
				),
			]);
			expect(figure("refund")).toBeNull();
			expect(figure("tax-after")).toBeNull();
		});

		it("with storage blocked, the entries last for this tab, and the list says so", async () => {
			const fail = () => {
				throw new Error("blocked");
			};
			vi.stubGlobal("localStorage", {
				getItem: fail,
				setItem: fail,
				removeItem: fail,
			});
			await visit();
			const user = userEvent.setup();
			await add(user, W.sports, "300");
			expect(rows()).toEqual([`${W.sports} RM 300.00`]);
			expect(read(paidList())).toContain(W.blocked);
			expect(read(paidList())).not.toContain(W.saved);
		});
	});
}

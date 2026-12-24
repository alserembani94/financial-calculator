// Tests only (#307): the whole What you own page in one language: the top, the total, the list
// under the picker's groups, the picker's 14 kinds, adding, editing and removing a single-value item
// or units × price (#310) with its errors and "as at" month, the full list, reload, and storage blocked or full,
// and each kind's "What is this?" note in the picker (#309).
// WhatYouOwnScreen.test.tsx runs it in English and WhatYouOwnScreen.ms.test.tsx in Malay, each with
// every expected word typed from docs/research/what-you-own-copy.md in its language, never imported
// from the wording modules, so a change of words fails here first.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { clear } from "#/salary/storage";
import { describeInEnglish, inEnglish } from "#/site/test/in-english";
import type { Item } from "../index";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy (and §17's drafts). */
export interface PageWords {
	path: string;
	title: string;
	heading: string;
	intro: string;
	privacy: string;
	/** The net worth card's label (copy §3, #312), the line under its figure and "Without EPF". */
	hero: string;
	heroLine: (own: string, owe: string) => string;
	withoutEpf: string;
	listHeading: string;
	empty: string;
	add: string;
	full: string;
	blocked: string;
	pickerTitle: string;
	/** The picker's groups in order, each with its kinds' names and lines (copy §9). */
	groups: [string, [string, string][]][];
	/** EPF's name, and its row's value before anything is entered (copy §5, #311). */
	epfName: string;
	notEntered: string;
	/** EPF's Edit before anything is entered, for screen readers (§19). */
	epfEditNotEntered: string;
	cancel: string;
	back: string;
	name: string;
	nameHelp: string;
	value: string;
	valueThing: string;
	valueThingHelp: string;
	asAt: string;
	asAtHelp: string;
	month: string;
	year: string;
	/** A month's name alone: 1 is January. */
	monthName: (month: number) => string;
	save: string;
	edit: string;
	/** Edit's name for screen readers: the item's name and its value, "RM 1,000.00" (PM307-7). */
	editLabel: (name: string, value: string) => string;
	remove: string;
	removeLabel: (name: string, value: string) => string;
	removeConfirm: (name: string) => string;
	keep: string;
	/** "As at December 2026". */
	/** The table's column headings, in order (spec #521, #525). */
	tableHead: string;
	/** In the projection's column with no age saved, and in a thing's with no loan (#525). */
	notProjected: string;
	noLoan: string;
	/** The "as at" line once it's 6 months old or more (copy §5, #315). */
	staleLine: (monthYear: string) => string;
	/** "December 2026", as the list names a month. */
	monthYear: (month: number, year: number) => string;
	errorEmpty: string;
	errorZero: string;
	/** The same two while adding, with no Remove to offer (CR307-14). */
	errorEmptyAdding: string;
	errorZeroAdding: string;
	/** Below 0.00 where 0.00 is allowed, a bank account's (#436, #450). */
	errorNegative: string;
	errorTooLarge: (typed: string) => string;
	errorFuture: string;
	/** Units × price (copy §10.2, #310). */
	units: string;
	grams: string;
	priceUnit: string;
	priceGram: string;
	unitsHelp: string;
	total: string;
	/** The list's lines (copy §5): "1,250.5 units at RM 0.7321", "20 g at RM 512.40 a gram". */
	unitsLine: (units: string, price: string) => string;
	gramsLine: (grams: string, price: string) => string;
	/** Copy §10.3, and §18's draft for a number of 0 or below. */
	errorNotNumber: string;
	errorDecimals: string;
	errorNotAboveZero: string;
	/** Units × price under half a sen, editing (with Remove) and adding (§18, PM310-2). */
	errorTotalZero: string;
	errorTotalZeroAdding: string;
	/**
	 * The picker's "What is this?" notes (copy §9, #309): the button's words, and its name for screen
	 * readers, which starts with them (WCAG 2.5.3, CR309-1).
	 */
	noteButton: string;
	noteName: (kind: string) => string;
	/** The last line of every note, and where it goes in this language. */
	guides: string;
	guidesHref: string;
	/** What a link that opens in a new tab adds for screen readers. */
	newTab: string;
	/**
	 * Each kind's note, by its name as the picker shows it, and where §9 gives one, its "check"
	 * line: the words before the link, then the link's own text, as the page's language reads it.
	 */
	notes: Record<string, { note: string; check?: [string, string] }>;
	/** On a Malay page, the English strings of the wording modules found in its text. */
	englishIn?: (text: string) => string[];
}

/**
 * Each register's final address, as the source check found it (what-you-own-source-check.md §11
 * and row 21), by the kind the guide gives it to: never an address that redirects (#309).
 */
export const REGISTER_HREFS: Record<string, string> = {
	bank: "https://www.bnm.gov.my/directories/",
	fd: "https://www.bnm.gov.my/directories/",
	prs: "https://www.ppa.my/prs-fund/list-of-schemes-funds/prs-providers/",
	unittrust: "https://www.sc.com.my/investment-checker",
	shares: "https://www.sc.com.my/investment-checker",
	otherinvest: "https://www.sc.com.my/investor-alert-list",
};

/** A name matcher that reads a no-break space as a space: amounts have one after "RM". */
const named = (text: string) => (name: string) => norm(name) === norm(text);
/** A figure kept whole on a line where it fits, broken after a comma where it can't (PM310-1). */
const WHOLE = '<span class="inline-block max-w-full">';
const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("⁠", "").trim();
/**
 * A text matcher for a message whose figures are in their own spans: the innermost element whose
 * whole text is the message.
 */
const message =
	(text: string) =>
	(_: string, element: Element | null): boolean =>
		element !== null &&
		norm(element.textContent ?? "") === norm(text) &&
		![...element.children].some(
			(child) => norm(child.textContent ?? "") === norm(text),
		);
/** A node's text as it reads, each part apart from the next, without the word joiners. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"caption, th, td, span, p, li, div, h1, h2, h3, label, button, a, legend",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};

const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		items: Item[];
	} | null;
const savedItems = (items: Partial<Item>[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({
			version: 1,
			items: items.map((each, i) => ({
				id: i + 1,
				kind: "bank",
				name: "",
				asAt: "2026-12",
				value: 100_000,
				...each,
			})),
		}),
	);
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);
/** A field's accessible description, as read. */
const description = (field: HTMLElement) =>
	norm(
		(field.getAttribute("aria-describedby") ?? "")
			.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" "),
	);

/** Every focus stop from now on, as "tag: its text", until `stop` (prior art: MapScreen.test.tsx). */
export function focusStops() {
	const stops: string[] = [];
	const on = (event: FocusEvent) => {
		const el = event.target as HTMLElement;
		const labelledBy = el
			.getAttribute("aria-labelledby")
			?.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" ");
		const name =
			el.tagName === "INPUT"
				? `#${el.id}`
				: (el.getAttribute("aria-label") ?? labelledBy ?? el.textContent ?? "");
		stops.push(
			`${el.getAttribute("role") ?? el.tagName.toLowerCase()}: ${norm(name)}`,
		);
	};
	document.addEventListener("focusin", on);
	return { stops, stop: () => document.removeEventListener("focusin", on) };
}

export function pageCases(W: PageWords) {
	const behaviour = inEnglish(W.path);
	const behaviours = describeInEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		clear();
		clearWhatYouOwn();
		localStorage.clear();
	});

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		await act(async () => {});
		return { router, ...view };
	}

	const list = () => screen.getByRole("region", { name: W.listHeading });
	const hero = () => screen.getByRole("region", { name: W.hero });
	const addButton = () => screen.getByRole("button", { name: W.add });
	const sheet = () => screen.getByRole("dialog");
	/** The list's rows but EPF's, which is always there (#311). */
	const rows = () =>
		[...list().querySelectorAll('[data-row]:not([data-kind="epf"])')].map(read);
	/** EPF's row before anything is entered: first under Money and schemes (#311). */
	const EPF_NONE = `${W.epfName} ${W.notEntered} ${W.edit}`;
	/** The list with nothing added: copy §2's line, then EPF not entered. */
	const EMPTY_LIST = norm(
		`${W.listHeading} ${W.empty} ${W.listHeading} ${W.tableHead} ${W.groups[0][0]} ${EPF_NONE}`,
	);
	const valueIn = (form: HTMLElement, label = W.value) =>
		within(form).getByRole("textbox", { name: label });
	const nameIn = (form: HTMLElement) =>
		within(form).getByRole("textbox", { name: W.name });
	/** The "as at" month's or year's button: its name ends with its label. */
	const trigger = (form: HTMLElement, label: string) =>
		within(form).getByRole("button", { name: new RegExp(`${label}$`) });
	async function choose(
		user: ReturnType<typeof userEvent.setup>,
		form: HTMLElement,
		label: string,
		option: string,
	) {
		await user.click(trigger(form, label));
		await user.click(screen.getByRole("option", { name: option }));
	}
	const options = async (
		user: ReturnType<typeof userEvent.setup>,
		form: HTMLElement,
		label: string,
	) => {
		await user.click(trigger(form, label));
		const names = screen
			.getAllByRole("option")
			.map((o) => norm(o.textContent ?? ""));
		await user.keyboard("{Escape}");
		return names;
	};

	/** Adds an item through the sheet: its tile, its value, and a name if given. */
	async function add(
		user: ReturnType<typeof userEvent.setup>,
		tile: string,
		value: string,
		name?: string,
		label = W.value,
	) {
		await user.click(addButton());
		await user.click(
			within(sheet()).getByRole("button", { name: tileName(tile) }),
		);
		const form = sheet();
		await waitFor(() => expect(nameIn(form)).toHaveFocus());
		if (name) await user.type(nameIn(form), name);
		await user.type(valueIn(form, label), value);
		await user.click(within(form).getByRole("button", { name: W.save }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	}

	/** A picker tile's name for screen readers: its kind's name, then its line (QA307-4). */
	const tileName = (kind: string) => {
		const line = W.groups
			.flatMap(([, kinds]) => kinds)
			.find(([name]) => name === kind)?.[1];
		if (!line) throw new Error(`no tile ${kind}`);
		return `${kind} ${line}`;
	};
	const [bank, fd] = W.groups[0][1].map(([name]) => name);
	/** Add, its picker and the bank account's form, its fields, then Save. */
	const FOCUS_FORM = [
		`button: ${W.add}`,
		`dialog: ${W.pickerTitle}`,
		`button: ${tileName(bank)}`,
		`dialog: ${bank}`,
		"input: #own-name",
		"input: #own-value",
		`button: ${W.save}`,
	];
	const FOCUS_ADD = [...FOCUS_FORM, `button: ${W.add}`];
	const FOCUS_FULL = [...FOCUS_FORM, `p: ${W.full}`];
	const FOCUS_REMOVE = [
		`button: ${norm(W.editLabel("Joint", "RM 3,000.00"))}`,
		`dialog: ${bank}`,
		"input: #own-name",
		`button: ${norm(W.removeLabel("Joint", "RM 3,000.00"))}`,
		`button: ${W.keep}`,
		`button: ${norm(W.removeLabel("Joint", "RM 3,000.00"))}`,
		`button: ${W.keep}`,
		`button: ${W.remove}`,
		`button: ${W.add}`,
	];
	const property = W.groups[2][1][0][0];

	describe(`${W.path}: What you own with single-value items (#307)`, () => {
		it("starts empty: the top, the total at RM 0.00, the list's line and Add, in the page's title", async () => {
			await visit();
			expect(document.title).toBe(W.title);
			expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
				W.heading,
			);
			expect(screen.getByText(W.intro)).toBeInTheDocument();
			expect(screen.getByText(W.privacy)).toBeInTheDocument();
			expect(read(hero())).toBe(
				norm(
					`${W.hero} RM 0.00 ${W.heroLine("RM 0.00", "RM 0.00")} ${W.withoutEpf} RM 0.00`,
				),
			);
			expect(figure("own")).toHaveAttribute("data-sen", "0");
			expect(read(list())).toBe(EMPTY_LIST);
			expect(addButton()).toBeInTheDocument();
			expect(screen.queryByText(W.blocked)).toBeNull();
			// Nothing is written until something is added.
			expect(kept()).toBeNull();
		});

		it("the picker: all 14 kinds in their three groups, each with its line, every one can be picked while EPF isn't entered", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			const dialog = sheet();
			expect(dialog).toHaveAccessibleName(W.pickerTitle);
			expect(
				within(dialog)
					.getAllByRole("heading", { level: 3 })
					.map((h) => h.textContent),
			).toEqual(W.groups.map(([group]) => group));
			for (const [group, kinds] of W.groups) {
				const section = within(dialog).getByRole("region", { name: group });
				// The tiles, not their "What is this?" buttons (#309).
				const tiles = within(section)
					.getAllByRole("button")
					.filter((b) => b.hasAttribute("data-kind"));
				for (const [i, [name, line]] of kinds.entries()) {
					// Its name holds everything it shows, name then line (QA307-4), and nothing more.
					expect(tiles[i]).toHaveAccessibleName(`${name} ${line}`);
					expect(norm(tiles[i].textContent ?? "")).toBe(
						norm(`${name} ${line}`),
					);
					expect(tiles[i]).toHaveAccessibleDescription("");
					expect(tiles[i]).toBeEnabled();
				}
			}
			expect(
				within(dialog)
					.getAllByRole("button")
					.filter((b) => b.hasAttribute("data-kind")),
			).toHaveLength(14);
			expect(
				within(dialog)
					.getAllByRole("button")
					.filter((b) => b.hasAttribute("disabled")),
			).toEqual([]);
			// Cancel closes it, and focus goes back to Add.
			await user.click(within(dialog).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(addButton()).toHaveFocus());
		});

		it("adds a bank account: named, its value, as at this month by default, under its group, with the total, kept on reload", async () => {
			const user = userEvent.setup();
			const { unmount } = await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			const form = sheet();
			expect(form).toHaveAccessibleName(bank);
			await waitFor(() => expect(nameIn(form)).toHaveFocus());
			expect(description(nameIn(form))).toBe(W.nameHelp);
			// The value has no help line: only a thing's has.
			expect(description(valueIn(form))).toBe("");
			// As at: this month, its help, and its two choices.
			const asAt = within(form).getByRole("group", { name: W.asAt });
			expect(within(asAt).getByText(W.asAtHelp)).toBeInTheDocument();
			expect(trigger(form, W.month)).toHaveTextContent(W.monthName(12));
			expect(trigger(form, W.year)).toHaveTextContent("2026");
			expect(await options(user, form, W.month)).toEqual(
				Array.from({ length: 12 }, (_, i) => W.monthName(i + 1)),
			);
			// This year and nine before it.
			expect(await options(user, form, W.year)).toEqual(
				Array.from({ length: 10 }, (_, i) => String(2026 - i)),
			);
			await user.type(nameIn(form), "Salary account");
			await user.type(valueIn(form), "12500.50");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			// Focus back on Add, which opened the sheet.
			await waitFor(() => expect(addButton()).toHaveFocus());
			expect(read(list())).toBe(
				norm(
					`${W.listHeading} ${W.listHeading} ${W.tableHead} ${W.groups[0][0]} ${EPF_NONE} Salary account ${bank} ${W.monthYear(12, 2026)} RM 12,500.50 ${W.notProjected} ${W.edit}`,
				),
			);
			expect(figure("own")).toHaveAttribute("data-sen", "1250050");
			expect(read(hero())).toBe(
				norm(
					`${W.hero} RM 12,500.50 ${W.heroLine("RM 12,500.50", "RM 0.00")} ${W.withoutEpf} RM 12,500.50`,
				),
			);
			expect(kept()).toEqual({
				version: 5,
				items: [
					{
						id: 1,
						kind: "bank",
						name: "Salary account",
						asAt: "2026-12",
						value: 1_250_050,
					},
				],
			});
			unmount();
			await visit();
			expect(rows()).toEqual([
				norm(
					`Salary account ${bank} ${W.monthYear(12, 2026)} RM 12,500.50 ${W.notProjected} ${W.edit}`,
				),
			]);
			expect(figure("own")).toHaveAttribute("data-sen", "1250050");
		});

		it("a thing: its value is what it would sell for today, at your estimate, listed under Things; the total adds both", async () => {
			const user = userEvent.setup();
			await visit();
			await add(user, fd, "10000");
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(property) }),
			);
			const form = sheet();
			const value = valueIn(form, W.valueThing);
			expect(description(value)).toBe(W.valueThingHelp);
			await user.type(value, "450000");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(
				[...list().querySelectorAll("th[data-group]")].map(
					(heading) => heading.textContent,
				),
			).toEqual([W.groups[0][0], W.groups[2][0]]);
			expect(rows().slice(1)).toEqual([
				norm(
					`${property} ${W.monthYear(12, 2026)} RM 450,000.00 ${W.noLoan} ${W.edit}`,
				),
			]);
			// RM 10,000.00 + RM 450,000.00.
			expect(figure("own")).toHaveAttribute("data-sen", "46000000");
		});

		it("Save with no value, 0.00 (any kind but a bank account, #450) or over RM 100,000,000.00 says what to do, focus on the value; and nothing is kept until it's right", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(fd) }),
			);
			const form = sheet();
			const value = valueIn(form);
			const save = within(form).getByRole("button", { name: W.save });
			await user.click(save);
			expect(value).toHaveFocus();
			expect(value).toHaveAttribute("aria-invalid", "true");
			// Adding, there's no Remove to offer (CR307-14).
			expect(within(form).getByText(W.errorEmptyAdding)).toBeInTheDocument();
			await user.type(value, "0");
			await user.click(save);
			expect(within(form).getByText(W.errorZeroAdding)).toBeInTheDocument();
			await user.clear(value);
			await user.type(value, "100000000.01");
			await user.click(save);
			const tooLarge = within(form).getByText(
				message(W.errorTooLarge("RM 100,000,000.01")),
			);
			// Both amounts break only after a thousands comma (QA307-5), and each is kept whole on a
			// line wherever it fits, so a wrap never makes one read as two numbers (PM310-1).
			expect(tooLarge.innerHTML).toContain(
				`${WHOLE}RM&nbsp;100,<wbr>000,<wbr>000.01</span>`,
			);
			expect(tooLarge.innerHTML).toContain(
				`${WHOLE}(RM&nbsp;100,<wbr>000,<wbr>000.00</span>`,
			);
			expect(kept()).toBeNull();
			// The most it takes is fine.
			await user.clear(value);
			await user.type(value, "100000000");
			await user.click(save);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({
				value: 10_000_000_000,
				asAt: "2026-12",
			});
		});

		it("a bank account takes RM 0.00: an empty account is kept and listed, and edited back to it (#450)", async () => {
			const user = userEvent.setup();
			await visit();
			await add(user, bank, "0", "Joint");
			expect(kept()?.items).toEqual([
				expect.objectContaining({ kind: "bank", name: "Joint", value: 0 }),
			]);
			const edit = screen.getByRole("button", {
				name: named(W.editLabel("Joint", "RM 0.00")),
			});
			await user.click(edit);
			const form = sheet();
			const save = within(form).getByRole("button", { name: W.save });
			await user.clear(valueIn(form));
			// A Save with the field empty turns its errors on, so typing 0.00 next would show the
			// zero error at once if a bank still refused it.
			await user.click(save);
			expect(within(form).getByText(W.errorEmpty)).toBeInTheDocument();
			await user.type(valueIn(form), "0.00");
			expect(within(form).queryByText(W.errorZero)).toBeNull();
			expect(within(form).queryByText(W.errorEmpty)).toBeNull();
			expect(valueIn(form)).not.toHaveAttribute("aria-invalid");
			await user.click(save);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items).toEqual([
				expect.objectContaining({ kind: "bank", value: 0 }),
			]);
		});

		it("a bank account below 0.00 says RM 0.00 or more, not above it, focus on the value; nothing is kept (#450, PM450-1)", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			const form = sheet();
			const value = valueIn(form);
			await user.type(value, "-5");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(value).toHaveFocus();
			expect(value).toHaveAttribute("aria-invalid", "true");
			expect(within(form).getByText(W.errorNegative)).toBeInTheDocument();
			expect(within(form).queryByText(W.errorZeroAdding)).toBeNull();
			expect(kept()).toBeNull();
		});

		behaviour(
			"a name is kept trimmed, at most 40 characters: spaces typed first don't count",
			async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(bank) }),
				);
				const form = sheet();
				await user.type(nameIn(form), `   ${"A".repeat(39)} B`);
				expect(nameIn(form)).toHaveValue(`${"A".repeat(39)} `);
				await user.type(valueIn(form), "10");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()?.items.map(({ name }) => name)).toEqual(["A".repeat(39)]);
			},
		);

		it("a month after this one says to choose this month or earlier, with focus on the month, and isn't saved", async () => {
			vi.setSystemTime(new Date("2026-06-15T09:00:00"));
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			const form = sheet();
			expect(trigger(form, W.month)).toHaveTextContent(W.monthName(6));
			await user.type(valueIn(form), "500");
			await choose(user, form, W.month, W.monthName(7));
			// Nothing said until Save is pressed.
			expect(within(form).queryByText(W.errorFuture)).toBeNull();
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorFuture)).toBeInTheDocument();
			expect(trigger(form, W.month)).toHaveFocus();
			expect(kept()).toBeNull();
			// An earlier year makes July fine: 11 months back, so worth checking (#315).
			await choose(user, form, W.year, "2025");
			expect(within(form).queryByText(W.errorFuture)).toBeNull();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(rows()).toEqual([
				norm(
					`${bank} ${W.monthYear(7, 2025)} RM 500.00 ${W.notProjected} ${W.edit} ${W.staleLine(W.monthYear(7, 2025))}`,
				),
			]);
		});

		it("Edit opens the item's form with what's saved; a change is saved, and focus goes back to its Edit", async () => {
			savedItems([
				{ name: "Joint", value: 300_000, asAt: "2026-03" },
				{ kind: "vehicle", value: 4_500_000, asAt: "2025-11" },
			]);
			const user = userEvent.setup();
			await visit();
			const edit = screen.getByRole("button", {
				name: named(W.editLabel("Joint", "RM 3,000.00")),
			});
			expect(edit).toHaveTextContent(W.edit);
			// An unnamed item's Edit names its kind.
			const vehicle = W.groups[2][1][1][0];
			expect(
				screen.getByRole("button", {
					name: named(W.editLabel(vehicle, "RM 45,000.00")),
				}),
			).toBeInTheDocument();
			await user.click(edit);
			const form = sheet();
			expect(form).toHaveAccessibleName(bank);
			// No Back to the kinds: the kind is fixed.
			expect(within(form).queryByRole("button", { name: W.back })).toBeNull();
			expect(nameIn(form)).toHaveValue("Joint");
			expect(valueIn(form)).toHaveValue("RM\u00a03,000.00");
			expect(trigger(form, W.month)).toHaveTextContent(W.monthName(3));
			expect(trigger(form, W.year)).toHaveTextContent("2026");
			await user.clear(valueIn(form));
			await user.type(valueIn(form), "3200");
			await choose(user, form, W.month, W.monthName(11));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() =>
				expect(
					screen.getByRole("button", {
						name: named(W.editLabel("Joint", "RM 3,200.00")),
					}),
				).toHaveFocus(),
			);
			expect(kept()?.items).toEqual([
				{ id: 1, kind: "bank", name: "Joint", asAt: "2026-11", value: 320_000 },
				{ id: 2, kind: "vehicle", name: "", asAt: "2025-11", value: 4_500_000 },
			]);
			// RM 3,200.00 + RM 45,000.00.
			expect(figure("own")).toHaveAttribute("data-sen", "4820000");
		});

		behaviour(
			"an item saved more than ten years back still offers its year",
			async () => {
				savedItems([{ asAt: "2012-05" }]);
				const user = userEvent.setup();
				await visit();
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel(bank, "RM 1,000.00")),
					}),
				);
				const form = sheet();
				expect(trigger(form, W.year)).toHaveTextContent("2012");
				expect((await options(user, form, W.year)).at(-1)).toBe("2012");
			},
		);

		it("Remove asks first: Keep leaves it, Remove takes it off the list and the total, focus on Add", async () => {
			savedItems([
				{ name: "Joint", value: 300_000 },
				{ kind: "fd", value: 1_000_000 },
			]);
			const user = userEvent.setup();
			await visit();
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel("Joint", "RM 3,000.00")),
				}),
			);
			const form = sheet();
			const remove = within(form).getByRole("button", {
				name: named(W.removeLabel("Joint", "RM 3,000.00")),
			});
			expect(remove).toHaveTextContent(W.remove);
			await user.click(remove);
			const question = within(form).getByRole("group", {
				name: W.removeConfirm("Joint"),
			});
			await waitFor(() =>
				expect(
					within(question).getByRole("button", { name: W.keep }),
				).toHaveFocus(),
			);
			await user.click(within(question).getByRole("button", { name: W.keep }));
			expect(kept()?.items).toHaveLength(2);
			await user.click(
				within(form).getByRole("button", {
					name: named(W.removeLabel("Joint", "RM 3,000.00")),
				}),
			);
			await user.click(
				within(
					within(form).getByRole("group", { name: W.removeConfirm("Joint") }),
				).getByRole("button", { name: W.remove }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(addButton()).toHaveFocus());
			expect(rows()).toEqual([
				norm(
					`${fd} ${W.monthYear(12, 2026)} RM 10,000.00 ${W.notProjected} ${W.edit}`,
				),
			]);
			expect(figure("own")).toHaveAttribute("data-sen", "1000000");
			expect(kept()?.items.map(({ id }) => id)).toEqual([2]);
		});

		behaviour(
			"Back from a form goes to the kinds, with its kind's tile focused; nothing is added",
			async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(fd) }),
				);
				await user.click(within(sheet()).getByRole("button", { name: W.back }));
				expect(sheet()).toHaveAccessibleName(W.pickerTitle);
				await waitFor(() =>
					expect(
						within(sheet()).getByRole("button", { name: tileName(fd) }),
					).toHaveFocus(),
				);
				await user.keyboard("{Escape}");
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()).toBeNull();
			},
		);

		it("holds 50 items: the 50th puts the message in Add's place, with focus on it", async () => {
			savedItems(Array.from({ length: 49 }, () => ({})));
			const user = userEvent.setup();
			await visit();
			await add(user, bank, "1");
			await waitFor(() => expect(screen.getByText(W.full)).toHaveFocus());
			expect(screen.queryByRole("button", { name: W.add })).toBeNull();
			expect(kept()?.items).toHaveLength(50);
		});

		behaviour(
			"after a failed Save, the error follows the value as it's typed, before it leaves the field (QA307-3)",
			async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(fd) }),
				);
				const form = sheet();
				const value = valueIn(form);
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(within(form).getByText(W.errorEmptyAdding)).toBeInTheDocument();
				await user.type(value, "0");
				expect(value).toHaveFocus();
				expect(within(form).getByText(W.errorZeroAdding)).toBeInTheDocument();
				expect(within(form).queryByText(W.errorEmptyAdding)).toBeNull();
				await user.type(value, ".5");
				expect(value).toHaveFocus();
				expect(within(form).queryByText(W.errorZeroAdding)).toBeNull();
				expect(value).not.toHaveAttribute("aria-invalid");
			},
		);

		it("editing, the empty and zero errors offer Remove; adding, they don't (CR307-14)", async () => {
			savedItems([{ kind: "fd", name: "Joint", value: 300_000 }]);
			const user = userEvent.setup();
			await visit();
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel("Joint", "RM 3,000.00")),
				}),
			);
			const form = sheet();
			await user.clear(valueIn(form));
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorEmpty)).toBeInTheDocument();
			await user.type(valueIn(form), "0");
			expect(within(form).getByText(W.errorZero)).toBeInTheDocument();
		});

		it("two unnamed items of a kind have Edit buttons told apart by their values (PM307-7)", async () => {
			savedItems([{ value: 100_000 }, { value: 250_000 }]);
			await visit();
			expect(
				within(list())
					.getAllByRole("button")
					.map((b) => norm(b.getAttribute("aria-label") ?? "")),
			).toEqual([
				norm(W.epfEditNotEntered),
				norm(W.editLabel(bank, "RM 1,000.00")),
				norm(W.editLabel(bank, "RM 2,500.00")),
			]);
		});

		behaviour(
			"an amount in the list breaks only after a thousands comma (QA307-5)",
			async () => {
				savedItems([{ value: 10_000_000_000 }]);
				await visit();
				const value = within(list()).getByText(
					(_, el) =>
						el?.getAttribute("data-figure") === "value" &&
						el.closest('[data-kind="epf"]') === null,
				);
				expect(value.innerHTML).toBe("RM&nbsp;100,<wbr>000,<wbr>000.00");
			},
		);

		behaviour(
			"records every focus stop: Add, the picker, the form, Save, and Add again (CR307-11)",
			async () => {
				const user = userEvent.setup();
				await visit();
				const focus = focusStops();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(bank) }),
				);
				await waitFor(() => expect(nameIn(sheet())).toHaveFocus());
				await user.click(valueIn(sheet()));
				await user.keyboard("10");
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() => expect(addButton()).toHaveFocus());
				await act(() => new Promise((done) => setTimeout(done, 50)));
				focus.stop();
				expect(focus.stops).toEqual(FOCUS_ADD);
			},
		);

		behaviour(
			"records every focus stop for the 50th item: it ends on the message, once (CR307-11)",
			async () => {
				savedItems(Array.from({ length: 49 }, () => ({})));
				const user = userEvent.setup();
				await visit();
				const focus = focusStops();
				await add(user, bank, "1");
				await waitFor(() => expect(screen.getByText(W.full)).toHaveFocus());
				await act(() => new Promise((done) => setTimeout(done, 50)));
				focus.stop();
				expect(focus.stops.at(-1)).toBe(`p: ${W.full}`);
				expect(
					focus.stops.filter((stop) => stop === `p: ${W.full}`),
				).toHaveLength(1);
				expect(focus.stops).toEqual(FOCUS_FULL);
			},
		);

		behaviour(
			"records every focus stop for Remove: Keep, Remove again, then Add (CR307-11)",
			async () => {
				savedItems([{ name: "Joint", value: 300_000 }, { kind: "fd" }]);
				const user = userEvent.setup();
				await visit();
				const focus = focusStops();
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel("Joint", "RM 3,000.00")),
					}),
				);
				await waitFor(() => expect(nameIn(sheet())).toHaveFocus());
				const removeName = named(W.removeLabel("Joint", "RM 3,000.00"));
				await user.click(
					within(sheet()).getByRole("button", { name: removeName }),
				);
				// Keep inside the question: in Malay, Save and Keep share a word (PM307-2).
				const keepIn = () =>
					within(
						within(sheet()).getByRole("group", {
							name: W.removeConfirm("Joint"),
						}),
					).getByRole("button", { name: W.keep });
				await waitFor(() => expect(keepIn()).toHaveFocus());
				await user.click(keepIn());
				await waitFor(() =>
					expect(
						within(sheet()).getByRole("button", { name: removeName }),
					).toHaveFocus(),
				);
				await user.click(
					within(sheet()).getByRole("button", { name: removeName }),
				);
				await user.click(
					within(
						within(sheet()).getByRole("group", {
							name: W.removeConfirm("Joint"),
						}),
					).getByRole("button", { name: W.remove }),
				);
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() => expect(addButton()).toHaveFocus());
				await act(() => new Promise((done) => setTimeout(done, 50)));
				focus.stop();
				expect(focus.stops).toEqual(FOCUS_REMOVE);
			},
		);

		behaviours(
			"another tab, and what this build can't read (CR307-1, CR307-2, CR307-3)",
			() => {
				/** Another tab's change: the record written, then the event this tab gets for it. */
				const elsewhere = (record: unknown) =>
					act(() => {
						const value = record === null ? null : JSON.stringify(record);
						if (value === null) localStorage.removeItem(whatYouOwnStorageKey);
						else localStorage.setItem(whatYouOwnStorageKey, value);
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: whatYouOwnStorageKey,
								newValue: value,
								storageArea: localStorage,
							}),
						);
					});
				const bankItem = (id: number, name: string): Item => ({
					id,
					kind: "bank",
					name,
					asAt: "2026-12",
					value: 100_000,
				});
				const epf = {
					id: 2,
					kind: "epf",
					epf: { persaraan: 100 },
					asAt: "2026-11",
				};

				it("shows what another tab added, and adding here keeps both", async () => {
					savedItems([{ name: "Here" }]);
					const user = userEvent.setup();
					await visit();
					await elsewhere({
						version: 1,
						items: [bankItem(1, "Here"), bankItem(2, "There")],
					});
					expect(rows().map((row) => row.split(" ")[0])).toEqual([
						"Here",
						"There",
					]);
					await add(user, bank, "5", "New");
					expect(kept()?.items.map(({ id, name }) => [id, name])).toEqual([
						[1, "Here"],
						[2, "There"],
						[3, "New"],
					]);
				});

				it("after Clear saved details elsewhere, the list empties; a half-typed new item stays in its form, and saving it brings nothing back", async () => {
					savedItems([{ name: "Gone" }]);
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					await user.click(
						within(sheet()).getByRole("button", { name: tileName(bank) }),
					);
					await user.type(nameIn(sheet()), "Typed");
					await elsewhere(null);
					expect(read(list())).toBe(EMPTY_LIST);
					expect(nameIn(sheet())).toHaveValue("Typed");
					await user.type(valueIn(sheet()), "7");
					await user.click(
						within(sheet()).getByRole("button", { name: W.save }),
					);
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					expect(kept()?.items.map(({ name }) => name)).toEqual(["Typed"]);
				});

				it("reads the list again before a save, so a save without word from the other tab brings back nothing removed and loses nothing added", async () => {
					savedItems([{ name: "Removed" }]);
					const user = userEvent.setup();
					await visit();
					// Changed with no event, as a tab that missed it would see.
					localStorage.setItem(
						whatYouOwnStorageKey,
						JSON.stringify({
							version: 1,
							items: [bankItem(2, "Added")],
							lastId: 2,
						}),
					);
					await add(user, bank, "5", "New");
					expect(kept()?.items.map(({ id, name }) => [id, name])).toEqual([
						[2, "Added"],
						[3, "New"],
					]);
					expect(rows().map((row) => row.split(" ")[0])).toEqual([
						"Added",
						"New",
					]);
				});

				it("closes an item's form when another tab removed the item, with focus on Add", async () => {
					savedItems([{ name: "Joint" }, { name: "Other" }]);
					const user = userEvent.setup();
					await visit();
					await user.click(
						screen.getByRole("button", {
							name: named(W.editLabel("Joint", "RM 1,000.00")),
						}),
					);
					// A change to another item leaves the form open.
					await elsewhere({
						version: 1,
						items: [bankItem(1, "Joint"), bankItem(2, "Renamed")],
					});
					expect(sheet()).toHaveAccessibleName(bank);
					await elsewhere({
						version: 1,
						items: [bankItem(2, "Renamed")],
						lastId: 2,
					});
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					await waitFor(() => expect(addButton()).toHaveFocus());
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Renamed"]);
				});

				it("ignores another record's change, and reads every record's at once when all storage is cleared", async () => {
					savedItems([{ name: "Kept" }]);
					await visit();
					await act(() => {
						localStorage.removeItem(whatYouOwnStorageKey);
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: "petawang-commitments",
								storageArea: localStorage,
							}),
						);
					});
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Kept"]);
					await act(() => {
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: null,
								storageArea: localStorage,
							}),
						);
					});
					expect(read(list())).toBe(EMPTY_LIST);
				});

				it("a new item's form open when another tab fills the list: Save adds nothing past 50, and focus goes to the message", async () => {
					savedItems(Array.from({ length: 48 }, () => ({})));
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					await user.click(
						within(sheet()).getByRole("button", { name: tileName(bank) }),
					);
					await user.type(valueIn(sheet()), "5");
					await elsewhere({
						version: 1,
						items: Array.from({ length: 50 }, (_, i) => bankItem(i + 1, "")),
					});
					await user.click(
						within(sheet()).getByRole("button", { name: W.save }),
					);
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					await waitFor(() => expect(screen.getByText(W.full)).toHaveFocus());
					expect(rows()).toHaveLength(50);
					expect(kept()?.items).toHaveLength(50);
				});

				it("full, then Clear saved details elsewhere: the list empties, and a save brings nothing back (RE307-1)", async () => {
					savedItems([{ name: "Private" }]);
					const real = localStorage;
					vi.stubGlobal("localStorage", {
						getItem: (key: string) => real.getItem(key),
						setItem: (key: string, value: string) => {
							if (key === whatYouOwnStorageKey)
								throw new DOMException("Full", "QuotaExceededError");
							real.setItem(key, value);
						},
						removeItem: (key: string) => real.removeItem(key),
						key: (i: number) => real.key(i),
						get length() {
							return real.length;
						},
					});
					const user = userEvent.setup();
					await visit();
					await add(user, bank, "5", "Unsaved");
					expect(screen.getByText(W.blocked)).toBeInTheDocument();
					await act(() => {
						real.removeItem(whatYouOwnStorageKey);
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: whatYouOwnStorageKey,
								newValue: null,
								storageArea: real,
							}),
						);
					});
					expect(read(list())).toBe(EMPTY_LIST);
					expect(screen.queryByText(W.blocked)).toBeNull();
					vi.unstubAllGlobals();
					await add(user, bank, "7", "New");
					expect(kept()?.items.map(({ name }) => name)).toEqual(["New"]);
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["New"]);
				});

				it("keeps a saved item this build can't read through a save, and doesn't give its id again", async () => {
					localStorage.setItem(
						whatYouOwnStorageKey,
						JSON.stringify({ version: 1, items: [bankItem(1, "Mine"), epf] }),
					);
					const user = userEvent.setup();
					await visit();
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Mine"]);
					expect(screen.queryByText(W.blocked)).toBeNull();
					await add(user, bank, "5", "New");
					expect(kept()?.items).toEqual([
						bankItem(1, "Mine"),
						epf,
						{ ...bankItem(3, "New"), value: 500 },
					]);
				});

				it("counts a saved item this build can't read towards the 50", async () => {
					localStorage.setItem(
						whatYouOwnStorageKey,
						JSON.stringify({
							version: 1,
							items: [
								...Array.from({ length: 49 }, (_, i) => bankItem(i + 1, "")),
								{ ...epf, id: 50 },
							],
						}),
					);
					await visit();
					expect(screen.getByText(W.full)).toBeInTheDocument();
					expect(screen.queryByRole("button", { name: W.add })).toBeNull();
				});

				it("treats a record a newer build saved as read-only: the note shows, and adding keeps it for this tab only", async () => {
					const newer = JSON.stringify({
						version: 6,
						items: [bankItem(1, "Mine"), epf],
					});
					localStorage.setItem(whatYouOwnStorageKey, newer);
					const user = userEvent.setup();
					await visit();
					expect(screen.getByText(W.blocked)).toBeInTheDocument();
					await add(user, bank, "5", "New");
					expect(rows().map((row) => row.split(" ")[0])).toEqual([
						"Mine",
						"New",
					]);
					expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(newer);
					expect(screen.getByText(W.blocked)).toBeInTheDocument();
				});
			},
		);

		it("with storage blocked, what's added stays for this tab, and the page says so", async () => {
			vi.stubGlobal("localStorage", {
				getItem: () => {
					throw new Error("blocked");
				},
				setItem: () => {
					throw new Error("blocked");
				},
				removeItem: () => {
					throw new Error("blocked");
				},
			});
			const user = userEvent.setup();
			await visit();
			expect(screen.getByText(W.blocked)).toBeInTheDocument();
			await add(user, bank, "250");
			expect(figure("own")).toHaveAttribute("data-sen", "25000");
		});

		behaviour(
			"with storage full, the page says what's added isn't kept",
			async () => {
				const real = localStorage;
				vi.stubGlobal("localStorage", {
					getItem: (key: string) => real.getItem(key),
					setItem: (key: string, value: string) => {
						if (key === whatYouOwnStorageKey)
							throw new DOMException("Full", "QuotaExceededError");
						real.setItem(key, value);
					},
					removeItem: (key: string) => real.removeItem(key),
					key: (i: number) => real.key(i),
					get length() {
						return real.length;
					},
				});
				const user = userEvent.setup();
				await visit();
				expect(screen.queryByText(W.blocked)).toBeNull();
				await add(user, bank, "250");
				expect(screen.getByText(W.blocked)).toBeInTheDocument();
				expect(figure("own")).toHaveAttribute("data-sen", "25000");
			},
		);

		describe("units × price: unit trusts, shares and gold (#310)", () => {
			const [unitTrust, shares, gold] = W.groups[1][1].map(([name]) => name);
			const unitsIn = (form: HTMLElement, label = W.units) =>
				within(form).getByRole("textbox", { name: label });
			const priceIn = (form: HTMLElement, label = W.priceUnit) =>
				within(form).getByRole("textbox", { name: label });
			const totalIn = (form: HTMLElement) =>
				form.querySelector('[data-figure="total"]');
			async function open(
				user: ReturnType<typeof userEvent.setup>,
				tile: string,
			) {
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(tile) }),
				);
				const form = sheet();
				await waitFor(() => expect(nameIn(form)).toHaveFocus());
				return form;
			}
			const savedUnits = (items: Record<string, unknown>[]) =>
				localStorage.setItem(
					whatYouOwnStorageKey,
					JSON.stringify({
						version: 1,
						items: items.map((each, i) => ({
							id: i + 1,
							kind: "unittrust",
							name: "",
							asAt: "2026-12",
							units: "1250.5",
							price: "0.7321",
							...each,
						})),
					}),
				);

			it("adds a unit trust: units and a price a unit, the total as it's typed, the line in the list, and the units kept as text", async () => {
				const user = userEvent.setup();
				const { unmount } = await visit();
				const form = await open(user, unitTrust);
				expect(form).toHaveAccessibleName(unitTrust);
				// No value field: units and the price take its place, both with the help line.
				expect(
					within(form).queryByRole("textbox", { name: W.value }),
				).toBeNull();
				expect(description(unitsIn(form))).toBe(W.unitsHelp);
				expect(description(priceIn(form))).toBe(W.unitsHelp);
				expect(unitsIn(form)).toHaveAttribute("inputmode", "decimal");
				expect(priceIn(form)).toHaveAttribute("inputmode", "decimal");
				expect(totalIn(form)).toBeNull();
				await user.type(nameIn(form), "Index fund");
				await user.type(unitsIn(form), "1,250.5");
				expect(totalIn(form)).toBeNull();
				await user.type(priceIn(form), "0.7321");
				// 1,250.5 × RM 0.7321 = RM 915.49105, rounded once to RM 915.49.
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 915.49`));
				expect(totalIn(form)).toHaveAttribute("data-sen", "91549");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() => expect(addButton()).toHaveFocus());
				const row = norm(
					`Index fund ${unitTrust} ${W.monthYear(12, 2026)} RM 915.49 ${W.notProjected} ${W.edit} ${W.unitsLine("1,250.5", "RM 0.7321")}`,
				);
				expect(read(list())).toBe(
					norm(
						`${W.listHeading} ${W.listHeading} ${W.tableHead} ${W.groups[0][0]} ${EPF_NONE} ${W.groups[1][0]} ${row}`,
					),
				);
				expect(figure("own")).toHaveAttribute("data-sen", "91549");
				expect(
					screen.getByRole("button", {
						name: named(W.editLabel("Index fund", "RM 915.49")),
					}),
				).toBeInTheDocument();
				// Kept as the decimal strings read, never a number in ringgit, and no value.
				expect(kept()).toEqual({
					version: 5,
					items: [
						{
							id: 1,
							kind: "unittrust",
							name: "Index fund",
							asAt: "2026-12",
							units: "1250.5",
							price: "0.7321",
						},
					],
				});
				unmount();
				await visit();
				expect(rows()).toEqual([row]);
			});

			it("gold takes grams and a price a gram; one share is one unit; the total adds them, each rounded once", async () => {
				const user = userEvent.setup();
				await visit();
				let form = await open(user, gold);
				expect(form).toHaveAccessibleName(gold);
				await user.type(unitsIn(form, W.grams), "20");
				await user.type(priceIn(form, W.priceGram), "RM 512.40");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 10,248.00`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				form = await open(user, shares);
				await user.type(unitsIn(form), "1");
				// Half a sen goes up: 1 × RM 0.005 is RM 0.01.
				await user.type(priceIn(form), "0.005");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 0.01`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(rows()).toEqual([
					norm(
						`${gold} ${W.monthYear(12, 2026)} RM 10,248.00 ${W.notProjected} ${W.edit} ${W.gramsLine("20", "RM 512.40")}`,
					),
					norm(
						`${shares} ${W.monthYear(12, 2026)} RM 0.01 ${W.notProjected} ${W.edit} ${W.unitsLine("1", "RM 0.005")}`,
					),
				]);
				expect(figure("own")).toHaveAttribute("data-sen", "1024801");
				expect(kept()?.items).toEqual([
					{
						id: 1,
						kind: "gold",
						name: "",
						asAt: "2026-12",
						units: "20",
						price: "512.4",
					},
					{
						id: 2,
						kind: "shares",
						name: "",
						asAt: "2026-12",
						units: "1",
						price: "0.005",
					},
				]);
			});

			it("says what to do: not a number, more than 4 decimals, 0 or below; focus on the first field that's wrong; nothing kept", async () => {
				const user = userEvent.setup();
				await visit();
				const form = await open(user, unitTrust);
				const save = within(form).getByRole("button", { name: W.save });
				// Nothing said until Save.
				expect(within(form).queryByText(W.errorNotNumber)).toBeNull();
				await user.click(save);
				expect(unitsIn(form)).toHaveFocus();
				expect(unitsIn(form)).toHaveAttribute("aria-invalid", "true");
				expect(priceIn(form)).toHaveAttribute("aria-invalid", "true");
				expect(within(form).getAllByText(W.errorNotNumber)).toHaveLength(2);
				// The errors follow what's typed.
				await user.type(unitsIn(form), "12.34567");
				expect(within(form).getByText(W.errorDecimals)).toBeInTheDocument();
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "abc");
				expect(within(form).getAllByText(W.errorNotNumber)).toHaveLength(2);
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "0");
				expect(within(form).getByText(W.errorNotAboveZero)).toBeInTheDocument();
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "10");
				expect(unitsIn(form)).not.toHaveAttribute("aria-invalid");
				await user.type(priceIn(form), "-1");
				expect(within(form).getByText(W.errorNotAboveZero)).toBeInTheDocument();
				await user.click(save);
				expect(priceIn(form)).toHaveFocus();
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "1.00001");
				expect(within(form).getByText(W.errorDecimals)).toBeInTheDocument();
				// Zeros after the 4th place are fine.
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "1.230000");
				expect(within(form).queryByText(W.errorDecimals)).toBeNull();
				expect(priceIn(form)).not.toHaveAttribute("aria-invalid");
				expect(kept()).toBeNull();
			});

			it("units × price over RM 100,000,000.00 quotes the product on the price, which takes focus; under RM 0.01 says so too", async () => {
				const user = userEvent.setup();
				await visit();
				const form = await open(user, shares);
				await user.type(unitsIn(form), "9999999.9999");
				await user.type(priceIn(form), "10.0001");
				// 9,999,999.9999 × RM 10.0001 = RM 100,000,999.99899999: up to RM 100,001,000.00.
				const total = "RM 100,001,000.00";
				expect(read(totalIn(form))).toBe(norm(`${W.total} ${total}`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(priceIn(form)).toHaveFocus();
				const tooLarge = within(form).getByText(
					message(W.errorTooLarge(total)),
				);
				// Each amount is kept whole where it fits, else breaks after a comma (PM310-1).
				expect(tooLarge.innerHTML).toContain(
					`${WHOLE}RM&nbsp;100,<wbr>001,<wbr>000.00</span>`,
				);
				expect(tooLarge.innerHTML).toContain(
					`${WHOLE}(RM&nbsp;100,<wbr>000,<wbr>000.00</span>`,
				);
				// The Total, an amount alone, breaks only after a comma too (CR310-5).
				expect(totalIn(form)?.innerHTML).toBe(
					`<span>${W.total}</span><span class="min-w-0 tabular-nums wrap-anywhere">RM&nbsp;100,<wbr>001,<wbr>000.00</span>`,
				);
				expect(unitsIn(form)).not.toHaveAttribute("aria-invalid");
				// The most an item takes: 9,999,999.9999 × RM 10 rounds up to RM 100,000,000.00.
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "10");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 100,000,000.00`));
				expect(
					within(form).queryByText(message(W.errorTooLarge(total))),
				).toBeNull();
				// A product under half a sen is nothing: RM 0.00.
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "1");
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "0.0049");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 0.00`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				// Each number is above 0, so the error says it's their total (PM310-2).
				expect(
					within(form).getByText(W.errorTotalZeroAdding),
				).toBeInTheDocument();
				expect(within(form).queryByText(W.errorZeroAdding)).toBeNull();
				expect(priceIn(form)).toHaveFocus();
				expect(kept()).toBeNull();
				// Back to the most, which saves.
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "9999999.9999");
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "10");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()?.items[0]).toMatchObject({
					units: "9999999.9999",
					price: "10",
				});
				expect(figure("own")).toHaveAttribute("data-sen", "10000000000");
			});

			behaviour(
				"Edit opens the units and price as kept; a change is saved as text, and Remove names the value",
				async () => {
					savedUnits([{ name: "Fund" }]);
					const user = userEvent.setup();
					await visit();
					await user.click(
						screen.getByRole("button", {
							name: named(W.editLabel("Fund", "RM 915.49")),
						}),
					);
					const form = sheet();
					expect(unitsIn(form)).toHaveValue("1250.5");
					expect(priceIn(form)).toHaveValue("0.7321");
					expect(read(totalIn(form))).toBe(norm(`${W.total} RM 915.49`));
					expect(
						within(form).getByRole("button", {
							name: named(W.removeLabel("Fund", "RM 915.49")),
						}),
					).toBeInTheDocument();
					await user.clear(priceIn(form));
					await user.type(priceIn(form), "0.000001");
					await user.click(within(form).getByRole("button", { name: W.save }));
					expect(within(form).getByText(W.errorDecimals)).toBeInTheDocument();
					await user.clear(priceIn(form));
					await user.type(priceIn(form), "0.75");
					await user.click(within(form).getByRole("button", { name: W.save }));
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					// 1,250.5 × RM 0.75 = RM 937.875: up to RM 937.88.
					expect(kept()?.items).toEqual([
						{
							id: 1,
							kind: "unittrust",
							name: "Fund",
							asAt: "2026-12",
							units: "1250.5",
							price: "0.75",
						},
					]);
					expect(rows()).toEqual([
						norm(
							`Fund ${unitTrust} ${W.monthYear(12, 2026)} RM 937.88 ${W.notProjected} ${W.edit} ${W.unitsLine("1,250.5", "RM 0.75")}`,
						),
					]);
				},
			);

			it("lists less than one unit, or one, as the copy words it", async () => {
				savedUnits([
					{ units: "0.5", price: "2" },
					{ units: "1", price: "2" },
				]);
				await visit();
				expect(rows()).toEqual([
					norm(
						`${unitTrust} ${W.monthYear(12, 2026)} RM 1.00 ${W.notProjected} ${W.edit} ${W.unitsLine("0.5", "RM 2.00")}`,
					),
					norm(
						`${unitTrust} ${W.monthYear(12, 2026)} RM 2.00 ${W.notProjected} ${W.edit} ${W.unitsLine("1", "RM 2.00")}`,
					),
				]);
			});

			it("editing, a product under RM 0.01 says so and offers Remove", async () => {
				savedUnits([{ name: "Fund" }]);
				const user = userEvent.setup();
				await visit();
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel("Fund", "RM 915.49")),
					}),
				);
				const form = sheet();
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "0.0001");
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "1");
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(within(form).getByText(W.errorTotalZero)).toBeInTheDocument();
				expect(priceIn(form)).toHaveFocus();
			});

			behaviour(
				"takes at most 24 characters of units or a price, typed or pasted (CR310-4)",
				async () => {
					const user = userEvent.setup();
					await visit();
					const form = await open(user, shares);
					const thirty = "1".repeat(30);
					await user.type(unitsIn(form), thirty);
					expect(unitsIn(form)).toHaveValue("1".repeat(24));
					await user.click(priceIn(form));
					await user.paste(`RM ${thirty}`);
					expect(priceIn(form)).toHaveValue(`RM ${"1".repeat(21)}`);
				},
			);

			behaviour(
				"a units line's figures break only after a thousands comma (QA310-1)",
				async () => {
					savedUnits([
						{ kind: "shares", units: "9999999.9999", price: "10" },
						{ kind: "gold", units: "1", price: "99999999.9999" },
					]);
					await visit();
					const lines = [...document.querySelectorAll("[data-units]")];
					expect(lines.map(read)).toEqual([
						norm(W.unitsLine("9,999,999.9999", "RM 10.00")),
						norm(W.gramsLine("1", "RM 99,999,999.9999")),
					]);
					// Each figure with a comma is kept whole where it fits, else breaks after a comma.
					expect(lines[0].innerHTML).toContain(
						`${WHOLE}9,<wbr>999,<wbr>999.9999</span>`,
					);
					expect(lines[0].innerHTML).toContain(" RM&nbsp;10.00");
					expect(lines[1].innerHTML).toContain(
						`${WHOLE}RM&nbsp;99,<wbr>999,<wbr>999.9999</span>`,
					);
				},
			);

			behaviour(
				"reads a saved units item only if its units and price read, and keeps one it can't as it is",
				async () => {
					savedUnits([
						{ name: "Good" },
						{ name: "Float", units: 1250.5 },
						{ name: "Five places", price: "0.73215" },
						{ name: "Too much", units: "100000000", price: "1.01" },
					]);
					const user = userEvent.setup();
					await visit();
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Good"]);
					await add(user, bank, "5", "New");
					expect(kept()?.items.map(({ id, name }) => [id, name])).toEqual([
						[1, "Good"],
						[2, "Float"],
						[3, "Five places"],
						[4, "Too much"],
						[5, "New"],
					]);
				},
			);

			behaviour(
				"has no axe violations with units items listed and a units form showing its errors",
				async () => {
					savedUnits([
						{ name: "Fund" },
						{ kind: "gold", units: "20", price: "512.4" },
					]);
					const user = userEvent.setup();
					const { container } = await visit();
					expect(await axe(container)).toHaveNoViolations();
					const form = await open(user, gold);
					await user.type(unitsIn(form, W.grams), "20");
					await user.type(priceIn(form, W.priceGram), "512.4");
					expect(await axe(document.body)).toHaveNoViolations();
					await user.clear(priceIn(form, W.priceGram));
					await user.click(within(form).getByRole("button", { name: W.save }));
					expect(await axe(document.body)).toHaveNoViolations();
				},
			);
		});

		describe('the picker\'s "What is this?" notes (#309)', () => {
			/** Every kind's name, with its line, in the picker's order. */
			const KIND_NAMES = W.groups.flatMap(([, kinds]) =>
				kinds.map(([name]) => name),
			);
			const noteButton = (name: string) =>
				within(sheet()).getByRole("button", { name: W.noteName(name) });
			/** A kind's choice: its tile, its note button and its note, in one list item. */
			const choiceOf = (button: HTMLElement) =>
				button.closest("li") as HTMLElement;

			it("each kind's note opens and closes by keyboard, focus staying on its button, with its words, its register and the guides", async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				expect(Object.keys(W.notes)).toEqual(KIND_NAMES);
				for (const name of KIND_NAMES) {
					const button = noteButton(name);
					const choice = choiceOf(button);
					const kind = choice.getAttribute("data-kind-choice") as string;
					// Beside the tile, in its list item, never inside the tile's button.
					expect(button.closest("[data-kind]")).toBeNull();
					expect(
						within(choice)
							.getAllByRole("button")
							.map((b) => b.getAttribute("data-kind")),
					).toEqual([kind, null]);
					// It shows "What is this?", and its name starts with those words, for voice control
					// (WCAG 2.5.3, CR309-1), then names the kind for screen readers alone.
					expect(button).toHaveAccessibleName(W.noteName(name));
					expect(W.noteName(name).startsWith(`${W.noteButton} `)).toBe(true);
					const shown = button.cloneNode(true) as HTMLElement;
					for (const hidden of shown.querySelectorAll(
						'.sr-only, [aria-hidden="true"]',
					))
						hidden.remove();
					expect(norm(shown.textContent ?? "")).toBe(W.noteButton);
					expect(button).not.toHaveAttribute("aria-label");
					expect(button).toHaveAttribute("aria-expanded", "false");
					expect(button).not.toHaveAttribute("aria-controls");
					expect(within(choice).queryAllByRole("link")).toEqual([]);

					act(() => button.focus());
					await user.keyboard("{Enter}");
					expect(button).toHaveAttribute("aria-expanded", "true");
					expect(button).toHaveFocus();
					const note = document.getElementById(
						button.getAttribute("aria-controls") ?? "",
					) as HTMLElement;
					expect(choice).toContainElement(note);
					const { note: words, check } = W.notes[name];
					expect(read(note)).toBe(
						norm(
							[
								words,
								...(check ? [check[0], check[1], W.newTab] : []),
								W.guides,
							].join(" "),
						),
					);
					const links = within(note).getAllByRole("link");
					const guides = links[links.length - 1];
					expect(guides).toHaveAccessibleName(W.guides);
					expect(guides).toHaveAttribute("href", W.guidesHref);
					expect(guides).not.toHaveAttribute("target");
					if (check) {
						expect(links).toHaveLength(2);
						expect(links[0]).toHaveAccessibleName(
							norm(`${check[1]} ${W.newTab}`),
						);
						expect(links[0]).toHaveAttribute("href", REGISTER_HREFS[kind]);
						expect(links[0]).toHaveAttribute("target", "_blank");
						expect(links[0]).toHaveAttribute("rel", "noreferrer");
					} else {
						expect(links).toHaveLength(1);
						expect(REGISTER_HREFS[kind]).toBeUndefined();
					}

					await user.keyboard(" ");
					expect(button).toHaveAttribute("aria-expanded", "false");
					expect(button).toHaveFocus();
					expect(note).not.toBeInTheDocument();
				}
				// Each register goes to the kind the guide gives it to.
				expect(
					[...document.querySelectorAll("[data-kind-choice]")]
						.map((choice) => choice.getAttribute("data-kind-choice") as string)
						.filter((kind) => REGISTER_HREFS[kind]),
				).toEqual(["bank", "fd", "prs", "unittrust", "shares", "otherinvest"]);
			});

			behaviour(
				"a note's button comes right after its tile, and opening one moves nothing: Tab goes on to the note's links, then the next tile",
				async () => {
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					const [bankName, fdName] = KIND_NAMES;
					const bankTile = within(sheet()).getByRole("button", {
						name: tileName(bankName),
					});
					act(() => bankTile.focus());
					await user.tab();
					expect(noteButton(bankName)).toHaveFocus();
					await user.keyboard("{Enter}");
					await user.tab();
					expect(document.activeElement).toHaveAttribute(
						"href",
						REGISTER_HREFS.bank,
					);
					await user.tab();
					expect(document.activeElement).toHaveAttribute("href", W.guidesHref);
					await user.tab();
					expect(document.activeElement).toHaveAccessibleName(tileName(fdName));
				},
			);

			behaviour(
				"Escape with a note open closes the sheet, as before, and focus goes back to Add",
				async () => {
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					const [bankName] = KIND_NAMES;
					await user.click(noteButton(bankName));
					expect(noteButton(bankName)).toHaveAttribute("aria-expanded", "true");
					await user.keyboard("{Escape}");
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					await waitFor(() => expect(addButton()).toHaveFocus());
					// It opens closed again.
					await user.click(addButton());
					expect(noteButton(bankName)).toHaveAttribute(
						"aria-expanded",
						"false",
					);
				},
			);

			it("the guides link goes to the Savings and investments guide in the page's language", async () => {
				const user = userEvent.setup();
				const { router } = await visit();
				await user.click(addButton());
				const [bankName] = KIND_NAMES;
				await user.click(noteButton(bankName));
				await user.click(within(sheet()).getByRole("link", { name: W.guides }));
				await waitFor(() =>
					expect(router.state.location.pathname).toBe(W.guidesHref),
				);
			});

			it("has no axe violations with notes open, with and without a register", async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				for (const name of KIND_NAMES) await user.click(noteButton(name));
				expect(await axe(document.body)).toHaveNoViolations();
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			});
		});

		it("has no axe violations with items, the picker and a form open", async () => {
			savedItems([{ name: "Joint" }, { kind: "property", value: 50_000_000 }]);
			const user = userEvent.setup();
			const { container } = await visit();
			expect(await axe(container)).toHaveNoViolations();
			await user.click(addButton());
			expect(await axe(document.body)).toHaveNoViolations();
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			await user.click(within(sheet()).getByRole("button", { name: W.save }));
			expect(await axe(document.body)).toHaveNoViolations();
		});

		if (W.englishIn)
			it("leaves no English from the wording modules on the page, the picker or a form", async () => {
				const englishIn = W.englishIn as (text: string) => string[];
				savedItems([{ name: "Joint" }]);
				const user = userEvent.setup();
				await visit();
				expect(englishIn(read(document.body))).toEqual([]);
				await user.click(addButton());
				expect(englishIn(read(document.body))).toEqual([]);
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(property) }),
				);
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				expect(englishIn(read(document.body))).toEqual([]);
			});

		if (W.englishIn)
			it("leaves no English on a units item's line, or in its form with every error (#310)", async () => {
				const englishIn = W.englishIn as (text: string) => string[];
				localStorage.setItem(
					whatYouOwnStorageKey,
					JSON.stringify({
						version: 1,
						items: [
							{
								id: 1,
								kind: "gold",
								name: "",
								asAt: "2026-12",
								units: "20",
								price: "512.4",
							},
							{
								id: 2,
								kind: "shares",
								name: "",
								asAt: "2026-12",
								units: "1",
								price: "3",
							},
						],
					}),
				);
				const user = userEvent.setup();
				await visit();
				expect(englishIn(read(document.body))).toEqual([]);
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel(W.groups[1][1][2][0], "RM 10,248.00")),
					}),
				);
				const form = sheet();
				const [grams, price] = within(form).getAllByRole("textbox").slice(1);
				for (const [g, p] of [
					["abc", "1.23456"],
					["0", "-1"],
					["9999999", "9999999"],
					["1", "0.001"],
				]) {
					await user.clear(grams);
					await user.type(grams, g);
					await user.clear(price);
					await user.type(price, p);
					await user.click(within(form).getByRole("button", { name: W.save }));
					expect(englishIn(read(document.body))).toEqual([]);
				}
			});
	});
}

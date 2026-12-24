// Tests only (#307): the What you own page's words, saved items and parts, for its cases in
// page-cases.tsx, kept-cases.tsx, units-cases.tsx and notes-cases.tsx.

import { screen, waitFor, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { norm, read } from "#/design-system/test/text";
import { clear } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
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
	/** The table's column headings, in order (spec #521, #525). */
	tableHead: string;
	/** In place of a projection with no age saved, and of what's left after a thing's loan with no loan (#525). */
	needsAge: string;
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
export const named = (text: string) => (name: string) =>
	norm(name) === norm(text);

/** A figure kept whole on a line where it fits, broken after a comma where it can't (PM310-1). */
export const WHOLE = '<span class="inline-block max-w-full">';

/**
 * A text matcher for a message whose figures are in their own spans: the innermost element whose
 * whole text is the message.
 */
export const message =
	(text: string) =>
	(_: string, element: Element | null): boolean =>
		element !== null &&
		norm(element.textContent ?? "") === norm(text) &&
		![...element.children].some(
			(child) => norm(child.textContent ?? "") === norm(text),
		);

export const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		items: Item[];
	} | null;

export const savedItems = (items: Partial<Item>[]) =>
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

export const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);

/** A field's accessible description, as read. */
export const description = (field: HTMLElement) =>
	norm(
		(field.getAttribute("aria-describedby") ?? "")
			.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" "),
	);

/** The page's own parts in the language of `W`. Call it in a `describe`, which then has its clean-up. */
export function pageSetup(W: PageWords) {
	const behaviour = inEnglish(W.path);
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
	const visit = () => openPage(W.path);
	const list = () => screen.getByRole("region", { name: W.listHeading });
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

	return {
		behaviour,
		visit,
		list,
		addButton,
		sheet,
		rows,
		EPF_NONE,
		EMPTY_LIST,
		valueIn,
		nameIn,
		add,
		tileName,
		bank,
		fd,
	};
}

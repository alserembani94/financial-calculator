// Tests only (#311): EPF on What you own, its words, saved figures and form, for epf-cases.tsx and
// epf-shared-cases.tsx.

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, vi } from "vitest";
import { norm } from "#/design-system/test/text";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy (and §19's drafts). */
export interface EpfWords {
	path: string;
	mapPath: string;
	listHeading: string;
	/** The net worth card's label, the line under its figure and "Without EPF" (copy §3, #312). */
	hero: string;
	heroLine: (own: string, owe: string) => string;
	withoutEpf: string;
	/** The hero's line with a salary saved (copy §3, #313). */
	heroLeft: string;
	add: string;
	pickerTitle: string;
	moneyGroup: string;
	edit: string;
	save: string;
	cancel: string;
	back: string;
	remove: string;
	/** EPF's name and its picker line (copy §9). */
	epfName: string;
	epfLine: string;
	notEntered: string;
	editNotEntered: string;
	editLabel: (value: string) => string;
	monthYear: (month: number, year: number) => string;
	total: string;
	/** EPF's form (copy §10.2). */
	intro: string;
	/** From 55 (PM311-1). */
	intro55: string;
	persaraan: string;
	sejahtera: string;
	fleksibel: string;
	akaun55: string;
	emas: string;
	note: string;
	age: string;
	ageHelp: string;
	monthly: string;
	monthlyHelp: string;
	/** Drafts (§19). */
	route: string;
	topup: string;
	simpan: string;
	yearLimit: (yearly: string) => string;
	invest: string;
	investHelp: string;
	/** From 55 (CR311-7). */
	investHelp55: string;
	investAsAt: string;
	moved: string;
	combined: string;
	errAccount: (typed: string) => string;
	errMonthly: (typed: string) => string;
	errItem: (typed: string) => string;
	errRoute: string;
	errAgeRequired: string;
	errAgeRange: string;
	/** An age typed with a fraction (#436). Draft. */
	errAgeNotWhole: string;
	/** An amount typed below 0.00 (#436). Draft. */
	errNegative: string;
	/** The list's lines (copy §5, §19). */
	accountsLine: (p: string, s: string, f: string) => string;
	accounts55Line: (a: string, e: string) => string;
	voluntaryLine: (amount: string, route: string) => string;
	investLine: (value: string, monthYear: string) => string;
	/**
	 * Your map's EPF retirement savings tile's title (#421): with no EPF, it links to EPF's form
	 * here, in place of Your map's own field (and, from 55, its "Edit on What you own").
	 */
	mapTile: string;
	/** EPF's dividend record on the form (#90; moved here from Your map's field in #421). */
	dividends: string;
	conventional: string;
	syariah: string;
	/** On a Malay page, the English strings of the wording modules found in its text. */
	englishIn?: (text: string) => string[];
}

/** Every projection line on a row (#316). */
export const PROJECTION_LINES = [
	"projection",
	"basis",
	"below",
	"epf-minimum",
	"epf-no-salary",
	"epf-invest",
	"latest",
	"needs-rate",
]
	.map((line) => `[data-line="${line}"]`)
	.join(", ");

/** A node's text as it reads, each part apart from the next, without the word joiners. */
export const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	// EPF's projection lines (#316) are projection-cases.tsx's to check.
	for (const line of copy.querySelectorAll(PROJECTION_LINES)) line.remove();
	for (const part of copy.querySelectorAll(
		"caption, th, td, span, p, li, div, h1, h2, h3, label, button, a, legend",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};

export const message =
	(text: string) =>
	(_: string, element: Element | null): boolean =>
		element !== null &&
		norm(element.textContent ?? "") === norm(text) &&
		![...element.children].some(
			(child) => norm(child.textContent ?? "") === norm(text),
		);

export const DETAILS = {
	salary: 500_000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-12-01",
	savingsType: "conventional",
};

export const salary = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({ ...DETAILS, ...more }),
	);

export const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 1, items }),
	);

export const kept = () =>
	(
		JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
			items: Record<string, unknown>[];
		} | null
	)?.items ?? null;

export const keptEpf = () => kept()?.find((item) => item.kind === "epf");

export const EPF_ITEM = {
	id: 3,
	kind: "epf",
	name: "",
	asAt: "2026-11",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
	enteredOn: "2026-11-20",
};

/** The page's own parts in the language of `W`. Call it in a `describe`, which then has its clean-up. */
export function epfSetup(W: EpfWords) {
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
	const visit = (path = W.path) => openPage(path);
	const list = () => screen.getByRole("region", { name: W.listHeading });
	const sheet = () => screen.getByRole("dialog");
	const epfRow = () => list().querySelector('[data-kind="epf"]') as HTMLElement;
	const editEpf = () =>
		within(list()).getByRole("button", {
			name: (name) =>
				norm(name) === norm(W.editNotEntered) ||
				norm(name).startsWith(norm(W.editLabel(""))),
		});
	const box = (label: string) =>
		within(sheet()).getByRole("textbox", { name: label });
	const save = () =>
		userEvent
			.setup()
			.click(within(sheet()).getByRole("button", { name: W.save }));
	async function type(label: string, value: string) {
		const user = userEvent.setup();
		await user.clear(box(label));
		await user.type(box(label), value);
	}

	return { behaviour, visit, sheet, epfRow, editEpf, box, save, type };
}

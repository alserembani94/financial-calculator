// This tab's unsaved details as held (spec #181): the one place they're read from and written to
// sessionStorage (or this tab's memory). Split from ./unsaved.ts, which reads links and saves, so
// that Salary's `shownDetails` (#/salary/shown) can read them without importing what saving needs:
// What you own's EPF store, which reads Salary's details through `shownDetails`, would otherwise
// close a module cycle (CR320-6). Nothing here imports a page's store.

import type { OtherPay } from "#/breakdown";
import { type Line, replacesSalary, type SalaryPaid } from "#/commitments";
import { linesFrom, salaryPaidFrom } from "#/commitments/storage";
import { type HeldChanges, heldChangesFrom } from "#/pay-changes/storage";
import { otherPayFrom } from "#/salary/other-pay";
import {
	isYesNo,
	type LineParts,
	linePartsFrom,
	type SalaryZakatYears,
	salaryZakatYearsFrom,
	type YesNo,
} from "#/tax/storage";
import type { OwnFromLink } from "#/what-you-own/from-link";
import { isEpfItem } from "#/what-you-own/index";
import { itemsFrom } from "#/what-you-own/storage";
import {
	type LinkNotes,
	type LinkValues,
	NO_VALUES,
	readLink,
	writeLink,
} from "./link";

export interface Unsaved {
	values: LinkValues;
	notes: LinkNotes;
	/**
	 * Whether the link carried any details (#229). False for a link of commitments only: then
	 * `values` are empty, the saved Details show and stay as they are, and Save leaves them alone.
	 * Absent is true, as every link before #229.
	 */
	details?: boolean;
	/**
	 * Allowances, overtime and commission added on Salary while the link's details show (#565): kept
	 * beside the link's text, because a link carries the salary only. Saved with the details.
	 */
	otherPay?: readonly OtherPay[];
	/** How the link's Salary zakat is paid (#653): answers about a link stay with it until Save. */
	salaryPaid?: SalaryPaid;
	/** Each year's own figure for the link's Salary zakat (#655), as `salaryPaid` is. */
	salaryZakat?: SalaryZakatYears;
	/**
	 * Pay changes' list as edited while the link's details show (#585). Saved with them;
	 * absent while nothing was edited, and the saved list shows and stays as it is.
	 */
	payChanges?: HeldChanges;
	/**
	 * The commitment lines the link carried, as edited on Commitments since; null or absent when it
	 * carried none, and the saved list shows and stays as it is (#193).
	 */
	commitments?: Line[] | null;
	/**
	 * Tax relief's answers about the link's lines (#332): "Counts as", and each year's figure and
	 * statement interest, keyed to the lines as numbered in the tab. Held only with the lines, kept
	 * on Save under the ids the lines are saved with, dropped on Discard (spec #305 story 74).
	 */
	tax?: LineParts;
	/**
	 * What you own's part (#320): the link's items, as edited on What you own since, and its EPF
	 * item; null or absent when it carried no What you own key, and the saved list shows and stays as
	 * it is (#283).
	 */
	own?: OwnFromLink | null;
	/**
	 * Tax relief's SSPN "For your own child?" (#439), answered while the link's What you own part
	 * shows: held with that part until Save, which keeps it on the device; dropped on Discard
	 * (CR439-4, as line answers are, #332).
	 */
	ownChild?: YesNo;
	/**
	 * Whether the link carried any What you own key (`own`, `epfs`, `epff`; #320). Without one, a
	 * link's `epf` with an age is Salary's and Your map's, as before #320: its EPF item is held so
	 * the shared value is written through on Save (#311), but the band says nothing of What you own.
	 */
	ownKeys?: boolean;
	/**
	 * The link's entries whose include box is off in the Simulator, by their ids in the tab (#320).
	 * Held here, never in the Simulator's saved settings: the ids were never given on the device, so
	 * a later entry may take one (CR320-2). Gone with the link, on Save, Discard or the next link.
	 */
	ownOff?: number[];
}

/** Whether these unsaved details carry Details and Options, not only commitments (#229). */
export const carriesDetails = (unsaved: Unsaved) => unsaved.details !== false;

export const unsavedStorageKey = "petawang-unsaved";

/** This tab's copy when sessionStorage is blocked. */
let memory: string | null = null;

function readText(): string | null {
	try {
		return sessionStorage.getItem(unsavedStorageKey);
	} catch {
		return memory;
	}
}

/**
 * The lines held, or null for none. Lines held that all fail to read back (a corrupted entry, or a
 * deploy that tightened the reader) are none, never an empty list: Replace would then empty the
 * saved list (CR229-2). Held `[]` is the person's Remove all, and stays `[]`.
 */
function heldLines(commitments: unknown): Line[] | null {
	if (!Array.isArray(commitments)) return null;
	const lines = linesFrom(commitments);
	return commitments.length > 0 && lines.length === 0 ? null : lines;
}

/**
 * What you own's part held, or null for none: its items and EPF item each read back through What
 * you own's own reader. Items held that all fail to read back are none, never an empty list, as for
 * commitments (CR229-2): Replace would empty the saved list. Held `[]` is the person's own.
 */
function heldOwn(own: unknown): OwnFromLink | null {
	if (own === null || typeof own !== "object" || Array.isArray(own))
		return null;
	const { items, epf } = own as Record<string, unknown>;
	let list: OwnFromLink["items"] = null;
	if (Array.isArray(items)) {
		const read = itemsFrom(items).filter((item) => !isEpfItem(item));
		list = items.length > 0 && read.length === 0 ? null : read;
	}
	const kept = epf === undefined ? [] : itemsFrom([epf]);
	const epfItem = kept.find(isEpfItem) ?? null;
	return list === null && epfItem === null
		? null
		: { items: list, epf: epfItem };
}

/** The held include boxes off that name one of the link's entries now, each once. */
function heldOff(off: unknown, own: OwnFromLink | null): number[] {
	const ids = new Set(own?.items?.map((item) => item.id));
	return Array.isArray(off)
		? [...new Set(off)].filter(
				(id): id is number => typeof id === "number" && ids.has(id),
			)
		: [];
}

/** The unsaved details in this tab, if any. Anything stored that doesn't read back is ignored. */
export function readUnsaved(): Unsaved | null {
	const text = readText();
	if (text === null) return null;
	let stored: unknown;
	try {
		stored = JSON.parse(text);
	} catch {
		return null;
	}
	if (stored === null || typeof stored !== "object") return null;
	const {
		link,
		unusable,
		askedYear,
		divorced,
		details,
		otherPay,
		salaryPaid,
		salaryZakat,
		payChanges,
		commitments,
		tax,
		own,
		ownKeys,
		ownOff,
		ownChild,
	} = stored as Record<string, unknown>;
	if (typeof link !== "string") return null;
	// Edits can empty every value (a cleared salary and age): still this tab's unsaved details.
	const read =
		link === ""
			? { kind: "values" as const, values: NO_VALUES }
			: readLink(link);
	if (read.kind !== "values") return null;
	const carried = heldLines(commitments);
	const owned = heldOwn(own);
	const off = heldOff(ownOff, owned);
	const added = otherPayFrom(otherPay);
	const changes = heldChangesFrom(payChanges);
	const paid = salaryPaidFrom(salaryPaid);
	const zakatYears = salaryZakatYearsFrom(salaryZakat);
	// A link of commitments or What you own only, whose part didn't read back, holds nothing.
	if (details === false && carried === null && owned === null) return null;
	return {
		...(details === false && { details: false }),
		...(added.length > 0 && { otherPay: added }),
		...(paid && { salaryPaid: paid }),
		...(Object.keys(zakatYears).length > 0 && { salaryZakat: zakatYears }),
		...(changes && { payChanges: changes }),
		...(carried !== null && { commitments: carried }),
		...(owned !== null && { own: owned }),
		...(owned !== null && ownKeys === true && { ownKeys: true }),
		...(off.length > 0 && { ownOff: off }),
		...(owned !== null && isYesNo(ownChild) && { ownChild }),
		...(carried !== null && tax !== undefined && { tax: linePartsFrom(tax) }),
		// Before #208 no link could say divorced or widowed, so it was kept beside the link's text.
		// Read for one release, so a tab open across that deploy keeps it; delete after.
		values:
			divorced === true && read.values.status === null
				? { ...read.values, status: "divorced-or-widowed" }
				: read.values,
		notes: {
			unusable: unusable === true,
			askedYear:
				typeof askedYear === "number" &&
				Number.isInteger(askedYear) &&
				askedYear >= 1000 &&
				askedYear <= 9999
					? askedYear
					: null,
		},
	};
}

/** Holds these as this tab's unsaved details, in place of any before. */
export function keepUnsaved(unsaved: Unsaved) {
	const text = JSON.stringify({
		link: writeLink(unsaved.values),
		...unsaved.notes,
		...(unsaved.details === false && { details: false }),
		...(unsaved.otherPay?.length && { otherPay: unsaved.otherPay }),
		...(unsaved.salaryPaid && { salaryPaid: unsaved.salaryPaid }),
		// Gone with the zakat they're about, as the saved ones are (#655, `saveSalaryZakatYears`).
		...(unsaved.salaryZakat &&
			unsaved.values.zakat &&
			!replacesSalary(unsaved.commitments ?? []) && {
				salaryZakat: unsaved.salaryZakat,
			}),
		...(unsaved.payChanges && { payChanges: unsaved.payChanges }),
		...(unsaved.commitments && { commitments: unsaved.commitments }),
		...(unsaved.commitments && unsaved.tax && { tax: unsaved.tax }),
		...(unsaved.own && { own: unsaved.own }),
		...(unsaved.own && unsaved.ownKeys && { ownKeys: true }),
		...(unsaved.own &&
			unsaved.ownOff &&
			unsaved.ownOff.length > 0 && { ownOff: unsaved.ownOff }),
		...(unsaved.own && unsaved.ownChild && { ownChild: unsaved.ownChild }),
	});
	try {
		sessionStorage.setItem(unsavedStorageKey, text);
		memory = null;
	} catch {
		memory = text;
	}
}

/** Drops this tab's unsaved details as held. */
export function forgetUnsaved() {
	memory = null;
	try {
		sessionStorage.removeItem(unsavedStorageKey);
	} catch {
		// Nothing was kept there.
	}
}

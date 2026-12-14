// Unsaved details (spec #181, decided on "How do unsaved details move through the app?", #135):
// what a prefilled link brought into this tab, held until the person saves or discards them. Kept
// in this tab's sessionStorage as the link's own text, so reading them back goes through the same
// strict reader as the link did; in memory when sessionStorage is blocked, until the page reloads.
// Never sent anywhere, and never written to the saved record without being asked (ADR-0002).
//
// Commitments (#229, decided on #193): a link can carry commitment lines too, kept here as lines
// beside the link's text, read back through Commitments' own checked reader. The link's two parts
// each cover their own record: details (Salary and Your map) when the link carried any, and the
// whole commitments list when it carried any commitment key. A part the link didn't carry leaves
// what's saved for it alone, and shows it.

import { DEFAULT_OPTIONS } from "#/breakdown";
import type { Line } from "#/commitments";
import {
	lastIdKept,
	linesFrom,
	loadCommitments,
	saveCommitments,
	thisMonth,
} from "#/commitments/storage";
import {
	type Loaded,
	type Saved,
	saveFromLink,
	savingsBandAt,
	today,
} from "#/salary/storage";
import {
	keepLinePartsMatching,
	type LineParts,
	linePartsFrom,
	NO_LINE_PARTS,
	saveLineParts,
} from "#/tax/storage";
import {
	type LinkLine,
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
}

/** Whether these unsaved details carry Details and Options, not only commitments (#229). */
export const carriesDetails = (unsaved: Unsaved) => unsaved.details !== false;

/** The commitments a link's lines are: named by their kind (no name of their own), entered now. */
export const linesFromLink = (lines: readonly LinkLine[]): Line[] =>
	lines.map(({ kind, amount }, i) => ({
		id: i + 1,
		kind,
		amount,
		name: "",
		enteredIn: thisMonth(),
	}));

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
	const { link, unusable, askedYear, divorced, details, commitments, tax } =
		stored as Record<string, unknown>;
	if (typeof link !== "string") return null;
	// Edits can empty every value (a cleared salary and age): still this tab's unsaved details.
	const read =
		link === ""
			? { kind: "values" as const, values: NO_VALUES }
			: readLink(link);
	if (read.kind !== "values") return null;
	const carried = heldLines(commitments);
	// A link of commitments only, whose lines didn't read back, holds nothing.
	if (details === false && carried === null) return null;
	return {
		...(details === false && { details: false }),
		...(carried !== null && { commitments: carried }),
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
		...(unsaved.commitments && { commitments: unsaved.commitments }),
		...(unsaved.commitments && unsaved.tax && { tax: unsaved.tax }),
	});
	try {
		sessionStorage.setItem(unsavedStorageKey, text);
		memory = null;
	} catch {
		memory = text;
	}
}

/** Changes some unsaved values, as the person edits them on a page. Nothing if there are none. */
export function editUnsaved(change: Partial<LinkValues>) {
	const unsaved = readUnsaved();
	if (unsaved)
		keepUnsaved({ ...unsaved, values: { ...unsaved.values, ...change } });
}

/**
 * Changes the unsaved commitment lines, as the person edits them on Commitments (#229): they stay
 * unsaved, as edits to unsaved details do. Nothing if the tab has no commitments from a link.
 * Tax relief's answers keep only those that still name a line (CR332-1): a line added in the tab
 * can take the id of one removed there, and must be asked again, not given its answer.
 */
export function editUnsavedCommitments(lines: readonly Line[]) {
	const unsaved = readUnsaved();
	if (unsaved?.commitments)
		keepUnsaved({
			...unsaved,
			commitments: [...lines],
			...(unsaved.tax && { tax: keepLinePartsMatching(unsaved.tax, lines) }),
		});
}

/**
 * Changes Tax relief's answers about the link's lines (#332): they stay in the tab, with the lines,
 * until Save or Discard. Nothing if the tab has no commitments from a link.
 */
export function editUnsavedTax(parts: LineParts) {
	const unsaved = readUnsaved();
	if (unsaved?.commitments) keepUnsaved({ ...unsaved, tax: parts });
}

/** Drops this tab's unsaved details. */
export function dropUnsaved() {
	memory = null;
	try {
		sessionStorage.removeItem(unsavedStorageKey);
	} catch {
		// Nothing was kept there.
	}
}

/**
 * Whether the link's commitments are the saved list already: the lines Save would write, the same
 * kinds and amounts in the same order, with no name or detail of their own (#229).
 */
export function sameCommitments(lines: readonly LinkLine[]): boolean {
	const saved = loadCommitments().lines;
	return (
		saved.length === lines.length &&
		saved.every(({ id, enteredIn, ...line }, i) => {
			const keys = Object.keys(line).sort().join();
			return (
				keys === "amount,kind,name" &&
				line.name === "" &&
				line.kind === lines[i].kind &&
				line.amount === lines[i].amount
			);
		})
	);
}

/**
 * Whether every value the link carried is what's saved already: then the page would look the same
 * with or without it, and the link shows no band (#135; PM183-4). A year counts as a difference,
 * since it's never saved. "married" without the spouse matches either married status.
 */
export function sameAsSaved(values: LinkValues, loaded: Loaded): boolean {
	const saved = loaded.kind === "empty" ? null : loaded.saved;
	if (saved === null || values.year !== null) return false;
	const same = <T>(carried: T | null, kept: T) =>
		carried === null || carried === kept;
	return (
		same(values.salary, saved.salary) &&
		same(values.age, saved.age) &&
		(values.status === "married"
			? saved.status.startsWith("married-")
			: same(values.status, saved.status)) &&
		same(values.children, saved.children) &&
		same(values.skbbk, saved.skbbk) &&
		same(values.zakat, saved.zakat) &&
		same(values.wifeDeduction, saved.wifeDeduction) &&
		same(values.savings, saved.savingsNow?.amount ?? null) &&
		same(values.savingsType, saved.savingsType)
	);
}

/** What arriving at a page from a link did. */
export type Arrival =
	| { kind: "none" | "newer" | "same" | "unsaved" }
	/** A link with nothing usable: its notes show, and earlier unsaved details stay. */
	| { kind: "empty"; notes: LinkNotes };

/**
 * Reads a page's hash on arrival. A link's values become this tab's unsaved details, replacing any
 * before; a link equal to what's saved drops them instead; a link that isn't one, was made for a
 * newer Petawang, or has nothing usable in it leaves them as they are (story 27). A link equal to
 * what's saved still has its notes shown.
 */
export function arrive(hash: string, loaded: Loaded): Arrival {
	const link = readLink(hash);
	if (link.kind === "none" || link.kind === "newer") return { kind: link.kind };
	if (link.kind === "empty") return link;
	// Each part on its own (#229): details the same as what's saved, or none, leave the saved Details
	// showing; commitments the same as the saved list, or none, leave the saved list showing.
	const noDetails = Object.values(link.values).every((value) => value === null);
	const details = !noDetails && !sameAsSaved(link.values, loaded);
	const lines =
		link.lines !== null && !sameCommitments(link.lines) ? link.lines : null;
	if (!details && lines === null) {
		dropUnsaved();
		// Nothing to choose, but anything the link couldn't use is still said (RE183-1).
		const { unusable, askedYear } = link.notes;
		return unusable || askedYear !== null
			? { kind: "empty", notes: link.notes }
			: { kind: "same" };
	}
	keepUnsaved({
		values: details ? link.values : NO_VALUES,
		notes: link.notes,
		...(!details && { details: false }),
		...(lines !== null && { commitments: linesFromLink(lines) }),
	});
	return { kind: "unsaved" };
}

/**
 * The record Save writes from unsaved details (#184): the whole record for Salary and Your map, so
 * Replace clears what the link didn't carry (story 17). What the link left out is written as Salary
 * starts: no salary or age, single, no children, the default Options, no EPF savings (Save keeps
 * the saved ones, #311: `saveFromLink`), conventional. EPF savings are dated today, in the band
 * for the link's age; without an age there's no band to say what they were, so they aren't saved
 * (QA184-2). The year is never saved.
 */
export function recordFrom({ values }: Unsaved): Saved {
	const { salary, age, status, children, savings } = values;
	return {
		salary,
		age,
		// A married link without the spouse is never saved (`saveUnsaved`); for Your map's
		// projection, which doesn't use the status, it reads as Salary's default.
		status: status === null || status === "married" ? "single" : status,
		children: children ?? 0,
		skbbk: values.skbbk ?? DEFAULT_OPTIONS.skbbk,
		zakat: values.zakat ?? DEFAULT_OPTIONS.zakat,
		wifeDeduction: values.wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
		savedOn: today(),
		savingsNow:
			savings === null || age === null
				? null
				: {
						amount: savings,
						band: savingsBandAt(age),
						enteredOn: today(),
					},
		savingsType: values.savingsType ?? "conventional",
	};
}

/**
 * Saves this tab's unsaved details, as they are now with the person's edits, as their details on
 * this device, then drops them. Not a married link that doesn't say whether the spouse works: the
 * tax category is chosen on Salary first (Atif, 2026-12-10), so nothing happens.
 *
 * Each part the link carried replaces its own record (#193): the details the Salary record, and
 * commitments the whole saved list, which Save adds when none are saved and Replace swaps. The
 * guarantor's answer isn't a commitment, and stays. A part the link didn't carry leaves its record
 * alone. Tax relief's answers about the link's lines go with them (#332).
 */
export function saveUnsaved() {
	const unsaved = readUnsaved();
	if (unsaved?.values.status === "married") return;
	if (unsaved && carriesDetails(unsaved)) saveFromLink(recordFrom(unsaved));
	if (unsaved?.commitments) {
		// The link's lines are numbered from 1 in the tab; saved, they take ids never given on this
		// device, so an answer kept about a replaced line (Tax relief's "Counts as") never passes
		// to one of them (QA330-1).
		const last = lastIdKept();
		const lines = unsaved.commitments.map((line, i) => ({
			...line,
			id: last + i + 1,
		}));
		const kept = saveCommitments(lines, loadCommitments().guarantor);
		// Tax relief's answers about them, under the ids they're saved with (#332). Once the list is
		// kept, what was said about the lines it replaced goes with them (CR332-3); not when the
		// browser refused it, and the saved list is still the one before.
		saveLineParts(
			unsaved.tax ?? NO_LINE_PARTS,
			unsaved.commitments.map((line, i) => [line, lines[i]] as const),
			kept ? lines : undefined,
		);
	}
	dropUnsaved();
}

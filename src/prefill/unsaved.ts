// Unsaved details (spec #181, decided on "How do unsaved details move through the app?", #135):
// what a prefilled link brought into this tab, held until the person saves or discards them. Kept
// in this tab's sessionStorage as the link's own text, so reading them back goes through the same
// strict reader as the link did; in memory when sessionStorage is blocked, until the page reloads.
// Never sent anywhere, and never written to the saved record without being asked (ADR-0002).

import { DEFAULT_OPTIONS } from "#/breakdown";
import {
	type Loaded,
	type Saved,
	save,
	savingsBandAt,
	today,
} from "#/salary/storage";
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
}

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
	const { link, unusable, askedYear, divorced } = stored as Record<
		string,
		unknown
	>;
	if (typeof link !== "string") return null;
	// Edits can empty every value (a cleared salary and age): still this tab's unsaved details.
	const read =
		link === ""
			? { kind: "values" as const, values: NO_VALUES }
			: readLink(link);
	if (read.kind !== "values") return null;
	return {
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
	if (sameAsSaved(link.values, loaded)) {
		dropUnsaved();
		// Nothing to choose, but anything the link couldn't use is still said (RE183-1).
		const { unusable, askedYear } = link.notes;
		return unusable || askedYear !== null
			? { kind: "empty", notes: link.notes }
			: { kind: "same" };
	}
	keepUnsaved({ values: link.values, notes: link.notes });
	return { kind: "unsaved" };
}

/**
 * The record Save writes from unsaved details (#184): the whole record for Salary and Your map, so
 * Replace clears what the link didn't carry (story 17). What the link left out is written as Salary
 * starts: no salary or age, single, no children, the default Options, no EPF savings,
 * conventional. EPF savings are dated today, in the band for the link's age; without an age there's
 * no band to say what they were, so they aren't saved (QA184-2). The year is never saved.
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
 */
export function saveUnsaved() {
	const unsaved = readUnsaved();
	if (unsaved?.values.status === "married") return;
	if (unsaved) save(recordFrom(unsaved));
	dropUnsaved();
}

// Unsaved details (spec #181, decided on "How do unsaved details move through the app?", #135):
// what a prefilled link brought into this tab, held until the person saves or discards them. Kept
// in this tab's sessionStorage as the link's own text, so reading them back goes through the same
// strict reader as the link did; in memory when sessionStorage is blocked, until the page reloads.
// Never sent anywhere, and never written to the saved record without being asked (ADR-0002).

import type { Loaded } from "#/salary/storage";
import { type LinkNotes, type LinkValues, readLink, writeLink } from "./link";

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
	const { link, unusable, askedYear } = stored as Record<string, unknown>;
	if (typeof link !== "string") return null;
	const read = readLink(link);
	if (read.kind !== "values") return null;
	return {
		values: read.values,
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

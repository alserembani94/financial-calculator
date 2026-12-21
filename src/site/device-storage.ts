// One record a page keeps on this device, as text under one key (ADR-0002): reading it, writing it,
// and this tab's copy when the browser refuses to keep it (#501). What a record holds, and how it's
// checked, is each page's own (Salary, Commitments, What you own, Tax relief).
//
// This tab's copy (RE307-1): when a write is refused (storage blocked or full), the page shows its
// own copy only while the record in storage is exactly as it was then (`under`). Once that changes
// in any way (another tab saved it, or Clear saved details removed it) what's kept wins, so a
// cleared record never comes back from a tab that couldn't save. With storage blocked outright
// nothing can change under the copy, so it holds until the page is closed.

/** A record, as storage gives it back: an object that isn't an array. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === "object" && !Array.isArray(value);

export function deviceStorage<T>(key: string) {
	/** This tab's copy, and what storage held when it was refused. Null while storage works. */
	let held: { record: T; under: string | null | undefined } | null = null;

	/** The record as text: null for nothing kept, undefined when storage can't be read. */
	function text(): string | null | undefined {
		try {
			return localStorage.getItem(key);
		} catch {
			return undefined;
		}
	}

	/** What's kept, parsed: null for nothing kept, undefined for something that isn't JSON. */
	function parsed(): unknown {
		try {
			return JSON.parse(localStorage.getItem(key) ?? "null");
		} catch {
			return undefined;
		}
	}

	/** Whether this browser lets the page keep anything (private browsing or storage off says no). */
	function works(): boolean {
		try {
			const probe = `${key}-probe`;
			localStorage.setItem(probe, "1");
			localStorage.removeItem(probe);
			return true;
		} catch {
			return false;
		}
	}

	/** This tab's copy while it stands; null when what's kept is what counts. */
	function copy(): T | null {
		if (held && text() !== held.under) held = null;
		return held?.record ?? null;
	}

	/** Holds this tab's copy, over what storage holds now. */
	function hold(record: T) {
		held = { record, under: text() };
	}

	/** Writes the record. When the browser refuses, holds `mine` as this tab's copy; returns false. */
	function write(record: unknown, mine: T): boolean {
		try {
			localStorage.setItem(key, JSON.stringify(record));
			held = null;
			return true;
		} catch {
			hold(mine);
			return false;
		}
	}

	/** Removes the record, and this tab's copy ("Clear saved details"). */
	function remove() {
		held = null;
		try {
			localStorage.removeItem(key);
		} catch {
			// Nothing was kept.
		}
	}

	return { text, parsed, works, copy, hold, write, remove };
}

import type { DetailsInput } from "#/breakdown";
import { readUnsaved, type Unsaved } from "#/prefill/unsaved";
import { type Loaded, load } from "./storage";

/** What a page shows: this tab's unsaved details from a prefilled link first, then what's saved. */
export interface Shown {
	/** What's saved on this device (or, with storage blocked, this tab's copy). */
	saved: Loaded;
	/** Unsaved details a prefilled link brought into this tab (#181), shown in place of `saved`. */
	unsaved: Unsaved | null;
}

/**
 * The Details and Options a page shows. Salary, Your map and the header's "Add details" / "Edit
 * details" read them here, never through `load`, so every page agrees on what's shown.
 *
 * Storage's own save functions read what's saved when they write, whatever is shown.
 */
export function shownDetails(): Shown {
	return { saved: load(), unsaved: readUnsaved() };
}

/**
 * The Details shown, as typed values for `isComplete`: the unsaved ones if any, else what's saved.
 * A link's "married" without saying whether the spouse works isn't a status yet: the page asks.
 */
export function shownInput({ saved, unsaved }: Shown): DetailsInput | null {
	if (unsaved) {
		const { salary, age, status, children } = unsaved.values;
		return {
			salary,
			age,
			status: status === null || status === "married" ? "" : status,
			children: children ?? 0,
		};
	}
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, age, status, children } = saved.saved;
	return { salary, age, status, children };
}

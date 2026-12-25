import type { DetailsInput, MaritalStatus } from "#/breakdown";
import { carriesDetails, readUnsaved, type Unsaved } from "#/prefill/held";
import type { LinkValues } from "#/prefill/link";
import { type Loaded, load } from "./storage";

/** What a page shows: this tab's unsaved details from a prefilled link first, then what's saved. */
export interface Shown {
	/** What's saved on this device (or, with storage blocked, this tab's copy). */
	saved: Loaded;
	/**
	 * Unsaved details a prefilled link brought into this tab (#181), shown in place of `saved`. Null
	 * for a link of commitments only (#229): the saved Details show (`shownLink` has its lines).
	 */
	unsaved: Unsaved | null;
}

/**
 * The Details and Options a page shows. Salary, Your map and the header's "Add details" / "Edit
 * details" read them here, never through `load`, so every page agrees on what's shown.
 *
 * Storage's own save functions read what's saved when they write, whatever is shown.
 */
export function shownDetails(): Shown {
	const unsaved = readUnsaved();
	return {
		saved: load(),
		unsaved: unsaved && carriesDetails(unsaved) ? unsaved : null,
	};
}

/**
 * Marital status as a page shows unsaved details: a link that leaves it out starts as a new Salary
 * does, single; "married" without saying whether the spouse works isn't a status yet (""), and
 * Salary asks (CR185-1).
 */
export const shownStatus = (
	status: LinkValues["status"],
): MaritalStatus | "" => (status === "married" ? "" : (status ?? "single"));

/** The Details shown, as typed values for `isComplete`: the unsaved ones if any, else what's saved. */
export function shownInput({ saved, unsaved }: Shown): DetailsInput | null {
	if (unsaved) {
		const { salary, age, status, children } = unsaved.values;
		return {
			salary,
			otherPay: unsaved.otherPay ?? [],
			age,
			status: shownStatus(status),
			children: children ?? 0,
		};
	}
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, otherPay, age, status, children } = saved.saved;
	return { salary, otherPay, age, status, children };
}

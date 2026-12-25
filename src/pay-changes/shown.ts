// The changes Pay changes shows (#585): what's saved, or while a prefilled link's unsaved details
// show, this tab's copy of them, which is saved only when the link's details are (spec #575).

import type { Sen, Year } from "#/breakdown";
import { carriesDetails, keepUnsaved, readUnsaved } from "#/prefill/held";
import {
	clearPayChanges,
	type Entry,
	idsNamed,
	type LoadedChanges,
	loadPayChanges,
	savePayChanges,
} from "./storage";

export interface ShownChanges extends LoadedChanges {
	/** A prefilled link's unsaved details show, so what's added here waits for them. */
	link: boolean;
}

/** This tab's unsaved details from a link, when it carried any. */
function linkDetails() {
	const unsaved = readUnsaved();
	return unsaved && carriesDetails(unsaved) ? unsaved : null;
}

export function shownPayChanges(): ShownChanges {
	const saved = loadPayChanges();
	const link = linkDetails();
	if (!link) return { ...saved, link: false };
	const held = link.payChanges;
	return {
		...saved,
		...(held && { entries: held.entries, year: held.year, pay: held.pay }),
		link: true,
	};
}

/** Keeps the changes: on this device, or with a link's unsaved details while those show. */
export function keepPayChanges(
	entries: readonly Entry[],
	about: { year: Year; pay: Sen },
) {
	const link = linkDetails();
	if (!link) {
		savePayChanges(entries, about);
		return;
	}
	const from =
		link.payChanges?.from ?? loadPayChanges().entries.map(({ id }) => id);
	keepUnsaved({ ...link, payChanges: { entries, ...about, from } });
}

/** "Reset your changes". While a link's details show, the saved ones stay until those are saved. */
export function resetPayChanges(about: { year: Year; pay: Sen }) {
	if (linkDetails()) keepPayChanges([], about);
	else clearPayChanges();
}

/** Salary's allowances the changes name, by id: a new one there can't be given one of these. */
export const salaryIdsNamed = (): ReadonlySet<number> =>
	new Set(
		[...loadPayChanges().entries, ...shownPayChanges().entries].flatMap(
			(entry) => idsNamed([entry]),
		),
	);

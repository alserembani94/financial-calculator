// What goes with a removed line, and what stays (#437): read as its inline "Remove {line}?" opens,
// so the question can say so. Only light readers: the Tax relief record, the prefilled link held
// in the tab, the kept Commitments list's links and What you own's list, never their screens.

import { readUnsaved } from "#/prefill/held";
import {
	keyMatches,
	type LineParts,
	linePartsOf,
	loadTax,
	NO_LINE_PARTS,
} from "#/tax/storage";
import { loadWhatYouOwn } from "#/what-you-own/storage";
import type { Line } from "./index";
import { keptAssetId } from "./storage";

/** What removing a line takes with it, and the What you own item it leaves behind, unlinked. */
export interface RemoveNotes {
	/** Tax relief has an answer or a figure about it, which goes when the line goes (#330). */
	tax: boolean;
	/** The item on What you own linked to it (#314), which stays with its link taken off. */
	own: { kind: "property" | "vehicle"; name: string } | null;
}

/** Whether these parts say anything about the line: its "Counts as" answer, or a year's figure. */
export function partsName(parts: LineParts, line: Line): boolean {
	const names = (key: Parameters<typeof keyMatches>[0]) =>
		keyMatches(key, line);
	if (parts.lines?.some(names)) return true;
	return Object.values(parts.years).some(
		(year) =>
			year?.overrides?.some(names) || year?.statementInterest?.some(names),
	);
}

/**
 * What removing `line` takes and leaves. While a prefilled link's lines show, its Tax relief
 * answers are the link's, held in the tab, and its lines link to nothing on What you own; the same
 * rule as `useShownCommitments`'s `fromLink`.
 */
export function removeNotes(line: Line): RemoveNotes {
	const unsaved = readUnsaved();
	const fromLink = unsaved?.commitments != null;
	const parts = fromLink
		? (unsaved?.tax ?? NO_LINE_PARTS)
		: linePartsOf(loadTax().record);
	// The link as kept, as a save reads it: the page's copy may be out of date (CR437-3).
	const assetId = fromLink ? undefined : keptAssetId(line.id);
	const item =
		assetId !== undefined
			? loadWhatYouOwn().items.find(({ id }) => id === assetId)
			: undefined;
	return {
		tax: partsName(parts, line),
		own:
			item && (item.kind === "property" || item.kind === "vehicle")
				? { kind: item.kind, name: item.name }
				: null,
	};
}

/**
 * Under a line's "Remove {line}?", read as it opens (#437): its Tax relief answer goes with it, and
 * the item on What you own it's linked to stays, unlinked. Only the parts that apply.
 */
export function removeLines(
	words: {
		tax: string;
		own: (kind: "property" | "vehicle", name: string) => string;
	},
	line: Line,
): string[] {
	const { tax, own } = removeNotes(line);
	return [
		...(tax ? [words.tax] : []),
		...(own ? [words.own(own.kind, own.name)] : []),
	];
}

// Saving What you own's part of a prefilled link (#320; decided on #283, 6): the person chose Save
// or Replace on the band. Kept apart from ./from-link.ts, which is pure.

import { unlinkAsset } from "#/commitments/storage";
import { dropLeftOut } from "#/simulator/storage";
import { saveEpf } from "./epf-store";
import type { OwnFromLink } from "./from-link";
import { isEpfItem, isShareKind } from "./index";
import { lastIdKept, loadWhatYouOwn, saveWhatYouOwn } from "./storage";

/**
 * Saves a link's What you own part. Its items replace the whole list but EPF, which is always
 * listed (Save when nothing's saved, Replace when something is), under ids never given on this
 * device; a loan linked to a property or vehicle replaced keeps its details and loses the link; and
 * the Simulator's include boxes left off go back on, so none of them is about one of the new
 * entries (#318), but EPF's when the link leaves EPF as it's saved. Its EPF item takes the saved one's place, and its figure is written through to
 * Salary's record as any EPF save is (#311). A part the link didn't carry stays as it's saved.
 */
export function saveOwnFromLink(own: OwnFromLink): void {
	if (own.items !== null) {
		const now = loadWhatYouOwn();
		const last = lastIdKept();
		const items = own.items
			.filter((item) => !isEpfItem(item))
			.map((item, i) => ({ ...item, id: last + i + 1 }));
		const kept = saveWhatYouOwn([...now.items.filter(isEpfItem), ...items]);
		if (kept) {
			for (const item of now.items)
				if (isShareKind(item.kind)) unlinkAsset(item.id);
			// EPF's box stays as it is unless the link gives EPF too (CR320-9).
			dropLeftOut(own.epf ? [] : ["epf"]);
		}
	}
	if (own.epf) {
		const { id: _id, salaryCopy: _copy, ...entry } = own.epf;
		saveEpf(entry);
	}
}

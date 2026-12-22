// The commitments a page shows (#229): a prefilled link's while they show, unsaved, else what's
// saved. One rule for Commitments, Salary's card, Your map and Tax relief (#332), so they all show
// the same lines.

import { useState } from "react";
import { readUnsaved } from "#/prefill/unsaved";
import { loadCommitments } from "./storage";

export function useShownCommitments() {
	/** Everything the link brought: details, commitments or both. Null once saved or discarded. */
	const [link, setLink] = useState(readUnsaved);
	/** What's saved: the list a link's commitments would replace, and the guarantor's answer. */
	const [saved, setSaved] = useState(loadCommitments);
	const [lines, setLines] = useState(() => link?.commitments ?? saved.lines);
	/** The lines shown are a link's, unsaved. */
	const fromLink = link?.commitments != null;
	return {
		link,
		saved,
		/** The lines shown: the link's while they show, else the saved list. */
		lines,
		setLines,
		fromLink,
		/** Saved commitments exist: saving a link's commitments would replace them. */
		replacingCommitments: saved.lines.length > 0,
		/** After an edit to the link's other parts (What you own's, #320): read again. */
		refreshLink: () => setLink(readUnsaved()),
		/**
		 * After a save here, or a change in another tab (#351): what's saved now, read again. A link's
		 * lines keep showing while they do. Returns it.
		 */
		refresh: () => {
			const now = loadCommitments();
			setSaved(now);
			if (!fromLink) setLines(now.lines);
			return now;
		},
		/** After Save or Discard: the link is gone, and what's saved now shows. Returns it. */
		reload: () => {
			const now = loadCommitments();
			setSaved(now);
			setLines(now.lines);
			setLink(null);
			return now;
		},
	};
}

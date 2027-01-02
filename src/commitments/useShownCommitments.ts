// The commitments a page shows (#229): a prefilled link's while they show, unsaved, else what's
// saved. One rule for Commitments, Salary's card, Your map and Tax relief (#332), so they all show
// the same lines.

import { useState } from "react";
import {
	carriesDetails,
	editUnsavedCommitments,
	editUnsavedSalaryPaid,
	readUnsaved,
} from "#/prefill/unsaved";
import { type Line, type SalaryPaid, whoPays } from "./index";
import { loadCommitments, saveCommitments, saveSalaryPaid } from "./storage";

export function useShownCommitments() {
	/** Everything the link brought: details, commitments or both. Null once saved or discarded. */
	const [link, setLink] = useState(readUnsaved);
	/** What's saved: the list a link's commitments would replace, and the guarantor's answer. */
	const [saved, setSaved] = useState(loadCommitments);
	const [lines, setLines] = useState(() => link?.commitments ?? saved.lines);
	/** The lines shown are a link's, unsaved. */
	const fromLink = link?.commitments != null;
	/** Salary's zakat is a link's, unsaved. */
	const linkSalary = link !== null && carriesDetails(link);
	const salaryPaid = (linkSalary ? link.salaryPaid : saved.salaryPaid) ?? null;
	/**
	 * What was last said about Salary's zakat while the person pays it, and its due month. Each answer
	 * is kept as it's given, so one changed and changed back, as an arrow key does, would lose them
	 * (#657).
	 */
	const [before, setBefore] = useState<{ self: SalaryPaid; due?: string }>({
		self: "self",
	});
	/** The answer to keep: as given, with what it had before when it's the same answer again. */
	const again = (paid: SalaryPaid): SalaryPaid => {
		const now = salaryPaid;
		if (whoPays(now) === "self" && now !== null)
			setBefore({
				self: now,
				due: typeof now === "object" ? now.nextDue : before.due,
			});
		if (paid === "self" && now === "payroll") return before.self;
		return typeof paid === "object" && typeof now !== "object" && before.due
			? { ...paid, nextDue: before.due }
			: paid;
	};
	/**
	 * What's saved now, read again after a save here, or a change in another tab (#351). A link's
	 * lines keep showing while they do. Returns it.
	 */
	const refresh = () => {
		const now = loadCommitments();
		setSaved(now);
		if (!fromLink) setLines(now.lines);
		return now;
	};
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
		refresh,
		/** How Salary's zakat is paid (#653): a link's own answer while its details show. */
		salaryPaid,
		/**
		 * Keeps how a zakat is paid, Salary's for a null line (#653): with the link while the zakat is
		 * the link's, else saved, from what's kept now. False when the browser refused to keep it.
		 */
		payZakat: (zakat: Line | null, paid: SalaryPaid): boolean => {
			const answered = (from: readonly Line[]) =>
				from.map((line) =>
					line.id === zakat?.id
						? { ...line, zakatPaid: whoPays(paid) ?? undefined }
						: line,
				);
			if (zakat === null && linkSalary) {
				editUnsavedSalaryPaid(again(paid));
				setLink(readUnsaved());
			} else if (zakat !== null && fromLink) {
				const next = answered(lines);
				setLines(next);
				editUnsavedCommitments(next);
			} else {
				const kept =
					zakat === null
						? saveSalaryPaid(again(paid))
						: saveCommitments(answered(loadCommitments().lines));
				refresh();
				return kept;
			}
			return true;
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

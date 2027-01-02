// The refund or the tax left to pay for a year where pay changes (#584): this page's 12 months, with
// the reliefs and the Form TP1 answer Tax relief has for the year. Read only here. Tax relief's own
// rules count them (`taxWith`), so in a year without changes the two pages agree.

import type { Details, Options, Sen, Year } from "#/breakdown";
import { socso } from "#/breakdown/rules";
import { loadCommitments } from "#/commitments/storage";
import { readUnsaved } from "#/prefill/unsaved";
import { taxWith } from "#/tax/calculate";
import { openRecord, type YearFigures, type YearInput } from "#/tax/figures";
import { NO_LINE_PARTS, withLineParts } from "#/tax/storage";
import { shownItems } from "#/what-you-own/from-link";
import { loadWhatYouOwn } from "#/what-you-own/storage";
import type { PayChanges } from "./changes";
import { totals, workOutYear } from "./year";

export type ReliefsRead = Pick<
	YearInput,
	"record" | "lineRecord" | "lines" | "ownItems" | "ownChild"
>;

/** What Tax relief counts from, as that page shows it: a link's unsaved parts first (#332). */
export function readReliefs(): ReliefsRead {
	const link = readUnsaved();
	const saved = loadCommitments();
	const { record } = openRecord(saved);
	return {
		record,
		lines: link?.commitments ?? saved.lines,
		lineRecord: link?.commitments
			? withLineParts(record, link.tax ?? NO_LINE_PARTS)
			: record,
		ownItems: shownItems(loadWhatYouOwn().items, link?.own),
		ownChild: (link?.own ? link.ownChild : undefined) ?? record.sspnOwnChild,
	};
}

export interface Settled {
	/** The PCB of the 12 months, with the reliefs on Form TP1 when it's answered yes. */
	pcb: Sen;
	/** The year's tax after reliefs and donations. Zakat isn't on this page. */
	tax: Sen;
	/** What comes back; below 0, what's left to pay. */
	back: Sen;
	/** `pcb` isn't the payslips' on this page: it counts more reliefs than they do. */
	reliefsInPcb: "tp1" | "withoutTp1" | null;
}

export function settle(
	details: Details,
	changes: PayChanges,
	options: { year: Year } & Pick<Options, "skbbk">,
	{ counting, answers }: Pick<YearFigures, "counting" | "answers">,
): Settled {
	const { year } = options;
	const { months } = workOutYear(details, changes, options);
	const sum = totals(months);
	// LINDUNG 24 Jam apart, as Tax relief has it: no relief before 2027, then its own limit (#294).
	const socsoAlone = months.reduce(
		(t, m) => t + socso(m.socsoEisPay, details.age, year, true).employee,
		0,
	);
	const tp1 = answers.tp1 === "yes";
	const { beforeZakat, pcbRelief } = taxWith(
		{
			year,
			status: details.status,
			children: details.children,
			taxed: sum.taxed,
			epf: sum.epf,
			socsoEis: socsoAlone + sum.eis,
			lindung: sum.socso - socsoAlone,
		},
		counting,
		tp1,
	);
	const pcb = pcbRelief
		? totals(workOutYear(details, changes, { ...options, pcbRelief }).months)
				.pcb
		: sum.pcb;
	return {
		pcb,
		tax: beforeZakat,
		back: pcb - beforeZakat,
		reliefsInPcb: pcbRelief === 0 ? null : tp1 ? "tp1" : "withoutTp1",
	};
}

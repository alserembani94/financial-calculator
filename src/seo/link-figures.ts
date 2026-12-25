// The figures for /llms.txt's worked example (#207). Apart from rules-file.ts, which reads law only:
// the link reader brings in the pages' own data, such as EPF's dividend record.

import { breakdown, DEFAULT_OPTIONS } from "../breakdown";
import type { Year } from "../breakdown/years";
import { formatRinggit } from "../design-system/lib/money";
import { readLink } from "../prefill/link";

/** What Salary shows for a link: each figure as the page writes it. */
export interface LinkFigures {
	year: Year;
	epf: string;
	socso: string;
	eis: string;
	pcb: string;
	totalDeductions: string;
	takeHome: string;
}

/**
 * The figures Salary shows for a prefilled link's text (llms.txt's worked example, #207): read with
 * the page's own link reader and worked out with the breakdown, so the example can never disagree
 * with the page. Throws for a link that doesn't carry complete details.
 */
export function linkFigures(hash: string): LinkFigures {
	const link = readLink(hash);
	if (
		link.kind !== "values" ||
		link.notes.unusable ||
		link.notes.askedYear !== null
	)
		throw new Error(`linkFigures: not a whole link: ${hash}`);
	const { salary, age, status, children, year, skbbk, zakat, wifeDeduction } =
		link.values;
	if (
		salary === null ||
		age === null ||
		status === null ||
		status === "married"
	)
		throw new Error(`linkFigures: details missing in ${hash}`);
	const options = {
		year: year ?? DEFAULT_OPTIONS.year,
		skbbk: skbbk ?? DEFAULT_OPTIONS.skbbk,
		zakat: zakat ?? DEFAULT_OPTIONS.zakat,
		wifeDeduction: wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
	};
	const b = breakdown(
		{ salary, otherPay: [], age, status, children: children ?? 0 },
		options,
	);
	return {
		year: options.year,
		epf: formatRinggit(b.epf.employee),
		socso: formatRinggit(b.socso.employee),
		eis: formatRinggit(b.eis.employee),
		pcb: formatRinggit(b.pcb.amount),
		totalDeductions: formatRinggit(b.totalDeductions),
		takeHome: formatRinggit(b.takeHome),
	};
}

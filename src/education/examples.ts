// Which rows and bands of a contribution table the education pages show as examples, and where
// the employer's EPF rate steps down. Read from the rules, the same in every language, so they
// sit apart from the words (wording.ts) (#108).

import type { Sen } from "#/design-system";
import type { RulesFile } from "#/seo/rules-file";

type EpfRow = RulesFile["years"][string]["epf"]["partA"][number];
type Band = { above: Sen; upTo: Sen | null };

/** The bands to show from a contribution table: each that ends on a whole RM1,000, and the last. */
export function exampleBands<T extends Band>(bands: readonly T[]): T[] {
	return bands.filter(
		(band, i) =>
			i === bands.length - 1 ||
			(band.upTo !== null && band.upTo % 100_000 === 0),
	);
}

/** A Third Schedule row's share of the wage at the top of its band, in whole percent. */
export const rowPercent = (amount: Sen, row: EpfRow) =>
	Math.round((amount * 100) / row.to);

/**
 * Where the employer's EPF rate steps down, read from the Third Schedule's own rows: from the
 * last row back, the last row whose employer share is a different whole percent of its wage.
 * None if the rate is the same all the way down.
 */
export function employerStep(rows: readonly EpfRow[]) {
	const last = rows[rows.length - 1];
	const top = rowPercent(last.employer, last);
	for (let i = rows.length - 2; i >= 0; i--) {
		const below = rowPercent(rows[i].employer, rows[i]);
		if (below !== top) return { upTo: rows[i].to, below, above: top };
	}
	return undefined;
}

/** The Third Schedule row a wage falls in. */
export function epfRowFor(rows: readonly EpfRow[], wage: Sen): EpfRow {
	const row = rows.find((r) => r.from <= wage && wage <= r.to);
	if (!row) throw new Error(`No EPF row for ${wage} sen`);
	return row;
}

/**
 * The Third Schedule rows to show: the row the minimum wage falls in, each row that ends on a
 * whole RM1,000 up to the employer's step, the first row after it, then each that ends on a whole
 * RM5,000.
 */
export function exampleRows(rows: readonly EpfRow[], floor: Sen): EpfRow[] {
	const step = employerStep(rows)?.upTo ?? 0;
	return rows.filter(
		(row, i) =>
			(row.from <= floor && floor <= row.to) ||
			(row.to > floor && row.to <= step && row.to % 100_000 === 0) ||
			rows[i - 1]?.to === step ||
			(row.to > step && row.to % 500_000 === 0),
	);
}

// Commitments elsewhere on the site (#228, spec #205 "Salary and Your map", copy §12): Salary's
// card and Your map's DSR and NDI. Both read the saved lines through Commitments' own storage, this
// month as the page arrives, and the take-home Commitments uses, and count them with the one call
// Commitments makes (`commitmentsAgainst`), so every figure and signal is the one Commitments shows.
// Neither shows "Left after commitments": the full comparison stays on Commitments.

import { useState } from "react";
import { Card, formatRinggit, Link } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { DsrCard, NdiCard } from "./MeasureCards";
import { loadCommitments, thisMonth } from "./storage";
import { commitmentsAgainst, type TakeHome } from "./take-home";
import { COMMITMENTS_WORDS } from "./words";

/** The saved lines and this month, read once as the page arrives, as Commitments reads them. */
function useSavedLines() {
	const [{ lines }] = useState(loadCommitments);
	const [month] = useState(() => thisMonth());
	return { lines, month };
}

/** An amount in a sentence, with its key and its value in whole sen, as Commitments' are (#233). */
function Amount({ figure, sen }: { figure: string; sen: number }) {
	return (
		<span data-figure={figure} data-sen={sen}>
			{formatRinggit(sen)}
		</span>
	);
}

/**
 * Salary's card (story 66, 67): with saved commitments, what goes a month to loans and credit and to
 * other monthly payments, and what's left, with "See your commitments"; with none, what Commitments
 * adds and the way there. A saved line that has ended still makes it the first: it's listed on
 * Commitments, though not counted. Salary's zakat alone isn't a commitment the person added.
 *
 * `takeHome` is the saved salary's, as on Commitments (story 53). Without one (not saved yet), the
 * sentence stops before what's left; above take-home, Commitments' own line says by how much.
 */
export function CommitmentsOnSalary({
	takeHome,
}: {
	takeHome: TakeHome | null;
}) {
	const { HERO, ON_SALARY } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const { lines, month } = useSavedLines();
	const result = commitmentsAgainst(lines, takeHome, month);
	const { leftAfter } = result;
	const loans = (
		<Amount key="loans" figure="loans-total" sen={result.totals.loans} />
	);
	const payments = (
		<Amount
			key="payments"
			figure="payments-total"
			sen={result.totals.payments}
		/>
	);
	const any = lines.length > 0;
	return (
		<Card>
			<h2 className="text-title-sm">{ON_SALARY.title}</h2>
			{!any ? (
				<p className="text-body">{ON_SALARY.none}</p>
			) : leftAfter && leftAfter.over === 0 ? (
				<p className="text-body">
					{ON_SALARY.figures(
						loans,
						payments,
						<Amount
							key="left"
							figure="left-after"
							sen={leftAfter.amounts.left}
						/>,
					)}
				</p>
			) : (
				<>
					<p className="text-body">{ON_SALARY.totals(loans, payments)}</p>
					{leftAfter ? (
						<p
							className="text-body"
							data-figure="over"
							data-sen={leftAfter.over}
						>
							{HERO.over(leftAfter.over)}
						</p>
					) : null}
				</>
			)}
			<div>
				<Link href={href("/commitments")} className="min-h-11 items-center">
					{any ? ON_SALARY.link : ON_SALARY.add}
				</Link>
			</div>
		</Card>
	);
}

/**
 * Your map's DSR and NDI (story 68, 69): Commitments' own cards from the same `Measures`, with the
 * way to Commitments under them. With no loans and credit counted there's no DSR or NDI, so neither
 * card shows: a line says how to see them. Nothing without a take-home above zero.
 */
export function CommitmentsOnMap({ takeHome }: { takeHome: TakeHome }) {
	const { ON_MAP, ON_SALARY } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const { lines, month } = useSavedLines();
	const { measures } = commitmentsAgainst(lines, takeHome, month);
	if (measures === null) return null;
	if (measures.dsr === null)
		return (
			<Card>
				<p className="text-body">{ON_MAP.none}</p>
				<div>
					<Link href={href("/commitments")} className="min-h-11 items-center">
						{ON_SALARY.add}
					</Link>
				</div>
			</Card>
		);
	return (
		<>
			<DsrCard measures={measures} />
			<NdiCard measures={measures} />
			<div>
				<Link href={href("/commitments")} className="min-h-11 items-center">
					{ON_MAP.link}
				</Link>
			</div>
		</>
	);
}

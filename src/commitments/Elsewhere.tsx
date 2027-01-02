// Commitments elsewhere on the site (#228, spec #205 "Salary and Your map", copy §12): Salary's
// card. It takes the lines the page shows (the saved ones, or a prefilled link's while they show,
// #229) and the take-home of the Details the page shows, read this month as the page arrives, and
// counts them with the one call Commitments makes (`commitmentsAgainst`), so every figure is the
// one Commitments shows. Your map's DSR and NDI cards became its Left after commitments tile (#419,
// src/map/overview), which counts with the same call.

import { useState } from "react";
import { Card, formatRinggit, Link } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import type { Line, SalaryPaid } from "./index";
import { thisMonth } from "./storage";
import { commitmentsAgainst, type TakeHome } from "./take-home";
import { COMMITMENTS_WORDS } from "./words";

/** This month, read once as the page arrives, as Commitments reads it. */
function useMonth() {
	const [month] = useState(() => thisMonth());
	return month;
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
 * `takeHome` is this year's, as on Commitments (story 53), whatever year Salary shows, so with
 * commitments Commitments' rules line says so (copy §2, PM228-1): the saved salary's, or a link's
 * unsaved details' while they show (#229). Above take-home, the sentence stops before what's left and
 * Commitments' own line says by how much.
 */
export function CommitmentsOnSalary({
	takeHome,
	lines,
	salaryPaid,
}: {
	takeHome: TakeHome;
	/** The lines the page shows: the saved ones, or a link's while they show (#229). */
	lines: readonly Line[];
	/** How Salary's zakat is paid (#653): through the employer, PCB covers it. */
	salaryPaid: SalaryPaid | null;
}) {
	const { HERO, ON_SALARY } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const month = useMonth();
	const result = commitmentsAgainst(lines, takeHome, month, salaryPaid);
	const { over, amounts } = result.leftAfter;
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
		// A figure wider than the card (millions, at 200% text on a phone) breaks inside itself, as on
		// Commitments, rather than run past the card (QA228-1).
		<Card className="wrap-anywhere">
			{/* Under Salary's "On your other pages" (#522). */}
			<h3 className="text-title-sm">{ON_SALARY.title}</h3>
			{!any ? (
				<p className="text-body">{ON_SALARY.none}</p>
			) : (
				<>
					{over === 0 ? (
						<p className="text-body">
							{ON_SALARY.figures(
								loans,
								payments,
								<Amount key="left" figure="left-after" sen={amounts.left} />,
							)}
						</p>
					) : (
						<>
							<p className="text-body">{ON_SALARY.totals(loans, payments)}</p>
							<p className="text-body" data-figure="over" data-sen={over}>
								{HERO.over(over)}
							</p>
						</>
					)}
					<p className="text-body text-content-secondary">
						{takeHome.fromLink
							? HERO.rulesFromLink(takeHome.year)
							: HERO.rules(takeHome.year)}
					</p>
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

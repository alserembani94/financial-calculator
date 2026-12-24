import { useId } from "react";
import type { Year } from "#/breakdown";
import { Card, Link, Radio, RadioGroup, VisuallyHidden } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { WithAmount } from "./AmountText";
import type { OwnRow } from "./own";
import { YES_NO, type YesNo } from "./storage";
import { TAX_WORDS } from "./words";

const ROW =
	"flex flex-col gap-2 border-t border-line-neutral py-3 first:border-t-0 first:pt-0 last:pb-0";

/**
 * "From What you own" (#439), modelled on From Commitments: SSPN, PRS and voluntary EPF paid in
 * the chosen year on What you own, a row each, with its figure and a link to change it there. Shown
 * only with a figure for the chosen year. SSPN's is paid in less taken out, and asks "For your own
 * child?" first, as a Commitments line asks "Counts as" (Atif, #439): it counts once answered yes.
 */
export function FromWhatYouOwn({
	year,
	rows,
	ownChild,
	onOwnChild,
}: {
	year: Year;
	/** Each scheme with a figure for the year (./own.ts `ownRows`); none hides the block. */
	rows: readonly OwnRow[];
	/** SSPN's answer, kept once for every year; none while unanswered. */
	ownChild: YesNo | undefined;
	onOwnChild: (answer: YesNo) => void;
}) {
	const { FROM_WHAT_YOU_OWN: W } = useWords(TAX_WORDS);
	const href = usePageHref();
	const headingId = useId();
	if (rows.length === 0) return null;
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h3 id={headingId} className="text-title-sm">
					{W.heading}
				</h3>
				<ul className="flex flex-col">
					{rows.map((row) => {
						const name = W.names[row.scheme];
						const nameId = `${headingId}-${row.scheme}`;
						return (
							<li key={row.scheme} data-own={row.scheme} className={ROW}>
								<div className="flex flex-wrap items-baseline justify-between gap-x-3">
									<span
										id={nameId}
										className="min-w-0 font-semibold wrap-break-word hyphens-auto"
									>
										{name}
									</span>
									<span
										className="ms-auto min-w-0 text-end tabular-nums"
										data-figure="own-year"
										data-sen={row.figure}
									>
										<WithAmount
											text={W.yearFigure(row.figure, year)}
											sen={row.figure}
										/>
									</span>
									{row.sspn && row.sspn.takenOut > 0 ? (
										<span className="basis-full text-small text-content-secondary">
											{W.sspnNet(row.sspn.paidIn, row.sspn.takenOut)}
										</span>
									) : null}
								</div>
								{row.scheme === "sspn" ? (
									<>
										<RadioGroup
											name="sspn-own-child"
											label={W.ownChild}
											// The scheme it's asked for, for screen readers (QA439-2).
											aria-describedby={nameId}
											variant="segmented"
											value={ownChild ?? null}
											onChange={(value) => {
												const picked = YES_NO.find((each) => each === value);
												if (picked) onOwnChild(picked);
											}}
										>
											{YES_NO.map((each) => (
												<Radio key={each} value={each}>
													{W[each]}
												</Radio>
											))}
										</RadioGroup>
										{ownChild === undefined ? (
											<p
												className="text-small text-content-secondary"
												data-note="own-unanswered"
											>
												{W.unanswered}
											</p>
										) : ownChild === "no" ? (
											<p
												className="text-small text-content-primary"
												data-note="own-not-own-child"
											>
												{W.notOwnChild}
											</p>
										) : row.withdrawnToZero ? (
											<p
												className="text-small text-content-primary"
												data-note="own-withdrawn-to-zero"
											>
												{W.withdrawnToZero}
											</p>
										) : null}
									</>
								) : null}
								<p className="text-small">
									<Link href={href("/what-you-own")}>
										{W.change.start}
										<VisuallyHidden> {name}</VisuallyHidden> {W.change.end}
									</Link>
								</p>
							</li>
						);
					})}
				</ul>
			</Card>
		</section>
	);
}

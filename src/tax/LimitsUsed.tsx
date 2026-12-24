import { type ReactNode, useId } from "react";
import type { Sen, Year } from "#/breakdown";
import { Card, formatRinggit } from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import type { Donations, LimitUsed } from "./calculate";
import { useLineName } from "./commitment-names";
import { useSourceName } from "./entry-names";
import { type Source, sourceKey } from "./lines";
import { reliefFor } from "./reliefs";
import { TAX_WORDS } from "./words";

/**
 * "Limits used" (copy §9, #288.5): each relief what's entered uses, against its limit, as facts:
 * what's used, the limit reached, what's above it and isn't counted, and where it comes from.
 * Never what's left to spend (spec story 70). The bar shows the same share the words say, so it's
 * hidden from screen readers. Each relief lists where it comes from: added here, or an answered
 * Commitments line (#330), both when the same spending is in both places (#291.7). Donations (#329) follow the reliefs: to approved bodies against 10% of
 * the salary for the year (without a salary, what's entered and that the limit needs it), and to
 * the government, with no limit.
 */
export function LimitsUsed({
	year,
	limits,
	donations,
	hasSalary,
}: {
	year: Year;
	limits: readonly LimitUsed[];
	donations: Donations;
	/** Without a saved salary, the EPF relief's split assumes no EPF from a salary, and says so. */
	hasSalary: boolean;
}) {
	const { LIMITS, SHEET } = useWords(TAX_WORDS);
	const lang = useLang();
	const headingId = useId();
	const { approvedEntries, governmentEntries, approvedCap } = donations;
	const empty =
		limits.length === 0 &&
		approvedEntries.length === 0 &&
		governmentEntries.length === 0;
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{LIMITS.title}
				</h2>
				{empty ? (
					<p className="text-body">{LIMITS.empty}</p>
				) : (
					<ul className="flex flex-col">
						{limits.map((limit) => {
							const relief = reliefFor(year, limit.relief);
							return (
								<LimitRow
									key={limit.relief}
									id={limit.relief}
									year={year}
									head={
										<div className="flex flex-wrap items-baseline justify-between gap-x-3">
											<span className="min-w-0 wrap-break-word font-semibold">
												{relief?.overflow
													? LIMITS.epfRow
													: (relief?.name[lang] ?? limit.relief)}
											</span>
											<span
												className="ms-auto min-w-0 text-end tabular-nums wrap-anywhere"
												data-figure="limit-used"
												data-sen={limit.used}
											>
												{/* A yes is a fixed amount, not a limit to fill (#328). */}
												{limit.fixed
													? formatRinggit(limit.used)
													: LIMITS.row(limit.used, limit.cap)}
											</span>
										</div>
									}
									share={
										limit.fixed ? null : Math.min(1, limit.used / limit.cap)
									}
									reached={!limit.fixed && limit.used >= limit.cap}
									// A kind's sub-limit, only once reached (#293.3), before what's above a limit,
									// so that line reads as following it (PM328-2).
									subLimits={limit.subLimits.map((sub) =>
										sub.used >= sub.cap ? (
											<span key={sub.kind} data-sub-limit={sub.kind}>
												{LIMITS.subReached(
													relief?.kinds.find((k) => k.id === sub.kind)?.short[
														lang
													] ?? sub.kind,
													sub.cap,
												)}
											</span>
										) : null,
									)}
									over={limit.over}
									notes={
										<>
											{limit.notApplied ? (
												<span data-note="not-applied">{LIMITS.notApplied}</span>
											) : null}
											{limit.sharedCap !== null ? (
												<span>{LIMITS.shared(limit.sharedCap)}</span>
											) : null}
											{limit.fromSalary > 0 ? (
												<span>
													{(limit.fromSalaryOf === "spouse"
														? LIMITS.spouseFromSalary
														: LIMITS.fromSalary)(limit.fromSalary, limit.cap)}
												</span>
											) : null}
											{relief?.overflow && !hasSalary ? (
												<span data-note="epf-no-salary">
													{SHEET.epfNoSalary}
												</span>
											) : null}
										</>
									}
									entries={limit.fixed ? [] : limit.entries}
									after={
										limit.spilled > 0 ? (
											<span>{LIMITS.spilled(limit.spilled)}</span>
										) : null
									}
								/>
							);
						})}
						{approvedEntries.length > 0 ? (
							<LimitRow
								id="donations-approved"
								year={year}
								head={
									<span
										className="min-w-0 wrap-anywhere"
										data-figure="limit-used"
										data-sen={donations.approvedUsed}
									>
										{approvedCap === null
											? LIMITS.donationsNoSalary(donations.approved)
											: LIMITS.donations(donations.approvedUsed, approvedCap)}
									</span>
								}
								share={
									approvedCap === null
										? null
										: approvedCap === 0
											? 1
											: Math.min(1, donations.approvedUsed / approvedCap)
								}
								reached={
									approvedCap !== null && donations.approved >= approvedCap
								}
								over={
									approvedCap === null
										? 0
										: Math.max(0, donations.approved - approvedCap)
								}
								notes={
									approvedCap === null ? (
										<span data-note="donation-no-salary">
											{SHEET.donationNoSalary}
										</span>
									) : null
								}
								entries={approvedEntries}
							/>
						) : null}
						{governmentEntries.length > 0 ? (
							<LimitRow
								id="donations-government"
								year={year}
								head={
									<span
										className="min-w-0 wrap-anywhere"
										data-figure="limit-used"
										data-sen={donations.government}
									>
										{LIMITS.donationsGov(donations.government)}
									</span>
								}
								share={null}
								reached={false}
								over={0}
								entries={governmentEntries}
							/>
						) : null}
					</ul>
				)}
			</Card>
		</section>
	);
}

/**
 * One row of Limits used, a relief's or a donation kind's (CR329-6): its head line, the bar (none
 * where there's no limit), then "Limit reached", a kind's sub-limit reached, what's above the
 * limit, the row's own notes, each entry added here, and what comes after them.
 */
function LimitRow({
	id,
	year,
	head,
	share,
	reached,
	subLimits,
	over,
	notes,
	entries,
	after,
}: {
	id: string;
	year: Year;
	head: ReactNode;
	/** The share of the limit used, 0 to 1, for the bar; null for no bar. */
	share: number | null;
	reached: boolean;
	/** A kind's sub-limit lines, between "Limit reached" and what's above a limit. */
	subLimits?: ReactNode;
	over: Sen;
	notes?: ReactNode;
	entries: readonly Source[];
	after?: ReactNode;
}) {
	const { LIMITS, FROM_WHAT_YOU_OWN } = useWords(TAX_WORDS);
	const sourceName = useSourceName();
	const lineName = useLineName();
	return (
		<li
			data-limit={id}
			className="flex flex-col gap-1 border-t border-line-neutral py-3 first:border-t-0 first:pt-0 last:pb-0"
		>
			{head}
			{share !== null ? (
				<div
					aria-hidden="true"
					className="h-1.5 w-full rounded-full bg-surface-neutral"
				>
					<div
						className="h-1.5 rounded-full bg-chart-takehome"
						style={{ width: `${share * 100}%` }}
					/>
				</div>
			) : null}
			<div className="flex flex-col gap-0.5 text-small text-content-secondary wrap-anywhere">
				{reached ? (
					<span className="text-content-primary">{LIMITS.reached}</span>
				) : null}
				{subLimits}
				{over > 0 ? (
					<span data-figure="limit-over" data-sen={over}>
						{LIMITS.over(over)}
					</span>
				) : null}
				{notes}
				{entries.map((entry) => (
					<span
						key={sourceKey(entry)}
						data-source={
							entry.line ? "commitments" : entry.own ? "what-you-own" : "here"
						}
					>
						{entry.own
							? LIMITS.whatYouOwn(
									FROM_WHAT_YOU_OWN.names[entry.own],
									entry.amount,
								)
							: entry.line
								? (entry.estimate
										? LIMITS.commitmentsEstimate
										: LIMITS.commitments)(
										lineName(entry.line).name,
										entry.amount,
									)
								: LIMITS.here(sourceName(year, entry), entry.amount)}
					</span>
				))}
				{after}
			</div>
		</li>
	);
}

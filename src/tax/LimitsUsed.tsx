import { useId } from "react";
import type { Year } from "#/breakdown";
import { Card } from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import type { Donations, LimitUsed } from "./calculate";
import { useEntryName } from "./PaidInYear";
import { reliefFor } from "./reliefs";
import { TAX_WORDS } from "./words";

/**
 * "Limits used" (copy §9, #288.5): each relief what's entered uses, against its limit, as facts:
 * what's used, the limit reached, what's above it and isn't counted, and where it comes from.
 * Never what's left to spend (spec story 70). The bar shows the same share the words say, so it's
 * hidden from screen readers. Donations (#329) follow the reliefs: to approved bodies against 10% of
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
	const entryName = useEntryName();
	const headingId = useId();
	const approved = donations.entries.filter(
		(e) => e.donation === "approvedBody",
	);
	const government = donations.entries.filter(
		(e) => e.donation === "government",
	);
	const empty =
		limits.length === 0 && approved.length === 0 && government.length === 0;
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
							const share = Math.min(1, limit.used / limit.cap);
							return (
								<li
									key={limit.relief}
									data-limit={limit.relief}
									className="flex flex-col gap-1 border-t border-line-neutral py-3 first:border-t-0 first:pt-0 last:pb-0"
								>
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
											{LIMITS.row(limit.used, limit.cap)}
										</span>
									</div>
									<div
										aria-hidden="true"
										className="h-1.5 w-full rounded-full bg-surface-neutral"
									>
										<div
											className="h-1.5 rounded-full bg-chart-takehome"
											style={{ width: `${share * 100}%` }}
										/>
									</div>
									<div className="flex flex-col gap-0.5 text-small text-content-secondary wrap-anywhere">
										{limit.used >= limit.cap ? (
											<span className="text-content-primary">
												{LIMITS.reached}
											</span>
										) : null}
										{limit.over > 0 ? (
											<span data-figure="limit-over" data-sen={limit.over}>
												{LIMITS.over(limit.over)}
											</span>
										) : null}
										{limit.sharedCap !== null ? (
											<span>{LIMITS.shared(limit.sharedCap)}</span>
										) : null}
										{limit.fromSalary > 0 ? (
											<span>
												{LIMITS.fromSalary(limit.fromSalary, limit.cap)}
											</span>
										) : null}
										{relief?.overflow && !hasSalary ? (
											<span data-note="epf-no-salary">{SHEET.epfNoSalary}</span>
										) : null}
										{limit.entries.map((entry) => (
											<span key={entry.id}>
												{LIMITS.here(entryName(year, entry), entry.amount)}
											</span>
										))}
										{limit.spilled > 0 ? (
											<span>{LIMITS.spilled(limit.spilled)}</span>
										) : null}
									</div>
								</li>
							);
						})}
						{approved.length > 0 ? (
							<li
								data-limit="donations-approved"
								className="flex flex-col gap-1 border-t border-line-neutral py-3 first:border-t-0 first:pt-0 last:pb-0"
							>
								<span
									className="min-w-0 wrap-anywhere"
									data-figure="limit-used"
									data-sen={donations.approvedUsed}
								>
									{donations.approvedCap === null
										? LIMITS.donationsNoSalary(donations.approved)
										: LIMITS.donations(
												donations.approvedUsed,
												donations.approvedCap,
											)}
								</span>
								{donations.approvedCap !== null ? (
									<div
										aria-hidden="true"
										className="h-1.5 w-full rounded-full bg-surface-neutral"
									>
										<div
											className="h-1.5 rounded-full bg-chart-takehome"
											style={{
												width: `${donations.approvedCap === 0 ? 100 : Math.min(1, donations.approvedUsed / donations.approvedCap) * 100}%`,
											}}
										/>
									</div>
								) : null}
								<div className="flex flex-col gap-0.5 text-small text-content-secondary wrap-anywhere">
									{donations.approvedCap === null ? (
										<span data-note="donation-no-salary">
											{SHEET.donationNoSalary}
										</span>
									) : donations.approved >= donations.approvedCap ? (
										<span className="text-content-primary">
											{LIMITS.reached}
										</span>
									) : null}
									{donations.approvedCap !== null &&
									donations.approved > donations.approvedCap ? (
										<span
											data-figure="limit-over"
											data-sen={donations.approved - donations.approvedCap}
										>
											{LIMITS.over(donations.approved - donations.approvedCap)}
										</span>
									) : null}
									{approved.map((entry) => (
										<span key={entry.id}>
											{LIMITS.here(entryName(year, entry), entry.amount)}
										</span>
									))}
								</div>
							</li>
						) : null}
						{government.length > 0 ? (
							<li
								data-limit="donations-government"
								className="flex flex-col gap-1 border-t border-line-neutral py-3 first:border-t-0 first:pt-0 last:pb-0"
							>
								<span
									className="min-w-0 wrap-anywhere"
									data-figure="limit-used"
									data-sen={donations.government}
								>
									{LIMITS.donationsGov(donations.government)}
								</span>
								<div className="flex flex-col gap-0.5 text-small text-content-secondary wrap-anywhere">
									{government.map((entry) => (
										<span key={entry.id}>
											{LIMITS.here(entryName(year, entry), entry.amount)}
										</span>
									))}
								</div>
							</li>
						) : null}
					</ul>
				)}
			</Card>
		</section>
	);
}

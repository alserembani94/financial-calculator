import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { Button as RACButton } from "react-aria-components";
import type { Sen, Year } from "#/breakdown";
import { AmountRow, Card, Money, tv } from "#/design-system";
import { focusRing } from "#/design-system/lib/styles";
import { useWords } from "#/site/page-language";
import { PAY_CHANGES_WORDS } from "./words";
import { type Change, totals, type YearWorked } from "./year";

const stepButton = /* @__PURE__ */ tv({
	extend: focusRing,
	base: "group flex min-h-11 w-full cursor-pointer flex-wrap items-center gap-x-4 rounded-control py-2 text-start",
});

/** Where a change's money goes, in the order a payslip has it. */
const SPLIT = ["takeHome", "epf", "socso", "eis", "pcb"] as const;

/**
 * The year from "If nothing had changed" to its take-home, a line for each change (#583). Each line
 * is what its change adds on top of the ones before it, so they sum to the last line to the sen.
 */
export function YearTotal({
	worked: { months, unchanged, steps },
	year,
}: {
	worked: YearWorked;
	year: Year;
}) {
	const { ADDS, COMPARE } = useWords(PAY_CHANGES_WORDS);
	const headingId = useId();
	const [open, setOpen] = useState<string | null>(null);
	if (steps.length === 0) return null;
	const was = totals(unchanged);
	const now = totals(months);
	const intoEpf = (sum: typeof now) => sum.epf + sum.employerEpf;
	const firstPaid = months.findIndex(({ pay }) => pay > 0) + 1;
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{ADDS.heading(year)}
				</h2>
				<p className="text-body">
					{ADDS.difference(now.takeHome - was.takeHome)}
				</p>
				<div className="flex flex-col">
					<AmountRow
						breakable
						title={ADDS.unchanged}
						basis={
							firstPaid > 0 && was.pay > 0
								? ADDS.unchangedBasis(firstPaid)
								: undefined
						}
						amount={was.takeHome}
						figure="year-unchanged"
					/>
					<ul aria-label={ADDS.list} className="flex flex-col">
						{steps.map(({ change, adds }, at) => {
							const key = keyOf(change);
							const panelId = `${headingId}-${at}`;
							return (
								<li key={key} className="border-t border-line-neutral py-1">
									<RACButton
										aria-expanded={open === key}
										aria-controls={open === key ? panelId : undefined}
										className={stepButton()}
										onPress={() => setOpen(open === key ? null : key)}
									>
										<span className="flex min-w-0 flex-1 basis-40 items-center gap-1 text-body font-medium text-interactive-primary">
											<span className="min-w-0 wrap-anywhere">
												{COMPARE.change([change], change.month)}
											</span>
											<ChevronDown
												aria-hidden="true"
												className="size-4 shrink-0 group-aria-expanded:rotate-180"
											/>
										</span>{" "}
										<span
											className="ms-auto font-numeric text-amount-row"
											data-figure="year-step"
											data-sen={adds.takeHome}
										>
											<Signed sen={adds.takeHome} />
										</span>
									</RACButton>
									{open === key ? (
										<div
											id={panelId}
											className="flex flex-col gap-1 pb-3 text-small text-content-secondary"
										>
											<p>{ADDS.split(adds.pay)}</p>
											<ul className="flex flex-col gap-1">
												{SPLIT.map((row) => (
													<li key={row} className="flex flex-wrap gap-x-4">
														<span className="flex-1">{COMPARE.row[row]}</span>{" "}
														<span
															className="ms-auto tabular-nums"
															data-sen={adds[row]}
														>
															<Signed sen={adds[row]} />
														</span>
													</li>
												))}
											</ul>
										</div>
									) : null}
								</li>
							);
						})}
					</ul>
					<AmountRow
						breakable
						title={ADDS.total(year)}
						amount={now.takeHome}
						emphasis="total"
						figure="year-take-home"
					/>
				</div>
				<div className="flex flex-col gap-1">
					<p className="text-body">
						{ADDS.epf(intoEpf(now), intoEpf(now) - intoEpf(was))}
					</p>
					<p className="text-small text-content-secondary">{ADDS.epfNote}</p>
				</div>
			</Card>
		</section>
	);
}

/** A change by what it is, so one opened stays open as another tab adds or removes others. */
const keyOf = (change: Change) =>
	[
		change.type,
		change.id,
		"source" in change && change.source,
		// A salary of RM0 can be more than one stretch of months (#596).
		change.type === "unpaid" && change.month,
	].join("-");

/** "+RM 1,204,000.00": one of a year's sums can pass RM1,000,000, so it may break after a comma. */
const Signed = ({ sen }: { sen: Sen }) => (
	<>
		{sen > 0 ? "+" : null}
		<Money sen={sen} breakable />
	</>
);

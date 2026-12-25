import { useId } from "react";
import type { Year } from "#/breakdown";
import { Card, VisuallyHidden } from "#/design-system";
import { CHART_FILL } from "#/design-system/patterns/BreakdownBar";
import { useWords } from "#/site/page-language";
import { hasChart } from "./months";
import { PAY_CHANGES_WORDS } from "./words";
import { type Payslip, totals, type YearWorked } from "./year";

/**
 * From the bottom up, so take-home starts at the same place each month and its line compares like
 * with like. SOCSO and EIS share a part: EIS alone is too thin to see.
 */
const PARTS = [
	{ id: "takeHome", fill: CHART_FILL.takehome, of: (m: Payslip) => m.takeHome },
	{ id: "epf", fill: CHART_FILL.epf, of: (m: Payslip) => m.epf },
	{
		id: "socsoEis",
		fill: CHART_FILL.socso,
		of: (m: Payslip) => m.socso + m.eis,
	},
	{ id: "pcb", fill: CHART_FILL.pcb, of: (m: Payslip) => m.pcb },
] as const;

/**
 * Each month's pay, split into take-home and what's taken (#583), with a dashed line at take-home if
 * nothing had changed. Each month says its figures to a screen reader; "Check the details" has them
 * for everyone.
 */
export function MonthChart({
	worked,
	year,
}: {
	worked: YearWorked;
	year: Year;
}) {
	const { CHART, COMPARE } = useWords(PAY_CHANGES_WORDS);
	const headingId = useId();
	if (!hasChart(worked)) return null;
	const { months, unchanged } = worked;
	// An average of the months with pay: their PCB can differ by its rounding, or by months under RM10.
	const paid = unchanged.filter(({ pay }) => pay > 0);
	const line = Math.round(totals(paid).takeHome / paid.length);
	const label = CHART.line(
		line,
		paid.every(({ takeHome }) => takeHome === line),
	);
	const top = Math.max(1, line, ...months.map(({ pay }) => pay)) * 1.02;
	const share = (sen: number) => `${(sen / top) * 100}%`;
	return (
		<section aria-labelledby={headingId} data-slot="month-chart">
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{CHART.heading(year)}
				</h2>
				<ul
					aria-hidden="true"
					className="flex flex-wrap gap-x-4 gap-y-1 text-small text-content-secondary"
				>
					{PARTS.map(({ id, fill }) => (
						<li key={id} className="flex items-center gap-1.5">
							<span className={`size-2.5 shrink-0 rounded-full ${fill}`} />
							{CHART.part[id]}
						</li>
					))}
					<li className="flex items-center gap-1.5">
						<span className="w-5 shrink-0 border-t-2 border-dashed border-content-primary" />
						<span className="min-w-0">{label}</span>
					</li>
				</ul>
				<VisuallyHidden>{label}</VisuallyHidden>
				<div className="@container">
					<div className="relative">
						<ul
							aria-labelledby={headingId}
							className="grid h-48 grid-cols-12 border-b border-line-mark"
						>
							{months.map((month) => (
								<li
									key={month.month}
									className="relative flex h-full min-w-0 items-end justify-center px-px @sm:px-1"
								>
									<VisuallyHidden>{CHART.month(month)}</VisuallyHidden>
									<span
										aria-hidden="true"
										className="flex h-full w-full max-w-9 flex-col-reverse gap-px"
									>
										{PARTS.map(({ id, fill, of }) =>
											of(month) > 0 ? (
												<span
													key={id}
													data-part={id}
													className={`min-h-px shrink-0 last:rounded-t-bar ${fill}`}
													style={{ height: share(of(month)) }}
												/>
											) : null,
										)}
									</span>
								</li>
							))}
						</ul>
						<div
							aria-hidden="true"
							data-slot="unchanged-line"
							className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-content-primary"
							style={{ bottom: share(line) }}
						/>
					</div>
					{/* Large text on a phone has no room for twelve letters. */}
					<div
						aria-hidden="true"
						className="mt-1 hidden grid-cols-12 text-center text-caption text-content-secondary @3xs:grid"
					>
						{months.map(({ month }) => (
							<span key={month}>
								<span className="@md:hidden">
									{COMPARE.monthName(month).charAt(0)}
								</span>
								<span className="hidden @md:inline">
									{COMPARE.shortMonth(month)}
								</span>
							</span>
						))}
					</div>
				</div>
			</Card>
		</section>
	);
}

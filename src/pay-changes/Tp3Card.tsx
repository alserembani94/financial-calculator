import { useId } from "react";
import { Card, DataTable, formatRinggit } from "#/design-system";
import { useWords } from "#/site/page-language";
import { PAY_CHANGES_WORDS } from "./words";
import { totals, type YearWorked } from "./year";

/** Each month's PCB is rounded up to 5 sen, so a year's can be this far from its tax. */
const ROUNDING = 12 * 5;

/**
 * PCB with and without Form TP3, for a year with a new employer (#580). It says what the form does,
 * and leaves handing it in to the person (ADR-0001).
 */
export function Tp3Card({
	worked: { months, withoutTp3, tax },
}: {
	worked: YearWorked;
}) {
	const { TP3, SHEET } = useWords(PAY_CHANGES_WORDS);
	const headingId = useId();
	if (!withoutTp3) return null;
	const { from } = withoutTp3;
	const pcb = (all: typeof months) => (
		<span data-sen={all[from - 1].pcb}>{formatRinggit(all[from - 1].pcb)}</span>
	);
	// The amount has a line of its own, so the Malay words fit beside it on a phone.
	const settled = (all: typeof months) => {
		const back = totals(all).pcb - tax;
		const none = Math.abs(back) <= ROUNDING;
		return (
			<>
				{none ? null : (
					<span className="block">{formatRinggit(Math.abs(back))}</span>
				)}{" "}
				{TP3.settled(none ? 0 : back)}
			</>
		);
	};
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{TP3.heading}
				</h2>
				<p className="text-body">{TP3.intro}</p>
				<DataTable
					caption={TP3.heading}
					layout="compact"
					rowHeader="figure"
					columns={[
						{ id: "figure", label: TP3.row, hideLabel: true },
						{ id: "with", label: TP3.with, align: "end" },
						{ id: "without", label: TP3.without, align: "end" },
					]}
					groups={[
						{
							id: "rows",
							rows: [
								{
									id: "pcb",
									cells: {
										figure: TP3.pcb(from),
										with: pcb(months),
										without: pcb(withoutTp3.months),
									},
								},
								{
									id: "settled",
									cells: {
										figure: TP3.yearEnd,
										with: settled(months),
										without: settled(withoutTp3.months),
									},
								},
							],
						},
					]}
				/>
				<p className="text-body">{TP3.why}</p>
				<p className="text-small text-content-secondary">
					{TP3.reliefs} {SHEET.partMonth}
				</p>
			</Card>
		</section>
	);
}

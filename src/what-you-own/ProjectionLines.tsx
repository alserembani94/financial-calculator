import { DIVIDEND_YEARS } from "#/projection";
import { SCHEME_RECORDS, type Scheme } from "#/projection/schemes";
import { useWords } from "#/site/page-language";
import { withFigures } from "./form-parts";
import type { Item } from "./index";
import type { EntryProjection, ProjectionSettings } from "./projections";
import { WHAT_YOU_OWN_WORDS } from "./words";

const LINE = "text-small text-content-secondary";

/** The kinds with a declared rate of their own (#281, 6): EPF's isn't shown on What you own. */
const DECLARING: readonly Scheme[] = ["asnb", "th", "sspn"];

/** EPF Konvensional's legal minimum dividend, basis points (decision #278, 10). */
const EPF_MINIMUM = 250;

/**
 * An entry's projection lines on its row (#316; copy §5, §10.3; spec #306 stories 61 to 65): its
 * value at the retirement age in today's money, a range on its published record or one figure on
 * the person's own rate, the same in ringgit of that year, and why it falls when the rate is below
 * inflation. A scheme's latest declared rate shows here, on its own entry, and nowhere beside
 * another scheme's (#281, 6): one row is one entry. Without a rate, a market item or a deposit says
 * how to see it; things show nothing.
 */
export function ProjectionLines({
	item,
	entry,
	settings,
	years,
	month,
}: {
	item: Item;
	/** From `entryProjection`; null for things, or with no years to project. */
	entry: EntryProjection | null;
	settings: ProjectionSettings;
	/** Whole years to the retirement age, or null: nothing is projected. */
	years: number | null;
	/** This month, "2026-12": the year the retirement age falls in. */
	month: string;
}) {
	const { PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	const retire = settings.retirementAge;
	const scheme = DECLARING.find((each) => each === item.kind);
	const latest = scheme ? SCHEME_RECORDS[scheme].latest : null;
	const latestLine =
		scheme && latest ? (
			<span className={LINE} data-line="latest" data-scheme={scheme}>
				{PROJECTION.latest(scheme, latest.rate, latest.year, latest.declared)}
			</span>
		) : null;
	if (entry === null || years === null) return latestLine;
	if (entry.state === "needs-rate")
		return (
			<span className={LINE} data-line="needs-rate">
				{item.kind === "fd"
					? PROJECTION.needsDepositRate(retire)
					: PROJECTION.needsRate(retire)}
			</span>
		);
	const { on, projection: p } = entry;
	const year = Number(month.slice(0, 4)) + years;
	const beyond = p.low.beyond || p.high.beyond;
	const record = on.basis === "record" ? on : null;
	const basisYears = record
		? record.record === "epf"
			? DIVIDEND_YEARS[settings.savings]
			: SCHEME_RECORDS[record.record].years
		: null;
	const at = beyond
		? PROJECTION.beyond(retire)
		: record && basisYears
			? PROJECTION.atRange(
					retire,
					p.low.todaysMoney,
					p.high.todaysMoney,
					PROJECTION.basis(record.record, record.classB, basisYears),
				)
			: on.basis === "deposit"
				? PROJECTION.atDeposit(retire, p.median.todaysMoney, on.rate)
				: PROJECTION.atOwn(retire, p.median.todaysMoney, p.median.rate);
	const ownRate = on.basis === "record" ? null : on.rate;
	return (
		<>
			<span
				className={LINE}
				data-line="projection"
				data-basis={on.basis}
				data-low={p.low.todaysMoney}
				data-high={p.high.todaysMoney}
			>
				{withFigures(at)}
			</span>
			{beyond ? null : (
				<span className={LINE} data-line="nominal">
					{withFigures(
						record
							? PROJECTION.nominalRange(
									year,
									p.low.ringgitOfTheYear,
									p.high.ringgitOfTheYear,
								)
							: PROJECTION.nominal(year, p.median.ringgitOfTheYear),
					)}
				</span>
			)}
			{p.belowInflation ? (
				<span className={LINE} data-line="below">
					{ownRate === null
						? PROJECTION.belowRecord(p.high.rate, p.inflation)
						: PROJECTION.below(ownRate, p.inflation)}
				</span>
			) : null}
			{item.kind === "epf" &&
			ownRate !== null &&
			ownRate < EPF_MINIMUM &&
			settings.savings === "conventional" ? (
				<span className={LINE} data-line="epf-minimum">
					{PROJECTION.epfMinimum}
				</span>
			) : null}
			{item.kind === "epf" && !entry.withSalary ? (
				<span className={LINE} data-line="epf-no-salary">
					{PROJECTION.epfNoSalary}
				</span>
			) : null}
			{latestLine}
		</>
	);
}

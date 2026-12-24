import type { ReactNode } from "react";
import { DIVIDEND_YEARS, shownAmount } from "#/projection";
import { SCHEME_RECORDS, type Scheme } from "#/projection/schemes";
import { useWords } from "#/site/page-language";
import { withFigures } from "./form-parts";
import type { Item } from "./index";
import type { EntryProjection, ProjectionSettings } from "./projections";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** A line, held to the reading measure: the list is as wide as the page from `lg` (#524). */
const LINE = "max-w-reading text-small text-content-secondary";

/** The kinds with a declared rate of their own (#281, 6): EPF's isn't shown on What you own. */
const DECLARING: readonly Scheme[] = ["asnb", "th", "sspn"];

/** EPF Konvensional's legal minimum dividend, basis points (decision #278, 10). */
const EPF_MINIMUM = 250;

/**
 * An entry's projection lines on its row (#316; copy §5, §10.3; spec #306 stories 61 to 65): its
 * value at the retirement age in today's money, a range on its published record or one figure on
 * the person's own rate, and why it falls when the rate is below inflation. A scheme's latest
 * declared rate shows here, on its own entry, and nowhere beside another scheme's (#281, 6): one row
 * is one entry. Without a rate, a market item or a deposit says how to see it; things show nothing.
 *
 * They sit under the row's name, "as at" and value, across the row's width, so the value typed
 * reads first, on screen and to a screen reader (PM316-2, QA316-2). Ringgit of the year isn't on the
 * row: the note under the list says what today's money means (PM316-1); the Simulator (#317) shows
 * both.
 */
export function ProjectionLines({
	item,
	entry,
	settings,
	years,
}: {
	item: Item;
	/** From `entryProjection`; null for things, or with no years to project. */
	entry: EntryProjection | null;
	settings: ProjectionSettings;
	/** Whole years to the retirement age, or null: nothing is projected. */
	years: number | null;
}) {
	const { PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	const retire = settings.retirementAge;
	const scheme = DECLARING.find((each) => each === item.kind);
	const latest = scheme ? SCHEME_RECORDS[scheme].latest : null;
	// On a Class B entry, ASB's declared rate says it's before zakat (QA316-3).
	const classB =
		item.kind === "asnb" && "classB" in item && item.classB === true;
	const latestLine =
		scheme && latest ? (
			<span className={LINE} data-line="latest" data-scheme={scheme}>
				{PROJECTION.latest(
					scheme,
					latest.rate,
					latest.year,
					latest.declared,
					classB,
				)}
			</span>
		) : null;
	if (entry === null || years === null)
		return latestLine === null ? null : <Lines>{latestLine}</Lines>;
	if (entry.state === "needs-rate")
		return (
			<Lines>
				<span className={LINE} data-line="needs-rate">
					{item.kind === "fd"
						? PROJECTION.needsDepositRate(retire)
						: PROJECTION.needsRate(retire)}
				</span>
			</Lines>
		);
	const { on, projection: p } = entry;
	// Today's money only: ringgit of the year past the cap doesn't make it so (CR316-1). "More than"
	// only when the middle estimate stopped at the cap; when only the high one did, the middle figure
	// shows alone, without the range, as on the Simulator (CR438-2).
	const beyond = p.median.beyondToday;
	const highOnly = !beyond && p.high.beyondToday;
	const record = on.basis === "record" ? on : null;
	const basisYears = record
		? record.record === "epf"
			? DIVIDEND_YEARS[settings.savings]
			: SCHEME_RECORDS[record.record].years
		: null;
	// Years out, to RM1,000, as Your map and the Simulator show a projection (W1, #438); the values
	// typed keep their sen.
	const median = shownAmount(p.median.todaysMoney);
	const low = highOnly ? median : shownAmount(p.low.todaysMoney);
	const high = highOnly ? median : shownAmount(p.high.todaysMoney);
	const at = beyond
		? PROJECTION.beyond(retire)
		: record && basisYears
			? PROJECTION.atRange(
					retire,
					low,
					high,
					PROJECTION.basis(record.record, record.classB, basisYears),
				)
			: on.basis === "deposit"
				? PROJECTION.atDeposit(retire, median, on.rate)
				: PROJECTION.atOwn(retire, median, p.median.rate);
	const ownRate = on.basis === "record" ? null : on.rate;
	return (
		<Lines>
			<span
				className={LINE}
				data-line="projection"
				data-basis={on.basis}
				data-low={low}
				data-high={high}
			>
				{withFigures(at)}
			</span>
			{/* RM 0.00 doesn't fall: an empty bank account says nothing of inflation (#450, PM450-2). */}
			{p.belowInflation && p.high.todaysMoney > 0 ? (
				<span className={LINE} data-line="below">
					{ownRate === null
						? PROJECTION.belowRecord(p.high.rate, p.inflation)
						: PROJECTION.below(ownRate, p.inflation)}
				</span>
			) : null}
			{entry.yearCapped ? (
				<span className={LINE} data-line="epf-year-cap">
					{withFigures(PROJECTION.epfYearCap)}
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
			{/* i-Invest units have no rate here, so they aren't projected; said only when entered (#438). */}
			{"invest" in item && item.invest !== undefined ? (
				<span className={LINE} data-line="epf-invest">
					{PROJECTION.epfInvest}
				</span>
			) : null}
			{latestLine}
		</Lines>
	);
}

/** The lines' box: the row's full width, under its name and value. */
function Lines({ children }: { children: ReactNode }) {
	return (
		<div
			className="flex min-w-0 basis-full flex-col items-start pb-2.5"
			data-projection=""
		>
			{children}
		</div>
	);
}

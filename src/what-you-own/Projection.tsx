import { DIVIDEND_YEARS, shownAmount } from "#/projection";
import { SCHEME_RECORDS, type Scheme } from "#/projection/schemes";
import { countsCommission } from "#/salary/facts";
import { useWords } from "#/site/page-language";
import { type Note, type OwnWords, withFigures } from "./form-parts";
import type { Item } from "./index";
import type { EntryProjection, ProjectionSettings } from "./projections";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** Words in place of a figure: they wrap, where a table's cell keeps a figure on one line (#525). */
export const REASON = "lg:whitespace-normal";

/** The kinds with a declared rate of their own (#281, 6): EPF's isn't shown on What you own. */
const DECLARING: readonly Scheme[] = ["asnb", "th", "sspn"];

/** EPF Konvensional's legal minimum dividend, basis points (decision #278, 10). */
const EPF_MINIMUM = 250;

/**
 * An entry's figure at the retirement age, in its row's cell (#316, #525; copy §5, §10.3; spec #306
 * stories 61 to 65): a range on its published record, or one figure on the person's own rate, in
 * today's money as the column's heading says. Without a rate, a market item or a deposit says how to
 * see it; with no age saved, or the retirement age reached, that's what it says (#525). Ringgit of
 * the year isn't here: the note under the table says what today's money means; the Simulator (#317)
 * shows both.
 */
export function ProjectionCell({
	item,
	entry,
	settings,
	years,
}: ProjectionProps) {
	const { PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	if (entry === null || years === null)
		return (
			<span className={REASON} data-line="none">
				{settings.age === null ? PROJECTION.needsAge : PROJECTION.reached}
			</span>
		);
	if (entry.state === "needs-rate")
		return (
			<span className={REASON} data-line="needs-rate">
				{item.kind === "fd"
					? PROJECTION.needsDepositRate(settings.retirementAge)
					: PROJECTION.needsRate(settings.retirementAge)}
			</span>
		);
	const { on, projection: p } = entry;
	// Today's money only: ringgit of the year past the cap doesn't make it so (#316). "More than"
	// only when the middle estimate stopped at the cap; when only the high one did, the middle figure
	// shows alone, without the range, as on the Simulator (#438).
	const beyond = p.median.beyondToday;
	const oneFigure = on.basis !== "record" || p.high.beyondToday;
	// Years out, to RM1,000, as Your map and the Simulator show a projection (W1, #438); the values
	// typed keep their sen.
	const median = shownAmount(p.median.todaysMoney);
	const low = oneFigure ? median : shownAmount(p.low.todaysMoney);
	const high = oneFigure ? median : shownAmount(p.high.todaysMoney);
	return (
		<span
			data-line="projection"
			data-basis={on.basis}
			data-low={low}
			data-high={high}
		>
			{withFigures(beyond ? PROJECTION.beyond : PROJECTION.range(low, high))}
		</span>
	);
}

interface ProjectionProps {
	item: Item;
	/** From `entryProjection`; null for things, or with no years to project. */
	entry: EntryProjection | null;
	settings: ProjectionSettings;
	/** Whole years to the retirement age, or null: nothing is projected. */
	years: number | null;
}

/**
 * The notes on an entry's projection, among its row's details (#316, #525): what the figure rests
 * on, and why it falls when the rate is below inflation. A scheme's latest declared rate shows
 * here, on its own entry, and nowhere beside another scheme's (#281, 6): one row is one entry.
 */
export function projectionNotes(
	{ item, entry, settings, years }: ProjectionProps,
	PROJECTION: OwnWords["PROJECTION"],
): Note[] {
	const scheme = DECLARING.find((each) => each === item.kind);
	const latest = scheme ? SCHEME_RECORDS[scheme].latest : null;
	// On a Class B entry, ASB's declared rate says it's before zakat (#316).
	const classB =
		item.kind === "asnb" && "classB" in item && item.classB === true;
	const declared: Note[] =
		scheme && latest
			? [
					{
						line: "latest",
						text: PROJECTION.latest(
							scheme,
							latest.rate,
							latest.year,
							latest.declared,
							classB,
						),
						data: { "data-scheme": scheme },
					},
				]
			: [];
	if (entry === null || years === null) return declared;
	if (entry.state === "needs-rate") return [];
	const { on, projection: p } = entry;
	const ownRate = on.basis === "record" ? null : on.rate;
	const notes: Note[] = [
		{
			line: "basis",
			text:
				on.basis === "record"
					? PROJECTION.onRecord(
							PROJECTION.basis(
								on.record,
								on.classB,
								on.record === "epf"
									? DIVIDEND_YEARS[settings.savings]
									: SCHEME_RECORDS[on.record].years,
							),
						)
					: on.basis === "deposit"
						? PROJECTION.onDeposit(on.rate)
						: PROJECTION.onOwn(on.rate),
		},
	];
	if (p.median.beyondToday)
		notes.push({ line: "beyond", text: PROJECTION.beyondNote });
	// RM 0.00 doesn't fall: an empty bank account says nothing of inflation (#450).
	if (p.belowInflation && p.high.todaysMoney > 0)
		notes.push({
			line: "below",
			text:
				ownRate === null
					? PROJECTION.belowRecord(p.high.rate, p.inflation)
					: PROJECTION.below(ownRate, p.inflation),
		});
	if (entry.yearCapped)
		notes.push({ line: "epf-year-cap", text: PROJECTION.epfYearCap });
	if (
		item.kind === "epf" &&
		ownRate !== null &&
		ownRate < EPF_MINIMUM &&
		settings.savings === "conventional"
	)
		notes.push({ line: "epf-minimum", text: PROJECTION.epfMinimum });
	if (item.kind === "epf" && !entry.withSalary)
		notes.push({ line: "epf-no-salary", text: PROJECTION.epfNoSalary });
	if (
		item.kind === "epf" &&
		entry.withSalary &&
		settings.details &&
		countsCommission(settings.details.otherPay)
	)
		notes.push({ line: "epf-commission", text: PROJECTION.epfCommission });
	// i-Invest units have no rate here, so they aren't projected; said only when entered (#438).
	if ("invest" in item && item.invest !== undefined)
		notes.push({ line: "epf-invest", text: PROJECTION.epfInvest });
	return [...notes, ...declared];
}

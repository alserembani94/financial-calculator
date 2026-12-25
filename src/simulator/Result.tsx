// The Simulator's result (#317, #318): the figure and its chart, EPF's benchmarks and the table by
// age, each a card of its own (#526). Split from ./SimulatorScreen.tsx.

import { useId } from "react";
import {
	AmountTable,
	Card,
	formatRinggit,
	Link,
	ProjectionChart,
	ResultFigure,
} from "#/design-system";
import { MAP_WORDS } from "#/map/words";
import {
	ALL_COUNTED_FROM_AGE,
	DATA_SOURCES,
	SHOWN_TO,
	shownAmount,
	type Tiers,
} from "#/projection";
import { PROJECTION_MAX } from "#/projection/item";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { breakAfterCommas } from "#/what-you-own/break-after-commas";
import { withFigures } from "#/what-you-own/form-parts";
import { NOTE, shown } from "./fields";
import { type EpfPart, reachedAt, type Simulated } from "./project";
import { Source } from "./Source";
import { SIMULATOR_WORDS } from "./words";

/** A card's heading, as the settings' and the list's. */
const CARD_HEADING = "hyphens-auto font-display text-title-sm wrap-break-word";

/**
 * An amount to compare with more than this many times the chart's other figures is named at the
 * top of the chart, with no line, so the projection keeps its height (CR318-9).
 */
const COMPARE_ABOVE_TIMES = 2;

/**
 * The amount to compare with beside the total (copy §12), as one line: the amount, then the first
 * age from which the middle scenario stays at or above it ("now" when it already is), or that it
 * isn't by the retirement age. Worked from the total unrounded (QA318-2). A fact, with no colour and
 * nothing about what would reach it (ADR-0011).
 */
export function useCompareLine() {
	const { RESULT } = useWords(SIMULATOR_WORDS);
	return (result: Simulated, compare: number) => {
		const reached = reachedAt(result.path, compare);
		return `${RESULT.compare(compare)} ${
			reached === null
				? RESULT.notReached(result.retire)
				: reached === result.age
					? RESULT.reachedNow(result.retire)
					: RESULT.reached(reached)
		}`;
	};
}

/**
 * A figure that reached the cap stopped there, so it reads "more than" the cap, and a range with an
 * end there isn't shown: low, middle and high would read alike, and ringgit of the year as today's
 * money (#438). The note under the chart says which figures stop.
 */
const capped = (sen: number) => sen >= PROJECTION_MAX;

/**
 * Every projected amount as shown, to RM1,000; the first age is the values as typed (W4 rule 1).
 * The chart draws the path unrounded, so small totals don't step (QA318-3), and shows these.
 */
const shownPath = ({ path }: Simulated) =>
	path.map((point, i) =>
		i === 0
			? point
			: {
					age: point.age,
					low: shown(point.low),
					median: shown(point.median),
					high: shown(point.high),
				},
	);

/** The ages in the table: now, every fifth age, 55 and the retirement age. */
function tableAges({ age, retire }: Simulated): number[] {
	const ages = new Set([age, retire]);
	for (let a = age + 1; a < retire; a++)
		if (a % 5 === 0 || a === ALL_COUNTED_FROM_AGE) ages.add(a);
	return [...ages].sort((a, b) => a - b);
}

/**
 * The result (copy §12): the total at the retirement age in today's money, its range and ringgit
 * of that year; EPF's lines; the chart with its key; and brand.md's estimate line. EPF's benchmarks
 * and the figures by age are cards of their own below what's in it (#526).
 */
export function Result({
	result,
	year,
	announce,
	announceAfterMs,
	compare,
}: {
	result: Simulated;
	/** The calendar year now: the retirement age's year is `years` on. */
	year: number;
	/** Whether the figure is announced when it first shows: after a change here (CR317-12). */
	announce: boolean;
	/** How long the figure must stay the same before a screen reader hears it (CR317-12). */
	announceAfterMs: number;
	/** The amount to compare with, or null (#318). */
	compare: number | null;
}) {
	const { CHART, RESULT, SETTINGS } = useWords(SIMULATOR_WORDS);
	const { VARYING } = useWords(SALARY_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const compareLine = useCompareLine();
	const { age, retire, at, epf, tiers } = result;
	// Rounded below RM1,000, the figure reads "Less than RM 1,000", never "RM 0"; a range whose ends
	// round alike isn't shown, as the figure says it (CR438-1).
	const below = shown(at.median) < SHOWN_TO;
	const path = shownPath(result);
	const epfShown = epf?.path.map((sen, i) => (i === 0 ? sen : shown(sen)));
	const reached = compare === null ? null : reachedAt(result.path, compare);
	// Far above everything else on the chart, the amount is named at its top, with no line, so the
	// projection keeps its height (CR318-9; owner question).
	const above =
		compare !== null &&
		compare >
			COMPARE_ABOVE_TIMES *
				Math.max(
					...result.path.map((point) => point.high),
					...(epf?.path ?? []),
					...(tiers ? [tiers.enhanced] : []),
				);
	// The rule at 55 is EPF's: only while EPF is in the total (QA318-6).
	const mark55 =
		epf !== null && age < ALL_COUNTED_FROM_AGE && retire > ALL_COUNTED_FROM_AGE;
	const keys = [
		CHART.key,
		epf ? CHART.keyAlso : null,
		compare === null ? null : above ? CHART.keyCompareAbove : CHART.keyCompare,
		mark55 ? CHART.key55 : null,
		tiers ? CHART.keyTiers(tiers.basic.year) : null,
	].filter((line) => line !== null);
	return (
		<>
			<ResultFigure
				label={RESULT.at(retire)}
				amount={below ? SHOWN_TO : shown(at.median)}
				prefix={
					capped(at.median)
						? RESULT.moreThan
						: below
							? RESULT.lessThan
							: undefined
				}
				whole
				headingLevel={2}
				figure="total"
				announceFirst={announce}
				announceAfterMs={announceAfterMs}
				context={
					<div className="flex flex-col gap-1">
						{capped(at.high) || shown(at.low) === shown(at.high) ? null : (
							<p
								data-figure="range"
								data-low={shown(at.low)}
								data-high={shown(at.high)}
							>
								{withFigures(RESULT.range(shown(at.low), shown(at.high)))}
							</p>
						)}
						{capped(at.median) ? null : (
							<p
								data-figure="nominal"
								data-sen={shown(result.ringgitOfTheYear.median)}
							>
								{withFigures(
									capped(result.ringgitOfTheYear.median)
										? RESULT.nominalBeyond(year + result.years)
										: RESULT.nominal(
												shown(result.ringgitOfTheYear.median),
												year + result.years,
											),
								)}
							</p>
						)}
						{compare === null ? null : (
							<p data-line="compare" data-reached={reached ?? undefined}>
								{withFigures(compareLine(result, compare))}
							</p>
						)}
						<p data-line="count">
							{RESULT.count(result.count, epf?.fromZero ?? false)}
							{result.skipped > 0 ? ` ${RESULT.skipped}` : null}
						</p>
						{epf?.fromZero ? (
							<p data-line="from-zero">
								{RESULT.fromZero}{" "}
								<Link href={href("/what-you-own")}>{RESULT.fromZeroLink}</Link>
							</p>
						) : null}
					</div>
				}
			/>
			<section aria-labelledby={headingId} data-result="projected">
				<Card className="flex flex-col gap-4">
					<h2 id={headingId} className={CARD_HEADING}>
						{CHART.label(retire)}
					</h2>
					<ProjectionChart
						points={result.path}
						shownPoints={path}
						also={
							epf && epfShown
								? {
										amounts: epf.path,
										shownAmounts: epfShown,
										label: CHART.also,
									}
								: undefined
						}
						// EPF's tiers are short marks at 60, beside EPF's own line, never across the
						// total (PM317-1; the prototype's, #284), labelled clear of every line (QA317-2).
						tierPlacement="end"
						tiers={tiers ? tierMarks(tiers, CHART.tiers) : []}
						compare={
							compare === null
								? undefined
								: {
										label: above ? CHART.yourAmountAbove : CHART.yourAmount,
										amount: compare,
										above,
									}
						}
						markAge={mark55 ? ALL_COUNTED_FROM_AGE : undefined}
						label={CHART.label(retire)}
						startLabel={CHART.start(age)}
						endLabel={CHART.end(retire)}
						lineLabels={CHART.lines}
						tableCaption={CHART.table.caption}
						tableColumns={CHART.table.columns}
						readerLabel={CHART.reader}
						ageLabel={CHART.age}
						reading={(reading) => CHART.reading(reading, reading.age > age)}
						beyond={{ from: PROJECTION_MAX, label: CHART.beyond }}
						hiddenTable={false}
					/>
					<ul
						className={`${NOTE} flex flex-col gap-1 xl:max-w-reading`}
						data-chart-key=""
					>
						{keys.map((line) => (
							<li key={line}>{line}</li>
						))}
					</ul>
					{epf?.later ? (
						<p className={NOTE} data-line="before-55">
							{withFigures(
								RESULT.before55(shown(epf.later.at55), shown(epf.later.at60)),
							)}
						</p>
					) : null}
					{epf && !tiers ? (
						<p className={NOTE} data-line="benchmark-60">
							{RESULT.benchmarkOnly60}
						</p>
					) : null}
					{result.stopsAt75 ? (
						<p className={NOTE} data-line="above-75">
							{RESULT.above75}
						</p>
					) : null}
					{result.beyond ? (
						<p className={NOTE} data-line="beyond">
							{RESULT.beyond}
						</p>
					) : null}
					<div className={`${NOTE} flex flex-col gap-1 xl:max-w-reading`}>
						<p>{SETTINGS.rules}</p>
						{epf?.withCommission ? (
							<p data-line="commission">{VARYING.epf}</p>
						) : null}
						<p>{RESULT.estimate}</p>
					</div>
				</Card>
			</section>
		</>
	);
}

/**
 * EPF's tiers as the chart's short marks at 60: named, in short form, or only the amount on a narrow
 * chart, where EPF's benchmarks' own card names them.
 */
function tierMarks(
	tiers: Tiers,
	words: {
		basic: (amount: number) => string;
		adequate: (amount: number) => string;
		enhanced: (amount: number) => string;
		short: (amount: number) => string;
	},
) {
	const mark = (label: string, amount: number) => ({
		label,
		shortLabel: words.short(amount),
		amount,
	});
	return [
		mark(words.basic(tiers.basic.amount), tiers.basic.amount),
		mark(words.adequate(tiers.adequate), tiers.adequate),
		mark(words.enhanced(tiers.enhanced), tiers.enhanced),
	];
}

/**
 * EPF's benchmarks at 60 (copy §12), at retirement age 60 only: each tier in full, EPF on its own
 * (the dotted line, every account), what the tiers are set against (EPF retirement savings, as Your
 * map works them out, with its figure when Your map has one), and the source. Facts side by side,
 * with no signal.
 */
export function Benchmarks({
	tiers,
	epf,
	yourMap,
	from55,
}: {
	tiers: Tiers;
	epf: EpfPart;
	yourMap: Simulated["yourMap"];
	/** The person is 55 or more: Akaun 55 and Akaun Emas, rather than Akaun Persaraan. */
	from55: boolean;
}) {
	const { RESULT } = useWords(SIMULATOR_WORDS);
	const { WORKING } = useWords(MAP_WORDS);
	const headingId = useId();
	const source = DATA_SOURCES.basicSavings;
	const rows = [
		["basic", tiers.basic.amount],
		["adequate", tiers.adequate],
		["enhanced", tiers.enhanced],
	] as const;
	return (
		<section aria-labelledby={headingId} data-benchmarks="">
			<Card className="flex flex-col gap-3">
				<h2 id={headingId} className={CARD_HEADING}>
					{RESULT.benchmarkSource(tiers.basic.year)}
				</h2>
				<dl className="flex flex-col gap-1 text-small">
					{rows.map(([key, amount]) => (
						<div key={key} className="flex flex-wrap justify-between gap-x-3">
							<dt className="text-content-secondary">
								{RESULT.benchmarks[key]}
							</dt>
							<dd
								className="ms-auto text-end font-numeric"
								data-figure={`tier-${key}`}
								data-sen={amount}
							>
								{breakAfterCommas(formatRinggit(amount, { whole: true }))}
							</dd>
						</div>
					))}
				</dl>
				<p className={NOTE} data-line="epf-alone">
					{withFigures(RESULT.epfAlone(shown(epf.at.low), shown(epf.at.high)))}
				</p>
				<p className={NOTE} data-line="your-map">
					{yourMap
						? withFigures(
								RESULT.yourMap(
									// As Your map shows them: never rounded across Basic Savings.
									shownAmount(yourMap.low, tiers.basic.amount),
									shownAmount(yourMap.high, tiers.basic.amount),
									from55,
								),
							)
						: RESULT.yourMapNone(from55)}
				</p>
				<Source
					publisher={WORKING.sources.publisher(source.publisher)}
					title={WORKING.sources.basicSavings(tiers.basic.year)}
					checkedOn={source.checkedOn}
					href={source.href}
				/>
			</Card>
		</section>
	);
}

/** The middle estimate and its range at some of the ages on the chart (copy §12), as a table. */
export function ByAge({ result }: { result: Simulated }) {
	const { CHART } = useWords(SIMULATOR_WORDS);
	const headingId = useId();
	const { table, beyond } = CHART;
	const path = shownPath(result);
	return (
		<section aria-labelledby={headingId} data-by-age="">
			<Card className="flex flex-col gap-3">
				<h2 id={headingId} className={CARD_HEADING}>
					{table.caption}
				</h2>
				<AmountTable
					caption={table.caption}
					rowHeader={table.columns.age}
					columns={[
						{ id: "low", label: table.columns.low },
						{ id: "median", label: table.columns.median },
						{ id: "high", label: table.columns.high },
					]}
					rows={tableAges(result).map((age) => {
						const point = path[age - result.age];
						return {
							id: String(age),
							label: String(age),
							amounts: {
								low: point.low,
								median: point.median,
								high: point.high,
							},
							// All three stopped at the cap: said once (QA438-2).
							...(capped(point.low) ? { across: beyond } : {}),
						};
					})}
					figures
					breakable
					whole
				/>
			</Card>
		</section>
	);
}

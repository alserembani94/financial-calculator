import { ArrowLeft } from "lucide-react";
import { useId, useState } from "react";
import { type Details, isComplete } from "#/breakdown";
import { EPF_STOPS_AT_AGE } from "#/breakdown/rules";
import {
	Card,
	Disclosure,
	Link,
	MapSketch,
	MeasureCard,
	MoneyField,
	ProjectionChart,
	type ProjectionPoint,
	type Sen,
	SourceNote,
	Wordmark,
} from "#/design-system";
import {
	ALL_COUNTED_FROM_AGE,
	DATA_SOURCES,
	LAST_PUBLISHED_BASIC_SAVINGS,
	type Projected,
	projection,
	RETIREMENT_AGE,
	type ScenarioName,
} from "#/projection";
import { load } from "#/salary/storage";
import { useErrorTiming, useSettled } from "#/salary/timing";
import { PRIVACY_LINE } from "#/seo/brand";
import { DisplaySettings } from "#/site/DisplaySettings";
import { SiteFooter } from "#/site/SiteFooter";
import {
	basicSavingsLine,
	CHART,
	condition,
	ESTIMATE,
	FIELD,
	figure,
	MEASURE_TITLE,
	PAGE,
	SIGNAL,
	STATES,
	WORKING,
} from "./wording";

/** The most EPF retirement savings now the field takes: RM5,000,000.00 (#61). */
const SAVINGS_MAX: Sen = 500_000_000;

/** Conventional only until the Syariah option (#90). */
const SAVINGS = "conventional" as const;

const ROUND_TO: Sen = 100_000;

/**
 * A projected amount as shown (W1): to the nearest RM1,000, halves up, but never across Basic
 * Savings at 60, since the signal is worked out on the exact amount (CR87-4). An amount below
 * Basic Savings that would round up to it or past it is shown rounded down instead, so the figure
 * and the signal always agree. Basic Savings is a whole RM1,000 (a data test checks), so an amount
 * at or above it never rounds below it.
 */
function shownAmount(amount: Sen, basic: Sen): Sen {
	const nearest = Math.floor((amount + ROUND_TO / 2) / ROUND_TO) * ROUND_TO;
	if (amount < basic && nearest >= basic)
		return Math.floor(amount / ROUND_TO) * ROUND_TO;
	return nearest;
}

/**
 * The path for the chart, one point an age, shown as the figure is: each projected amount through
 * `shownAmount`. At 60 that keeps the point on the signal's side of Basic Savings; at every age it
 * keeps a point from rounding onto or over the drawn Basic line it sits below. The first point is
 * savings now as entered, not a projection, so it isn't rounded (W4 rule 1).
 */
function chartPoints({ scenarios, tiers }: Projected): ProjectionPoint[] {
	const basic = tiers.basic.amount;
	return scenarios.median.path.map(({ age }, i) => {
		const at = (name: ScenarioName) => {
			const amount = scenarios[name].path[i].amount;
			return i === 0 ? amount : shownAmount(amount, basic);
		};
		return { age, low: at("low"), median: at("median"), high: at("high") };
	});
}

/** The saved Details, if they're whole and valid: storage can hold anything. */
function savedDetails(): Details | null {
	const loaded = load();
	if (loaded.kind !== "saved") return null;
	const { salary, age, status, children } = loaded.saved;
	const input = { salary, age, status, children };
	return isComplete(input) ? input : null;
}

const okSavings = (value: Sen | null) =>
	value === null || (value >= 0 && value <= SAVINGS_MAX);

/**
 * Your map (spec #85, #88): EPF retirement savings at 60 from the saved Details and EPF retirement
 * savings now, next to EPF's Basic Savings, with one signal. The savings figure lives in this
 * screen only until it's remembered (#89).
 */
export function MapScreen() {
	const [details] = useState(savedDetails);
	// The calendar year picks Basic Savings at 60 and names the year of turning 60.
	const year = new Date().getFullYear();
	return (
		<div className="flex min-h-full flex-col">
			<header className="border-b border-line-neutral bg-surface-screen">
				<div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-(--gutter-page) py-3 lg:max-w-6xl">
					<Wordmark href="/" />
					<DisplaySettings />
				</div>
			</header>
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6">
				<div className="flex flex-col items-start gap-2">
					<Link href="/salary" className="min-h-11 items-center text-small">
						<ArrowLeft aria-hidden="true" className="size-4 self-center" />
						{PAGE.back}
					</Link>
					<h1 className="font-display text-title-lg">{PAGE.heading}</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
				</div>
				{details === null ? (
					<EmptyState />
				) : details.age >= RETIREMENT_AGE ? (
					<SixtyOrOver from75={details.age >= EPF_STOPS_AT_AGE} />
				) : (
					<Projection details={details} year={year} />
				)}
				<p className="text-small text-content-secondary">{PRIVACY_LINE}</p>
			</main>
			<SiteFooter />
		</div>
	);
}

function EmptyState() {
	return (
		<Card>
			<MapSketch drawIn={false} className="w-40 max-w-full" />
			<h2 className="text-title-sm">{STATES.empty.title}</h2>
			<p className="text-body text-content-secondary">{STATES.empty.body}</p>
			<div>
				<Link href="/salary" className="min-h-11 items-center">
					{STATES.empty.link}
				</Link>
			</div>
		</Card>
	);
}

function SixtyOrOver({ from75 }: { from75: boolean }) {
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{MEASURE_TITLE}
				</h2>
				<p className="text-body text-content-secondary">
					{STATES.sixtyOrOver(from75)}
				</p>
			</Card>
		</section>
	);
}

/** The field card, then the measure or the prompt for savings, then the working. */
function Projection({ details, year }: { details: Details; year: number }) {
	const [savings, setSavings] = useState<Sen | null>(null);
	const timing = useErrorTiming();
	const settled = useSettled(savings);
	// The projection follows the settled figure, and stays on the last one that was allowed.
	const [shown, setShown] = useState<Sen | null>(null);
	if (okSavings(settled) && shown !== settled) setShown(settled);
	const overLimit = !okSavings(savings) && timing.timing !== "hidden";
	const result = projection(details, shown, { savings: SAVINGS, year });
	const from55 = details.age >= ALL_COUNTED_FROM_AGE;
	const headingId = useId();

	const leave = () => timing.onLeave();
	return (
		<>
			<section aria-labelledby={headingId}>
				<Card>
					<h2 id={headingId} className="text-title-sm">
						{FIELD.heading}
					</h2>
					<MoneyField
						label={FIELD.label(from55)}
						description={FIELD.help(from55)}
						value={savings}
						maxValue={SAVINGS_MAX}
						onLiveChange={(value) => {
							setSavings(value);
							timing.onEdit();
						}}
						onBlur={leave}
						onKeyDown={(event) => {
							if (event.key === "Enter") leave();
						}}
						isInvalid={overLimit}
						errorMessage={overLimit ? FIELD.overLimit : undefined}
						className="max-w-sm"
					/>
				</Card>
			</section>
			{result.reason === null ? (
				<>
					<Measure
						result={result}
						yearAt60={year + (RETIREMENT_AGE - details.age)}
					/>
					<Working result={result} salary={details.salary} />
				</>
			) : (
				<Card>
					<p className="text-body text-content-secondary">
						{STATES.noSavings(from55)}
					</p>
				</Card>
			)}
		</>
	);
}

/** A source note for one of the projection's data files. */
function DataSourceNote({
	file,
	title,
}: {
	file: keyof typeof DATA_SOURCES;
	title: string;
}) {
	const { publisher, checkedOn, href } = DATA_SOURCES[file];
	return (
		<SourceNote
			publisher={publisher}
			title={title}
			checkedOn={checkedOn}
			href={href}
		/>
	);
}

function Measure({
	result,
	yearAt60,
}: {
	result: Projected;
	yearAt60: number;
}) {
	const { scenarios, tiers, side } = result;
	const basic = tiers.basic.amount;
	return (
		<section aria-label={MEASURE_TITLE}>
			<MeasureCard
				title={MEASURE_TITLE}
				headingLevel={2}
				value={figure(
					shownAmount(scenarios.low.todaysMoney, basic),
					shownAmount(scenarios.high.todaysMoney, basic),
				)}
				context={condition(yearAt60)}
				signal={SIGNAL[side]}
				source={
					<DataSourceNote
						file="basicSavings"
						title={WORKING.sources.basicSavings(tiers.basic.year)}
					/>
				}
			>
				<PathChart result={result} />
				<p className="text-small text-content-secondary">{CHART.key}</p>
				<p className="text-small text-content-secondary">
					{basicSavingsLine(tiers.basic, LAST_PUBLISHED_BASIC_SAVINGS)}
				</p>
				<p className="text-small text-content-secondary">{ESTIMATE}</p>
			</MeasureCard>
		</section>
	);
}

/** The path from now to 60 against EPF's tiers (#92; layout D, #63), with its figures under it. */
function PathChart({ result }: { result: Projected }) {
	const { scenarios, tiers } = result;
	const points = chartPoints(result);
	const now = points[0].age;
	return (
		<ProjectionChart
			points={points}
			tiers={[
				{
					label: CHART.tiers.basic(tiers.basic.amount),
					amount: tiers.basic.amount,
				},
				{ label: CHART.tiers.adequate(tiers.adequate), amount: tiers.adequate },
				{ label: CHART.tiers.enhanced(tiers.enhanced), amount: tiers.enhanced },
			]}
			markAge={ALL_COUNTED_FROM_AGE}
			label={CHART.label(now)}
			startLabel={CHART.start(now)}
			lineLabels={CHART.lines({
				low: scenarios.low.dividend,
				median: scenarios.median.dividend,
				high: scenarios.high.dividend,
			})}
			tableCaption={CHART.table.caption}
			tableColumns={CHART.table.columns}
			readerLabel={CHART.reader}
			ageLabel={CHART.age}
			reading={(reading) => CHART.reading(reading, reading.age > now)}
		/>
	);
}

function Working({ result, salary }: { result: Projected; salary: Sen }) {
	const { dividends, prices } = DATA_SOURCES;
	const { scenarios } = result;
	const notes = [
		["dividends", WORKING.sources.dividends(dividends.coversYears)],
		["basicSavings", WORKING.sources.basicSavings(result.tiers.basic.year)],
		["prices", WORKING.sources.prices(prices.coversYears)],
	] as const;
	return (
		<Disclosure title={WORKING.heading} level={2}>
			<div className="flex flex-col gap-4">
				<ul className="flex list-disc flex-col gap-1 ps-5 wrap-break-word">
					<li>{WORKING.salary(salary)}</li>
					<li>{WORKING.rules(result.rulesYear)}</li>
					<li>{WORKING.accounts}</li>
					<li>
						{WORKING.dividends(
							{
								low: scenarios.low.dividend,
								median: scenarios.median.dividend,
								high: scenarios.high.dividend,
							},
							SAVINGS,
							dividends.coversYears,
						)}
					</li>
					<li>{WORKING.halfYear}</li>
					<li>{WORKING.prices(result.inflation, prices.coversYears)}</li>
				</ul>
				<div className="flex flex-col gap-2">
					{notes.map(([file, title]) => (
						<DataSourceNote key={file} file={file} title={title} />
					))}
				</div>
			</div>
		</Disclosure>
	);
}

import { ArrowLeft } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { type Details, isComplete } from "#/breakdown";
import { EPF_STOPS_AT_AGE } from "#/breakdown/rules";
import {
	Button,
	Card,
	Disclosure,
	InlineAlert,
	Link,
	MapSketch,
	MeasureCard,
	MoneyField,
	ProjectionChart,
	type ProjectionPoint,
	Radio,
	RadioGroup,
	type Sen,
	type SignalTone,
	SourceNote,
	Wordmark,
} from "#/design-system";
import {
	BannerBand,
	BannerBar,
	BannerCard,
	PrefillSwitcher,
	usePrefillPrototype,
} from "#/prefill-prototype/PrefillBannerPrototype";
import {
	ALL_COUNTED_FROM_AGE,
	DATA_SOURCES,
	DIVIDEND_YEARS,
	LAST_PUBLISHED_BASIC_SAVINGS,
	type Projected,
	projection,
	RETIREMENT_AGE,
	type Savings,
	type ScenarioName,
	type Side,
} from "#/projection";
import { SHARED_SALARY_WORDS } from "#/salary/shared/words";
import {
	clear,
	isStale,
	type Loaded,
	load,
	SAVINGS_NOW_MAX,
	type SavingsBand,
	type SavingsNow,
	saveMapParts,
	today,
} from "#/salary/storage";
import { useErrorTiming, useSettled } from "#/salary/timing";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { MAP_WORDS } from "./words";

const SAVINGS_KINDS: readonly Savings[] = ["conventional", "syariah"];

/** W3: each side's signal tone, the same in every language; its words are `SIGNAL`. */
const TONE: Record<Side, SignalTone> = {
	"above-all": "clear",
	"below-all": "concern",
	depends: "none",
};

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

/**
 * The saved Details, if they're whole and valid (storage can hold anything), with the savings
 * figure saved with them. With storage blocked, this tab's copy.
 */
function savedDetails(loaded: Loaded): {
	details: Details;
	savingsNow: SavingsNow | null;
	savingsType: Savings;
} | null {
	if (loaded.kind === "empty" || loaded.saved === null) return null;
	const { salary, age, status, children, savingsNow, savingsType } =
		loaded.saved;
	const input = { salary, age, status, children };
	return isComplete(input) ? { details: input, savingsNow, savingsType } : null;
}

const okSavings = (value: Sen | null) =>
	value === null || (value >= 0 && value <= SAVINGS_NOW_MAX);

const bandAt = (age: number): SavingsBand =>
	age >= ALL_COUNTED_FROM_AGE ? "55-to-59" : "under-55";

/** "Cleared from this device", which focus moves to after Clear. */
const CLEARED_ID = "cleared";

/**
 * Your map (spec #85, #88): EPF retirement savings at 60 from the saved Details and EPF retirement
 * savings now, next to EPF's Basic Savings, with one signal. The savings figure is saved with the
 * Details on this device (#89), and "Clear saved details" clears them all, as on Salary.
 */
export function MapScreen() {
	const { DEVICE, PRIVACY } = useWords(SHARED_SALARY_WORDS);
	const { PAGE } = useWords(MAP_WORDS);
	const href = usePageHref();
	const proto = usePrefillPrototype();
	const [loaded] = useState(load);
	const [restored, setRestored] = useState(() => savedDetails(loaded));
	const details = restored?.details ?? null;
	const blocked = loaded.kind === "blocked";
	const [cleared, setCleared] = useState(false);
	// Clear is offered while there's a saved record, or this tab's copy of one (storage full). Never
	// with storage blocked: there's nothing saved to clear, as on Salary.
	const canClear = loaded.kind === "saved" && !cleared;

	// Focus goes to "Cleared from this device" once it's on the page, as on Salary.
	useEffect(() => {
		if (cleared) document.getElementById(CLEARED_ID)?.focus();
	}, [cleared]);
	// The calendar year picks Basic Savings at 60 and names the year of turning 60.
	const year = new Date().getFullYear();
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader current="map" wordmark={<Wordmark href={href("/")} />} />
			{proto.placement === "A" ? <BannerBand state={proto.state} /> : null}
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6">
				<div className="flex flex-col items-start gap-2">
					<Link
						href={href("/salary")}
						className="min-h-11 items-center text-small"
					>
						<ArrowLeft aria-hidden="true" className="size-4 self-center" />
						{PAGE.back}
					</Link>
					<h1 className="font-display text-title-lg">{PAGE.heading}</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
				</div>
				{proto.placement === "B" ? <BannerCard state={proto.state} /> : null}
				{cleared ? (
					<div id={CLEARED_ID} tabIndex={-1} className="outline-none">
						<InlineAlert tone="positive" title={DEVICE.cleared} />
					</div>
				) : null}
				{details === null ? (
					<EmptyState />
				) : details.age >= RETIREMENT_AGE ? (
					<SixtyOrOver from75={details.age >= EPF_STOPS_AT_AGE} />
				) : (
					<Projection
						details={details}
						savedSavings={restored?.savingsNow ?? null}
						savedType={restored?.savingsType ?? "conventional"}
						year={year}
					/>
				)}
				<div className="flex flex-col items-start gap-1 border-t border-line-neutral pt-(--gap-stack)">
					<p className="text-small text-content-secondary">
						{blocked ? PRIVACY.blocked : PRIVACY.saved}
					</p>
					{canClear ? (
						<Button
							variant="tertiary"
							onPress={() => {
								clear();
								setRestored(null);
								setCleared(true);
							}}
						>
							{DEVICE.clear}
						</Button>
					) : null}
				</div>
			</main>
			<SiteFooter />
			{proto.placement === "C" ? <BannerBar state={proto.state} /> : null}
			{proto.placement ? <PrefillSwitcher current={proto.placement} /> : null}
		</div>
	);
}

function EmptyState() {
	const { STATES } = useWords(MAP_WORDS);
	const href = usePageHref();
	return (
		<Card>
			<MapSketch drawIn={false} className="w-40 max-w-full" />
			<h2 className="text-title-sm">{STATES.empty.title}</h2>
			<p className="text-body text-content-secondary">{STATES.empty.body}</p>
			<div>
				<Link href={href("/salary")} className="min-h-11 items-center">
					{STATES.empty.link}
				</Link>
			</div>
		</Card>
	);
}

function SixtyOrOver({ from75 }: { from75: boolean }) {
	const { MEASURE_TITLE, STATES } = useWords(MAP_WORDS);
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
function Projection({
	details,
	savedSavings,
	savedType,
	year,
}: {
	details: Details;
	/** The figure saved with the Details, if any (#89). */
	savedSavings: SavingsNow | null;
	/** The Option saved with the Details (#90). */
	savedType: Savings;
	year: number;
}) {
	const { FIELD, STATES } = useWords(MAP_WORDS);
	const band = bandAt(details.age);
	const [savings, setSavings] = useState<Sen | null>(
		savedSavings?.amount ?? null,
	);
	const timing = useErrorTiming();
	const settled = useSettled(savings);
	// The projection follows the settled figure, and stays on the last one that was allowed.
	const [shown, setShown] = useState<Sen | null>(savedSavings?.amount ?? null);
	if (okSavings(settled) && shown !== settled) setShown(settled);
	// What's saved: the restored figure until the person edits it, then each allowed figure the
	// field has held for the pause since the last keystroke, with today's date and age band. Until
	// then, and for an over-limit figure, the last one stays with its own date and band (#61;
	// CR89-1). Retyping the same amount and letting it settle confirms it: today's date.
	const [edits, setEdits] = useState(0);
	// An empty field settles at once in `useSettled`; counting keystrokes makes it wait too.
	const held = useSettled(edits) === edits;
	const [entry, setEntry] = useState<SavingsNow | null>(savedSavings);
	if (edits > 0 && held && okSavings(savings)) {
		const next: SavingsNow | null =
			savings === null ? null : { amount: savings, band, enteredOn: today() };
		const same =
			next === null
				? entry === null
				: entry !== null &&
					entry.amount === next.amount &&
					entry.band === next.band &&
					entry.enteredOn === next.enteredOn;
		if (!same) setEntry(next);
	}
	const edited = edits > 0;
	useEffect(() => {
		if (edited) saveMapParts({ savingsNow: entry });
	}, [edited, entry]);

	// The Option (#90): which dividend record the scenarios use. Saved as soon as it's chosen.
	const [kind, setKind] = useState<Savings>(savedType);

	const overLimit = !okSavings(savings) && timing.timing !== "hidden";
	const result = projection(details, shown, { savings: kind, year });
	const from55 = band === "55-to-59";
	// Entered before 55 and the age is now 55 to 59: the note stays until the figure is edited.
	const turned55 =
		entry !== null && entry.band === "under-55" && band === "55-to-59";
	const headingId = useId();
	const enteredId = useId();
	const turned55Id = useId();
	// The help, then the date and the note: heard on tabbing into the field (QA89-4).
	const describedBy =
		[entry !== null && enteredId, turned55 && turned55Id]
			.filter(Boolean)
			.join(" ") || undefined;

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
						maxValue={SAVINGS_NOW_MAX}
						onLiveChange={(value) => {
							setSavings(value);
							setEdits((n) => n + 1);
							timing.onEdit();
						}}
						onBlur={leave}
						onKeyDown={(event) => {
							if (event.key === "Enter") leave();
						}}
						isInvalid={overLimit}
						errorMessage={overLimit ? FIELD.overLimit : undefined}
						aria-describedby={describedBy}
						className="max-w-sm"
					/>
					{entry !== null ? (
						<p id={enteredId} className="text-small text-content-secondary">
							{FIELD.entered(entry.enteredOn, isStale(entry.enteredOn))}
						</p>
					) : null}
					{turned55 ? (
						<InlineAlert
							id={turned55Id}
							tone="neutral"
							title={FIELD.turned55}
						/>
					) : null}
					<RadioGroup
						label={FIELD.savings.label}
						variant="segmented"
						stackWhenNarrow
						value={kind}
						onChange={(value) => {
							const chosen = value as Savings;
							setKind(chosen);
							saveMapParts({ savingsType: chosen });
						}}
						className="max-w-sm"
					>
						{SAVINGS_KINDS.map((k) => (
							<Radio key={k} value={k}>
								{FIELD.savings[k]}
							</Radio>
						))}
					</RadioGroup>
				</Card>
			</section>
			{result.reason === null ? (
				<>
					<Measure
						result={result}
						yearAt60={year + (RETIREMENT_AGE - details.age)}
					/>
					<Working result={result} salary={details.salary} savings={kind} />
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
	const { CONTROLS } = useWords(SITE_WORDS);
	const { WORKING } = useWords(MAP_WORDS);
	const { publisher, checkedOn, href } = DATA_SOURCES[file];
	return (
		<SourceNote
			publisher={WORKING.sources.publisher(publisher)}
			title={title}
			checkedOn={checkedOn}
			href={href}
			sourceLabel={CONTROLS.source}
			checkedLabel={CONTROLS.checked}
			newTabLabel={CONTROLS.newTab}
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
	const {
		basicSavingsLine,
		CHART,
		condition,
		ESTIMATE,
		figure,
		MEASURE_TITLE,
		SIGNAL,
		WORKING,
	} = useWords(MAP_WORDS);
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
				signal={{ tone: TONE[side], label: SIGNAL[side] }}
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
	const { CHART } = useWords(MAP_WORDS);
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

function Working({
	result,
	salary,
	savings,
}: {
	result: Projected;
	salary: Sen;
	savings: Savings;
}) {
	const { WORKING } = useWords(MAP_WORDS);
	const { prices } = DATA_SOURCES;
	const { scenarios } = result;
	// The years the chosen record's scenarios come from: Syariah savings began in 2017.
	const dividendYears = DIVIDEND_YEARS[savings];
	const notes = [
		["dividends", WORKING.sources.dividends(savings, dividendYears)],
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
							savings,
							dividendYears,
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

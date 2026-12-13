import { useEffect, useId, useRef, useState } from "react";
import {
	AmountTable,
	Card,
	formatRinggit,
	Link,
	NumberField,
	ProjectionChart,
	ResultFigure,
	SourceNote,
	Wordmark,
} from "#/design-system";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { MAP_WORDS } from "#/map/words";
import {
	ALL_COUNTED_FROM_AGE,
	DATA_SOURCES,
	shownAmount,
	type Tiers,
} from "#/projection";
import { salaryStorageKey } from "#/salary/storage";
import { useSettled } from "#/salary/timing";
import { watchFits } from "#/site/fits-window";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "#/what-you-own/break-after-commas";
import { loadOwn } from "#/what-you-own/epf-store";
import { withFigures } from "#/what-you-own/form-parts";
import { savedSettings, withEpfAge } from "#/what-you-own/projections";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { MEDIAN_WAGE } from "./data";
import {
	type EpfPart,
	SIMULATOR_DEFAULTS,
	type Simulated,
	type Simulation,
	type SimulatorSettings,
	simulate,
} from "./project";
import {
	loadSimulator,
	type SavedSimulator,
	saveSimulator,
	settingFits,
	simulatorStorageKey,
} from "./storage";
import { SIMULATOR_WORDS } from "./words";

const NOTE = "text-small text-content-secondary";

/** How long the result must stay the same before a screen reader hears it (CR317-12). */
const ANNOUNCE_AFTER_MS = 800;

/** A projected amount as shown: to the nearest RM1,000, as Your map's (W1; PM317-5). */
const shown = (sen: number) => shownAmount(sen);

/**
 * The Simulator (#317; spec #306 stories 66 to 83; ADR-0011; layout B, #284): the person's own
 * retirement age, salary increase and inflation, and every What you own entry that projects, added
 * up at that age in today's money, with a range, a chart and a table by age. On laptop the settings
 * sit beside the result and stay in view while they fit the window; on phones they come first.
 *
 * Settings are saved on the device as they're typed, once they pass their checks (./storage.ts),
 * and only the ones the person changed (CR317-4); the retirement age only once it's above the age,
 * or when the field is left, so a half-typed "6" isn't kept (CR317-11).
 * No colour says whether a figure is good or bad, and nothing works out what would reach an amount
 * (ADR-0001, ADR-0011). Include boxes, what-if figures and the amount to compare with are #318's.
 */
export function SimulatorScreen() {
	const { PAGE, NO_SALARY } = useWords(SIMULATOR_WORDS);
	const href = usePageHref();
	const [own, setOwn] = useState(loadOwn);
	// The age, salary and EPF's dividend record, from Salary's saved details (What you own's).
	const [base, setBase] = useState(savedSettings);
	const [kept, setKept] = useState(loadSimulator);
	// The calendar year as the page opens: picks Basic Savings at 60.
	const [year] = useState(() => new Date().getFullYear());
	// Raised when the settings change from outside (another tab, Clear saved details), so the fields
	// show what's kept now.
	const [outside, setOutside] = useState(0);
	// Whether the person has changed a setting here: from then on the result is announced.
	const [changed, setChanged] = useState(false);

	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			if (
				event.key !== null &&
				event.key !== whatYouOwnStorageKey &&
				event.key !== salaryStorageKey &&
				event.key !== simulatorStorageKey
			)
				return;
			setOwn(loadOwn());
			setBase(savedSettings());
			if (event.key === null || event.key === simulatorStorageKey) {
				setKept(loadSimulator());
				setOutside((n) => n + 1);
			}
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	const settings: SimulatorSettings = {
		...SIMULATOR_DEFAULTS,
		...kept.settings,
	};
	// Only what the person changed is kept: a setting left alone, or put back to its default,
	// follows its default (CR317-4, RE317-4).
	const change = (next: Partial<SavedSimulator>) => {
		const all: Partial<SavedSimulator> = { ...kept.settings, ...next };
		saveSimulator(
			Object.fromEntries(
				Object.entries(all).filter(
					([key, value]) =>
						value !== SIMULATOR_DEFAULTS[key as keyof SimulatorSettings],
				),
			) as Partial<SavedSimulator>,
		);
		setKept(loadSimulator());
		setChanged(true);
	};
	const person = withEpfAge(base, own.items);
	const result = simulate(
		{
			items: own.items,
			age: person.age,
			details: person.details,
			savings: person.savings,
			rulesYear: person.rulesYear,
			year,
		},
		settings,
	);
	const noSalary = (
		<NoSalaryCard
			title={NO_SALARY.title}
			line={NO_SALARY.line}
			button={NO_SALARY.button}
		/>
	);

	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				current="simulator"
				wordmark={<Wordmark href={href("/")} />}
			/>
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 lg:max-w-6xl">
				<div className="flex max-w-2xl flex-col gap-2">
					<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
						{PAGE.heading}
					</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
					<p className={NOTE}>{PAGE.privacy}</p>
				</div>
				{person.age === null ? (
					// No age saved anywhere: nothing shows until Salary has one (QA317-1).
					<NoSalaryCard
						title={NO_SALARY.title}
						line={NO_SALARY.noAge}
						button={NO_SALARY.button}
					/>
				) : (
					<div className="flex flex-col gap-6 lg:grid lg:grid-cols-3 lg:items-start lg:gap-x-8">
						<Settings
							key={outside}
							age={person.age}
							settings={settings}
							withSalary={person.details !== null}
							note={kept.newer ? "newer" : kept.blocked ? "blocked" : null}
							onChange={change}
						/>
						<div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
							{person.details === null ? noSalary : null}
							<Announcer result={result} on={changed} />
							{result.state === "projected" ? (
								<Result result={result} year={year} announce={changed} />
							) : (
								<NoProjection
									retire={settings.retire}
									reason={
										result.state === "not-above" ? "not-above" : "nothing"
									}
								/>
							)}
						</div>
					</div>
				)}
			</main>
			<SiteFooter />
		</div>
	);
}

/** A rate typed as a percent, in basis points; null when empty. */
const toBasisPoints = (n: number | null) =>
	n === null || Number.isNaN(n) ? null : Math.round(n * 10_000);

const PERCENT = {
	style: "percent",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
} as const;

/**
 * The settings (copy §11): retirement age, salary increase (with a salary saved) and inflation, each
 * saved once it passes its check, and the rules line. A value that doesn't pass shows its error and
 * isn't saved; the result keeps the last one that did. From `lg` the card stays in view while it
 * fits the window, as What you own's net worth card does.
 */
function Settings({
	age,
	settings,
	withSalary,
	note,
	onChange,
}: {
	age: number;
	settings: SimulatorSettings;
	withSalary: boolean;
	/** Why a change isn't kept: storage blocked or full, or a newer build's record (QA317-3). */
	note: "blocked" | "newer" | null;
	onChange: (next: Partial<SavedSimulator>) => void;
}) {
	const { PAGE, SETTINGS, SOURCES } = useWords(SIMULATOR_WORDS);
	const { WORKING } = useWords(MAP_WORDS);
	const headingId = useId();
	// What's typed that doesn't pass, by setting: its error shows until it does.
	const [wrong, setWrong] = useState<
		Partial<Record<keyof SavedSimulator, true>>
	>({});
	const typed = (
		key: keyof SavedSimulator,
		value: number | null,
		live = false,
	) => {
		// Empty while typing: nothing is saved, and no error until the field is left.
		if (value === null) return;
		// A retirement age not above the age, while typing, may be the first digit of one that is
		// ("6" of "65"): it waits for the field to be left (CR317-11).
		if (live && key === "retire" && settingFits(key, value) && value <= age)
			return;
		if (settingFits(key, value)) {
			setWrong((was) =>
				Object.fromEntries(
					Object.entries(was).filter(([each]) => each !== key),
				),
			);
			if (value !== settings[key]) onChange({ [key]: value });
		} else setWrong((was) => ({ ...was, [key]: true }));
	};
	const left = (key: keyof SavedSimulator, value: number | null) => {
		if (value === null) setWrong((was) => ({ ...was, [key]: true }));
		else typed(key, value);
	};

	const wide = useMediaQuery(LG_QUERY);
	const [fits, setFits] = useState(true);
	const card = useRef<HTMLElement>(null);
	useEffect(() => {
		if (!card.current || !wide) return;
		return watchFits(card.current, setFits);
	}, [wide]);
	const { prices } = DATA_SOURCES;

	return (
		<section
			ref={card}
			aria-labelledby={headingId}
			data-sticks={wide && fits ? "" : undefined}
			className={wide && fits ? "lg:sticky lg:top-8 lg:z-10" : undefined}
		>
			<Card className="flex flex-col gap-5">
				<h2
					id={headingId}
					className="hyphens-auto font-display text-title-sm wrap-break-word"
				>
					{SETTINGS.heading}
				</h2>
				<NumberField
					label={SETTINGS.retire}
					description={SETTINGS.retireHelp(age)}
					defaultValue={settings.retire}
					formatOptions={{ maximumFractionDigits: 0 }}
					onLiveChange={(n) => typed("retire", n, true)}
					onChange={(n) => left("retire", Number.isNaN(n) ? null : n)}
					isInvalid={wrong.retire === true}
					errorMessage={SETTINGS.retireError}
					data-setting="retire"
				/>
				{withSalary ? (
					<div className="flex flex-col gap-2">
						<NumberField
							label={SETTINGS.raise}
							description={SETTINGS.raiseHelp(
								MEDIAN_WAGE.amount,
								MEDIAN_WAGE.year,
							)}
							defaultValue={settings.raise / 10_000}
							formatOptions={PERCENT}
							onLiveChange={(n) => typed("raise", toBasisPoints(n))}
							onChange={(n) => left("raise", toBasisPoints(n))}
							isInvalid={wrong.raise === true}
							errorMessage={SETTINGS.raiseError}
							data-setting="raise"
						/>
						{/* Only while the rise is below inflation, when it's true (RE317-3). */}
						{settings.raise < settings.inflation ? (
							<p className={NOTE} data-line="raise-note">
								{SETTINGS.raiseNote}
							</p>
						) : null}
						<Source
							publisher={WORKING.sources.publisher("DOSM")}
							title={SOURCES.wages(MEDIAN_WAGE.year)}
							// Unopened (dosm.gov.my refuses the sandbox): no checked date (CR317-5).
							checkedOn={
								MEDIAN_WAGE.unopened ? undefined : MEDIAN_WAGE.checkedOn
							}
							href={MEDIAN_WAGE.href}
						/>
					</div>
				) : null}
				<div className="flex flex-col gap-2">
					<NumberField
						label={SETTINGS.inflation}
						description={SETTINGS.inflationHelp(
							SIMULATOR_DEFAULTS.inflation,
							prices.coversYears,
						)}
						defaultValue={settings.inflation / 10_000}
						formatOptions={PERCENT}
						onLiveChange={(n) => typed("inflation", toBasisPoints(n))}
						onChange={(n) => left("inflation", toBasisPoints(n))}
						isInvalid={wrong.inflation === true}
						errorMessage={SETTINGS.inflationError}
						data-setting="inflation"
					/>
					<Source
						publisher={WORKING.sources.publisher(prices.publisher)}
						title={WORKING.sources.prices(prices.coversYears)}
						checkedOn={prices.checkedOn}
						href={prices.href}
					/>
				</div>
				<p className={NOTE}>{SETTINGS.rules}</p>
				{note ? (
					<p className={NOTE} data-note={note}>
						{note === "newer" ? PAGE.newer : PAGE.blocked}
					</p>
				) : null}
			</Card>
		</section>
	);
}

/** A source note in the site's words. */
function Source(props: {
	publisher: string;
	title: string;
	checkedOn: string | undefined;
	href: string;
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<SourceNote
			{...props}
			sourceLabel={CONTROLS.source}
			checkedLabel={CONTROLS.checked}
			newTabLabel={CONTROLS.newTab}
		/>
	);
}

/**
 * In the result's place: the age has reached the retirement age (never changed for the person,
 * ADR-0011), or nothing on What you own projects.
 */
function NoProjection({
	retire,
	reason,
}: {
	retire: number;
	reason: "not-above" | "nothing";
}) {
	const { CHART, RESULT, NOTHING } = useWords(SIMULATOR_WORDS);
	const href = usePageHref();
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} data-result={reason}>
			<Card className="flex flex-col gap-3">
				<h2
					id={headingId}
					className="hyphens-auto font-display text-title-sm wrap-break-word"
				>
					{CHART.label(retire)}
				</h2>
				{reason === "not-above" ? (
					<p className="text-body">{RESULT.notAbove}</p>
				) : (
					<>
						<p className="text-body">{NOTHING.line}</p>
						<Link href={href("/what-you-own")} className="self-start">
							{NOTHING.link}
						</Link>
					</>
				)}
			</Card>
		</section>
	);
}

/**
 * Once the person has changed a setting, what screen readers hear when the result has no figure:
 * the age not above the retirement age, or nothing to project. The figure announces itself
 * (ResultFigure). Polite, and only once the result has stayed the same for a moment (CR317-12).
 */
function Announcer({ result, on }: { result: Simulation; on: boolean }) {
	const { RESULT, NOTHING } = useWords(SIMULATOR_WORDS);
	const text = !on
		? ""
		: result.state === "not-above"
			? RESULT.notAbove
			: result.state === "nothing"
				? NOTHING.line
				: "";
	const settled = useSettled(text, ANNOUNCE_AFTER_MS);
	return (
		// biome-ignore lint/a11y/useSemanticElements: an <output> isn't announced reliably as a live region; role="status" is.
		<div role="status" className="sr-only" data-announce="">
			{settled}
		</div>
	);
}

/** The ages in the table: now, every fifth age, 55 and the retirement age. */
function tableAges({ age, retire }: Simulated): number[] {
	const ages = new Set([age, retire]);
	for (let a = age + 1; a < retire; a++)
		if (a % 5 === 0 || a === ALL_COUNTED_FROM_AGE) ages.add(a);
	return [...ages].sort((a, b) => a - b);
}

/**
 * The result (copy §12): the total at the retirement age in today's money, its range and ringgit
 * of that year; EPF's lines; the chart, its key and, at 60 only, EPF's benchmarks with their source;
 * the table by age; and brand.md's estimate line.
 */
function Result({
	result,
	year,
	announce,
}: {
	result: Simulated;
	/** The calendar year now: the retirement age's year is `years` on. */
	year: number;
	/** Whether the figure is announced when it first shows: after a change here (CR317-12). */
	announce: boolean;
}) {
	const { CHART, RESULT } = useWords(SIMULATOR_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const { age, retire, at, epf, tiers } = result;
	// Every projected amount as shown, to RM1,000; the first age is the values as typed (W4 rule 1).
	const path = result.path.map((point, i) =>
		i === 0
			? point
			: {
					age: point.age,
					low: shown(point.low),
					median: shown(point.median),
					high: shown(point.high),
				},
	);
	const epfPath = epf?.path.map((sen, i) => (i === 0 ? sen : shown(sen)));
	const ages = tableAges(result);
	const keys = [
		CHART.key,
		epf ? CHART.keyAlso : null,
		age < ALL_COUNTED_FROM_AGE && retire > ALL_COUNTED_FROM_AGE
			? CHART.key55
			: null,
		tiers ? CHART.keyTiers(tiers.basic.year) : null,
	].filter((line) => line !== null);
	return (
		<>
			<ResultFigure
				label={RESULT.at(retire)}
				amount={shown(at.median)}
				whole
				headingLevel={2}
				figure="total"
				announceFirst={announce}
				announceAfterMs={ANNOUNCE_AFTER_MS}
				context={
					<div className="flex flex-col gap-1">
						<p
							data-figure="range"
							data-low={shown(at.low)}
							data-high={shown(at.high)}
						>
							{withFigures(RESULT.range(shown(at.low), shown(at.high)))}
						</p>
						<p
							data-figure="nominal"
							data-sen={shown(result.ringgitOfTheYear.median)}
						>
							{withFigures(
								RESULT.nominal(
									shown(result.ringgitOfTheYear.median),
									year + result.years,
								),
							)}
						</p>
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
					<h2
						id={headingId}
						className="hyphens-auto font-display text-title-sm wrap-break-word"
					>
						{CHART.label(retire)}
					</h2>
					<ProjectionChart
						points={path}
						also={epfPath ? { amounts: epfPath, label: CHART.also } : undefined}
						// EPF's tiers are short marks at 60, beside EPF's own line, never across the
						// total (PM317-1; the prototype's, #284), labelled clear of every line (QA317-2).
						tierPlacement="end"
						tiers={tiers ? tierMarks(tiers, CHART.tiers) : []}
						markAge={ALL_COUNTED_FROM_AGE}
						label={CHART.label(retire)}
						startLabel={CHART.start(age)}
						endLabel={CHART.end(retire)}
						lineLabels={CHART.lines}
						tableCaption={CHART.table.caption}
						tableColumns={CHART.table.columns}
						readerLabel={CHART.reader}
						ageLabel={CHART.age}
						reading={(reading) => CHART.reading(reading, reading.age > age)}
						hiddenTable={false}
					/>
					<ul className={`${NOTE} flex flex-col gap-1`} data-chart-key="">
						{keys.map((line) => (
							<li key={line}>{line}</li>
						))}
					</ul>
					{tiers && epf ? (
						<Benchmarks
							tiers={tiers}
							epf={epf}
							yourMap={result.yourMap}
							from55={age >= ALL_COUNTED_FROM_AGE}
						/>
					) : null}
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
					<div className="flex flex-col gap-2">
						{/* For sight: the table's caption names it for screen readers (CR317-13). */}
						<p aria-hidden="true" className="text-body font-semibold">
							{CHART.table.caption}
						</p>
						<AmountTable
							caption={CHART.table.caption}
							rowHeader={CHART.table.columns.age}
							columns={[
								{ id: "low", label: CHART.table.columns.low },
								{ id: "median", label: CHART.table.columns.median },
								{ id: "high", label: CHART.table.columns.high },
							]}
							rows={ages.map((rowAge) => {
								const point = path[rowAge - age];
								return {
									id: String(rowAge),
									label: String(rowAge),
									amounts: {
										low: point.low,
										median: point.median,
										high: point.high,
									},
								};
							})}
							figures
							breakable
							whole
						/>
					</div>
					<p className={NOTE}>{RESULT.estimate}</p>
				</Card>
			</section>
		</>
	);
}

/**
 * EPF's tiers as the chart's short marks at 60: named, in short form, or only the amount on a narrow
 * chart, where the list under it names them.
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
function Benchmarks({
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
	const source = DATA_SOURCES.basicSavings;
	const rows = [
		["basic", tiers.basic.amount],
		["adequate", tiers.adequate],
		["enhanced", tiers.enhanced],
	] as const;
	return (
		<div className="flex flex-col gap-2" data-benchmarks="">
			<h3 className="text-body font-semibold">
				{RESULT.benchmarkSource(tiers.basic.year)}
			</h3>
			<dl className="flex flex-col gap-1 text-small">
				{rows.map(([key, amount]) => (
					<div key={key} className="flex flex-wrap justify-between gap-x-3">
						<dt className="text-content-secondary">{RESULT.benchmarks[key]}</dt>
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
		</div>
	);
}

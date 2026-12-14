import { type Ref, useEffect, useId, useRef, useState } from "react";
import {
	AmountTable,
	Button,
	Card,
	Checkbox,
	Disclosure,
	formatRinggit,
	Link,
	MoneyField,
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
	DIVIDEND_YEARS,
	type Savings,
	shownAmount,
	type Tiers,
} from "#/projection";
import { SCHEME_RECORDS } from "#/projection/schemes";
import { salaryStorageKey } from "#/salary/storage";
import { useSettled } from "#/salary/timing";
import { watchFits } from "#/site/fits-window";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "#/what-you-own/break-after-commas";
import { EPF_HASH, editHash } from "#/what-you-own/epf";
import { loadOwn } from "#/what-you-own/epf-store";
import { withFigures } from "#/what-you-own/form-parts";
import { isMarketKind, OWN_RATE_MAX, ownRateMin } from "#/what-you-own/index";
import { savedSettings, withEpfAge } from "#/what-you-own/projections";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { WHAT_YOU_OWN_WORDS } from "#/what-you-own/words";
import { MEDIAN_WAGE } from "./data";
import { COMPARE_MAX, EXTRA_MAX } from "./limits";
import {
	type EpfPart,
	type Part,
	reachedAt,
	SIMULATOR_DEFAULTS,
	type Simulated,
	type Simulation,
	type SimulatorSettings,
	simulate,
	type WhatIf,
	type WhatIfs,
} from "./project";
import {
	loadSimulator,
	type NumberSetting,
	type PartKey,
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
 * (ADR-0001, ADR-0011). #318 adds the amount to compare with, what's in it with an include box per
 * entry (saved with the settings) and what-if figures, which are never saved anywhere.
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
	// The what-if figures (#318; #284, 9; ADR-0011): this page view's only, never saved anywhere,
	// so they're gone once the page closes. `tries` remounts their fields when they're put back.
	const [whatIfs, setWhatIfs] = useState<WhatIfs>({});
	const [tries, setTries] = useState(0);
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
		whatIfs,
	);
	const parts =
		result.state === "projected" || result.state === "nothing"
			? result.parts
			: null;
	// Only what the person changed is kept: a setting left alone, or put back to its default,
	// follows its default (CR317-4, RE317-4). An include box left off for an entry that's gone isn't
	// kept (#318).
	const change = (next: Partial<SavedSimulator>) => {
		const all: Partial<SavedSimulator> = { ...kept.settings, ...next };
		const keys = new Set<PartKey>(parts?.map((part) => part.key) ?? []);
		const off = (all.off ?? []).filter(
			(key) => parts === null || keys.has(key),
		);
		saveSimulator({
			...Object.fromEntries(
				(["retire", "raise", "inflation"] as const)
					.filter(
						(key) =>
							all[key] !== undefined && all[key] !== SIMULATOR_DEFAULTS[key],
					)
					.map((key) => [key, all[key]]),
			),
			...(all.compare ? { compare: all.compare } : {}),
			...(off.length > 0 ? { off } : {}),
		});
		setKept(loadSimulator());
		setChanged(true);
	};
	const include = (key: PartKey, on: boolean) =>
		change({
			off: on
				? settings.off.filter((each) => each !== key)
				: [...settings.off, key],
		});
	const tryOut = (key: PartKey, next: WhatIf) => {
		setWhatIfs((was) => {
			const merged: WhatIf = { ...was[String(key)], ...next };
			const rest = Object.fromEntries(
				Object.entries(was).filter(([each]) => each !== String(key)),
			);
			const given = Object.fromEntries(
				Object.entries(merged).filter(([, value]) => value !== undefined),
			);
			return Object.keys(given).length === 0
				? rest
				: { ...rest, [String(key)]: given };
		});
		setChanged(true);
	};
	const tried = Object.keys(whatIfs).length > 0;
	// Puts every what-if figure back; focus goes to the list's heading, as the button goes.
	const listHeading = useRef<HTMLHeadingElement>(null);
	const backToOwn = () => {
		setWhatIfs({});
		setTries((n) => n + 1);
		setChanged(true);
	};
	useEffect(() => {
		if (tries > 0) listHeading.current?.focus();
	}, [tries]);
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
							tried={tried}
							onChange={change}
							onBack={backToOwn}
						/>
						<div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
							{person.details === null ? noSalary : null}
							<Announcer result={result} on={changed} />
							{result.state === "projected" ? (
								<Result
									result={result}
									year={year}
									announce={changed}
									compare={settings.compare}
								/>
							) : (
								<NoProjection
									retire={settings.retire}
									reason={
										result.state === "not-above"
											? "not-above"
											: result.state === "nothing" && result.reason === "off"
												? "off"
												: "nothing"
									}
								/>
							)}
							{parts && parts.length > 0 ? (
								<Parts
									key={tries}
									parts={parts}
									retire={settings.retire}
									savings={person.savings}
									headingRef={listHeading}
									whatIfs={whatIfs}
									onInclude={include}
									onTry={tryOut}
								/>
							) : null}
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
	tried,
	onChange,
	onBack,
}: {
	age: number;
	settings: SimulatorSettings;
	withSalary: boolean;
	/** Why a change isn't kept: storage blocked or full, or a newer build's record (QA317-3). */
	note: "blocked" | "newer" | null;
	/** Whether any what-if figure is set: "Go back to What you own's figures" shows (#318). */
	tried: boolean;
	onChange: (next: Partial<SavedSimulator>) => void;
	onBack: () => void;
}) {
	const { PAGE, SETTINGS, SOURCES } = useWords(SIMULATOR_WORDS);
	const { WORKING } = useWords(MAP_WORDS);
	const headingId = useId();
	// What's typed that doesn't pass, by setting: its error shows until it does.
	const [wrong, setWrong] = useState<Partial<Record<NumberSetting, true>>>({});
	const fixed = (key: NumberSetting) =>
		setWrong((was) =>
			Object.fromEntries(Object.entries(was).filter(([each]) => each !== key)),
		);
	const typed = (
		key: Exclude<NumberSetting, "compare">,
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
			fixed(key);
			if (value !== settings[key]) onChange({ [key]: value });
		} else setWrong((was) => ({ ...was, [key]: true }));
	};
	const left = (
		key: Exclude<NumberSetting, "compare">,
		value: number | null,
	) => {
		if (value === null) setWrong((was) => ({ ...was, [key]: true }));
		else typed(key, value);
	};
	// The amount to compare with (#318): optional, so an empty field takes it off once it's left.
	// Saved once it passes its check; one that doesn't shows its error and isn't kept.
	const [compareField, setCompareField] = useState(0);
	const compareId = useId();
	// The button goes with the amount: focus goes to the field, now empty.
	useEffect(() => {
		if (compareField > 0) document.getElementById(compareId)?.focus();
	}, [compareField, compareId]);
	const compared = (sen: number | null, live = false) => {
		if (sen === null) {
			if (live) return;
			fixed("compare");
			if (settings.compare !== null) onChange({ compare: null });
			return;
		}
		if (settingFits("compare", sen)) {
			fixed("compare");
			if (sen !== settings.compare) onChange({ compare: sen });
		} else if (!live || sen > COMPARE_MAX)
			setWrong((was) => ({ ...was, compare: true }));
	};
	const removeCompare = () => {
		fixed("compare");
		onChange({ compare: null });
		setCompareField((n) => n + 1);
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
					<MoneyField
						key={compareField}
						id={compareId}
						label={SETTINGS.compare}
						description={SETTINGS.compareHelp}
						defaultValue={settings.compare ?? undefined}
						maxValue={COMPARE_MAX}
						onLiveChange={(sen) => compared(sen, true)}
						onChange={(sen) => compared(sen)}
						isInvalid={wrong.compare === true}
						errorMessage={SETTINGS.compareError}
						data-setting="compare"
					/>
					{settings.compare !== null ? (
						<Button
							variant="secondary"
							className="self-start"
							onPress={removeCompare}
						>
							{SETTINGS.compareRemove}
						</Button>
					) : null}
				</div>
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
				{tried ? (
					<Button
						variant="secondary"
						className="self-start"
						onPress={onBack}
						data-reset=""
					>
						{SETTINGS.reset}
					</Button>
				) : null}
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
 * ADR-0011), nothing on What you own projects, or every include box is off (#318).
 */
function NoProjection({
	retire,
	reason,
}: {
	retire: number;
	reason: "not-above" | "nothing" | "off";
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
				) : reason === "off" ? (
					<p className="text-body">{RESULT.allOff}</p>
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
				? result.reason === "off"
					? RESULT.allOff
					: NOTHING.line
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
	compare,
}: {
	result: Simulated;
	/** The calendar year now: the retirement age's year is `years` on. */
	year: number;
	/** Whether the figure is announced when it first shows: after a change here (CR317-12). */
	announce: boolean;
	/** The amount to compare with, or null (#318). */
	compare: number | null;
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
	// The first age the total, as shown, reaches the amount to compare with: a fact, with no colour
	// and nothing about what would reach it (ADR-0011).
	const reached = compare === null ? null : reachedAt(path, compare);
	const keys = [
		CHART.key,
		epf ? CHART.keyAlso : null,
		compare === null ? null : CHART.keyCompare,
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
						{compare === null ? null : (
							<p data-line="compare" data-reached={reached ?? undefined}>
								{withFigures(RESULT.compare(compare))}{" "}
								{reached === null
									? RESULT.notReached(retire)
									: RESULT.reached(reached)}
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
						compare={
							compare === null
								? undefined
								: { label: CHART.yourAmount, amount: compare }
						}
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

/** An entry's own-rate limits, for its what-if rate: market items may go below 0% (#316). */
function rateLimits(part: Part): readonly [min: number, max: number] {
	const kind = part.item?.kind ?? "epf";
	return [isMarketKind(kind) ? ownRateMin(kind) : 0, OWN_RATE_MAX];
}

/**
 * What's in it (copy §13; spec #306 stories 73 to 75; #284, 7 and 9): every entry on What you own,
 * and EPF from the salary alone, in What you own's order. A projected entry has its include box;
 * each shows its value now, its amount a month, its basis and its figure at the retirement age,
 * with a link to change it on What you own. Each entry that can be projected has "Try other numbers
 * here": an extra amount a month and a rate, for this page only, never saved (ADR-0011). Things are
 * listed, never projected.
 */
function Parts({
	parts,
	retire,
	savings,
	headingRef,
	whatIfs,
	onInclude,
	onTry,
}: {
	parts: Part[];
	retire: number;
	savings: Savings;
	headingRef: Ref<HTMLHeadingElement>;
	whatIfs: WhatIfs;
	onInclude: (key: PartKey, on: boolean) => void;
	onTry: (key: PartKey, next: WhatIf) => void;
}) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} data-parts="">
			<Card className="flex flex-col gap-2">
				<h2
					id={headingId}
					ref={headingRef}
					tabIndex={-1}
					className="hyphens-auto font-display text-title-sm wrap-break-word outline-none"
				>
					{PARTS.heading}
				</h2>
				<ul className="flex flex-col">
					{parts.map((part) => (
						<PartRow
							key={String(part.key)}
							part={part}
							retire={retire}
							savings={savings}
							whatIf={whatIfs[String(part.key)] ?? {}}
							onInclude={onInclude}
							onTry={onTry}
						/>
					))}
				</ul>
			</Card>
		</section>
	);
}

/** One entry on the list (see `Parts`). */
function PartRow({
	part,
	retire,
	savings,
	whatIf,
	onInclude,
	onTry,
}: {
	part: Part;
	retire: number;
	savings: Savings;
	whatIf: WhatIf;
	onInclude: (key: PartKey, on: boolean) => void;
	onTry: (key: PartKey, next: WhatIf) => void;
}) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	const { itemName, PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const { key, item, state, basis } = part;
	const name = itemName(item?.kind ?? "epf", item?.name ?? "");
	const hash = item === null || key === "epf" ? EPF_HASH : editHash(item.id);
	const basisLine =
		state === "thing"
			? PARTS.thing
			: state === "needs-rate"
				? item?.kind === "fd"
					? PARTS.noDepositRate
					: PARTS.noRecord
				: basis === null
					? null
					: basis.basis === "record"
						? PARTS.record(
								PROJECTION.basis(
									basis.record,
									basis.classB,
									basis.record === "epf"
										? DIVIDEND_YEARS[savings]
										: SCHEME_RECORDS[basis.record].years,
								),
							)
						: basis.basis === "what-if"
							? PARTS.whatIf(basis.rate)
							: basis.basis === "deposit"
								? PARTS.deposit(basis.rate)
								: PARTS.own(basis.rate);
	const nowLine = `${PARTS.now(part.now)}${part.monthly > 0 ? PARTS.monthly(part.monthly) : ""}${part.extra > 0 ? PARTS.extra(part.extra) : ""}`;
	return (
		<li
			className="flex flex-col gap-1 border-b border-line-neutral py-3 last:border-b-0"
			data-part={String(key)}
			data-state={state}
			data-included={part.included ? "" : undefined}
		>
			{state === "projected" ? (
				<Checkbox
					isSelected={part.included}
					onChange={(on) => onInclude(key, on)}
					aria-label={PARTS.include(name)}
				>
					<span className="wrap-anywhere">{name}</span>
				</Checkbox>
			) : (
				<p className="text-body wrap-anywhere">{name}</p>
			)}
			<p className={NOTE} data-line="now">
				{withFigures(nowLine)}
			</p>
			{basisLine ? (
				<p className={NOTE} data-line="basis">
					{withFigures(basisLine)}
				</p>
			) : null}
			{part.at ? (
				<p className={NOTE} data-line="at" data-sen={shown(part.at.median)}>
					{withFigures(PARTS.at(retire, shown(part.at.median)))}
					{part.included ? null : ` ${PARTS.out}`}
				</p>
			) : null}
			<Link
				href={`${href("/what-you-own")}${hash}`}
				aria-label={PARTS.editLabel(name)}
				className="min-h-11 items-center self-start"
			>
				{PARTS.edit}
			</Link>
			{state === "thing" ? null : (
				<WhatIfFields
					part={part}
					whatIf={whatIf}
					onTry={(next) => onTry(key, next)}
				/>
			)}
		</li>
	);
}

/**
 * "Try other numbers here" for one entry (copy §13; #284, 9): an extra amount a month and a rate,
 * each used once it passes its check, for this page only. Nothing here is saved, and What you own
 * keeps its own figures (ADR-0011).
 */
function WhatIfFields({
	part,
	whatIf,
	onTry,
}: {
	part: Part;
	whatIf: WhatIf;
	onTry: (next: WhatIf) => void;
}) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	const [min, max] = rateLimits(part);
	const [wrong, setWrong] = useState<{ extra?: true; rate?: true }>({});
	const [open, setOpen] = useState(
		() => whatIf.extra !== undefined || whatIf.rate !== undefined,
	);
	const extra = (sen: number | null, live = false) => {
		if (sen === null) {
			if (!live) {
				setWrong(({ rate }) => (rate ? { rate } : {}));
				onTry({ extra: undefined });
			}
			return;
		}
		if (Number.isSafeInteger(sen) && sen >= 0 && sen <= EXTRA_MAX) {
			setWrong(({ rate }) => (rate ? { rate } : {}));
			onTry({ extra: sen === 0 ? undefined : sen });
		} else if (!live || sen > EXTRA_MAX)
			setWrong((was) => ({ ...was, extra: true }));
	};
	const rate = (bp: number | null, live = false) => {
		if (bp === null) {
			if (!live) {
				setWrong(({ extra: e }) => (e ? { extra: e } : {}));
				onTry({ rate: undefined });
			}
			return;
		}
		if (Number.isSafeInteger(bp) && bp >= min && bp <= max) {
			setWrong(({ extra: e }) => (e ? { extra: e } : {}));
			onTry({ rate: bp });
		} else if (!live || bp > max || bp < min)
			setWrong((was) => ({ ...was, rate: true }));
	};
	return (
		<Disclosure
			title={PARTS.tryOther}
			className="mt-1"
			isExpanded={open}
			onExpandedChange={setOpen}
		>
			{/* Only while open, as Commitments' fields in a panel: a closed panel's fields would be
			    hidden but focusable to some browsers (axe's aria-hidden-focus). The figures are the
			    page's, so closing and opening again loses none. */}
			{open ? (
				<div className="flex flex-col gap-3 pt-1">
					<MoneyField
						label={PARTS.extraLabel}
						defaultValue={whatIf.extra}
						maxValue={EXTRA_MAX}
						onLiveChange={(sen) => extra(sen, true)}
						onChange={(sen) => extra(sen)}
						isInvalid={wrong.extra === true}
						errorMessage={PARTS.extraError}
						data-what-if="extra"
					/>
					<NumberField
						label={PARTS.rateLabel}
						defaultValue={
							whatIf.rate === undefined ? undefined : whatIf.rate / 10_000
						}
						formatOptions={PERCENT}
						minValue={min / 10_000}
						onLiveChange={(n) => rate(toBasisPoints(n), true)}
						onChange={(n) => rate(toBasisPoints(n))}
						isInvalid={wrong.rate === true}
						errorMessage={PARTS.rateError(min, max)}
						data-what-if="rate"
					/>
					<p>{PARTS.note}</p>
				</div>
			) : null}
		</Disclosure>
	);
}

import { useEffect, useId, useRef, useState } from "react";
import {
	AmountTable,
	Button,
	Card,
	formatRinggit,
	Link,
	MoneyField,
	NumberField,
	ProjectionChart,
	ResultFigure,
	SourceNote,
	TwoColumnPage,
	Wordmark,
} from "#/design-system";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { MAP_WORDS } from "#/map/words";
import { editUnsavedLeftOut, readUnsaved } from "#/prefill/unsaved";
import { PREFILL_WORDS } from "#/prefill/words";
import {
	ALL_COUNTED_FROM_AGE,
	DATA_SOURCES,
	SHOWN_TO,
	shownAmount,
	type Tiers,
} from "#/projection";
import { PROJECTION_MAX } from "#/projection/item";
import { salaryStorageKey } from "#/salary/storage";
import { useSettled } from "#/salary/timing";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "#/what-you-own/break-after-commas";
import { loadOwn } from "#/what-you-own/epf-store";
import { withFigures } from "#/what-you-own/form-parts";
import { shownItems } from "#/what-you-own/from-link";
import { savedSettings, withEpfAge } from "#/what-you-own/projections";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { MEDIAN_WAGE } from "./data";
import { NOTE, PERCENT, shown, toBasisPoints, without } from "./fields";
import { COMPARE_MAX } from "./limits";
import { Parts } from "./Parts";
import {
	type EpfPart,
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
	NUMBER_KEYS,
	type NumberSetting,
	type PartKey,
	type SavedSimulator,
	saveSimulator,
	settingFits,
	simulatorStorageKey,
} from "./storage";
import { SIMULATOR_WORDS } from "./words";

/** How long the result must stay the same before a screen reader hears it (CR317-12). */
const ANNOUNCE_AFTER_MS = 800;

/**
 * An amount to compare with more than this many times the chart's other figures is named at the
 * top of the chart, with no line, so the projection keeps its height (CR318-9).
 */
const COMPARE_ABOVE_TIMES = 2;

/**
 * The Simulator (#317; spec #306 stories 66 to 83; ADR-0011; layout B, #284): the person's own
 * retirement age, salary increase and inflation, and every What you own entry that projects, added
 * up at that age in today's money, with a range, a chart and a table by age. On laptop the settings
 * sit beside the result and stay in view, scrolling inside themselves when they're taller than the
 * window (QA318-1); on phones they come first.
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
	const { SIMULATOR_LINK: FROM_LINK } = useWords(PREFILL_WORDS);
	const href = usePageHref();
	const [own, setOwn] = useState(loadOwn);
	// A prefilled link's What you own part, while it shows unsaved in this tab (#320): its entries
	// in place of the saved ones, as What you own and Your map's card show them. The Simulator reads
	// no link itself (#283, 7); it shows what What you own shows.
	const [link, setLink] = useState(readUnsaved);
	const linkOwn = link?.own ?? null;
	const items = shownItems(own.items, linkOwn);
	// The link's entries, while its list shows: their include boxes are held in the tab with the
	// link, never in the saved settings, since their ids were never given (CR320-2).
	const linkIds = linkOwn?.items ? linkOwn.items.map((item) => item.id) : null;
	const isLinkEntry = (key: PartKey) =>
		linkIds !== null && typeof key === "number" && linkIds.includes(key);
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
			setLink(readUnsaved());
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
	// The boxes off as shown: the saved ones, with the link's entries' from the tab while its list
	// shows (#320).
	const shownSettings: SimulatorSettings = linkIds
		? {
				...settings,
				off: [
					...settings.off.filter((key) => !isLinkEntry(key)),
					...(link?.ownOff ?? []),
				],
			}
		: settings;
	// The what-if figures (#318; #284, 9; ADR-0011): this page view's only, never saved anywhere,
	// so they're gone once the page closes. `tries` remounts their fields when they're put back.
	const [whatIfs, setWhatIfs] = useState<WhatIfs>({});
	const [tries, setTries] = useState(0);
	const person = withEpfAge(base, items);
	const result = simulate(
		{
			items,
			age: person.age,
			details: person.details,
			savings: person.savings,
			rulesYear: person.rulesYear,
			year,
		},
		shownSettings,
		whatIfs,
	);
	const parts =
		result.state === "projected" || result.state === "nothing"
			? result.parts
			: null;
	// Only what the person changed is kept: a setting left alone, or put back to its default,
	// follows its default (CR317-4, RE317-4). An include box left off for an entry that's gone isn't
	// kept (#318). While a link's list shows, the saved entries aren't gone, only not shown: their
	// boxes stay as saved, so Discard brings them back as they were (CR320-1); a link's entry's box
	// is never saved.
	const change = (next: Partial<SavedSimulator>) => {
		const all: Partial<SavedSimulator> = { ...kept.settings, ...next };
		const keys = new Set<PartKey>([
			...(parts?.map((part) => part.key) ?? []),
			...(linkIds ? own.items.map((item) => item.id) : []),
		]);
		const off = (all.off ?? []).filter(
			(key) => !isLinkEntry(key) && (parts === null || keys.has(key)),
		);
		saveSimulator({
			...Object.fromEntries(
				NUMBER_KEYS.filter((key) => key !== "compare")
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
	const include = (key: PartKey, on: boolean) => {
		if (typeof key === "number" && isLinkEntry(key)) {
			const was = link?.ownOff ?? [];
			editUnsavedLeftOut(
				on ? was.filter((each) => each !== key) : [...was, key],
			);
			setLink(readUnsaved());
			setChanged(true);
			return;
		}
		change({
			off: on
				? settings.off.filter((each) => each !== key)
				: [...settings.off, key],
		});
	};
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
			<main className="mx-auto flex w-full page-width flex-col gap-6 px-(--gutter-page) py-6">
				<div className="flex max-w-2xl flex-col gap-2">
					<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
						{PAGE.heading}
					</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
					<p className={NOTE}>{PAGE.privacy}</p>
					{/* Only for a link with What you own keys, as What you own's band: a Salary or Your map
					    link's `epf` is the shared figure, not a list from the link (#320, Q8). */}
					{linkOwn && link?.ownKeys ? (
						<p className={NOTE} data-note="from-link">
							{`${FROM_LINK.line} `}
							<Link href={href("/what-you-own")}>{FROM_LINK.link}</Link>
						</p>
					) : null}
				</div>
				{person.age === null ? (
					// No age saved anywhere: nothing shows until Salary has one (QA317-1).
					<NoSalaryCard
						title={NO_SALARY.title}
						line={NO_SALARY.noAge}
						button={NO_SALARY.button}
					/>
				) : (
					// One sticky column: the settings, which the person keeps changing while they read the
					// result beside them (#284, 6; spec #415). The result scrolls with the page.
					<TwoColumnPage
						sticky="inputs"
						inputs={
							<Settings
								key={outside}
								age={person.age}
								settings={settings}
								withSalary={person.details !== null}
								note={kept.newer ? "newer" : kept.blocked ? "blocked" : null}
								onChange={change}
							/>
						}
						result={
							<>
								{person.details === null ? noSalary : null}
								<Announcer
									result={result}
									on={changed}
									compare={settings.compare}
								/>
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
										onBack={backToOwn}
									/>
								) : null}
							</>
						}
					/>
				)}
			</main>
			<SiteFooter />
		</div>
	);
}

/**
 * The settings (copy §11): retirement age, salary increase (with a salary saved) and inflation, each
 * saved once it passes its check, and the rules line. A value that doesn't pass shows its error and
 * isn't saved; the result keeps the last one that did. From `lg` the card stays in view as the page
 * scrolls (#284, 6): its column sticks (`TwoColumnPage sticky="inputs"`), and the card keeps
 * within the window. Taller than the window, with 2rem above and below, it scrolls inside itself, and
 * it can take focus then, so a keyboard can scroll it too (QA318-1); a field focused in it scrolls
 * into view there.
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
	const [wrong, setWrong] = useState<Partial<Record<NumberSetting, true>>>({});
	const fixed = (key: NumberSetting) => setWrong(without(key));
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
	// Whether the card is taller than the room it has, so it scrolls inside itself.
	const [scrolls, setScrolls] = useState(false);
	const card = useRef<HTMLElement>(null);
	useEffect(() => {
		const el = card.current;
		if (!el || !wide) return;
		const check = () => setScrolls(el.scrollHeight > el.clientHeight + 1);
		const observer = new ResizeObserver(check);
		observer.observe(el);
		for (const child of el.children) observer.observe(child);
		check();
		return () => observer.disconnect();
	}, [wide]);
	const { prices } = DATA_SOURCES;

	return (
		<section
			ref={card}
			aria-labelledby={headingId}
			data-sticks={wide ? "" : undefined}
			data-scrolls={wide && scrolls ? "" : undefined}
			// Focusable only while it scrolls: then a keyboard can scroll it (axe's
			// scrollable-region-focusable), with the site's focus ring.
			tabIndex={wide && scrolls ? 0 : undefined}
			className={
				wide
					? "rounded-card outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring lg:scroll-mb-2 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:overscroll-contain"
					: undefined
			}
		>
			<Card className="flex flex-col gap-4">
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
 * the age not above the retirement age, or nothing to project; and with an amount to compare with,
 * its line, as it changes, since typing the amount leaves the figure as it was (CR318-2). The
 * figure announces itself (ResultFigure). Polite, and only once what it says has stayed the same
 * for a moment (CR317-12).
 */
function Announcer({
	result,
	on,
	compare,
}: {
	result: Simulation;
	on: boolean;
	compare: number | null;
}) {
	const { RESULT, NOTHING } = useWords(SIMULATOR_WORDS);
	const compareLine = useCompareLine();
	const text = !on
		? ""
		: result.state === "not-above"
			? RESULT.notAbove
			: result.state === "nothing"
				? result.reason === "off"
					? RESULT.allOff
					: NOTHING.line
				: result.state === "projected" && compare !== null
					? compareLine(result, compare)
					: "";
	const settled = useSettled(text, ANNOUNCE_AFTER_MS);
	return (
		// biome-ignore lint/a11y/useSemanticElements: an <output> isn't announced reliably as a live region; role="status" is.
		<div role="status" className="sr-only" data-announce="">
			{settled}
		</div>
	);
}

/**
 * The amount to compare with beside the total (copy §12), as one line: the amount, then the first
 * age from which the middle scenario stays at or above it ("now" when it already is), or that it
 * isn't by the retirement age. Worked from the total unrounded (QA318-2). A fact, with no colour and
 * nothing about what would reach it (ADR-0011).
 */
function useCompareLine() {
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
	const compareLine = useCompareLine();
	const { age, retire, at, epf, tiers } = result;
	// A figure that reached the cap stopped there, so it reads "more than" the cap, and a range with
	// an end there isn't shown: low, middle and high would read alike, and ringgit of the year as
	// today's money (#438). The note under the chart says which figures stop.
	const capped = (sen: number) => sen >= PROJECTION_MAX;
	// Rounded below RM1,000, the figure reads "Less than RM 1,000", never "RM 0"; a range whose ends
	// round alike isn't shown, as the figure says it (CR438-1).
	const below = shown(at.median) < SHOWN_TO;
	// Every projected amount as shown, to RM1,000; the first age is the values as typed (W4 rule 1).
	// The chart draws the path unrounded, so small totals don't step (QA318-3), and shows these.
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
	const epfShown = epf?.path.map((sen, i) => (i === 0 ? sen : shown(sen)));
	const ages = tableAges(result);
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
				announceAfterMs={ANNOUNCE_AFTER_MS}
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
					<h2
						id={headingId}
						className="hyphens-auto font-display text-title-sm wrap-break-word"
					>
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
									// All three stopped at the cap: said once (QA438-2).
									...(capped(point.low) ? { across: CHART.beyond } : {}),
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
		<div
			className="flex flex-col gap-2 xl:reading-paragraphs"
			data-benchmarks=""
		>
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

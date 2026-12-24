import { useEffect, useId, useRef, useState } from "react";
import {
	Card,
	Link,
	PageRow,
	PageRows,
	PageSide,
	Wordmark,
} from "#/design-system";
import { editUnsavedLeftOut, readUnsaved } from "#/prefill/unsaved";
import { PREFILL_WORDS } from "#/prefill/words";
import { ALL_COUNTED_FROM_AGE } from "#/projection";
import { salaryStorageKey } from "#/salary/storage";
import { useSettled } from "#/salary/timing";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { loadOwn } from "#/what-you-own/epf-store";
import { shownItems } from "#/what-you-own/from-link";
import { savedSettings, withEpfAge } from "#/what-you-own/projections";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { NOTE } from "./fields";
import { Parts } from "./Parts";
import {
	SIMULATOR_DEFAULTS,
	type Simulation,
	type SimulatorSettings,
	simulate,
	type WhatIf,
	type WhatIfs,
} from "./project";
import { Benchmarks, ByAge, Result, useCompareLine } from "./Result";
import { Settings } from "./Settings";
import {
	loadSimulator,
	NUMBER_KEYS,
	type PartKey,
	type SavedSimulator,
	saveSimulator,
	simulatorStorageKey,
} from "./storage";
import { SIMULATOR_WORDS } from "./words";

/** How long the result must stay the same before a screen reader hears it (CR317-12). */
const ANNOUNCE_AFTER_MS = 800;

/**
 * The Simulator (#317; spec #306 stories 66 to 83; ADR-0011; layout B, #284): the person's own
 * retirement age, salary increase and inflation, and every What you own entry that projects, added
 * up at that age in today's money, with a range, a chart and a table by age. On laptop the settings
 * sit beside the result and what's in it, and stay in view, scrolling inside themselves when they're
 * taller than the window (QA318-1); EPF's benchmarks and the figures by age are below. Phones have the
 * same order, one under another (#526).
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
			<PageRows
				as="main"
				className="mx-auto w-full page-width px-(--gutter-page) py-6"
			>
				<PageSide span={12}>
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
				</PageSide>
				{person.age === null ? (
					// No age saved anywhere: nothing shows until Salary has one (QA317-1).
					<PageSide span={12}>
						<NoSalaryCard
							title={NO_SALARY.title}
							line={NO_SALARY.noAge}
							button={NO_SALARY.button}
						/>
					</PageSide>
				) : (
					<>
						{/* The settings stay in view, narrow, as the person keeps changing them while they read
					    the result and what's in it beside them (#284, 6; #526). */}
						<PageRow
							split="4/8"
							sticky="start"
							start={
								<Settings
									key={outside}
									age={person.age}
									settings={settings}
									withSalary={person.details !== null}
									note={kept.newer ? "newer" : kept.blocked ? "blocked" : null}
									onChange={change}
								/>
							}
							end={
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
											announceAfterMs={ANNOUNCE_AFTER_MS}
											compare={settings.compare}
										/>
									) : (
										<NoProjection
											retire={settings.retire}
											reason={
												result.state === "not-above"
													? "not-above"
													: result.state === "nothing" &&
															result.reason === "off"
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
						{result.state === "projected" ? (
							<PageRow
								split="5/7"
								start={
									result.tiers && result.epf ? (
										<Benchmarks
											tiers={result.tiers}
											epf={result.epf}
											yourMap={result.yourMap}
											from55={result.age >= ALL_COUNTED_FROM_AGE}
										/>
									) : null
								}
								end={<ByAge result={result} />}
							/>
						) : null}
					</>
				)}
			</PageRows>
			<SiteFooter />
		</div>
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
		// An <output> isn't announced reliably as a live region; role="status" is.
		<div role="status" className="sr-only" data-announce="">
			{settled}
		</div>
	);
}

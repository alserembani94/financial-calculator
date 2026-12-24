// The Simulator's settings (#317, #318). Split from ./SimulatorScreen.tsx (#526).

import { useEffect, useId, useRef, useState } from "react";
import {
	Button,
	Card,
	Disclosure,
	MoneyField,
	NumberField,
} from "#/design-system";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { MAP_WORDS } from "#/map/words";
import { DATA_SOURCES } from "#/projection";
import { useWords } from "#/site/page-language";
import { MEDIAN_WAGE } from "./data";
import { NOTE, PERCENT, toBasisPoints, without } from "./fields";
import { COMPARE_MAX } from "./limits";
import { SIMULATOR_DEFAULTS, type SimulatorSettings } from "./project";
import { Source } from "./Source";
import {
	type NumberSetting,
	type SavedSimulator,
	settingFits,
} from "./storage";
import { SIMULATOR_WORDS } from "./words";

/**
 * The settings (copy §11): retirement age, salary increase (with a salary saved) and inflation, each
 * saved once it passes its check. A value that doesn't pass shows its error and
 * isn't saved; the result keeps the last one that did. From `lg` the card stays in view as the page
 * scrolls (#284, 6): its side of the row sticks (`PageRow sticky="start"`), and the card keeps
 * within the window. Taller than the window, with 2rem above and below, it scrolls inside itself, and
 * it can take focus then, so a keyboard can scroll it too (QA318-1); a field focused in it scrolls
 * into view there. DOSM's sources share one fold, so at 1440 by 900 it fits without scrolling; the
 * reference figures stay in view with "DOSM" and their years (#526).
 */
export function Settings({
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

	// Whether DOSM's sources show (#526).
	const [open, setOpen] = useState(false);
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
			<Card className="flex flex-col gap-3">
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
				</div>
				<Disclosure
					title={SETTINGS.sources}
					isExpanded={open}
					onExpandedChange={setOpen}
				>
					{/* Only while open: a closed panel's links would be hidden but focusable to some
					    browsers (axe's aria-hidden-focus). */}
					{open ? (
						<div className="flex flex-col gap-2">
							{withSalary ? (
								<Source
									publisher={WORKING.sources.publisher("DOSM")}
									title={SOURCES.wages(MEDIAN_WAGE.year)}
									// Unopened (dosm.gov.my refuses the sandbox): no checked date (CR317-5).
									checkedOn={
										MEDIAN_WAGE.unopened ? undefined : MEDIAN_WAGE.checkedOn
									}
									href={MEDIAN_WAGE.href}
								/>
							) : null}
							<Source
								publisher={WORKING.sources.publisher(prices.publisher)}
								title={WORKING.sources.prices(prices.coversYears)}
								checkedOn={prices.checkedOn}
								href={prices.href}
							/>
						</div>
					) : null}
				</Disclosure>
				{note ? (
					<p className={NOTE} data-note={note}>
						{note === "newer" ? PAGE.newer : PAGE.blocked}
					</p>
				) : null}
			</Card>
		</section>
	);
}

import { type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import {
	Slider,
	type SliderRenderProps,
	SliderThumb,
	SliderTrack,
} from "react-aria-components";
import { formatRinggit, type Sen } from "../lib/money";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";

/**
 * HTML marks that follow a path (end dots, tier labels) slide with it only where CSS can animate
 * the path's `d`, so they never glide while the path jumps (Safari has no CSS `d`).
 */
const slideWithPaths = [
	"motion-safe:supports-[d:path('M0_0')]:transition-[top]",
	"motion-safe:supports-[d:path('M0_0')]:duration-(--motion-data)",
	"motion-safe:supports-[d:path('M0_0')]:ease-standard",
];

const chart = tv({
	slots: {
		root: "@container flex min-w-0 flex-col gap-3",
		// The plot is 13rem tall, so it grows with the text and labels keep their share of it
		// (labelShare below). The space above holds the 55 label; the sides hold the end dots.
		plot: "relative mx-1.5 mt-5 h-52",
		image: "absolute inset-0",
		svg: "absolute inset-0 size-full overflow-visible",
		band: [
			"fill-chart-projection-band",
			"motion-safe:animate-chart-dot",
			"motion-safe:transition-[d] motion-safe:duration-(--motion-data) motion-safe:ease-standard",
		],
		// The lines draw in from the left once, as a wipe: their strokes don't scale with the
		// stretched drawing, so a stroke-dashoffset draw wouldn't line up.
		lines: "motion-safe:animate-chart-draw",
		line: [
			"fill-none stroke-chart-projection",
			"motion-safe:transition-[d] motion-safe:duration-(--motion-data) motion-safe:ease-standard",
		],
		// A second line beside the three (`also`): dotted, so it never rests on colour.
		also: [
			"fill-none stroke-content-secondary",
			"motion-safe:transition-[d] motion-safe:duration-(--motion-data) motion-safe:ease-standard",
		],
		tier: [
			"fill-none stroke-content-tertiary",
			"motion-safe:transition-[d] motion-safe:duration-(--motion-data) motion-safe:ease-standard",
		],
		rule: "fill-none stroke-line-neutral",
		// The person's own amount to compare with (`compare`): a dashed line across, in a text colour,
		// never a signal.
		compare: [
			"fill-none stroke-content-secondary",
			"motion-safe:transition-[d] motion-safe:duration-(--motion-data) motion-safe:ease-standard",
		],
		// No `whitespace-nowrap`: a label wider than the plot, less 6px, wraps at its last plain
		// space, so its amount (written with no-break spaces) goes under its name, inside the plot
		// and clear of the line at the plot's end (RE112-1).
		tierLabel: [
			"absolute left-0 max-w-[calc(100%-6px)] -translate-y-full pb-0.5 text-caption text-content-secondary",
			...slideWithPaths,
		],
		// `tierPlacement="end"`: a column beside the plot for the tiers' labels, so no label ever sits
		// under a line or the band (QA317-2). It takes its widest label's width, at most half the chart.
		withGutter: "grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-3",
		// Never narrower than its longest label's longest unbreakable part ("RM 650 ribu", written
		// with no-break spaces), so no label runs past the chart into the card's padding (QA318-9).
		gutter: "relative mt-5 max-w-[50cqw] min-w-min",
		// Sizes the column: its widest label unwrapped (max-content), in the labels' own size, so it
		// measures them as they're drawn (QA318-9). Drawn nowhere, and clipped away, as its lines run
		// on below it.
		gutterSizer:
			"invisible h-0 overflow-hidden text-caption [clip-path:inset(50%)]",
		gutterLabel: [
			"absolute inset-x-0 text-caption text-content-secondary",
			...slideWithPaths,
		],
		// A short mark at the last age, where the tier is measured (the prototype's, #284).
		tierMark: [
			"absolute right-0 w-3 -translate-y-px border-t-2 border-content-secondary",
			...slideWithPaths,
		],
		markLabel:
			"absolute bottom-full -translate-x-1/2 whitespace-nowrap text-caption text-content-secondary",
		// 8px dots with a 2px surface ring: no content box, only a 4px border all round, so they
		// stay 8px at any text size, and forced colours keep them (they force backgrounds away).
		dot: "absolute size-0 -translate-1/2 rounded-full border-4 border-chart-projection ring-2 ring-surface-elevated",
		// The end dots fade in once, together, after the lines draw.
		endDots:
			"pointer-events-none absolute inset-0 motion-safe:animate-chart-dot",
		// The age reader covers the plot: press, drag or (with a mouse) hover anywhere on it.
		track: "size-full cursor-crosshair",
		// 24px wide, for touch, around a 1px crosshair.
		thumb: [
			"top-1/2 flex h-full w-6 justify-center",
			"before:block before:h-full before:border-s before:border-content-secondary",
		],
		// The first age at the left, the last at the right. A long label ("Bersara pada umur 60", the
		// Simulator's; "Umur sekarang, 30", Your map's) wraps on its own side; when the two don't fit
		// side by side even so (a narrow plot at 320px with 200% text), the last goes on its own line,
		// still at the right, so they never overlap (#317; QA318-9).
		axis: "mx-1.5 flex min-h-4 flex-wrap items-start justify-between gap-x-3 text-caption text-content-secondary",
		axisStart: "min-w-0",
		axisEnd: "ms-auto min-w-0 text-end",
		readout: "flex flex-col gap-2",
		readoutAge: "text-small font-semibold text-content-primary",
		readoutList: "grid grid-cols-1 gap-x-6 gap-y-1.5 @md:grid-cols-3",
		// Name and figure on one line in one column; stacked in each of three columns.
		readoutItem:
			"flex flex-wrap items-center justify-between gap-x-2 text-caption @md:flex-col @md:items-start",
		key: "w-3 shrink-0 border-t border-chart-projection",
		alsoKey: "w-3 shrink-0 border-t-2 border-dotted border-content-secondary",
		readoutName: "flex flex-auto items-center gap-2 text-content-secondary",
		readoutValue: "font-numeric text-content-primary",
	},
});

/** One age on the path, with the three scenarios' amounts in whole sen. */
export interface ProjectionPoint {
	/** The age in whole years. */
	age: number;
	/** The low scenario's amount. */
	low: Sen;
	/** The median scenario's amount. */
	median: Sen;
	/** The high scenario's amount. */
	high: Sen;
}

/** A published benchmark drawn across the chart as a dashed line. */
export interface ProjectionTier {
	/** Its label, short form allowed: "Basic RM 270k". */
	label: string;
	/** Its amount in whole sen. */
	amount: Sen;
	/**
	 * With `tierPlacement="end"`, the label on a narrow chart (under 28rem), where the full one
	 * would squeeze the plot: "RM 270k", with the names given beside the chart.
	 */
	shortLabel?: string;
}

/** The three figures at one age, already formatted ("RM 412,000"), for the reader's words. */
export interface ProjectionReading {
	age: number;
	low: string;
	median: string;
	high: string;
	/** The second line's figure, with `also`. */
	also?: string;
	/** With `beyond`, when all three stopped there: the cap, in place of low, middle and high. */
	beyond?: string;
}

/** A second line beside the three, drawn dotted: one part of what the three add up (EPF on its own). */
export interface ProjectionAlso {
	/** One amount a year, in whole sen, one for each of `points`: drawn. */
	amounts: Sen[];
	/** The same as the reader shows them, rounded as they should read. @default `amounts` */
	shownAmounts?: Sen[];
	/** Its name, beside its figure under the chart: "EPF on its own". */
	label: string;
}

/** The person's own amount to compare with: labelled as the tiers are, never a benchmark. */
export interface ProjectionCompare extends ProjectionTier {
	/**
	 * Far above the projection: left out of the scale, drawn with no line, and its label (saying so)
	 * at the top, so the projection keeps its height. The caller decides. @default false
	 */
	above?: boolean;
}

export interface ProjectionChartProps {
	/** The path, one point a year, youngest first: the first is now, the last the end age (60). At least two. */
	points: ProjectionPoint[];
	/**
	 * The same path as the reader and the hidden table show it, rounded as it should read, when the
	 * lines are drawn from unrounded `points` so small amounts don't step (the Simulator's, QA318-3).
	 * @default `points`
	 */
	shownPoints?: ProjectionPoint[];
	/** Benchmarks drawn as labelled dashed lines, in any order. */
	tiers: ProjectionTier[];
	/**
	 * Where the tiers go: `across`, dashed lines over the whole chart with their labels on them
	 * (Your map's); or `end`, short marks at the last age with their labels in a column beside the
	 * plot, clear of every line, for tiers measured at that age against one part only (the
	 * Simulator's, against `also`). @default "across"
	 */
	tierPlacement?: "across" | "end";
	/** A second line, dotted, with its figure under the chart. */
	also?: ProjectionAlso;
	/**
	 * The person's own amount to compare with (the Simulator's, #318): a dashed line across the
	 * plot, labelled ("Your amount") where the tiers' labels go, apart from them. Never a benchmark,
	 * and drawn in a text colour, never a signal.
	 */
	compare?: ProjectionCompare;
	/**
	 * The age marked with a rule (55, when the accounts change). Not drawn if it isn't inside the
	 * path, or if there's none (the Simulator's without EPF).
	 */
	markAge?: number;
	/** The chart's accessible name: "Your EPF retirement savings from age 30 to 60, in today's ringgit". */
	label: string;
	/** The first age's axis label: "Now, 30". */
	startLabel: string;
	/** The mark's label, above its rule. @default the mark age: "55" */
	markLabel?: string;
	/** The last age's axis label. @default the last age: "60" */
	endLabel?: string;
	/** Each line's name, beside its figure under the chart: "Low dividend, 5.20%". */
	lineLabels: { low: string; median: string; high: string };
	/** The hidden table's caption: "EPF retirement savings by age, in today's ringgit". */
	tableCaption: string;
	/** The hidden table's column headers: "Age", "Low", "Median", "High". */
	tableColumns: { age: string; low: string; median: string; high: string };
	/** The age reader's name: "Age". */
	readerLabel: string;
	/** The heading over the figures under the chart: (age) => `Age ${age}`. */
	ageLabel: (age: number) => string;
	/** What the age reader announces at each age: "Age 45: low about RM 412,000, median about …". */
	reading: (reading: ProjectionReading) => string;
	/**
	 * Where the figures stop (the Simulator's `PROJECTION_MAX`), and what's shown once in place of
	 * low, middle and high at an age where all three reached it: "More than RM 1,000,000,000,000",
	 * never three identical figures (PM438-1).
	 */
	beyond?: { from: Sen; label: string };
	/**
	 * Whether the chart adds its visually hidden table of the figures by age. Leave it on unless the
	 * page shows its own table of the same figures next to the chart (the Simulator's), so a screen
	 * reader doesn't meet them twice. @default true
	 */
	hiddenTable?: boolean;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * A tier label's height (a 1rem caption line per line of text, and 0.125rem below it) as a share
 * of the plot's (13rem), in %.
 */
const labelShare = (lines: number) => (100 * (lines + 0.125)) / 13;
/**
 * Room above the highest line or tier, so the top tier's label stays inside the plot: 1.15, or
 * more when that label wraps onto more lines than that leaves room for.
 */
const headroomFor = (topLines: number) =>
	Math.max(1.15, 100 / (100 - labelShare(topLines)));

/** How many lines a tier label takes; 1 where the browser doesn't lay it out (tests). */
function linesOf(label: HTMLElement) {
	const style = getComputedStyle(label);
	const line = Number.parseFloat(style.lineHeight);
	if (!(line > 0)) return 1;
	const text =
		label.getBoundingClientRect().height -
		(Number.parseFloat(style.paddingBottom) || 0);
	return Math.max(1, Math.round(text / line));
}

const round = (n: number) => Math.round(n * 100) / 100;
const money = (sen: Sen) => formatRinggit(sen, { whole: true });

/** A tier's key, for its line, its label and its label's line count. */
const keyOf = (tier: ProjectionTier) => `${tier.label}-${tier.amount}`;

/** A tier, or the amount to compare with, which is labelled as the tiers are. */
type Marked = ProjectionTier & { compare?: true; above?: boolean };

/** The tiers lowest first, the order their labels are placed and drawn in. */
const lowestFirst = (tiers: ProjectionTier[]) =>
	[...tiers].sort((a, b) => a.amount - b.amount);

/**
 * Each tier's label sits on its line, lowest first; one that would overlap the label below it
 * moves up by that label's height (`lines[i]` lines for the i-th, lowest first). The lines
 * themselves stay where they are.
 */
function placeTierLabels(
	sorted: ProjectionTier[],
	y: (amount: Sen) => number,
	lines: number[],
): { tier: ProjectionTier; top: number }[] {
	const placed: { tier: ProjectionTier; top: number }[] = [];
	sorted.forEach((tier, i) => {
		const below = placed.at(-1);
		const top = below
			? Math.min(y(tier.amount), below.top - labelShare(lines[i - 1] ?? 1))
			: y(tier.amount);
		placed.push({ tier, top });
	});
	return placed;
}

/** A tier's label beside the plot: its short form on a narrow chart, when it has one. */
function EndLabel({ tier }: { tier: ProjectionTier }) {
	if (tier.shortLabel === undefined) return tier.label;
	return (
		<>
			<span className="@md:hidden">{tier.shortLabel}</span>
			<span className="hidden @md:inline">{tier.label}</span>
		</>
	);
}

/**
 * With `tierPlacement="end"`: each label centred on its tier where it can be, lowest last, none over
 * another, all inside the plot's height while they fit (`lines[i]` lines for the i-th, lowest
 * first). Tops in % of the plot's height.
 */
function placeEndLabels(
	sorted: ProjectionTier[],
	y: (amount: Sen) => number,
	lines: number[],
): { tier: ProjectionTier; top: number }[] {
	const placed = sorted.map((tier, i) => {
		const height = labelShare(lines[i] ?? 1);
		return { tier, height, top: y(tier.amount) - height / 2 };
	});
	// From the top of the plot down (highest first): no label over the one above it.
	const fromTop = [...placed].reverse();
	let floor = 0;
	for (const label of fromTop) {
		label.top = Math.max(label.top, floor);
		floor = label.top + label.height;
	}
	// From the bottom up: none below the plot.
	let ceiling = 100;
	for (const label of placed) {
		label.top = Math.min(label.top, ceiling - label.height);
		ceiling = label.top;
	}
	return placed.map(({ tier, top }) => ({ tier, top: round(top) }));
}

/**
 * A projection over the years as a path: a band from the low to the high
 * scenario, the median as a 2px line, the low and high as 1px lines, the
 * caller's benchmarks as labelled dashed lines, a rule at the mark age (55),
 * and an 8px dot at the end of each line. An age reader, drawn as a crosshair,
 * reads the three figures at any age by pointer, touch or keyboard (arrows,
 * Page Up and Down, Home and End), and shows them under the chart. Hand-built
 * SVG, no chart library; it displays data and works nothing out.
 *
 * **Use it** for a projection with three scenarios, set against published
 * benchmarks (EPF retirement savings to 60). **Don't use it** for one scenario
 * (a single line reads as a promise, ADR-0003), for history, or without a
 * named, dated benchmark behind each tier.
 *
 * **Default variant:** there's one. Lines and band in `chart-projection`
 * (EPF's colour), tiers in `content-tertiary`, the mark rule in
 * `line-neutral`; every label in text colours, never the line colour. Draw it
 * on `surface-elevated` (a card): the dots' ring is that colour.
 *
 * **Good:**
 * ```tsx
 * <ProjectionChart points={path} markAge={55} tiers={[{ label: "Basic RM 270k", amount: 27_000_000 }]}
 *   label="Your EPF retirement savings from age 30 to 60, in today's ringgit" startLabel="Now, 30"
 *   lineLabels={{ low: "Low dividend, 5.20%", median: "Median, 5.90%", high: "High, 6.90%" }}
 *   tableCaption="EPF retirement savings by age, in today's ringgit" tableColumns={CHART.table.columns}
 *   readerLabel={CHART.reader} ageLabel={CHART.age} reading={(r) => CHART.reading(r, r.age > 30)} />
 * ```
 *
 * **Bad:** amounts in ringgit or rounded here (pass whole sen, rounded as they
 * should read), or a tier with no published source.
 *
 * **States:** the reader starts at the last age and keeps the age it was moved
 * to when the data changes (inside the new range). With a mouse it follows
 * hover. A touch reads where it taps or drags sideways; a vertical swipe
 * scrolls the page and leaves the reader where it was. Tier labels that would
 * overlap stack upwards; their lines stay true. A label wider than the plot
 * (narrow screens, large text, longer words in Malay) puts its amount under
 * its name, and the labels above it and the chart's headroom make room.
 *
 * **With one part of the total** (the Simulator's EPF on its own, #317): `also` draws it as a
 * dotted line with its figure under the chart, and `tierPlacement="end"` puts tiers measured
 * against that part as short marks at the last age, their labels in a column beside the plot, so
 * no line or band ever runs under a label; on a narrow chart a tier's `shortLabel` shows there.
 *
 * **Motion:** the lines draw in once when the chart first appears, and the end
 * dots and band fade in after them. When the data changes, the lines and band
 * slide to their new points over `--motion-data`, with the end dots and tier
 * labels, where the browser can animate an SVG path's `d` (Chromium), and all
 * change at once elsewhere. When the path gains or loses points (a new age),
 * the lines, band and end dots change at once there too, and the tiers slide.
 * With less motion nothing draws in or slides.
 *
 * **Accessibility:** the drawing is one image named by `label`; a visually
 * hidden table gives the figures by age (the first age, every 5 years, the
 * mark age and the last), unless the page shows its own (`hiddenTable`). The reader is a slider that announces all three
 * figures at its age (`reading`). Meaning never rests on colour: the lines
 * differ in weight, the tiers are dashed and labelled, and the figures are
 * named. Under forced colours the lines, rules and dots take system colours.
 */
export function ProjectionChart({
	points,
	shownPoints = points,
	tiers,
	tierPlacement = "across",
	also,
	compare,
	markAge,
	label,
	startLabel,
	markLabel,
	endLabel,
	lineLabels,
	tableCaption,
	tableColumns,
	readerLabel,
	ageLabel,
	reading,
	beyond,
	hiddenTable = true,
	className,
}: ProjectionChartProps) {
	const s = chart();
	const first = points[0];
	const last = points[points.length - 1];
	const span = Math.max(1, last.age - first.age);

	// Each tier label's line count, by its key, as the browser last laid them out. The amount to
	// compare with is labelled with them, so no two labels overlap.
	const marked: Marked[] = compare
		? [...tiers, { ...compare, compare: true }]
		: tiers;
	const sorted: Marked[] = lowestFirst(marked);
	const [labelLines, setLabelLines] = useState<Record<string, number>>({});
	const lines = sorted.map((tier) => labelLines[keyOf(tier)] ?? 1);
	// One string for the labels on the plot, so the effect below runs again only when they change.
	const labelKeys = sorted.map(keyOf).join("\n");
	const atEnd = tierPlacement === "end";
	// Labels beside the plot need no room above it.
	const headroom = atEnd ? headroomFor(1) : headroomFor(lines.at(-1) ?? 1);

	const top =
		Math.max(
			1,
			...points.map((point) => point.high),
			...marked.filter((tier) => !tier.above).map((tier) => tier.amount),
			...(also?.amounts ?? []),
		) * headroom;
	const x = (age: number) => round(((age - first.age) / span) * 100);
	const y = (amount: Sen) => round(100 - (amount / top) * 100);
	// A label's place: its line's, or the top for an amount above the scale.
	const yLabel = (amount: Sen) => Math.max(0, y(amount));
	const line = (key: "low" | "median" | "high") =>
		points
			.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.age)},${y(p[key])}`)
			.join(" ");
	const band = `${line("high")} ${points
		.map((p) => `L${x(p.age)},${y(p.low)}`)
		.reverse()
		.join(" ")} Z`;

	const tierLabels = atEnd
		? placeEndLabels(sorted, yLabel, lines)
		: placeTierLabels(sorted, yLabel, lines);
	const alsoLine = also
		? points
				.map(
					(p, i) =>
						`${i === 0 ? "M" : "L"}${x(p.age)},${y(also.amounts[i] ?? 0)}`,
				)
				.join(" ")
		: null;

	// Counts each tier label's lines when the labels change, and whenever the plot or a label
	// resizes (a new width, a font arriving, a new text size), and places them again if a count
	// changed. Hover and other renders leave the observer alone.
	const rootRef = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const image = rootRef.current;
		if (!image) return;
		const keys = new Set(labelKeys.split("\n"));
		const labels = [
			...image.querySelectorAll<HTMLElement>("[data-tier-label]"),
		].filter((label) => keys.has(label.dataset.tierLabel ?? ""));
		const measure = () => {
			const next = Object.fromEntries(
				labels.map((label) => [label.dataset.tierLabel ?? "", linesOf(label)]),
			);
			setLabelLines((was) =>
				Object.keys(next).length === Object.keys(was).length &&
				Object.entries(next).every(([key, n]) => was[key] === n)
					? was
					: next,
			);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(image);
		for (const label of labels) observer.observe(label);
		return () => observer.disconnect();
	}, [labelKeys]);

	// One point a year, youngest first, so an age's point is at its distance from the first: as
	// it's shown.
	const pointAt = (age: number) => shownPoints[age - first.age];

	// null: the reader sits at the last age, wherever that is.
	const [chosen, setChosen] = useState<number | null>(null);
	const age =
		chosen === null
			? last.age
			: Math.min(last.age, Math.max(first.age, chosen));
	const at = pointAt(age);
	const alsoAt = also
		? ((also.shownAmounts ?? also.amounts)[age - first.age] ?? 0)
		: null;
	// Low is the lowest of the three: when it reached the cap, all three did.
	const allBeyond = (point: ProjectionPoint) =>
		beyond !== undefined && point.low >= beyond.from;
	const said = reading({
		age,
		low: money(at.low),
		median: money(at.median),
		high: money(at.high),
		...(alsoAt === null ? {} : { also: money(alsoAt) }),
		...(beyond && allBeyond(at) ? { beyond: money(beyond.from) } : {}),
	});

	// React Aria's slider names its value with a number formatter only, so the reader's words
	// are put on its input after each render, over the number ("45") it sets.
	const inputRef = useRef<HTMLInputElement>(null);
	useLayoutEffect(() => {
		inputRef.current?.setAttribute("aria-valuetext", said);
	});

	// With a mouse, the reader follows the pointer without a press.
	const follow =
		(state: SliderRenderProps["state"]) =>
		(event: PointerEvent<HTMLDivElement>) => {
			if (event.pointerType !== "mouse" || event.buttons !== 0) return;
			const box = event.currentTarget.getBoundingClientRect();
			if (box.width === 0) return;
			const along = (event.clientX - box.left) / box.width;
			state.setThumbPercent(0, Math.min(1, Math.max(0, along)));
		};

	// React Aria reads a touch where it lands. When the browser then takes the touch for a vertical
	// scroll, it cancels the pointer: the reader goes back to where it was, and the track lets go
	// (React Aria waits for a pointerup that never comes, and would ignore the next press).
	const beforeTouch = useRef<{ chosen: number | null } | null>(null);
	const touchDown = (event: PointerEvent<HTMLDivElement>) => {
		beforeTouch.current = event.pointerType === "touch" ? { chosen } : null;
	};
	const touchCancel = (state: SliderRenderProps["state"]) => () => {
		if (!beforeTouch.current) return;
		state.setThumbDragging(0, false);
		setChosen(beforeTouch.current.chosen);
		beforeTouch.current = null;
	};

	const tableAges = [
		...new Set([
			first.age,
			...points.map((p) => p.age).filter((a) => a % 5 === 0),
			...(markAge === undefined ? [] : [markAge]),
			last.age,
		]),
	]
		.filter((a) => a >= first.age && a <= last.age)
		.sort((a, b) => a - b);

	const showMark =
		markAge !== undefined && markAge > first.age && markAge < last.age;
	const markText = markLabel ?? String(markAge);
	// A path with another number of points jumps rather than slides (`d` can't interpolate), so the
	// end dots are new elements then, and jump with it.
	const shape = `${first.age}-${last.age}`;

	return (
		<div
			ref={rootRef}
			data-chart="projection"
			className={s.root({ class: className })}
		>
			<div className={atEnd ? s.withGutter() : "contents"}>
				<div className={s.plot()}>
					<div role="img" aria-label={label} className={s.image()}>
						<svg
							viewBox="0 0 100 100"
							preserveAspectRatio="none"
							aria-hidden="true"
							className={s.svg()}
						>
							<path d={band} className={s.band()} />
							{(atEnd ? [] : tiers).map((tier) => (
								<path
									key={keyOf(tier)}
									d={`M0,${y(tier.amount)} L100,${y(tier.amount)}`}
									className={s.tier()}
									strokeWidth={1}
									strokeDasharray="4 4"
									vectorEffect="non-scaling-stroke"
								/>
							))}
							{compare && !compare.above ? (
								<path
									data-compare-line=""
									d={`M0,${y(compare.amount)} L100,${y(compare.amount)}`}
									className={s.compare()}
									strokeWidth={1.5}
									strokeDasharray="8 4"
									vectorEffect="non-scaling-stroke"
								/>
							) : null}
							{showMark ? (
								<path
									data-mark
									d={`M${x(markAge ?? 0)},0 L${x(markAge ?? 0)},100`}
									className={s.rule()}
									strokeWidth={1}
									vectorEffect="non-scaling-stroke"
								/>
							) : null}
							<path
								d="M0,100 L100,100"
								className={s.rule()}
								strokeWidth={1}
								vectorEffect="non-scaling-stroke"
							/>
						</svg>
						<svg
							viewBox="0 0 100 100"
							preserveAspectRatio="none"
							aria-hidden="true"
							data-lines
							className={s.svg({ class: s.lines() })}
						>
							{alsoLine ? (
								<path
									data-line="also"
									d={alsoLine}
									className={s.also()}
									strokeWidth={2}
									strokeDasharray="0.5 4"
									strokeLinecap="round"
									strokeLinejoin="round"
									vectorEffect="non-scaling-stroke"
								/>
							) : null}
							{(["low", "high", "median"] as const).map((key) => (
								<path
									key={key}
									data-line={key}
									d={line(key)}
									className={s.line()}
									strokeWidth={key === "median" ? 2 : 1}
									strokeLinejoin="round"
									strokeLinecap="round"
									vectorEffect="non-scaling-stroke"
								/>
							))}
						</svg>
						{atEnd
							? sorted
									.filter((tier) => !tier.compare)
									.map((tier) => (
										<span
											key={keyOf(tier)}
											data-tier-mark={keyOf(tier)}
											className={s.tierMark()}
											style={{ top: `${y(tier.amount)}%` }}
										/>
									))
							: tierLabels.map(({ tier, top }) => (
									<span
										key={keyOf(tier)}
										data-tier-label={keyOf(tier)}
										data-compare-label={
											(tier as Marked).compare ? "" : undefined
										}
										className={s.tierLabel()}
										style={{ top: `${top}%` }}
									>
										{tier.label}
									</span>
								))}
						{showMark ? (
							<span
								className={s.markLabel()}
								style={{ left: `${x(markAge ?? 0)}%` }}
							>
								{markText}
							</span>
						) : null}
						<span data-end-dots className={s.endDots()}>
							{(["low", "median", "high"] as const).map((key) => (
								<span
									key={`${key}-${shape}`}
									data-end-dot={key}
									className={s.dot({ class: slideWithPaths })}
									style={{ left: "100%", top: `${y(last[key])}%` }}
								/>
							))}
						</span>
						{age < last.age
							? (["low", "median", "high"] as const).map((key) => (
									<span
										key={key}
										className={s.dot()}
										style={{ left: `${x(age)}%`, top: `${y(at[key])}%` }}
									/>
								))
							: null}
					</div>
					<Slider
						aria-label={readerLabel}
						minValue={first.age}
						maxValue={last.age}
						step={1}
						value={age}
						onChange={setChosen}
						className={s.image()}
					>
						{({ state }) => (
							<SliderTrack
								data-slot="track"
								className={s.track()}
								// React Aria's track blocks touch scrolling; a vertical swipe over the
								// chart should still scroll the page, so only taps and sideways drags read it.
								style={{ position: "relative", touchAction: "pan-y" }}
								onPointerMove={follow(state)}
								onPointerDown={touchDown}
								onPointerCancel={touchCancel(state)}
							>
								<SliderThumb
									inputRef={inputRef}
									className={focusRing({ class: s.thumb() })}
								/>
							</SliderTrack>
						)}
					</Slider>
				</div>
				{atEnd ? (
					// Drawn for sight only, as the plot is: the tiers are the page's to give in words.
					<div className={s.gutter()} aria-hidden="true" data-tier-gutter="">
						<div className={s.gutterSizer()}>
							{sorted.map((tier) => (
								<span key={keyOf(tier)} className="block">
									<EndLabel tier={tier} />
								</span>
							))}
						</div>
						{tierLabels.map(({ tier, top }) => (
							<span
								key={keyOf(tier)}
								data-tier-label={keyOf(tier)}
								data-compare-label={(tier as Marked).compare ? "" : undefined}
								className={s.gutterLabel()}
								style={{ top: `${top}%` }}
							>
								<EndLabel tier={tier} />
							</span>
						))}
					</div>
				) : null}
				<div className={s.axis()} aria-hidden="true">
					<span className={s.axisStart()}>{startLabel}</span>
					<span className={s.axisEnd()}>{endLabel ?? String(last.age)}</span>
				</div>
			</div>
			<div className={s.readout()}>
				<p className={s.readoutAge()}>{ageLabel(age)}</p>
				<dl
					className={s.readoutList({
						class: also ? "@md:grid-cols-4" : undefined,
					})}
				>
					{beyond && allBeyond(at) ? (
						<div className={s.readoutItem({ class: "@md:col-span-3" })}>
							<dt className="sr-only">
								{`${lineLabels.low}, ${lineLabels.median}, ${lineLabels.high}`}
							</dt>
							<dd
								data-slot="reading"
								data-figure="beyond"
								data-sen={beyond.from}
								className={s.readoutValue()}
							>
								{beyond.label}
							</dd>
						</div>
					) : (
						(["low", "median", "high"] as const).map((key) => (
							<div key={key} className={s.readoutItem()}>
								<dt className={s.readoutName()}>
									<span
										aria-hidden="true"
										className={s.key({
											class: key === "median" ? "border-t-2" : undefined,
										})}
									/>
									{lineLabels[key]}
								</dt>
								<dd
									data-slot="reading"
									data-figure={key}
									data-sen={at[key]}
									className={s.readoutValue()}
								>
									{money(at[key])}
								</dd>
							</div>
						))
					)}
					{also && alsoAt !== null ? (
						<div className={s.readoutItem()}>
							<dt className={s.readoutName()}>
								<span aria-hidden="true" className={s.alsoKey()} />
								{also.label}
							</dt>
							<dd
								data-slot="reading"
								data-figure="also"
								data-sen={alsoAt}
								className={s.readoutValue()}
							>
								{money(alsoAt)}
							</dd>
						</div>
					) : null}
				</dl>
			</div>
			{/* A table keeps its width under sr-only's 1px, and would widen the page: the div clips it. */}
			{hiddenTable ? (
				<div className="sr-only">
					<table>
						<caption>{tableCaption}</caption>
						<thead>
							<tr>
								<th scope="col">{tableColumns.age}</th>
								<th scope="col">{tableColumns.low}</th>
								<th scope="col">{tableColumns.median}</th>
								<th scope="col">{tableColumns.high}</th>
							</tr>
						</thead>
						<tbody>
							{tableAges.map((rowAge) => {
								const row = pointAt(rowAge);
								return (
									<tr key={rowAge}>
										<th scope="row">{rowAge}</th>
										{beyond && allBeyond(row) ? (
											<td colSpan={3}>{beyond.label}</td>
										) : (
											<>
												<td>{money(row.low)}</td>
												<td>{money(row.median)}</td>
												<td>{money(row.high)}</td>
											</>
										)}
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			) : null}
		</div>
	);
}

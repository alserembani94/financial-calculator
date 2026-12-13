import {
	useEffect,
	useId,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import {
	Button,
	Card,
	isMotionReduced,
	tv,
	watchMotionPreference,
} from "#/design-system";
import {
	type Bar,
	type DrawingWords,
	easeStandard,
	FADE_MS,
	type Label,
	MOTION_STEP_MS,
	phaseCount,
	phaseMs,
	type Role,
	type Scene,
	STAGGER_MS,
	scene,
	sceneLabels,
	sceneText,
} from "./tax-scene";
import type { WalkStep, WalkthroughFigures } from "./tax-walkthrough";

/** The walkthrough's words in one language: `RELIEFS.walk` (wording.ts, wording.ms.ts). */
export interface WalkWords {
	readonly intro: string;
	readonly counter: (n: number, total: number) => string;
	readonly back: string;
	readonly next: string;
	readonly again: string;
	readonly announce: (n: number, total: number, heading: string) => string;
	readonly textVersion: string;
	/** The size button: the size shown, and what a press switches to. */
	readonly size: {
		readonly zoomed: string;
		readonly actual: string;
		readonly toActual: string;
		readonly toZoomed: string;
	};
	readonly note: string;
	readonly petawang: string;
	readonly steps: readonly WalkStep[];
	readonly drawing: DrawingWords;
}

/** `n` rows down: a row's height is the stage's own (`walk-stage` in styles.css), wide or narrow. */
const rows = (n: number) => `calc(${n} * var(--walk-row))`;

/** A step played to its end: past its last phase, as `scene` reads it. */
const END = Number.POSITIVE_INFINITY;

/** The text version always reads the zoomed-in drawing: its labels are all there. */
const ZOOMED = { actualSize: false };

/** Each role's colour: the theme's chart colours, so light, dark and the colour-vision checks hold. */
const ROLE = {
	salary: "bg-chart-takehome",
	bonus: "bg-chart-takehome/50",
	off: "bg-chart-socso",
	band: "bg-chart-epf",
	tax: "bg-chart-eis",
	pcb: "bg-chart-pcb",
	pcbBonus: "bg-chart-pcb/55",
	// The PCB that comes back: PCB's colour, faint, on the tax bar past the year's tax.
	refund: "border-2 border-chart-pcb border-dashed bg-chart-pcb/25",
	// The same amount marked on the PCB bar, as an outline only so the bar keeps its length.
	refundOutline: "border-2 border-content-primary border-dashed",
	outline: "border border-line-neutral bg-surface-neutral",
	rule: "h-px bg-line-neutral",
} as const satisfies Record<Role, string>;

/**
 * How a block moves (#374): to its new place, size and opacity over one `--motion-step`. Under less
 * motion only the fade stays, over `--motion-hover`. Visibility goes with the fade, so a block
 * leaving stays visible until it has faded. Once a step has settled the drawing is `still`: a
 * resize or a text-size change then redraws it in place instead of sliding every block, and Back,
 * Start again and a press mid-move show a step's end at once.
 */
const MOVE = {
	moving:
		"transition-[top,left,width,opacity,visibility] duration-(--motion-step) ease-standard motion-reduce:transition-[opacity,visibility] motion-reduce:duration-(--motion-hover)",
	still: "transition-none",
} as const;
type Move = keyof typeof MOVE;

/** A block's start, after the one before it in its group; none when nothing moves or under less motion. */
const delay = (order: number | undefined, reduced: boolean) =>
	!reduced && order ? `${order * STAGGER_MS}ms` : undefined;

/**
 * A bar in the drawing. What's taken off is striped too, so it never relies on colour alone.
 */
const drawnBar = tv({
	base: "absolute",
	variants: {
		move: MOVE,
		role: ROLE,
		// A thin strip is shorter on a narrow stage, where rows are closer together.
		size: {
			full: "h-6 rounded-bar",
			thin: "z-10 h-3 rounded-bar @max-walk-labels:h-2",
		},
		// A thin edge in the card's colour, so pieces side by side read as pieces.
		edged: { true: "ring-1 ring-surface-elevated ring-inset" },
		// Hidden blocks also drop out of the browser's find.
		hidden: { true: "invisible" },
	},
});

/** A label's swatch in the key: its bar's colour, a small square. */
const swatch = tv({
	base: "inline-block size-3 shrink-0 rounded-bar",
	variants: { role: ROLE },
});

const labelPart = tv({
	variants: {
		tone: {
			strong: "font-numeric font-semibold text-content-primary",
			muted: "italic",
		},
	},
});

// Outside `tv`: tailwind-merge reads the stripes (a background image) as a background colour and
// would drop the role's colour under them.
const stripes = (hatched: boolean | undefined) =>
	hatched ? "bg-hatch-off" : "";

function DrawnBar({
	bar,
	move,
	reduced,
}: {
	bar: Bar;
	move: Move;
	reduced: boolean;
}) {
	const plain =
		bar.role === "outline" ||
		bar.role === "rule" ||
		bar.role === "refund" ||
		bar.role === "refundOutline";
	return (
		<div
			data-block={bar.id}
			className={`${drawnBar({
				role: bar.role,
				move,
				size: bar.role === "rule" ? undefined : bar.thin ? "thin" : "full",
				edged: !plain,
				hidden: bar.opacity === 0,
			})} ${stripes(bar.hatched)}`}
			style={{
				top:
					bar.role === "rule"
						? rows(bar.row)
						: `calc(${bar.row} * var(--walk-row) + var(--walk-bar))`,
				left: `${bar.left}%`,
				width: `${bar.width}%`,
				opacity: bar.opacity,
				transitionDelay: delay(bar.order, reduced),
			}}
		/>
	);
}

function Parts({ label }: { label: Label }) {
	return label.parts.map((part, k) => (
		// A label's parts never reorder.
		// biome-ignore lint/suspicious/noArrayIndexKey: fixed order, no state
		<span key={k} className={labelPart({ tone: part.tone })}>
			{part.text}
		</span>
	));
}

/** A label on the drawing: only on a wide stage; a narrow one lists it in the key instead. */
function DrawnLabel({
	label,
	move,
	reduced,
}: {
	label: Label;
	move: Move;
	reduced: boolean;
}) {
	return (
		<div
			data-block={label.id}
			className={`absolute whitespace-nowrap text-content-secondary text-small @max-walk-labels:hidden ${MOVE[move]} ${label.end ? "-translate-x-full" : ""} ${label.opacity === 0 ? "invisible" : ""}`}
			style={{
				top: rows(label.row),
				left: `${label.left}%`,
				opacity: label.opacity,
				transitionDelay: delay(label.order, reduced),
			}}
		>
			<Parts label={label} />
		</div>
	);
}

/** The zoom lines' look: dashed and faint, so they guide the eye without reading as bars. */
const ZOOM_LINE = {
	stroke: "currentColor",
	strokeDasharray: "3 3",
	opacity: 0.55,
} as const;

/**
 * The zoom lines (#372): from the income bar's left edge, and from its true-size PCB strip's end,
 * down to the enlarged tax and PCB bars. The box runs from under the income bar (1.5rem tall,
 * `h-6`) to the tax bar's top, sized with the stage's own row and bar measures, so one drawing
 * fits wide and narrow stages alike.
 */
function ZoomLines({ shown, reduced }: { shown: Scene; reduced: boolean }) {
	const to = shown.zoom.to;
	// The line's end is an SVG attribute, which CSS can't move: React draws it once, here, and from
	// then on the effect owns it, moving it with the bars over --motion-step (#375).
	const [first] = useState(to);
	const lineRef = useRef<SVGLineElement>(null);
	const at = useRef(to);
	useEffect(() => {
		const line = lineRef.current;
		if (!line) return;
		const from = at.current;
		const place = (x: number) => {
			at.current = x;
			line.setAttribute("x2", `${x}%`);
		};
		if (reduced || from === to) {
			place(to);
			return;
		}
		const frame = { id: 0 };
		const start = performance.now();
		const tick = (now: number) => {
			const t = Math.min(1, (now - start) / MOTION_STEP_MS);
			place(from + (to - from) * easeStandard(t));
			if (t < 1) frame.id = requestAnimationFrame(tick);
		};
		frame.id = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame.id);
	}, [to, reduced]);
	return (
		<svg
			aria-hidden="true"
			className="absolute inset-x-0 w-full overflow-visible text-content-secondary"
			style={{
				top: "calc(var(--walk-bar) + 1.5rem)",
				height: `calc(${shown.zoom.toRow} * var(--walk-row) - 1.5rem)`,
			}}
		>
			<line x1="0" y1="0" x2="0" y2="100%" {...ZOOM_LINE} />
			<line
				ref={lineRef}
				data-testid="walk-zoom-line"
				x1={`${shown.zoom.from}%`}
				y1="0"
				x2={`${first}%`}
				y2="100%"
				{...ZOOM_LINE}
			/>
		</svg>
	);
}

/**
 * The drawing (#372, #373): the step's end state, still, hidden from screen readers. Its labels sit
 * on the bars when the stage is wide; when it's narrow (a phone, or large text) they move to a key
 * under it, so none overflows or overlaps. The key is real text: on a wide stage it's kept for
 * screen readers only, so they get every label either way and nothing is only in the picture.
 * The stage's height is fixed for the whole walkthrough at each size, so nothing under it moves
 * between steps. The key lists the step's end (`end`) from the press, not each phase on the way,
 * so it changes once a step and the text under it moves at most once.
 */
function Drawing({
	shown,
	end,
	words,
	phase,
	settled,
	move,
	reduced,
	ref,
	children,
}: {
	shown: Scene;
	end: Scene;
	words: DrawingWords;
	phase: number;
	settled: boolean;
	move: Move;
	reduced: boolean;
	ref: React.Ref<HTMLDivElement>;
	/** Under the stage, by the tax and PCB bars: the size button. */
	children: React.ReactNode;
}) {
	return (
		<div className="@container flex flex-col gap-2">
			{/* data-phase and data-settled: where the step's movement is, for tests to wait on. */}
			<div
				ref={ref}
				aria-hidden="true"
				data-testid="walk-stage"
				data-phase={phase}
				data-settled={settled}
				className="walk-stage relative contain-strict"
				style={{ height: rows(shown.rows) }}
			>
				<ZoomLines shown={shown} reduced={reduced} />
				{shown.blocks.map((block) =>
					block.kind === "bar" ? (
						<DrawnBar
							key={block.id}
							bar={block}
							move={move}
							reduced={reduced}
						/>
					) : (
						<DrawnLabel
							key={block.id}
							label={block}
							move={move}
							reduced={reduced}
						/>
					),
				)}
			</div>
			{children}
			<ul
				aria-label={words.key}
				data-testid="walk-key"
				className="flex flex-col gap-1 text-content-secondary text-small @min-walk-labels:sr-only"
			>
				{sceneLabels(end).map((label) => (
					<li key={label.id} className="flex items-baseline gap-2">
						<span
							aria-hidden="true"
							className={`${swatch({ role: label.swatch.role })} ${stripes(label.swatch.hatched)}`}
						/>
						<span>
							<Parts label={label} />
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

/**
 * Text that keeps the width of its widest form (#373), so a row never wraps differently from one
 * step to the next and nothing under it moves: Next and Start again, "Step 9" and "Step 12". The
 * other forms are stacked in the same place, invisible and hidden from screen readers.
 */
function Steady({
	shown,
	widest,
}: {
	shown: string;
	widest: readonly string[];
}) {
	return (
		<span className="inline-grid">
			<span className="col-start-1 row-start-1">{shown}</span>
			{widest.map((text) => (
				<span
					key={text}
					aria-hidden="true"
					className="invisible col-start-1 row-start-1"
				>
					{text}
				</span>
			))}
		</span>
	);
}

/**
 * A step's sums: one row per line, amounts lined up on the right, the total last and bold. At
 * 200% text on a phone an amount wraps under its label, still on the right.
 */
function Sums({ lines }: { lines: WalkStep["sums"] }) {
	return (
		<ul className="flex flex-col border-line-neutral border-t pt-2 text-body tabular-nums">
			{lines.map((line) => (
				<li
					// Label and amount: a step can have two labels alike ("Next RM 15,000" at 1% and 3%).
					key={`${line.label} ${line.value}`}
					className={
						line.total
							? "mt-1 flex flex-wrap justify-between gap-x-3 border-line-neutral border-t pt-2 font-semibold"
							: "flex flex-wrap justify-between gap-x-3 py-1"
					}
				>
					<span>{line.label}</span>
					<span className="ms-auto whitespace-nowrap">{line.value}</span>
				</li>
			))}
		</ul>
	);
}

/**
 * "One year's tax, step by step" (spec #370, #371): one fixed example's tax, a step at a time, with
 * Back and Next on top so nothing shifts under them. Each step shows its heading, its sentence and
 * its sums; the last step's Next reads "Start again". Step 1 shows on load and nothing plays by
 * itself. On Back or Next a polite live region reads "Step n of N, heading." and the sentence
 * (#364); focus moves to Next when Back becomes disabled or Start again is pressed. Under it, the
 * bonus PCB note, a closed "See every step as text" (native `details`, so the browser's find
 * reaches it), and the Tax relief line. The drawing (#372) sits straight under Back and Next, at a
 * fixed height, so the buttons and the drawing never move whatever the heading wraps to. It's
 * hidden from screen readers; its labels are also a key under it (visible on a narrow stage, for
 * screen readers only on a wide one), and each step in the text version has them as a line of
 * text, so no figure is only in the picture.
 */
export function TaxWalkthrough({
	words,
	figures,
}: {
	words: WalkWords;
	/** The figures the words were built from, for the drawing. */
	figures: WalkthroughFigures;
}) {
	const { steps } = words;
	const total = steps.length;
	// Where the walkthrough is: the step, and how far its movement has played. `phase` counts the
	// step's phases from 0; from `phaseCount` on (END) the step has settled. The first step, Back and
	// Start again start at END: their end shows at once.
	const [run, setRun] = useState({ index: 0, phase: END });
	const [said, setSaid] = useState("");
	const nextId = useId();
	const stageRef = useRef<HTMLDivElement>(null);
	// Read again whenever the device or in-app setting changes, even mid-step.
	const reduced = useSyncExternalStore(
		watchMotionPreference,
		isMotionReduced,
		() => true,
	);
	const { index } = run;
	const step = steps[index];
	const lastStep = index === total - 1;
	const phases = phaseCount(figures, index);
	// The tax and PCB bars, zoomed in or at actual size (#375): kept across steps, not saved.
	const [actualSize, setActualSize] = useState(false);
	// Counts size presses while the bars move to the new size; 0 once they're there.
	const [sizing, setSizing] = useState(0);
	const options = { actualSize };
	const settled = run.phase >= phases && sizing === 0;
	// Under less motion the step's end shows at once and fades in.
	const phase = reduced || run.phase >= phases ? phases - 1 : run.phase;
	const drawn = (at: number, size = ZOOMED) =>
		scene(figures, words.drawing, at, END, size);

	// One timer at a time: the phase playing now. A press, a new step or a change of setting clears
	// it, so a stale phase never lands.
	useEffect(() => {
		if (run.phase >= phases) return;
		const ms = reduced
			? FADE_MS
			: phaseMs(figures, words.drawing, index, run.phase, { actualSize });
		const timer = window.setTimeout(
			() => setRun((r) => ({ ...r, phase: reduced ? END : r.phase + 1 })),
			ms,
		);
		return () => window.clearTimeout(timer);
	}, [phases, reduced, figures, words.drawing, index, run.phase, actualSize]);

	// The bars move to the new size over one --motion-step; then the drawing is still again.
	useEffect(() => {
		if (sizing === 0) return;
		const timer = window.setTimeout(() => setSizing(0), MOTION_STEP_MS);
		return () => window.clearTimeout(timer);
	}, [sizing]);

	const go = (to: number, moving: boolean) => {
		const shown = steps[to];
		if (moving && run.phase < phases && !reduced) {
			// Pressed mid-move: the step jumps to its end first, so the next one starts from there and
			// nothing is left halfway. Its end is committed with transitions off, and reading the
			// stage's size makes the browser apply those styles now, which ends the running moves.
			flushSync(() => {
				setRun({ ...run, phase: END });
				setSizing(0);
			});
			stageRef.current?.getBoundingClientRect();
		}
		setRun({ index: to, phase: moving ? 0 : END });
		setSizing(0);
		setSaid(
			`${words.announce(to + 1, total, shown.heading)} ${shown.sentence}`,
		);
		// Back is disabled on step 1, and Start again stays Next: either way focus lands on Next.
		if (to === 0) document.getElementById(nextId)?.focus();
	};

	return (
		<div className="flex flex-col gap-3">
			<p className="text-body">{words.intro}</p>
			<Card>
				<div className="flex flex-wrap items-center gap-2">
					<Button
						variant="secondary"
						isDisabled={index === 0}
						onPress={() => go(index - 1, false)}
					>
						{words.back}
					</Button>
					<Button
						id={nextId}
						onPress={() => (lastStep ? go(0, false) : go(index + 1, true))}
					>
						<Steady
							shown={lastStep ? words.again : words.next}
							widest={[words.next, words.again]}
						/>
					</Button>
					<span className="ms-auto text-content-secondary text-small">
						<Steady
							shown={words.counter(index + 1, total)}
							widest={[words.counter(total, total)]}
						/>
					</span>
				</div>
				<Drawing
					shown={scene(figures, words.drawing, index, phase, options)}
					end={drawn(index, options)}
					words={words.drawing}
					phase={phase}
					settled={settled}
					move={settled ? "still" : "moving"}
					reduced={reduced}
					ref={stageRef}
				>
					{/* By the tax and PCB bars, outside the hidden drawing. Its label is the size shown,
					    and its name adds what a press does, so no aria-pressed (#362). Both labels hold
					    one width, so nothing beside it moves. */}
					<div className="flex justify-end">
						<Button
							variant="tertiary"
							aria-label={`${actualSize ? words.size.actual : words.size.zoomed}. ${actualSize ? words.size.toZoomed : words.size.toActual}`}
							onPress={() => {
								setActualSize(!actualSize);
								if (!reduced) setSizing((n) => n + 1);
							}}
						>
							<Steady
								shown={actualSize ? words.size.actual : words.size.zoomed}
								widest={[words.size.zoomed, words.size.actual]}
							/>
						</Button>
					</div>
				</Drawing>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 className="text-title-sm">{step.heading}</h3>
					<span
						aria-hidden="true"
						data-testid="walk-dots"
						className="flex flex-wrap gap-1.5"
					>
						{steps.map((s, k) => (
							<span
								key={s.id}
								className={`size-2 rounded-full ${k === index ? "bg-interactive-primary" : "bg-line-neutral"}`}
							/>
						))}
					</span>
				</div>
				<p className="text-body">{step.sentence}</p>
				{/* Keyed by step, so a step's list never keeps a row from the one before. */}
				<Sums key={step.id} lines={step.sums} />
				{step.small ? (
					<p className="text-content-secondary text-small">{step.small}</p>
				) : null}
			</Card>
			<div aria-live="polite" className="sr-only">
				{said}
			</div>
			<p className="text-content-secondary text-small">{words.note}</p>
			<details className="rounded-card border border-line-neutral bg-surface-neutral">
				<summary className="min-h-11 cursor-default rounded-control px-4 py-2.5 font-semibold text-body outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
					{words.textVersion}
				</summary>
				<ol className="flex flex-col gap-4 px-4 pb-4">
					{steps.map((s, k) => (
						<li key={s.id} className="flex flex-col gap-2">
							<h3 className="text-title-sm">{s.heading}</h3>
							<p className="text-body">{s.sentence}</p>
							<Sums lines={s.sums} />
							<p className="text-content-secondary text-small">
								{sceneText(drawn(k))}
							</p>
							{s.small ? (
								<p className="text-content-secondary text-small">{s.small}</p>
							) : null}
						</li>
					))}
				</ol>
			</details>
			<p className="text-body">{words.petawang}</p>
		</div>
	);
}

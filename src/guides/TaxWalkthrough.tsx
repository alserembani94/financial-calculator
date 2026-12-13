import { useId, useState } from "react";
import { Button, Card } from "#/design-system";
import {
	BAR_OFFSET,
	type Bar,
	type DrawingWords,
	type Label,
	type Role,
	scene,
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
	readonly note: string;
	readonly petawang: string;
	readonly steps: readonly WalkStep[];
	readonly drawing: DrawingWords;
}

/**
 * One row of the drawing, in rem so it grows with the text: a line of label and a bar under it
 * (the prototype's 50px at 16px text).
 */
const ROW_REM = 3.125;
const rows = (n: number) => `${n * ROW_REM}rem`;

/** Each role's colour: the theme's chart colours, so light, dark and the colour checks hold. */
const ROLE: Record<Role, string> = {
	salary: "bg-chart-takehome",
	bonus: "bg-chart-takehome/50",
	off: "bg-chart-socso",
	band: "bg-chart-epf",
	tax: "bg-chart-eis",
	pcb: "bg-chart-pcb",
	pcbBonus: "bg-chart-pcb/55",
	refund: "border-2 border-chart-pcb border-dashed",
	outline: "border border-line-neutral bg-surface-neutral",
	rule: "bg-line-neutral",
};

function DrawnBar({ bar }: { bar: Bar }) {
	const height =
		bar.role === "rule"
			? "h-px"
			: bar.thin
				? "h-3 rounded-xs"
				: "h-6 rounded-sm";
	const inset =
		bar.role === "outline" || bar.role === "rule" || bar.role === "refund"
			? ""
			: "ring-1 ring-surface-elevated ring-inset";
	return (
		<div
			data-block={bar.id}
			className={`absolute ${height} ${ROLE[bar.role]} ${inset} ${bar.hatched ? "bg-hatch-off" : ""} ${bar.thin ? "z-10" : ""}`}
			style={{
				top: rows(bar.row + (bar.role === "rule" ? 0 : BAR_OFFSET)),
				left: `${bar.left}%`,
				width: `${bar.width}%`,
				opacity: bar.opacity,
			}}
		/>
	);
}

function DrawnLabel({ label }: { label: Label }) {
	return (
		<div
			data-block={label.id}
			className={`absolute whitespace-nowrap text-content-secondary text-small ${label.end ? "-translate-x-full" : ""}`}
			style={{
				top: rows(label.row),
				left: `${label.left}%`,
				opacity: label.opacity,
			}}
		>
			{label.parts.map((part, k) => (
				<span
					// A label's parts never reorder.
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed order, no state
					key={k}
					className={
						part.tone === "strong"
							? "font-semibold text-content-primary"
							: part.tone === "muted"
								? "italic"
								: undefined
					}
				>
					{part.text}
				</span>
			))}
		</div>
	);
}

/**
 * The drawing (#372): the step's end state, still. Hidden from screen readers: every figure in it
 * is also in the step's sentence or sums. The stage's height is fixed for the whole walkthrough,
 * so nothing under it moves between steps.
 */
function Drawing({
	figures,
	words,
	step,
}: {
	figures: WalkthroughFigures;
	words: DrawingWords;
	step: number;
}) {
	const shown = scene(figures, words, step, Number.POSITIVE_INFINITY, {
		actualSize: false,
	});
	const y = (row: number) => `${(row / shown.rows) * 100}%`;
	return (
		<div
			aria-hidden="true"
			data-testid="walk-stage"
			className="relative contain-strict"
			style={{ height: rows(shown.rows) }}
		>
			<svg
				aria-hidden="true"
				className="absolute inset-0 size-full overflow-visible text-content-secondary"
			>
				<line
					x1="0"
					y1={y(shown.zoom.fromRow)}
					x2="0"
					y2={y(shown.zoom.toRow)}
					stroke="currentColor"
					strokeDasharray="3 3"
					opacity={0.55}
				/>
				<line
					x1={`${shown.zoom.from}%`}
					y1={y(shown.zoom.fromRow)}
					x2={`${shown.zoom.to}%`}
					y2={y(shown.zoom.toRow)}
					stroke="currentColor"
					strokeDasharray="3 3"
					opacity={0.55}
				/>
			</svg>
			{shown.blocks.map((block) =>
				block.kind === "bar" ? (
					<DrawnBar key={block.id} bar={block} />
				) : (
					<DrawnLabel key={block.id} label={block} />
				),
			)}
		</div>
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
 * reaches it), and the Tax relief line. The drawing (#372) sits between the
 * heading and the sentence, hidden from screen readers.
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
	const [index, setIndex] = useState(0);
	const [said, setSaid] = useState("");
	const nextId = useId();
	const step = steps[index];
	const lastStep = index === total - 1;

	const go = (to: number) => {
		const shown = steps[to];
		setIndex(to);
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
						onPress={() => go(index - 1)}
					>
						{words.back}
					</Button>
					<Button id={nextId} onPress={() => go(lastStep ? 0 : index + 1)}>
						{lastStep ? words.again : words.next}
					</Button>
					<span className="ms-auto text-content-secondary text-small">
						{words.counter(index + 1, total)}
					</span>
				</div>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 className="text-title-sm">{step.heading}</h3>
					<span aria-hidden="true" className="flex flex-wrap gap-1.5">
						{steps.map((s, k) => (
							<span
								key={s.id}
								className={`size-2 rounded-full ${k === index ? "bg-interactive-primary" : "bg-line-neutral"}`}
							/>
						))}
					</span>
				</div>
				<Drawing figures={figures} words={words.drawing} step={index} />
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
					{steps.map((s) => (
						<li key={s.id} className="flex flex-col gap-2">
							<h3 className="text-title-sm">{s.heading}</h3>
							<p className="text-body">{s.sentence}</p>
							<Sums lines={s.sums} />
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

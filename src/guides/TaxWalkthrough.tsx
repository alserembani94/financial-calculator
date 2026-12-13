import { useId, useState } from "react";
import { Button, Card } from "#/design-system";
import type { WalkStep } from "./tax-walkthrough";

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
 * reaches it), and the Tax relief line. The drawing comes in #372.
 */
export function TaxWalkthrough({ words }: { words: WalkWords }) {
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

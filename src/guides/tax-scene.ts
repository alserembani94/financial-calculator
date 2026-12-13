// The drawing in "One year's tax, step by step" (spec #370, #372): where every block and label sits
// at each step and phase, worked out from the walkthrough's figures. Pure: no DOM, no state. The
// component draws what this returns; motion (#374) only changes how it gets from one scene to the
// next, never where things end up.
//
// Positions are in "rows" down (one row is one line of label plus a bar, sized in rem so it grows
// with the text) and in percent of the stage's width across. Every block the walkthrough ever shows
// is in every scene, keyed the same way, so a step's change is only a change of style: a block not
// shown yet waits at its starting place with opacity 0, and one done with fades where it last was.

import type { Sen } from "#/breakdown/money";
import { guideMoney, guideRate } from "./relief-example";
import { shareBp, type WalkthroughFigures } from "./tax-walkthrough";

/** The drawing's labels in one language: `RELIEFS.walk.drawing` (wording.ts, wording.ms.ts). */
export interface DrawingWords {
	/** The key under the drawing: its name, for screen readers. */
	readonly key: string;
	readonly income: string;
	readonly afterDonations: string;
	readonly chargeable: string;
	readonly donation: string;
	readonly reliefs: string;
	readonly zakat: string;
	/** The tax bar's name on the slice steps, as their sums say it. */
	readonly taxSoFar: string;
	/** The tax bar's name once the slices are added up, before rebates. */
	readonly atRates: string;
	readonly year: string;
	readonly notYet: string;
	readonly pcb: string;
	readonly refund: string;
	/** "{pct} of {income}": a bar's share of salary plus bonus. */
	readonly share: (pct: string, income: string) => string;
	/** The tax bar's share while it's still before rebates (steps 5 to 10). */
	readonly shareBefore: (pct: string, income: string) => string;
}

/** What a block is coloured as (the component maps each to the theme's chart colours). */
export type Role =
	| "salary"
	| "bonus"
	| "off"
	| "band"
	| "tax"
	| "pcb"
	| "pcbBonus"
	| "refund"
	| "refundOutline"
	| "outline"
	| "rule";

/** A label's words, a part at a time: `strong` parts are amounts, `muted` ones are asides. */
export interface LabelPart {
	readonly text: string;
	readonly tone?: "strong" | "muted";
}

interface Placed {
	readonly id: string;
	/** Rows down from the top of the stage. */
	readonly row: number;
	/** Percent of the stage's width from the left (from the right edge for an `end` label). */
	readonly left: number;
	readonly opacity: number;
	/**
	 * Its place in a group that moves together (the reliefs, the slices): when they move, each
	 * starts a little after the one before (`STAGGER_MS`). None means first.
	 */
	readonly order?: number;
}

export interface Bar extends Placed {
	readonly kind: "bar";
	readonly width: number;
	readonly role: Role;
	/** A thin strip (the true-size strips on the income bar) instead of a full bar. */
	readonly thin?: true;
	/** Striped: an amount taken off (donation, reliefs, zakat), or the refund. */
	readonly hatched?: true;
}

/** A label's swatch in the key under the drawing: the colour of the bar it names. */
export interface Swatch {
	readonly role: Role;
	readonly hatched?: true;
}

export interface Label extends Placed {
	readonly kind: "label";
	readonly parts: readonly LabelPart[];
	readonly swatch: Swatch;
	/** Ends at `left` instead of starting there. */
	readonly end?: true;
	/** Where it's read in `sceneText`, when not its own row: the refund, after the bars it's from. */
	readonly readRow?: number;
}

export type Block = Bar | Label;

/**
 * The dashed zoom line, from the bottom of the true-size PCB strip's end (on the income bar, row 0)
 * to the top of the enlarged tax bar, where the PCB bar's end is.
 */
export interface ZoomLine {
	/** Percent across, on the income bar. */
	readonly from: number;
	/** Percent across, on the tax bar. */
	readonly to: number;
	/** The tax bar's row. */
	readonly toRow: number;
}

export interface Scene {
	readonly blocks: readonly Block[];
	readonly zoom: ZoomLine;
	/** The stage's height, in rows: fixed for the whole walkthrough. */
	readonly rows: number;
	/** How many phases this step has (the last is its end state). */
	readonly phases: number;
}

/** Before it's first shown, where a block waits instead of its first place. */
type From = {
	readonly from?: { readonly row?: number; readonly left?: number };
};
type DraftBar = Omit<Bar, "opacity"> & { readonly opacity?: number } & From;
type DraftLabel = Omit<Label, "opacity"> & {
	readonly opacity?: number;
} & From;
type Draft = DraftBar | DraftLabel;

const pct = (bp: number) => `${(bp / 100).toFixed(1)}%`;

/** Which step is which: four before the slices, one per slice, three after. */
export function stepsOf(f: WalkthroughFigures) {
	const firstSlice = 4;
	const added = firstSlice + f.slices.length;
	return {
		bands: 3,
		firstSlice,
		added,
		rebates: added + 1,
		pcb: added + 2,
		count: added + 3,
	};
}

/** How many steps the drawing has: the same as the words' (4 + slices + 3). */
export const sceneSteps = (f: WalkthroughFigures): number => stepsOf(f).count;

/** How many phases step `step` has: the bands and the adding up move twice. */
export function phaseCount(f: WalkthroughFigures, step: number): number {
	const at = stepsOf(f);
	return step === at.bands || step === at.added ? 2 : 1;
}

/** What every step's picture is drawn with: the layout, the scales and the words. */
function context(f: WalkthroughFigures, actualSize: boolean, w: DrawingWords) {
	const taxRow = f.slices.length + 2;
	const pcbRow = taxRow + 1.15;
	// The enlarged scale: the larger of PCB and the tax at the rates fills about 90% of the width,
	// rounded up to a whole RM500 so the scale reads plainly.
	const biggest = Math.max(f.pcbForYear, f.taxAtRates);
	const zoomTo = Math.ceil((biggest * 1.1) / 50_000) * 50_000 || 1;
	const onIncome = (v: Sen) => (v / f.income) * 100;
	return {
		f,
		w,
		actualSize,
		at: stepsOf(f),
		taxRow,
		pcbRow,
		rows: pcbRow + 1.05,
		onIncome,
		// The tax and PCB bars: enlarged, or (actual size) on the income bar's own scale.
		onTax: (v: Sen) => (actualSize ? onIncome(v) : (v / zoomTo) * 100),
	};
}
type Context = ReturnType<typeof context>;

const rm = guideMoney;
const amount = (text: string): LabelPart => ({ text, tone: "strong" });
const label = (
	id: string,
	row: number,
	left: number,
	swatch: Swatch,
	parts: LabelPart[],
	end?: true,
): DraftLabel => ({
	id,
	kind: "label",
	row,
	left,
	swatch,
	parts,
	...(end && { end }),
});
const OFF: Swatch = { role: "off", hatched: true };

/** Every step's phases, each the picture after it, before the fixed blocks are added. */
function sequence(c: Context): readonly (readonly (readonly Draft[])[])[] {
	const { f, w, onIncome, onTax, taxRow, pcbRow, actualSize } = c;
	const n = f.slices.length;

	// The income bar, cut off at `end`: twelve months of salary, then the bonus.
	const incomeBar = (end: Sen): DraftBar[] =>
		Array.from({ length: 13 }, (_, i) => {
			const from = i * f.salary;
			const size = i < 12 ? f.salary : f.bonus;
			const shown = Math.max(0, Math.min(from + size, end) - from);
			return {
				id: `month-${i + 1}`,
				kind: "bar",
				row: 0,
				left: onIncome(from),
				width: onIncome(shown),
				role: i < 12 ? "salary" : "bonus",
				opacity: shown > 0 ? 1 : 0,
			};
		});
	const off = (
		id: string,
		from: Sen,
		size: Sen,
		row: number,
		order?: number,
	): DraftBar => ({
		id,
		...(order && { order }),
		kind: "bar",
		row,
		left: onIncome(from),
		width: onIncome(size),
		role: "off",
		hatched: true,
		// It lifts off the income bar.
		from: { row: 0 },
	});
	// Blocks fading out go together, not one after another.
	const gone = <T extends Draft>(blocks: T[]): T[] =>
		blocks.map(({ order: _order, ...b }) => ({ ...b, opacity: 0 }) as T);

	// Step 2: the donation, off the top end of the bar.
	const donation = off("donation", f.afterDonations, f.donation, 1);
	const donationLabel = label(
		"donation-label",
		1,
		100,
		OFF,
		[{ text: `${w.donation} ` }, amount(`−\u00a0${rm(f.donation)}`)],
		true,
	);
	// Step 3: each relief, off the end of what the donation left, ending at chargeable income.
	const reliefParts: [string, Sen][] = [
		["relief-life", f.reliefs.lifeInsurance],
		["relief-socso-eis", f.reliefs.socsoEis],
		["relief-epf", f.reliefs.epf],
		["relief-self", f.reliefs.self],
	];
	let reliefEnd = f.afterDonations;
	const reliefs = reliefParts.map(([id, size], k) => {
		reliefEnd -= size;
		return off(id, reliefEnd, size, 2, k);
	});
	const reliefsLabel = label(
		"reliefs-label",
		2,
		onIncome(f.afterDonations),
		OFF,
		[{ text: `${w.reliefs} ` }, amount(`−\u00a0${rm(f.reliefs.total)}`)],
		true,
	);
	const takenOff = () => [donation, ...reliefs];

	// Step 4: chargeable income cut into its slices, one row each.
	const band = (k: number, own: boolean): DraftBar => ({
		id: `slice-${k + 1}`,
		kind: "bar",
		// Fanning out to their rows, one after another.
		...(own && k && { order: k }),
		row: own ? k + 1 : 0,
		left: onIncome(f.slices[k].from),
		width: onIncome(f.slices[k].width),
		role: "band",
	});
	const bandLabel = (k: number): DraftLabel => ({
		...label(
			`slice-${k + 1}-label`,
			k + 1,
			onIncome(f.slices[k].from),
			{ role: "band" },
			[amount(guideRate(f.slices[k].rateBp))],
		),
		// With its slice.
		...(k && { order: k }),
	});
	// Steps 5 on: each slice's tax, on the enlarged scale, in its own row.
	const before = (k: number) => f.slices[k].taxSoFar - f.slices[k].tax;
	const piece = (k: number, row = k + 1): DraftBar => ({
		id: `slice-${k + 1}`,
		kind: "bar",
		row,
		left: onTax(before(k)),
		width: onTax(f.slices[k].tax),
		role: "tax",
	});
	const pieceLabel = (k: number) => {
		const s = f.slices[k];
		// Past the middle, the label ends at the piece's end so it stays inside the stage.
		const far = onTax(before(k)) > 40;
		return label(
			`slice-${k + 1}-label`,
			k + 1,
			far ? onTax(s.taxSoFar) : onTax(before(k)),
			{ role: "tax" },
			[{ text: `${guideRate(s.rateBp)} ` }, amount(rm(s.tax))],
			far || undefined,
		);
	};
	const ks = f.slices.map((_, k) => k);
	// The tax bar, filled up to `end`: the pieces side by side.
	const taxBar = (end: Sen, joining = false): DraftBar[] =>
		ks.map((k) => ({
			...piece(k, taxRow),
			// Joining the tax bar one after another.
			...(joining && k && { order: k }),
			width: onTax(
				Math.max(0, Math.min(f.slices[k].taxSoFar, end) - before(k)),
			),
		}));
	// Labels that end at a point on the enlarged bars would run off the stage's left edge at
	// actual size, where those points are a few percent across: they're drawn zoomed in only.
	const zoomedOnly = actualSize ? 0 : 1;

	return [
		[incomeBar(f.income)],
		[[...incomeBar(f.afterDonations), donation, donationLabel]],
		[[...incomeBar(f.chargeable), ...takenOff(), donationLabel, reliefsLabel]],
		[
			[
				...incomeBar(f.chargeable),
				...gone(takenOff()),
				...ks.map((k) => band(k, false)),
			],
			[
				...incomeBar(f.chargeable),
				...gone(takenOff()),
				...ks.map((k) => band(k, true)),
				...ks.map(bandLabel),
			],
		],
		...ks.map((k) => [
			[
				...incomeBar(f.chargeable),
				...ks.map((j) => (j <= k ? piece(j) : band(j, true))),
				...ks.map((j) => (j <= k ? pieceLabel(j) : bandLabel(j))),
			],
		]),
		[
			[
				...incomeBar(f.chargeable),
				...ks.map((k) => piece(k)),
				...ks.map(pieceLabel),
			],
			[
				...incomeBar(f.chargeable),
				...taxBar(f.taxAtRates, true),
				...gone(ks.map(pieceLabel)),
			],
		],
		[
			[
				...incomeBar(f.chargeable),
				...taxBar(f.taxForYear),
				// Zakat lifts off the tax bar's end. The RM400 rebate never applies in the example
				// (tax-walkthrough.test.ts checks every year), so zakat is all that comes off.
				{
					id: "zakat",
					kind: "bar",
					row: n,
					left: onTax(f.taxForYear),
					width: onTax(f.zakat),
					role: "off",
					hatched: true,
					from: { row: taxRow },
				},
				{
					...label(
						"zakat-label",
						n,
						onTax(f.taxForYear + f.zakat),
						OFF,
						[{ text: `${w.zakat} ` }, amount(`−\u00a0${rm(f.zakat)}`)],
						true,
					),
					opacity: zoomedOnly,
				},
			],
		],
		[
			[
				...incomeBar(f.chargeable),
				...taxBar(f.taxForYear),
				{
					id: "refund",
					kind: "bar",
					row: taxRow,
					left: onTax(f.taxForYear),
					width: onTax(f.refund),
					role: "refund",
					hatched: true,
				},
				{
					id: "refund-pcb",
					kind: "bar",
					row: pcbRow,
					left: onTax(f.taxForYear),
					width: onTax(f.refund),
					role: "refundOutline",
				},
				{
					// Just above the tax bar's own label, so the two never meet, whatever their length;
					// read after the PCB bar, since it's the difference between the two.
					...label(
						"refund-label",
						taxRow - 0.5,
						onTax(f.pcbForYear),
						{ role: "refund", hatched: true },
						[{ text: `${w.refund} ` }, amount(rm(f.refund))],
						true,
					),
					readRow: pcbRow + 0.5,
					opacity: zoomedOnly,
				},
			],
		],
	];
}

/** The blocks on screen at every step: the top bar's outline and label, and the two bars to compare. */
function fixed(c: Context, step: number): Draft[] {
	const { f, w, at, onIncome, onTax, taxRow, pcbRow } = c;
	const income = rm(f.income);
	const [topName, topAmount] =
		step === 0
			? [w.income, f.income]
			: step === 1
				? [w.afterDonations, f.afterDonations]
				: [w.chargeable, f.chargeable];
	// The tax bar's words: not worked out until the first slice; then the tax so far, then the tax
	// at the rates, both before rebates; from the rebates step, the year's tax.
	const [taxName, tax] =
		step < at.firstSlice
			? [w.year, null]
			: step < at.added
				? [w.taxSoFar, f.slices[step - at.firstSlice].taxSoFar]
				: step < at.rebates
					? [w.atRates, f.taxAtRates]
					: [w.year, f.taxForYear];
	const taxParts: LabelPart[] =
		tax === null
			? [{ text: `${taxName} ` }, { text: w.notYet, tone: "muted" }]
			: [
					{ text: `${taxName} ` },
					amount(rm(tax)),
					{
						text: ` · ${(step < at.rebates ? w.shareBefore : w.share)(pct(shareBp(tax, f.income)), income)}`,
					},
				];
	return [
		{
			id: "income-outline",
			kind: "bar",
			row: 0,
			left: 0,
			width: 100,
			role: "outline",
		},
		label("income-label", 0, 0, { role: "salary" }, [
			{ text: `${topName} ` },
			amount(rm(topAmount)),
		]),
		// True size: what PCB and the tax are as parts of the income bar.
		{
			id: "pcb-true",
			kind: "bar",
			row: 0,
			left: 0,
			width: onIncome(f.pcbForYear),
			role: "pcb",
			thin: true,
		},
		{
			id: "tax-true",
			kind: "bar",
			row: 0.26,
			left: 0,
			width: onIncome(tax ?? 0),
			role: "tax",
			thin: true,
			opacity: tax === null ? 0 : 1,
		},
		{
			id: "rule",
			kind: "bar",
			row: taxRow - 1.08,
			left: 0,
			width: 100,
			role: "rule",
		},
		{
			id: "tax-outline",
			kind: "bar",
			row: taxRow,
			left: 0,
			width: 100,
			role: "outline",
		},
		label("tax-label", taxRow, 0, { role: "tax" }, taxParts),
		{
			id: "pcb-salary",
			kind: "bar",
			row: pcbRow,
			left: 0,
			width: onTax(f.pcbOnSalary),
			role: "pcb",
		},
		{
			id: "pcb-bonus",
			kind: "bar",
			row: pcbRow,
			left: onTax(f.pcbOnSalary),
			width: onTax(f.pcbOnBonus),
			role: "pcbBonus",
		},
		label("pcb-label", pcbRow, 0, { role: "pcb" }, [
			{ text: `${w.pcb} ` },
			amount(rm(f.pcbForYear)),
			{ text: ` · ${w.share(pct(f.shares.pcbBp), income)}` },
		]),
	];
}

/** A draft as drawn: its opacity settled (shown unless it says otherwise), its waiting place dropped. */
function settle({ from: _from, ...b }: Draft): Block {
	return b.kind === "bar"
		? { ...b, opacity: b.opacity ?? 1 }
		: { ...b, opacity: b.opacity ?? 1 };
}

/** Where a block waits, unseen, before it's first shown. */
const waiting = (b: Draft): Block => ({
	...settle(b),
	...b.from,
	opacity: 0,
});

/**
 * The drawing at `step` (from 0) and `phase` (from 0; past the step's last phase means its end
 * state), with the tax and PCB bars enlarged or at `actualSize`. Every block of the walkthrough is
 * in the list, in the same order at every step.
 */
export function scene(
	f: WalkthroughFigures,
	w: DrawingWords,
	step: number,
	phase: number,
	{ actualSize }: { actualSize: boolean },
): Scene {
	const c = context(f, actualSize, w);
	const steps = sequence(c);
	// Walk the whole sequence up to here, so a block that has gone stays where it was last seen,
	// and one not shown yet waits where it starts.
	const last = new Map<string, Block>();
	const first = new Map<string, Block>();
	for (const [s, phases] of steps.entries()) {
		for (const [ph, p] of phases.entries()) {
			const here = [...fixed(c, s), ...p];
			for (const b of here) if (!first.has(b.id)) first.set(b.id, waiting(b));
			if (s > step || (s === step && ph > phase)) continue;
			const shown = new Set(here.map((b) => b.id));
			for (const [id, b] of last)
				if (!shown.has(id)) last.set(id, { ...b, opacity: 0 });
			for (const b of here) last.set(b.id, settle(b));
		}
	}
	return {
		blocks: [...first.values()].map((b) => last.get(b.id) ?? b),
		rows: c.rows,
		phases: steps[step]?.length ?? 1,
		zoom: {
			from: c.onIncome(f.pcbForYear),
			to: c.onTax(f.pcbForYear),
			toRow: c.taxRow,
		},
	};
}

/**
 * The labels shown, in reading order: top to bottom, left to right, the refund after the bars it's
 * the difference of. The key under a narrow drawing lists them, and `sceneText` reads them.
 */
export function sceneLabels(shown: Scene): readonly Label[] {
	return shown.blocks
		.filter((b): b is Label => b.kind === "label" && b.opacity > 0)
		.sort(
			(a, b) => (a.readRow ?? a.row) - (b.readRow ?? b.row) || a.left - b.left,
		);
}

/** The drawing's labels as one line of text, so nothing is only in the picture (the text version). */
export function sceneText(shown: Scene): string {
	const lines = sceneLabels(shown).map((b) =>
		b.parts.map((p) => p.text).join(""),
	);
	return `${lines.join(". ")}.`;
}

/** One move: `--motion-step` in styles.css (a test keeps the two the same). */
export const MOTION_STEP_MS = 500;
/** Between one block of a group and the next, when they move one after another. */
export const STAGGER_MS = 40;
/** Under less motion nothing moves; blocks fade in place: `--motion-hover`. */
export const FADE_MS = 150;

const samePlace = (a: Block, b: Block) =>
	a.row === b.row &&
	a.left === b.left &&
	a.opacity === b.opacity &&
	(a.kind !== "bar" || b.kind !== "bar" || a.width === b.width);

/**
 * How long phase `phase` of step `step` takes to play, from the picture before it: one move, plus
 * the stagger of the last block in a group that changes place; none if nothing changes. Phases
 * play back to back, so a step's length is the sum of its phases'.
 */
export function phaseMs(
	f: WalkthroughFigures,
	w: DrawingWords,
	step: number,
	phase: number,
	options: { actualSize: boolean },
): number {
	const before =
		phase === 0
			? scene(f, w, step - 1, Number.POSITIVE_INFINITY, options)
			: scene(f, w, step, phase - 1, options);
	const after = scene(f, w, step, phase, options);
	const was = new Map(before.blocks.map((b) => [b.id, b]));
	let last = -1;
	for (const b of after.blocks) {
		const old = was.get(b.id);
		if (old && !samePlace(old, b)) last = Math.max(last, b.order ?? 0);
	}
	// A phase where nothing moves takes no time: the next one starts at once.
	return last < 0 ? 0 : MOTION_STEP_MS + last * STAGGER_MS;
}

/**
 * `--ease-standard`, cubic-bezier(0.2, 0.8, 0.2, 1), as a function of time from 0 to 1, for the one
 * thing CSS can't move: the zoom line's end, an SVG attribute (#375). Solved for x by bisection,
 * which is plenty for a 500ms line.
 */
export function easeStandard(t: number): number {
	if (t <= 0) return 0;
	if (t >= 1) return 1;
	const [x1, y1, x2, y2] = [0.2, 0.8, 0.2, 1];
	const at = (a: number, b: number, s: number) =>
		3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
	let lo = 0;
	let hi = 1;
	for (let k = 0; k < 30; k++) {
		const mid = (lo + hi) / 2;
		if (at(x1, x2, mid) < t) lo = mid;
		else hi = mid;
	}
	return at(y1, y2, (lo + hi) / 2);
}

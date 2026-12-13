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
	readonly income: string;
	readonly afterDonations: string;
	readonly chargeable: string;
	readonly donation: string;
	readonly reliefs: string;
	readonly zakat: string;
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
}

export interface Bar extends Placed {
	readonly kind: "bar";
	readonly width: number;
	readonly role: Role;
	/** A thin strip (the true-size strips on the income bar) instead of a full bar. */
	readonly thin?: true;
	/** Striped: an amount taken off (donation, reliefs, zakat) or the refund. */
	readonly hatched?: true;
}

export interface Label extends Placed {
	readonly kind: "label";
	readonly parts: readonly LabelPart[];
	/** Ends at `left` instead of starting there. */
	readonly end?: true;
}

export type Block = Bar | Label;

/** The dashed zoom line, from the true-size PCB strip's end to the enlarged PCB bar's. */
export interface ZoomLine {
	/** Percent across, at the bottom of the income bar. */
	readonly from: number;
	/** Percent across, at the top of the tax bar. */
	readonly to: number;
	readonly fromRow: number;
	readonly toRow: number;
}

export interface Scene {
	readonly blocks: readonly Block[];
	readonly zoom: ZoomLine;
	/** The stage's height, in rows: fixed for the whole walkthrough. */
	readonly rows: number;
}

/** Where a bar sits under its label, in rows. */
export const BAR_OFFSET = 0.38;

type Draft = Omit<Bar, "opacity"> & { readonly opacity?: number };
type DraftLabel = Omit<Label, "opacity"> & { readonly opacity?: number };
type Phase = readonly (Draft | DraftLabel)[];

const pct = (bp: number) => `${(bp / 100).toFixed(1)}%`;

/** The fixed layout every step shares: the slices' rows, then the tax and PCB bars. */
function layout(f: WalkthroughFigures) {
	const sliceRows = f.slices.length;
	const taxRow = sliceRows + 2;
	const pcbRow = taxRow + 1.15;
	// The enlarged scale: the larger of PCB and the tax at the rates fills about 90% of the width,
	// rounded up to a whole RM500 so the scale reads plainly.
	const biggest = Math.max(f.pcbForYear, f.taxAtRates);
	const zoomTo = Math.ceil((biggest * 1.1) / 50_000) * 50_000 || 1;
	return { taxRow, pcbRow, rows: pcbRow + 1.05, zoomTo };
}

/** How many phases step `step` has (the last is its end state). */
export function phaseCount(f: WalkthroughFigures, step: number): number {
	return sequence(f, false, words0)[step]?.length ?? 1;
}

// Phase counts don't depend on the words or the size: a stand-in to count with.
const words0: DrawingWords = {
	income: "",
	afterDonations: "",
	chargeable: "",
	donation: "",
	reliefs: "",
	zakat: "",
	year: "",
	notYet: "",
	pcb: "",
	refund: "",
	share: () => "",
	shareBefore: () => "",
};

/** Every step's phases, each the picture after it, before the fixed blocks are added. */
function sequence(
	f: WalkthroughFigures,
	actualSize: boolean,
	w: DrawingWords,
): readonly (readonly Phase[])[] {
	const { taxRow, pcbRow, zoomTo } = layout(f);
	const n = f.slices.length;
	const onIncome = (v: Sen) => (v / f.income) * 100;
	// The tax and PCB bars: enlarged, or (actual size) on the income bar's own scale.
	const onTax = (v: Sen) => (actualSize ? onIncome(v) : (v / zoomTo) * 100);
	const rm = guideMoney;
	const amount = (text: string): LabelPart => ({ text, tone: "strong" });
	const label = (
		id: string,
		row: number,
		left: number,
		parts: LabelPart[],
		end?: true,
	): DraftLabel => ({
		id,
		kind: "label",
		row,
		left,
		parts,
		...(end && { end }),
	});

	// The income bar, cut off at `end`: twelve months of salary, then the bonus.
	const incomeBar = (end: Sen): Draft[] =>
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
	const off = (id: string, from: Sen, size: Sen, row: number): Draft => ({
		id,
		kind: "bar",
		row,
		left: onIncome(from),
		width: onIncome(size),
		role: "off",
		hatched: true,
	});
	const gone = <T extends Draft | DraftLabel>(blocks: T[]): T[] =>
		blocks.map((b) => ({ ...b, opacity: 0 }));

	// Step 2: the donation, off the top end of the bar.
	const donation = off("donation", f.afterDonations, f.donation, 1);
	const donationLabel = label(
		"donation-label",
		1,
		100,
		[{ text: `${w.donation} ` }, amount(`− ${rm(f.donation)}`)],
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
	const reliefs = reliefParts.map(([id, size]) => {
		reliefEnd -= size;
		return off(id, reliefEnd, size, 2);
	});
	const reliefsLabel = label(
		"reliefs-label",
		2,
		onIncome(f.afterDonations),
		[{ text: `${w.reliefs} ` }, amount(`− ${rm(f.reliefs.total)}`)],
		true,
	);
	const takenOff = () => [donation, ...reliefs];

	// Step 4: chargeable income cut into its slices, one row each.
	const band = (k: number, own: boolean): Draft => ({
		id: `slice-${k + 1}`,
		kind: "bar",
		row: own ? k + 1 : 0,
		left: onIncome(f.slices[k].from),
		width: onIncome(f.slices[k].width),
		role: "band",
	});
	const bandLabel = (k: number) =>
		label(`slice-${k + 1}-label`, k + 1, onIncome(f.slices[k].from), [
			amount(guideRate(f.slices[k].rateBp)),
		]);
	// Steps 5 on: each slice's tax, on the enlarged scale, in its own row.
	const piece = (k: number, row = k + 1): Draft => {
		const before = f.slices[k].taxSoFar - f.slices[k].tax;
		return {
			id: `slice-${k + 1}`,
			kind: "bar",
			row,
			left: onTax(before),
			width: onTax(f.slices[k].tax),
			role: "tax",
		};
	};
	const pieceLabel = (k: number) => {
		const s = f.slices[k];
		const before = s.taxSoFar - s.tax;
		// Past the middle, the label ends at the piece's end so it stays inside the stage.
		const far = onTax(before) > 40;
		return label(
			`slice-${k + 1}-label`,
			k + 1,
			far ? onTax(s.taxSoFar) : onTax(before),
			[{ text: `${guideRate(s.rateBp)} ` }, amount(rm(s.tax))],
			far || undefined,
		);
	};
	const ks = f.slices.map((_, k) => k);
	// The tax bar, filled up to `end`: the pieces side by side.
	const taxBar = (end: Sen): Draft[] =>
		ks.map((k) => {
			const before = f.slices[k].taxSoFar - f.slices[k].tax;
			return {
				...piece(k, taxRow),
				width: onTax(Math.max(0, Math.min(f.slices[k].taxSoFar, end) - before)),
			};
		});
	const rebated = f.taxAtRates - f.taxForYear;

	const steps: Phase[][] = [
		[[...incomeBar(f.income)]],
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
		...ks.map((k): Phase[] => [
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
				...taxBar(f.taxAtRates),
				...gone(ks.map(pieceLabel)),
			],
		],
		[
			[
				...incomeBar(f.chargeable),
				...taxBar(f.taxForYear),
				{
					id: "zakat",
					kind: "bar",
					row: n,
					left: onTax(f.taxForYear),
					width: onTax(rebated),
					role: "off",
					hatched: true,
				},
				label(
					"zakat-label",
					n,
					onTax(f.taxAtRates),
					[{ text: `${w.zakat} ` }, amount(`− ${rm(rebated)}`)],
					true,
				),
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
					role: "outline",
				},
				label(
					"refund-label",
					taxRow - 1.25,
					onTax(f.pcbForYear),
					[{ text: `${w.refund} ` }, amount(rm(f.refund))],
					true,
				),
			],
		],
	];
	return steps;
}

/** The blocks on screen at every step: the top bar's outline and label, and the two bars to compare. */
function fixed(
	f: WalkthroughFigures,
	step: number,
	actualSize: boolean,
	w: DrawingWords,
): (Draft | DraftLabel)[] {
	const { taxRow, pcbRow, zoomTo } = layout(f);
	const n = f.slices.length;
	const onIncome = (v: Sen) => (v / f.income) * 100;
	const onTax = (v: Sen) => (actualSize ? onIncome(v) : (v / zoomTo) * 100);
	const rm = guideMoney;
	const income = rm(f.income);
	const firstSlice = 4;
	const added = firstSlice + n;
	const rebates = added + 1;
	const top: LabelPart[] =
		step === 0
			? [{ text: `${w.income} ` }, { text: income, tone: "strong" }]
			: step === 1
				? [
						{ text: `${w.afterDonations} ` },
						{ text: rm(f.afterDonations), tone: "strong" },
					]
				: [
						{ text: `${w.chargeable} ` },
						{ text: rm(f.chargeable), tone: "strong" },
					];
	// The tax bar's words: not worked out until the first slice; then the tax so far, before
	// rebates; from the rebates step, the year's tax.
	const taxSoFar =
		step < firstSlice
			? null
			: step < added
				? f.slices[step - firstSlice].taxSoFar
				: step < rebates
					? f.taxAtRates
					: f.taxForYear;
	const tax: LabelPart[] =
		taxSoFar === null
			? [{ text: `${w.year} ` }, { text: w.notYet, tone: "muted" }]
			: [
					{ text: `${w.year} ` },
					{ text: rm(taxSoFar), tone: "strong" },
					{
						text: ` · ${(step < rebates ? w.shareBefore : w.share)(pct(shareBp(taxSoFar, f.income)), income)}`,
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
		{ id: "income-label", kind: "label", row: 0, left: 0, parts: top },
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
			width: onIncome(taxSoFar ?? 0),
			role: "tax",
			thin: true,
			opacity: taxSoFar ? 1 : 0,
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
		{ id: "tax-label", kind: "label", row: taxRow, left: 0, parts: tax },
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
		{
			id: "pcb-label",
			kind: "label",
			row: pcbRow,
			left: 0,
			parts: [
				{ text: `${w.pcb} ` },
				{ text: rm(f.pcbForYear), tone: "strong" },
				{
					text: ` · ${w.share(pct(f.shares.pcbBp), income)}`,
				},
			],
		},
	];
}

const settle = (b: Draft | DraftLabel): Block =>
	({ ...b, opacity: b.opacity ?? 1 }) as Block;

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
	const { taxRow, rows, zoomTo } = layout(f);
	const steps = sequence(f, actualSize, w);
	// Walk the whole sequence up to here, so a block that has gone stays where it was last seen,
	// and one not shown yet waits where it first appears.
	const last = new Map<string, Block>();
	const first = new Map<string, Block>();
	for (const [s, phases] of steps.entries()) {
		for (const [ph, p] of phases.entries()) {
			const here = [...fixed(f, s, actualSize, w), ...p];
			for (const b of here) if (!first.has(b.id)) first.set(b.id, settle(b));
			if (s > step || (s === step && ph > phase)) continue;
			const shown = new Set(here.map((b) => b.id));
			for (const [id, b] of last)
				if (!shown.has(id)) last.set(id, { ...b, opacity: 0 });
			for (const b of here) last.set(b.id, settle(b));
		}
	}
	const blocks = [...first.values()].map(
		(b) => last.get(b.id) ?? { ...b, opacity: 0 },
	);
	const toPcb = actualSize
		? (f.pcbForYear / f.income) * 100
		: (f.pcbForYear / zoomTo) * 100;
	return {
		blocks,
		rows,
		zoom: {
			from: (f.pcbForYear / f.income) * 100,
			to: toPcb,
			fromRow: 0.9,
			toRow: taxRow + BAR_OFFSET,
		},
	};
}

/** How many steps the drawing has: the same as the words' (4 + slices + 3). */
export const sceneSteps = (f: WalkthroughFigures): number =>
	f.slices.length + 7;

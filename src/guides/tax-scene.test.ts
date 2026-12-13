// The walkthrough's drawing (#372): where each block sits at each step, worked out from the figures.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { YEARS } from "#/breakdown/years";
import {
	type Bar,
	type Block,
	easeStandard,
	FADE_MS,
	MOTION_STEP_MS,
	phaseCount,
	phaseMs,
	STAGGER_MS,
	scene,
	sceneLabels,
	sceneSteps,
	sceneText,
} from "./tax-scene";
import { walkthroughFigures } from "./tax-walkthrough";
import { RELIEFS } from "./wording";

const f = walkthroughFigures(2026);
const W = RELIEFS.walk.drawing;
const end = (step: number, actualSize = false) =>
	scene(f, W, step, Number.POSITIVE_INFINITY, { actualSize });
const by = (blocks: readonly Block[], id: string) => {
	const block = blocks.find((b) => b.id === id);
	if (!block) throw new Error(`no block ${id}`);
	return block;
};
const bar = (blocks: readonly Block[], id: string) => by(blocks, id) as Bar;
const text = (blocks: readonly Block[], id: string) => {
	const block = by(blocks, id);
	return block.kind === "label"
		? block.parts
				.map((p) => p.text)
				.join("")
				.replace(/ /g, " ")
		: "";
};
const all = (actualSize: boolean) =>
	Array.from({ length: sceneSteps(f) }, (_, step) =>
		Array.from({ length: phaseCount(f, step) }, (_, phase) => ({
			step,
			phase,
			shown: scene(f, W, step, phase, { actualSize }),
		})),
	).flat();

describe("the drawing's scenes (#372)", () => {
	it("has a step for each of the words' steps, with two phases where things move twice", () => {
		expect(sceneSteps(f)).toBe(RELIEFS.walk.steps.length);
		expect(
			Array.from({ length: sceneSteps(f) }, (_, s) => phaseCount(f, s)),
		).toEqual([1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1]);
		for (let step = 0; step < sceneSteps(f); step++)
			expect(scene(f, W, step, 0, { actualSize: false }).phases).toBe(
				phaseCount(f, step),
			);
	});

	it.each([
		false,
		true,
	])("keys every block from step 1, in the same order, at every step and phase (actual size: %s)", (actualSize) => {
		const scenes = all(actualSize);
		const ids = scenes[0].shown.blocks.map((b) => b.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const { shown } of scenes)
			expect(shown.blocks.map((b) => b.id)).toEqual(ids);
		// Ones not shown yet wait at opacity 0 where they start: the donation and zakat lift off
		// the bar they come from, the refund waits where it's first shown.
		const blocks = scenes[0].shown.blocks;
		const taxRow = bar(blocks, "tax-outline").row;
		expect(bar(blocks, "donation")).toMatchObject({ row: 0, opacity: 0 });
		expect(bar(blocks, "relief-self")).toMatchObject({ row: 0, opacity: 0 });
		const zakat = bar(end(9, actualSize).blocks, "zakat");
		expect(zakat).toMatchObject({ row: taxRow, opacity: 0 });
		expect(zakat.left).toBeCloseTo(
			bar(end(10, actualSize).blocks, "zakat").left,
		);
		expect(bar(blocks, "refund")).toMatchObject({ row: taxRow, opacity: 0 });
		expect(bar(blocks, "refund").left).toBeCloseTo(
			bar(end(11, actualSize).blocks, "refund").left,
		);
	});

	it.each([
		false,
		true,
	])("keeps the tax and PCB bars, and the stage's height, fixed on every step (actual size: %s)", (actualSize) => {
		const scenes = all(actualSize);
		const first = scenes[0].shown;
		for (const { shown } of scenes) {
			expect(shown.rows).toBe(first.rows);
			for (const id of [
				"tax-outline",
				"tax-label",
				"pcb-salary",
				"pcb-bonus",
				"pcb-label",
			]) {
				const was = by(first.blocks, id);
				const is = by(shown.blocks, id);
				expect([is.row, is.left, is.opacity], id).toEqual([
					was.row,
					was.left,
					1,
				]);
			}
		}
	});

	it("keeps every bar inside the stage", () => {
		for (const actualSize of [false, true])
			for (const { step, shown } of all(actualSize))
				for (const b of shown.blocks)
					if (b.kind === "bar") {
						expect(b.left, `${b.id} at ${step}`).toBeGreaterThanOrEqual(0);
						expect(b.left + b.width, `${b.id} at ${step}`).toBeLessThanOrEqual(
							100.000_001,
						);
					}
	});

	it("draws step 1: twelve months and the bonus across the income bar, PCB's true size on it", () => {
		const { blocks } = end(0);
		expect(bar(blocks, "month-1")).toMatchObject({ left: 0, row: 0 });
		expect(bar(blocks, "month-1").width).toBeCloseTo((6_000 / 78_000) * 100);
		expect(bar(blocks, "month-13")).toMatchObject({ role: "bonus" });
		expect(bar(blocks, "month-13").left).toBeCloseTo((72_000 / 78_000) * 100);
		expect(bar(blocks, "pcb-true").width).toBeCloseTo((3_150 / 78_000) * 100);
		expect(bar(blocks, "tax-true").opacity).toBe(0);
		expect(text(blocks, "income-label")).toBe("Salary and bonus RM 78,000");
		expect(text(blocks, "tax-label")).toBe(
			"Tax for the year not worked out yet",
		);
		expect(text(blocks, "pcb-label")).toBe(
			"PCB taken in the year RM 3,150 · 4.0% of RM 78,000",
		);
	});

	it("takes the donation off the end, then the reliefs down to chargeable income", () => {
		const two = end(1).blocks;
		expect(bar(two, "donation").left).toBeCloseTo((77_000 / 78_000) * 100);
		expect(bar(two, "month-13").width).toBeCloseTo((5_000 / 78_000) * 100);
		const three = end(2).blocks;
		expect(bar(three, "relief-self").left).toBeCloseTo((60_650 / 78_000) * 100);
		expect(text(three, "income-label")).toBe("Chargeable income RM 60,650");
		expect(text(three, "reliefs-label")).toBe("Reliefs − RM 16,350");
	});

	it("cuts the slices into rows, then taxes them one at a time on the enlarged scale", () => {
		const bands = end(3).blocks;
		for (let k = 0; k < 5; k++)
			expect(bar(bands, `slice-${k + 1}`).row).toBe(k + 1);
		expect(bar(bands, "donation").opacity).toBe(0);
		// The 3% slice's step: the first three are tax pieces, the last two still bands.
		const third = end(6).blocks;
		expect(bar(third, "slice-3")).toMatchObject({ role: "tax", row: 3 });
		expect(bar(third, "slice-3").left).toBeCloseTo((150 / 3_500) * 100);
		expect(bar(third, "slice-4").role).toBe("band");
		expect(text(third, "tax-label")).toBe(
			"Tax so far RM 600 · 0.8% of RM 78,000, before rebates",
		);
		// The bands' first phase: they appear in the bar, before dropping to their rows.
		const cut = scene(f, W, 3, 0, { actualSize: false }).blocks;
		for (let k = 0; k < 5; k++) expect(bar(cut, `slice-${k + 1}`).row).toBe(0);
		expect(bar(cut, "slice-5").left).toBeCloseTo((50_000 / 78_000) * 100);
	});

	it("adds the pieces into the tax bar, takes zakat off, then shows the refund", () => {
		// The adding up's first phase: the pieces still in their rows, labelled.
		const pieces = scene(f, W, 9, 0, { actualSize: false }).blocks;
		for (let k = 0; k < 5; k++)
			expect(bar(pieces, `slice-${k + 1}`).row).toBe(k + 1);
		expect(text(pieces, "slice-5-label")).toBe("11% RM 1,171.50");
		const added = end(9).blocks;
		const taxRow = bar(added, "tax-outline").row;
		expect(text(added, "tax-label")).toBe(
			"Tax at the rates RM 2,671.50 · 3.4% of RM 78,000, before rebates",
		);
		for (const step of [9, 10, 11])
			for (let k = 0; k < 5; k++)
				expect(bar(end(step).blocks, `slice-${k + 1}`).row).toBe(taxRow);
		const top = bar(added, "slice-5");
		expect(top.left + top.width).toBeCloseTo((2_671.5 / 3_500) * 100);
		const rebates = end(10).blocks;
		expect(text(rebates, "tax-label")).toBe(
			"Tax for the year RM 2,071.50 · 2.7% of RM 78,000",
		);
		expect(bar(rebates, "zakat").width).toBeCloseTo((600 / 3_500) * 100);
		expect(bar(rebates, "zakat")).toMatchObject({ row: 5, opacity: 1 });
		const pcb = end(11).blocks;
		expect(bar(pcb, "zakat").opacity).toBe(0);
		expect(bar(pcb, "refund").left).toBeCloseTo((2_071.5 / 3_500) * 100);
		expect(bar(pcb, "refund").width).toBeCloseTo((1_078.5 / 3_500) * 100);
		expect(text(pcb, "refund-label")).toBe("Refund RM 1,078.50");
	});

	it("puts the tax and PCB bars on the income bar's scale at actual size, and the zoom line with them", () => {
		const zoomed = end(11);
		const actual = end(11, true);
		expect(bar(actual.blocks, "pcb-salary").width).toBeCloseTo(
			(2_490 / 78_000) * 100,
		);
		expect(zoomed.zoom.to).toBeCloseTo((3_150 / 3_500) * 100);
		expect(actual.zoom.to).toBeCloseTo(actual.zoom.from);
		// The labels that end on the enlarged bars aren't drawn at actual size.
		expect(by(actual.blocks, "refund-label").opacity).toBe(0);
		expect(by(end(10, true).blocks, "zakat-label").opacity).toBe(0);
		expect(by(zoomed.blocks, "refund-label").opacity).toBe(1);
	});

	it("gives the drawing's labels as text, top to bottom, so no figure is only in the picture", () => {
		expect(sceneText(end(2)).replace(/\u00a0/g, " ")).toBe(
			"Chargeable income RM 60,650. Donation − RM 1,000. Reliefs − RM 16,350. Tax for the year not worked out yet. PCB taken in the year RM 3,150 · 4.0% of RM 78,000.",
		);
		expect(sceneText(end(11)).replace(/\u00a0/g, " ")).toContain(
			"Tax for the year RM 2,071.50 · 2.7% of RM 78,000. PCB taken in the year RM 3,150 · 4.0% of RM 78,000. Refund RM 1,078.50.",
		);
	});

	it("gives each label a swatch in its bar's colour, for the key under a narrow drawing (#373)", () => {
		const shown = sceneLabels(end(11));
		expect(shown.map((l) => [l.id, l.swatch])).toEqual([
			["income-label", { role: "salary" }],
			["tax-label", { role: "tax" }],
			["pcb-label", { role: "pcb" }],
			["refund-label", { role: "refund", hatched: true }],
		]);
		expect(sceneLabels(end(2)).map((l) => l.swatch)).toContainEqual({
			role: "off",
			hatched: true,
		});
	});

	it.each(YEARS)("fits every year's figures (%s)", (year) => {
		const g = walkthroughFigures(year);
		expect(sceneSteps(g)).toBe(g.slices.length + 7);
		const s = scene(g, W, sceneSteps(g) - 1, 0, { actualSize: false });
		expect(s.blocks.every((b) => Number.isFinite(b.left))).toBe(true);
	});
});

describe("the walkthrough's timing (#374)", () => {
	it("matches the motion tokens in styles.css", () => {
		const css = readFileSync("src/styles.css", "utf8");
		expect(css).toContain(`--motion-step: ${MOTION_STEP_MS}ms;`);
		expect(css).toContain(`--motion-hover: ${FADE_MS}ms;`);
	});

	it.each(
		YEARS,
	)("settles every step within 1.5s, with staggers 40ms apart and 500ms at most (%s)", (year) => {
		const g = walkthroughFigures(year);
		expect(STAGGER_MS).toBeLessThanOrEqual(40);
		for (let step = 1; step < sceneSteps(g); step++) {
			const phases = Array.from({ length: phaseCount(g, step) }, (_, p) =>
				phaseMs(g, W, step, p, { actualSize: false }),
			);
			for (const ms of phases)
				expect(ms - MOTION_STEP_MS, `step ${step + 1}`).toBeLessThanOrEqual(
					500,
				);
			expect(
				phases.reduce((a, b) => a + b, 0),
				`step ${step + 1}`,
			).toBeLessThanOrEqual(1500);
		}
	});

	it("staggers the groups that move together, and nothing else", () => {
		const at = { bands: 3, added: 4 + f.slices.length };
		const ms = (step: number, phase: number) =>
			phaseMs(f, W, step, phase, { actualSize: false });
		// The reliefs lift off one after another.
		expect(ms(2, 0)).toBe(MOTION_STEP_MS + 3 * STAGGER_MS);
		// The slices form together while what was taken off fades (together), then fan out to their
		// rows one after another.
		expect(ms(at.bands, 0)).toBe(MOTION_STEP_MS);
		expect(ms(at.bands, 1)).toBe(
			MOTION_STEP_MS + (f.slices.length - 1) * STAGGER_MS,
		);
		// One slice's tax: one move.
		expect(ms(at.bands + 1, 0)).toBe(MOTION_STEP_MS);
		// Adding up: the pieces are already in place, so the first phase takes no time; then they
		// join the tax bar one after another.
		expect(ms(at.added, 0)).toBe(0);
		expect(ms(at.added, 1)).toBe(
			MOTION_STEP_MS + (f.slices.length - 1) * STAGGER_MS,
		);
		// Rebates and PCB: one move each.
		expect(ms(at.added + 1, 0)).toBe(MOTION_STEP_MS);
		expect(ms(at.added + 2, 0)).toBe(MOTION_STEP_MS);
	});
});

describe("the zoom line's easing (#375)", () => {
	it("follows --ease-standard from 0 to 1, always forward", () => {
		expect(easeStandard(0)).toBe(0);
		expect(easeStandard(1)).toBe(1);
		let last = 0;
		for (let k = 1; k <= 20; k++) {
			const v = easeStandard(k / 20);
			expect(v).toBeGreaterThanOrEqual(last);
			last = v;
		}
		// A strong ease-out: most of the way there by halfway (cubic-bezier(0.2, 0.8, 0.2, 1)).
		expect(easeStandard(0.5)).toBeGreaterThan(0.85);
		expect(easeStandard(0.5)).toBeLessThan(0.95);
	});
});

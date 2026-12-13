// "One year's tax, step by step" (#371): the stepper as a reader and a screen reader meet it, in
// English and Malay. The words and figures are wording.ts's and tax-walkthrough.ts's; here, what
// Back, Next and Start again do, what the live region reads, and where focus goes.

import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	onTestFinished,
	vi,
} from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR } from "#/breakdown/years";
import { TaxWalkthrough, type WalkWords } from "./TaxWalkthrough";
import {
	FADE_MS,
	phaseCount,
	phaseMs,
	scene,
	sceneText,
	stepsOf,
} from "./tax-scene";
import { walkthroughFigures } from "./tax-walkthrough";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** The text a button shows, leaving out the hidden copies that hold its width. */
const shownText = (el: Element) => {
	const copy = el.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	return copy.textContent;
};

/** Text a reader sees: not the invisible copies that hold a row's width steady (#373). */
const SHOWN_ONLY = 'script, style, [aria-hidden="true"]';

/** The step's sums rows: the card's list items, but for the drawing's key. */
const sumsRows = (card: HTMLElement) =>
	within(card)
		.getAllByRole("listitem")
		.filter((li) => !li.closest('[data-testid="walk-key"]'));

const norm = (value: string) =>
	value.replace(/ /g, " ").replace(/\s+/g, " ").trim();

function setup(words: WalkWords = en.RELIEFS.walk) {
	const user = userEvent.setup();
	const view = render(
		<TaxWalkthrough words={words} figures={walkthroughFigures(LATEST_YEAR)} />,
	);
	const live = view.container.querySelector("[aria-live]") as HTMLElement;
	const card = view.container.querySelector("[aria-live]")
		?.previousElementSibling as HTMLElement;
	return { user, live, card, ...view };
}

describe.each([
	["English", en.RELIEFS.walk],
	["Malay", ms.RELIEFS.walk],
] as const)("the walkthrough, in %s (#371)", (_lang, W) => {
	const total = W.steps.length;
	const shown = (card: HTMLElement) =>
		within(card).getByRole("heading", { level: 3 }).textContent;

	it("shows step 1 still on load, with Back disabled and nothing read out", async () => {
		const { card, live, container } = setup(W);
		expect(shown(card)).toBe(W.steps[0].heading);
		expect(
			within(card).getByText(W.counter(1, total), { ignore: SHOWN_ONLY }),
		).toBeVisible();
		expect(within(card).getByRole("button", { name: W.back })).toBeDisabled();
		expect(within(card).getByRole("button", { name: W.next })).toBeEnabled();
		expect(live).toHaveAttribute("aria-live", "polite");
		expect(live.textContent).toBe("");
		// The step's sentence and sums, the total last.
		expect(norm(card.textContent ?? "")).toContain(norm(W.steps[0].sentence));
		const rows = sumsRows(card);
		expect(rows.map((r) => norm(r.textContent ?? ""))).toEqual(
			W.steps[0].sums.map((l) => norm(`${l.label}${l.value}`)),
		);
		// The dots are decoration.
		expect(within(card).getByTestId("walk-dots").children).toHaveLength(total);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("steps forward and back, reading each step out, and starts again from the last", async () => {
		const { user, card, live } = setup(W);
		const next = within(card).getByRole("button", { name: W.next });
		const back = within(card).getByRole("button", { name: W.back });
		const heard: string[] = [];
		for (let n = 2; n <= total; n++) {
			await user.click(next);
			const step = W.steps[n - 1];
			expect(shown(card)).toBe(step.heading);
			expect(
				within(card).getByText(W.counter(n, total), { ignore: SHOWN_ONLY }),
			).toBeVisible();
			expect(live.textContent).toBe(
				`${W.announce(n, total, step.heading)} ${step.sentence}`,
			);
			heard.push(live.textContent ?? "");
			// Only the total is bold, and the dot for this step is the one marked.
			const rows = sumsRows(card);
			expect(
				rows.map((r) => r.className.includes("font-semibold")),
				step.id,
			).toEqual(step.sums.map((l) => l.total === true));
			const dots = [...within(card).getByTestId("walk-dots").children];
			expect(
				dots.map((d) => d.className.includes("bg-interactive-primary")),
			).toEqual(W.steps.map((_, k) => k === n - 1));
			// Exactly this step's sums: nothing left over from the step before.
			expect(
				sumsRows(card).map((r) => norm(r.textContent ?? "")),
				step.id,
			).toEqual(step.sums.map((l) => norm(`${l.label}${l.value}`)));
		}
		expect(heard).toHaveLength(total - 1);
		// The last step: Next reads Start again; the refund's timing shows under its sums.
		expect(next).toHaveTextContent(W.again);
		const last = W.steps[total - 1];
		expect(last.small).toBeTruthy();
		expect(within(card).getByText(last.small as string)).toBeVisible();
		await user.click(back);
		expect(shown(card)).toBe(W.steps[total - 2].heading);
		expect(next).toHaveTextContent(W.next);
		await user.click(next);
		await user.click(next);
		expect(shown(card)).toBe(W.steps[0].heading);
		expect(live.textContent).toBe(
			`${W.announce(1, total, W.steps[0].heading)} ${W.steps[0].sentence}`,
		);
		expect(back).toBeDisabled();
		expect(next).toHaveFocus();
	});

	it("moves focus to Next when Back reaches step 1, and leaves it on the pressed button otherwise", async () => {
		const { user, card } = setup(W);
		const next = within(card).getByRole("button", { name: W.next });
		const back = within(card).getByRole("button", { name: W.back });
		const focused: string[] = [];
		card.addEventListener("focusin", (e) =>
			focused.push(shownText(e.target as HTMLElement)),
		);
		await user.tab();
		expect(next).toHaveFocus();
		await user.keyboard("{Enter}");
		await user.keyboard("{Enter}");
		expect(next).toHaveFocus();
		await user.tab({ shift: true });
		expect(back).toHaveFocus();
		await user.keyboard("{Enter}");
		expect(back).toHaveFocus();
		await user.keyboard("{Enter}");
		// Back is disabled on step 1: focus moves to Next instead of falling to the page.
		expect(back).toBeDisabled();
		expect(next).toHaveFocus();
		expect(focused).toEqual([W.next, W.back, W.next]);
	});

	it("holds every step as text in a closed disclosure, with the note and the Tax relief line", async () => {
		const { user, container } = setup(W);
		const details = container.querySelector("details") as HTMLDetailsElement;
		expect(details.open).toBe(false);
		const summary = details.querySelector("summary") as HTMLElement;
		expect(summary).toHaveTextContent(W.textVersion);
		await user.click(summary);
		expect(details.open).toBe(true);
		const items = within(details).getAllByRole("listitem", { name: "" });
		expect(items.length).toBeGreaterThan(total);
		expect(
			within(details)
				.getAllByRole("heading", { level: 3 })
				.map((h) => h.textContent),
		).toEqual(W.steps.map((s) => s.heading));
		const all = norm(details.textContent ?? "");
		for (const step of W.steps) {
			expect(all).toContain(norm(step.sentence));
			for (const line of step.sums) expect(all).toContain(norm(line.value));
		}
		// Each step's drawing, as text (#372): the shares are only here and in the picture.
		const f = walkthroughFigures(LATEST_YEAR);
		W.steps.forEach((_, k) => {
			expect(all).toContain(
				norm(
					sceneText(
						scene(f, W.drawing, k, Number.POSITIVE_INFINITY, {
							actualSize: false,
						}),
					),
				),
			);
		});
		expect(screen.getByText(W.note)).toBeVisible();
		expect(screen.getByText(W.petawang)).toBeVisible();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("draws each step, hidden from screen readers, on a stage that never changes height (#372)", async () => {
		const { card, user } = setup(W);
		const stage = within(card).getByTestId("walk-stage");
		expect(stage).toHaveAttribute("aria-hidden", "true");
		const height = stage.style.height;
		const drawn = (id: string) =>
			stage.querySelector(`[data-block="${id}"]`) as HTMLElement;
		const words = (id: string) => norm(drawn(id).textContent ?? "");
		expect(words("income-label")).toContain(W.drawing.income);
		expect(words("tax-label")).toContain(W.drawing.notYet);
		expect(drawn("donation").style.opacity).toBe("0");
		const next = within(card).getByRole("button", { name: W.next });
		await user.click(next);
		expect(drawn("donation").style.opacity).toBe("1");
		// Striped, and still in its colour under the stripes.
		expect(drawn("donation").className).toContain("bg-hatch-off");
		expect(drawn("donation").className).toContain("bg-chart-socso");
		for (let k = 1; k < total - 1; k++) await user.click(next);
		expect(stage.style.height).toBe(height);
		expect(words("refund-label")).toContain(W.drawing.refund);
		// What the drawing shows is in the text too: the shares are nowhere else.
		const share = norm(W.drawing.share("4.0%", "RM 78,000"));
		const outside = norm(
			within(card).getByTestId("walk-key").textContent ?? "",
		);
		expect(outside).toContain(share);
		expect(outside).toContain(norm(words("refund-label")));
		expect(drawn("refund").style.opacity).toBe("1");
		// The refund marked on the PCB bar is an outline only, so the bar keeps its whole length.
		expect(drawn("refund-pcb").className).not.toMatch(/\bbg-/);
		expect(drawn("refund").className).toContain("bg-hatch-off");
	});
});

describe("the walkthrough's movement (#374)", () => {
	const W = en.RELIEFS.walk;
	const figures = walkthroughFigures(LATEST_YEAR);
	const at = stepsOf(figures);
	const zoomed = { actualSize: false };
	const html = document.documentElement;

	beforeEach(() => {
		vi.useFakeTimers();
		html.setAttribute("data-motion", "full");
	});
	afterEach(() => {
		vi.useRealTimers();
		html.removeAttribute("data-motion");
	});

	function moving() {
		const view = setup(W);
		const stage = within(view.card).getByTestId("walk-stage");
		// By place: Back, then Next (or Start again), then the size button.
		const next = within(view.card).getAllByRole("button")[1];
		const back = within(view.card).getByRole("button", { name: W.back });
		const block = (id: string) =>
			stage.querySelector(`[data-block="${id}"]`) as HTMLElement;
		const state = () => ({
			phase: Number(stage.dataset.phase),
			settled: stage.dataset.settled === "true",
		});
		// Time passes a few ms at a time, so effects run between, as they do in a browser: each
		// phase's timer is set once the one before has drawn.
		const wait = (ms: number) => {
			for (let left = ms; left > 0; left -= 5)
				act(() => vi.advanceTimersByTime(Math.min(5, left)));
		};
		// A plain click: user-event's own waits stall under fake timers.
		const press = (button: HTMLElement) => act(() => button.click());
		// Press Next and play the step through: then it has settled.
		const step = () => {
			press(next);
			wait(1500);
		};
		return { ...view, press, stage, next, back, block, state, wait, step };
	}

	it("plays a step's phases back to back after Next, then settles", async () => {
		const { press, next, state, wait, step } = moving();
		expect(state()).toEqual({ phase: 0, settled: true });
		for (let k = 1; k < at.bands; k++) step();
		press(next);
		// The bands step: the slices form, then fan out to their rows, with no gap between. The
		// lengths come from phaseMs; tax-scene.test.ts pins the real numbers.
		const first = phaseMs(
			figures,
			en.RELIEFS.walk.drawing,
			at.bands,
			0,
			zoomed,
		);
		const second = phaseMs(
			figures,
			en.RELIEFS.walk.drawing,
			at.bands,
			1,
			zoomed,
		);
		expect(state()).toEqual({ phase: 0, settled: false });
		wait(first - 1);
		expect(state()).toEqual({ phase: 0, settled: false });
		wait(1);
		expect(state()).toEqual({ phase: 1, settled: false });
		wait(second - 1);
		expect(state().settled).toBe(false);
		wait(1);
		expect(state()).toEqual({ phase: 1, settled: true });
	});

	it("settles every step within 1.5 seconds of the press", async () => {
		const { next, press, state, wait } = moving();
		for (let k = 1; k < W.steps.length; k++) {
			press(next);
			wait(1500);
			expect(state().settled, `step ${k + 1}`).toBe(true);
		}
	});

	// How the moves look (duration, easing, which properties) is checked in the browser, where
	// transitions run: e2e/tax-walkthrough.spec.ts.
	it("moves a group's members one after another", async () => {
		const { block, step, press, next, wait } = moving();
		for (let k = 1; k < at.added; k++) step();
		press(next);
		// Its first phase moves nothing, so the second starts at once.
		expect(phaseMs(figures, W.drawing, at.added, 0, zoomed)).toBe(0);
		wait(5);
		// The pieces join the tax bar 40ms apart.
		expect(block("slice-1").style.transitionDelay).toBe("");
		expect(block("slice-2").style.transitionDelay).toBe("40ms");
		expect(block("slice-3").style.transitionDelay).toBe("80ms");
	});

	it("jumps a step to its end when Next is pressed mid-move, and starts the next with nothing queued", async () => {
		const { press, next, state, wait, card } = moving();
		const heading = () =>
			within(card).getByRole("heading", { level: 3 }).textContent;
		for (let k = 1; k < at.bands; k++) {
			press(next);
			wait(100);
		}
		// Pressed mid-move every time: still on the step it was sent to, with only its own timer.
		expect(heading()).toBe(W.steps[at.bands - 1].heading);
		press(next);
		expect(state()).toEqual({ phase: 0, settled: false });
		wait(5000);
		expect(state()).toEqual({
			phase: phaseCount(figures, at.bands) - 1,
			settled: true,
		});
		expect(heading()).toBe(W.steps[at.bands].heading);
	});

	it("lists the step's end in the key from the press, so it changes once a step (QA374-1)", async () => {
		const { press, next, step, state, card } = moving();
		for (let k = 1; k < at.bands; k++) step();
		press(next);
		expect(state()).toEqual({ phase: 0, settled: false });
		const key = norm(within(card).getByTestId("walk-key").textContent ?? "");
		// The slices' rates show while the slices are still forming on the income bar.
		expect(key).toContain(norm(figures.slices.length > 1 ? "1%" : "0%"));
		expect(key).not.toContain(W.drawing.reliefs);
	});

	it("shows Back and Start again at their end at once, without moving", async () => {
		const { back, block, state, step, press } = moving();
		step();
		step();
		press(back);
		expect(state()).toEqual({ phase: 0, settled: true });
		expect(block("donation").style.opacity).toBe("1");
	});

	it("under less motion, shows each step's end at once and fades it in", async () => {
		html.setAttribute("data-motion", "reduced");
		const { press, next, state, wait, block } = moving();
		for (let k = 1; k < at.bands; k++) press(next);
		press(next);
		expect(state()).toEqual({ phase: 1, settled: false });
		expect(block("slice-2").style.transitionDelay).toBe("");
		wait(FADE_MS);
		expect(state()).toEqual({ phase: 1, settled: true });
	});

	it("jumps to the step's end when less motion is turned on mid-step", async () => {
		const { press, next, state, wait, block } = moving();
		for (let k = 1; k < at.bands; k++) {
			press(next);
			wait(1500);
		}
		press(next);
		expect(state()).toEqual({ phase: 0, settled: false });
		expect(block("slice-2").style.top).toBe(block("slice-1").style.top);
		await act(async () => {
			html.setAttribute("data-motion", "reduced");
			await Promise.resolve();
		});
		expect(state().phase).toBe(1);
		expect(block("slice-2").style.top).not.toBe(block("slice-1").style.top);
		wait(FADE_MS);
		expect(state()).toEqual({ phase: 1, settled: true });
	});
});

describe.each([
	["English", en.RELIEFS.walk],
	["Malay", ms.RELIEFS.walk],
] as const)("the size button, in %s (#375)", (_lang, W) => {
	const figures = walkthroughFigures(LATEST_YEAR);
	const zoomLine = (card: HTMLElement) =>
		within(card).getByTestId("walk-zoom-line");

	it("names the size shown and what a press switches to, with no aria-pressed", async () => {
		const { card, user } = setup(W);
		const button = within(card).getByRole("button", {
			name: `${W.size.zoomed}. ${W.size.toActual}`,
		});
		expect(shownText(button)).toBe(W.size.zoomed);
		expect(button).not.toHaveAttribute("aria-pressed");
		// Outside the hidden drawing.
		expect(button.closest('[aria-hidden="true"]')).toBeNull();
		await user.click(button);
		expect(button).toHaveAccessibleName(`${W.size.actual}. ${W.size.toZoomed}`);
		expect(shownText(button)).toBe(W.size.actual);
		await user.click(button);
		expect(button).toHaveAccessibleName(`${W.size.zoomed}. ${W.size.toActual}`);
	});

	it("draws the tax and PCB bars and the zoom line at the size shown, and keeps it across steps", async () => {
		// Less motion: everything is at its new size at once.
		document.documentElement.setAttribute("data-motion", "reduced");
		onTestFinished(() =>
			document.documentElement.removeAttribute("data-motion"),
		);
		const { card, user } = setup(W);
		const stage = within(card).getByTestId("walk-stage");
		const width = (id: string) =>
			(stage.querySelector(`[data-block="${id}"]`) as HTMLElement).style.width;
		const at = (actualSize: boolean, step = 0) =>
			scene(figures, W.drawing, step, Number.POSITIVE_INFINITY, { actualSize });
		const bar = (s: ReturnType<typeof at>, id: string) =>
			`${(s.blocks.find((b) => b.id === id) as { width: number }).width}%`;
		expect(width("pcb-salary")).toBe(bar(at(false), "pcb-salary"));
		expect(zoomLine(card).style.width).toBe(
			`${at(false).zoom.to - at(false).zoom.from}%`,
		);
		await user.click(
			within(card).getByRole("button", {
				name: `${W.size.zoomed}. ${W.size.toActual}`,
			}),
		);
		expect(width("pcb-salary")).toBe(bar(at(true), "pcb-salary"));
		// At actual size the bars are on the income bar's own scale, so they're far shorter.
		expect(Number.parseFloat(width("pcb-salary"))).toBeLessThan(10);
		expect(zoomLine(card).style.width).toBe(
			`${at(true).zoom.to - at(true).zoom.from}%`,
		);
		await user.click(within(card).getByRole("button", { name: W.next }));
		expect(
			within(card).getByRole("button", {
				name: `${W.size.actual}. ${W.size.toZoomed}`,
			}),
		).toBeInTheDocument();
		expect(width("pcb-salary")).toBe(bar(at(true, 1), "pcb-salary"));
	});
});

describe("the size button's movement (#375)", () => {
	const W = en.RELIEFS.walk;
	const html = document.documentElement;
	beforeEach(() => {
		vi.useFakeTimers();
		html.setAttribute("data-motion", "full");
	});
	afterEach(() => {
		vi.useRealTimers();
		html.removeAttribute("data-motion");
	});

	it("moves the bars over --motion-step, then the drawing is still and settled again", () => {
		const { card } = setup(W);
		const stage = within(card).getByTestId("walk-stage");
		const size = within(card).getAllByRole("button")[2];
		act(() => size.click());
		expect(stage.dataset.settled).toBe("false");
		for (let t = 0; t < 495; t += 5) act(() => vi.advanceTimersByTime(5));
		expect(stage.dataset.settled).toBe("false");
		for (let t = 0; t < 10; t += 5) act(() => vi.advanceTimersByTime(5));
		expect(stage.dataset.settled).toBe("true");
	});

	it("doesn't stagger a group on a size press: only a step's own moves are staggered (CR375-3)", () => {
		const { card } = setup(W);
		const buttons = within(card).getAllByRole("button");
		const stage = within(card).getByTestId("walk-stage");
		const figures = walkthroughFigures(LATEST_YEAR);
		for (let k = 1; k <= stepsOf(figures).added; k++) {
			act(() => buttons[1].click());
			for (let t = 0; t < 1500; t += 5) act(() => vi.advanceTimersByTime(5));
		}
		expect(stage.dataset.settled).toBe("true");
		act(() => buttons[2].click());
		for (const id of ["slice-2", "slice-3", "slice-4"])
			expect(
				(stage.querySelector(`[data-block="${id}"]`) as HTMLElement).style
					.transitionDelay,
			).toBe("");
	});
});

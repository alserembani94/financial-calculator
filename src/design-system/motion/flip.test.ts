import { afterEach, describe, expect, it, vi } from "vitest";
import { FLIP_TIMING, flip, snapshot } from "./flip";

/** An element at a box that a test moves, with `animate` recorded. */
function box(key: string, left: number, top: number) {
	const el = document.createElement("div");
	el.dataset.key = key;
	let at = { left, top };
	el.getBoundingClientRect = () =>
		({ left: at.left, top: at.top, width: 10, height: 10 }) as DOMRect;
	const animations: { keyframes: Keyframe[]; animation: Animation }[] = [];
	el.animate = vi.fn((keyframes: Keyframe[]) => {
		const animation = {
			cancel: vi.fn(),
			onfinish: null,
			oncancel: null,
		} as unknown as Animation;
		animations.push({ keyframes, animation });
		return animation;
	}) as unknown as typeof el.animate;
	el.getAnimations = () => animations.map((a) => a.animation);
	return {
		el,
		animations,
		moveTo: (l: number, t: number) => {
			at = { left: l, top: t };
		},
	};
}

const keyOf = (el: HTMLElement) => el.dataset.key;

describe("flip (FLIP slides, #425)", () => {
	afterEach(() => vi.restoreAllMocks());

	it("slides each moved element from where it was to its place now, with the panel timing", () => {
		const a = box("a", 0, 0);
		const b = box("b", 100, 0);
		const was = snapshot([a.el, b.el], keyOf);
		a.moveTo(100, 0);
		b.moveTo(0, 120);
		const started = flip([a.el, b.el], was, { keyOf, reduce: false });
		expect(started).toHaveLength(2);
		expect(a.el.animate).toHaveBeenCalledWith(
			[{ transform: "translate(-100px, 0px)" }, { transform: "none" }],
			FLIP_TIMING,
		);
		expect(b.el.animate).toHaveBeenCalledWith(
			[{ transform: "translate(100px, -120px)" }, { transform: "none" }],
			FLIP_TIMING,
		);
	});

	it("leaves alone what didn't move, what's skipped, and everything with less motion; each is settled at once", () => {
		const still = box("still", 0, 0);
		const held = box("held", 50, 0);
		const was = snapshot([still.el, held.el], keyOf);
		held.moveTo(300, 300);
		const settled: string[] = [];
		const onSettled = (el: HTMLElement) => settled.push(el.dataset.key ?? "");
		expect(
			flip([still.el, held.el], was, {
				keyOf,
				reduce: false,
				skip: "held",
				onSettled,
			}),
		).toHaveLength(0);
		expect(still.el.animate).not.toHaveBeenCalled();
		expect(held.el.animate).not.toHaveBeenCalled();
		// The skipped one is the caller's: not settled here.
		expect(settled).toEqual(["still"]);

		const moved = box("moved", 0, 0);
		const before = snapshot([moved.el], keyOf);
		moved.moveTo(200, 0);
		expect(
			flip([moved.el], before, { keyOf, reduce: true, onSettled }),
		).toHaveLength(0);
		expect(moved.el.animate).not.toHaveBeenCalled();
		expect(settled).toEqual(["still", "moved"]);
	});

	it("cancels a slide in progress before starting from where the element is seen, and settles when a slide ends or is cancelled", () => {
		const a = box("a", 0, 0);
		const was = snapshot([a.el], keyOf);
		a.moveTo(100, 0);
		const settled: HTMLElement[] = [];
		const onSettled = (el: HTMLElement) => settled.push(el);
		const [first] = flip([a.el], was, { keyOf, reduce: false, onSettled });
		expect(settled).toHaveLength(0);
		const again = snapshot([a.el], keyOf);
		a.moveTo(200, 0);
		flip([a.el], again, { keyOf, reduce: false, onSettled });
		expect(first.cancel).toHaveBeenCalled();
		first.onfinish?.call(first, {} as AnimationPlaybackEvent);
		expect(settled).toEqual([a.el]);
		a.animations[1].animation.oncancel?.call(
			a.animations[1].animation,
			{} as AnimationPlaybackEvent,
		);
		expect(settled).toEqual([a.el, a.el]);
	});

	it("an element new since the snapshot isn't slid", () => {
		const fresh = box("fresh", 40, 40);
		expect(flip([fresh.el], new Map(), { keyOf, reduce: false })).toHaveLength(
			0,
		);
		expect(snapshot([fresh.el], () => undefined).size).toBe(0);
	});
});

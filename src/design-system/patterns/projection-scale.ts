// The projection's scale (#421): where an age and an amount sit on a drawing 100 wide and 100 tall,
// and the paths through the low, median and high amounts. ProjectionChart and MiniCurve both draw
// with it, so the small curve on a tile is the big chart's line, scaled the same way.

import type { Sen } from "../lib/money";

/** One age with the three scenarios' amounts in whole sen. */
export interface ScalePoint {
	age: number;
	low: Sen;
	median: Sen;
	high: Sen;
}

/** To two decimals: the drawing's coordinates. */
export const round = (n: number) => Math.round(n * 100) / 100;

export interface ProjectionScale {
	/** The amount at the drawing's top, after the headroom. */
	top: Sen;
	/** An age's distance across, 0 (the first age) to 100 (the last). */
	x: (age: number) => number;
	/** An amount's distance down, 100 (RM 0) to 0 (`top`); past `top` it goes below 0. */
	y: (amount: Sen) => number;
	/** The path through one scenario's amounts, age by age. */
	line: (key: "low" | "median" | "high") => string;
	/** The shape from the high path back along the low one, closed. */
	band: () => string;
}

/**
 * The scale for `points` (one an age, youngest first): ages across, from the first to the last;
 * amounts up, from RM 0 to the highest of the high amounts and `alsoUp` (other amounts the drawing
 * must hold, such as a benchmark), times `headroom` (1 for none). At least RM 0.01 tall.
 */
export function projectionScale(
	points: readonly ScalePoint[],
	alsoUp: readonly Sen[] = [],
	headroom = 1,
): ProjectionScale {
	const first = points[0];
	const last = points[points.length - 1];
	const span = Math.max(1, last.age - first.age);
	const top =
		Math.max(1, ...points.map((point) => point.high), ...alsoUp) * headroom;
	const x = (age: number) => round(((age - first.age) / span) * 100);
	const y = (amount: Sen) => round(100 - (amount / top) * 100);
	const line = (key: "low" | "median" | "high") =>
		points
			.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.age)},${y(p[key])}`)
			.join(" ");
	const band = () =>
		`${line("high")} ${points
			.map((p) => `L${x(p.age)},${y(p.low)}`)
			.reverse()
			.join(" ")} Z`;
	return { top, x, y, line, band };
}

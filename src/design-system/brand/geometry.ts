/**
 * The brand's shapes as plain data: the mark's paths and the contour lines' rings. `Mark` and
 * `ContourLines` draw them in the app, and the build draws the share cards from them
 * (spec #27 §5.1), so the two can never drift apart. No React and no CSS here: the build reads
 * this file in Node.
 */

/** The mark's drawing, in a 32 by 32 box. */
export const MARK = {
	size: 32,
	/** The rounded square, in `interactive-primary`. */
	radius: 9,
	/** The two contour rings, outer first, stroked in `on-interactive`. */
	rings: [
		{
			d: "M5.5 17.2c0-6.4 4.8-11 11-11 5.7 0 10 3.9 10 9.4 0 6.3-4.7 10.9-10.8 10.9-5.9 0-10.2-3.5-10.2-9.3z",
			opacity: 0.55,
		},
		{
			d: "M10.2 16.8c0-3.7 2.8-6.3 6.3-6.3 3.2 0 5.6 2.2 5.6 5.3 0 3.6-2.7 6.2-6.1 6.2-3.4 0-5.8-1.9-5.8-5.2z",
			opacity: 0.8,
		},
	],
	ringWidth: 1.6,
	/** The "you are here" dot, in `on-interactive`. */
	dot: { cx: 16.3, cy: 16.2, r: 2.4 },
} as const;

/**
 * `count` wobbly contour rings around (`cx`, `cy`), as SVG path data, innermost first. Ring `k`
 * has a radius of 16 + 22k, stretched 1.25 times across.
 */
export function rings(count: number, cx: number, cy: number): string[] {
	const paths: string[] = [];
	for (let k = 1; k <= count; k++) {
		const r = 16 + k * 22;
		const points: string[] = [];
		for (let i = 0; i <= 72; i++) {
			const t = (i / 72) * Math.PI * 2;
			const wobble =
				1 + 0.11 * Math.sin(3 * t + k * 0.5) + 0.05 * Math.sin(5 * t - k * 0.3);
			const x = cx + r * wobble * Math.cos(t) * 1.25;
			const y = cy + r * wobble * Math.sin(t);
			points.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
		}
		paths.push(`${points.join(" ")}Z`);
	}
	return paths;
}

/** A box in the 400 by 200 drawing: its top-left corner and size. */
export interface DrawingBox {
	x: number;
	y: number;
	width: number;
	height: number;
}

/**
 * The same rings as `rings`, cut to `box`: only the parts inside it are drawn, each run inside as
 * its own subpath, with a point where a ring crosses the box's edge. Nothing of a ring lies
 * outside the box, so a drawing that shows the whole box never runs past its own element, even
 * where the element doesn't clip (ContourLines' corner, #419 QA419-1). No line is drawn along the
 * box's edge.
 */
export function ringsIn(
	count: number,
	cx: number,
	cy: number,
	box: DrawingBox,
): string[] {
	const right = box.x + box.width;
	const bottom = box.y + box.height;
	const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
	return rings(count, cx, cy).map((d) => {
		const points = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [
			Number(m[1]),
			Number(m[2]),
		]);
		const parts: string[] = [];
		let open = false;
		for (let i = 1; i < points.length; i++) {
			const [x0, y0] = points[i - 1];
			const [x1, y1] = points[i];
			// Liang and Barsky: the share of the segment, from t0 to t1, that lies inside the box.
			let t0 = 0;
			let t1 = 1;
			const dx = x1 - x0;
			const dy = y1 - y0;
			const inside = [
				[-dx, x0 - box.x],
				[dx, right - x0],
				[-dy, y0 - box.y],
				[dy, bottom - y0],
			].every(([p, q]) => {
				if (p === 0) return q >= 0;
				const t = q / p;
				if (p < 0) {
					if (t > t1) return false;
					if (t > t0) t0 = t;
				} else {
					if (t < t0) return false;
					if (t < t1) t1 = t;
				}
				return true;
			});
			if (!inside || t0 >= t1) {
				open = false;
				continue;
			}
			if (!open || t0 > 0) parts.push(`M${at(x0 + t0 * dx, y0 + t0 * dy)}`);
			parts.push(`L${at(x0 + t1 * dx, y0 + t1 * dy)}`);
			open = t1 === 1;
		}
		return parts.join(" ");
	});
}

import { tv } from "../lib/tv";
import { MARK } from "./geometry";

const mark = tv({
	base: "shrink-0",
	variants: {
		size: {
			small: "size-6",
			medium: "size-8",
			large: "size-10",
			xlarge: "size-16",
		},
	},
	defaultVariants: { size: "medium" },
});

export interface MarkProps {
	/**
	 * - `small` (24px): in a phone header.
	 * - `medium` (32px): beside the wordmark in a page header.
	 * - `large` (40px) and `xlarge` (64px): covers and app icons.
	 * @default "medium"
	 */
	size?: "small" | "medium" | "large" | "xlarge";
	/** Give a label only when the mark stands alone as the brand. Otherwise it's decorative. */
	label?: string;
	/**
	 * A single soft ping from the "you are here" dot when the mark first appears.
	 * Use it on the one mark in the page header, never on repeated marks. It
	 * plays once, never loops, and is off under reduced motion.
	 * @default false
	 */
	ping?: boolean;
	/** Adds to the mark's styles. */
	className?: string;
}

/**
 * Petawang's mark: contour rings around a dot, "you are here" on your own money
 * map, on a rounded square of `interactive-primary`. A first sketch, to be
 * refined in the brand work.
 *
 * **Use it** beside the wordmark, or alone where space is tight (a phone header,
 * a favicon). **Don't** recolour, stretch or redraw it; it follows the theme on
 * its own.
 *
 * **Default variant:** `medium`, decorative.
 *
 * **Good:** `<Mark size="small" />` next to a page title.
 *
 * **Bad:** `<Mark className="text-negative" />` (the mark has one colour).
 *
 * **States:** none.
 *
 * **Motion:** with `ping`, one CSS ping on first appearance (`animate-mark-ping`).
 */
export function Mark({ size, label, ping = false, className }: MarkProps) {
	return (
		<svg
			viewBox={`0 0 ${MARK.size} ${MARK.size}`}
			role={label ? "img" : undefined}
			aria-label={label}
			aria-hidden={label ? undefined : true}
			className={mark({ size, class: className })}
		>
			<rect
				width={MARK.size}
				height={MARK.size}
				rx={MARK.radius}
				className="fill-interactive-primary"
			/>
			{MARK.rings.map(({ d, opacity }) => (
				<path
					key={d}
					d={d}
					fill="none"
					strokeWidth={MARK.ringWidth}
					className="stroke-on-interactive"
					opacity={opacity}
				/>
			))}
			{ping ? (
				<circle
					{...MARK.dot}
					className="fill-on-interactive opacity-0 motion-safe:animate-mark-ping"
					style={{ transformBox: "fill-box", transformOrigin: "center" }}
				/>
			) : null}
			<circle {...MARK.dot} className="fill-on-interactive" />
		</svg>
	);
}

import { tv } from "../lib/tv";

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
			viewBox="0 0 32 32"
			role={label ? "img" : undefined}
			aria-label={label}
			aria-hidden={label ? undefined : true}
			className={mark({ size, class: className })}
		>
			<rect
				width="32"
				height="32"
				rx="9"
				className="fill-interactive-primary"
			/>
			<path
				d="M5.5 17.2c0-6.4 4.8-11 11-11 5.7 0 10 3.9 10 9.4 0 6.3-4.7 10.9-10.8 10.9-5.9 0-10.2-3.5-10.2-9.3z"
				fill="none"
				strokeWidth="1.6"
				className="stroke-on-interactive"
				opacity="0.55"
			/>
			<path
				d="M10.2 16.8c0-3.7 2.8-6.3 6.3-6.3 3.2 0 5.6 2.2 5.6 5.3 0 3.6-2.7 6.2-6.1 6.2-3.4 0-5.8-1.9-5.8-5.2z"
				fill="none"
				strokeWidth="1.6"
				className="stroke-on-interactive"
				opacity="0.8"
			/>
			{ping ? (
				<circle
					cx="16.3"
					cy="16.2"
					r="2.4"
					className="fill-on-interactive opacity-0 motion-safe:animate-mark-ping"
					style={{ transformBox: "fill-box", transformOrigin: "center" }}
				/>
			) : null}
			<circle cx="16.3" cy="16.2" r="2.4" className="fill-on-interactive" />
		</svg>
	);
}

import { useEffect, useRef, useState } from "react";
import { formatRinggit, type Sen } from "../lib/money";
import { isMotionReduced } from "../lib/motion";
import { tv } from "../lib/tv";

const figure = tv({
	slots: {
		root: "flex flex-col gap-1 rounded-card bg-surface-accent p-(--padding-card)",
		label: "text-small font-medium text-content-secondary",
		amount:
			"whitespace-nowrap text-amount-hero tabular-nums text-content-primary md:text-amount-hero-lg",
		context: "text-small text-content-secondary",
	},
});

/** The class that plays a changed character's nudge. Written in full so Tailwind generates it. */
const nudgeClass = "animate-digit-nudge";

/**
 * Replays the nudge on every character that differs between `before` and
 * `after`, compared from the right so units line up with units. Runs after
 * paint, so the true value is always on screen first.
 */
function nudgeChanged(
	container: HTMLElement | null,
	before: string,
	after: string,
) {
	if (!container || before === after || isMotionReduced()) return;
	for (const span of container.querySelectorAll<HTMLElement>("[data-pos]")) {
		const pos = Number(span.dataset.pos);
		if (after[after.length - 1 - pos] === before[before.length - 1 - pos])
			continue;
		span.classList.remove(nudgeClass);
		void span.offsetWidth; // restart the animation
		span.classList.add(nudgeClass);
	}
}

export interface ResultFigureProps {
	/** What the figure is: "Your take-home pay". Also its accessible name. */
	label: string;
	/** The amount in whole sen. */
	amount: Sen;
	/** One line of context under it: "a month, from a gross salary of RM 5,000.00". */
	context?: string;
	/**
	 * How long the figure must stay unchanged before screen readers hear it,
	 * so they hear the settled value, not every keystroke.
	 * @default 600
	 */
	announceAfterMs?: number;
	/** Adds to the card's styles. */
	className?: string;
}

/**
 * The one dominant figure on a screen, such as take-home pay: the loudest
 * thing on the page and the only thing on `surface-accent`.
 *
 * **Use it** once per screen, for the result the screen exists to show.
 * **Don't use it** for secondary amounts (`AmountRow`), for several figures
 * side by side, or with contour lines or any motion behind it.
 *
 * **Default variant:** there's one. The amount is Inter with tabular figures,
 * 40px on phones and 48px from 840px, and never wraps.
 *
 * **Good:**
 * ```tsx
 * <ResultFigure label="Your take-home pay" amount={426820}
 *   context="a month, from a gross salary of RM 5,000.00" />
 * ```
 *
 * **Bad:** two `ResultFigure`s on one screen (only one thing can be loudest).
 *
 * **Motion:** when the amount changes, the true value shows at once; only the
 * characters that changed give a small nudge up (`animate-digit-nudge`). No
 * count-up, no colour change. Nothing moves with less motion.
 *
 * **Accessibility:** screen readers read the formatted amount as one piece of
 * text, and hear the label and new amount once, through a polite status
 * message, after the figure has stopped changing for `announceAfterMs`. The
 * first value isn't announced; it's read with the page.
 */
export function ResultFigure({
	label,
	amount,
	context,
	announceAfterMs = 600,
	className,
}: ResultFigureProps) {
	const s = figure();
	const text = formatRinggit(amount);
	const digits = useRef<HTMLSpanElement>(null);
	const shown = useRef(text);
	const [announcement, setAnnouncement] = useState("");

	useEffect(() => {
		nudgeChanged(digits.current, shown.current, text);
		if (shown.current === text) return;
		shown.current = text;
		const timer = window.setTimeout(
			() => setAnnouncement(`${label}: ${text}`),
			announceAfterMs,
		);
		return () => window.clearTimeout(timer);
	}, [text, label, announceAfterMs]);

	return (
		<section aria-label={label} className={s.root({ class: className })}>
			<p className={s.label()}>{label}</p>
			<p className={s.amount()}>
				<span ref={digits} aria-hidden="true">
					{[...text].map((character, index) => {
						const pos = text.length - 1 - index;
						return (
							<span
								key={pos}
								data-pos={pos}
								className="inline-block whitespace-pre"
							>
								{character}
							</span>
						);
					})}
				</span>
				<span className="sr-only">{text}</span>
			</p>
			{context ? <p className={s.context()}>{context}</p> : null}
			<span role="status" className="sr-only">
				{announcement}
			</span>
		</section>
	);
}

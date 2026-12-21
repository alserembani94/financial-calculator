import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { QUIET_RM } from "../lib/MoneyText";
import { formatRinggit, type Sen } from "../lib/money";
import { isMotionReduced } from "../lib/motion";
import { tv } from "../lib/tv";

/**
 * The characters `text-amount-hero-fit`'s 14% of the card fits: about 0.585em each in Inter with
 * tabular figures, so 12 ("-RM 2,113.37"). A longer amount, such as what's left after commitments
 * far above take-home ("-RM 19,995,731.60", #219), sets `--amount-fit` to a share cut by its length
 * (14% × 12 ÷ length), which both fit sizes use in place of 14%.
 */
const FITS_CHARACTERS = 12;
const styles = tv({
	slots: {
		root: "@container flex flex-col gap-1 rounded-card bg-surface-accent p-(--padding-card)",
		label: "text-small font-medium text-content-secondary",
		amount:
			"whitespace-nowrap text-amount-hero-fit tabular-nums text-content-primary md:text-amount-hero-fit-lg",
		context: "text-small text-content-secondary",
		// Body-sized words before the amount; the amount moves to its own line when both don't fit.
		prefix:
			"whitespace-normal text-title-sm font-medium text-content-secondary",
		character: "inline-block whitespace-pre",
	},
	variants: {
		// The "RM" of the amount is quiet, as on every amount.
		quiet: { true: { character: QUIET_RM } },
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
	/**
	 * Words before the amount, such as "About" for an estimate (brand.md, Precise). Read and
	 * announced with it; smaller, so the amount stays the loudest thing.
	 */
	prefix?: string;
	/**
	 * Context under it: "85.4% of RM 5,000.00 · 2026 rules". Text, or content the screen owns,
	 * such as a second line or a button; the figure only displays it.
	 */
	context?: ReactNode;
	/**
	 * Make the label a heading of this level, so the figure's card appears in the page's outline:
	 * `2` gives an `h2`. Without it, the label is a paragraph.
	 */
	headingLevel?: 2 | 3;
	/**
	 * Also announce the first value. Use it when the figure appears after the page has loaded,
	 * such as once someone has entered their details; leave it off when it's there on load, where
	 * it's read with the page.
	 * @default false
	 */
	announceFirst?: boolean;
	/**
	 * How long the figure must stay unchanged before screen readers hear it,
	 * so they hear the settled value, not every keystroke.
	 * @default 600
	 */
	announceAfterMs?: number;
	/**
	 * A stable name for the amount, for assistants and tests (#206): set on the amount as
	 * `data-figure`, with the amount in whole sen as `data-sen`. Without it, neither is set.
	 */
	figure?: string;
	/** Whole ringgit, "RM 1,034,000": for a projection already rounded (the Simulator's, #317). */
	whole?: boolean;
	/** Adds to the card's styles. */
	className?: string;
}

/**
 * The one dominant figure on a screen, such as take-home pay: the loudest
 * thing on the page and the only thing on `surface-accent`. It measures its own
 * width to fit the amount, so give it a width from its parent (a block or a
 * stretched flex item): inside a box that shrinks to its content it would
 * collapse.
 *
 * **Use it** once per screen, for the result the screen exists to show.
 * **Don't use it** for secondary amounts (`AmountRow`), for several figures
 * side by side, or with any motion behind it. The one exception is ADR-0005's:
 * `ContourLines` with `drawIn`, once, when the figure first appears.
 *
 * **Default variant:** there's one. The amount is Inter with tabular figures,
 * 40px on phones and 48px from 840px, with a quiet "RM". It never wraps:
 * in a narrow card (a 320px phone, large text) it shrinks to fit, to no more
 * than 14% of the card's width. An amount longer than 12 characters gets a
 * smaller share, by its length, so it fits too.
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
 * first value isn't announced, as it's read with the page, unless
 * `announceFirst` is set.
 */
export function ResultFigure({
	label,
	amount,
	prefix,
	context,
	headingLevel,
	announceFirst = false,
	announceAfterMs = 600,
	figure,
	whole = false,
	className,
}: ResultFigureProps) {
	const s = styles();
	const text = formatRinggit(amount, { whole });
	const rmAt = text.indexOf("RM"); // after a minus sign, when there is one
	const spoken = prefix ? `${prefix} ${text}` : text;
	const digits = useRef<HTMLSpanElement>(null);
	// The value last drawn, which the nudge compares with.
	const drawn = useRef(text);
	// The value screen readers last heard; empty until the first, when that's to be announced. Set
	// as it's announced, not before: an effect that runs again meanwhile must still announce it.
	const heard = useRef(announceFirst ? "" : text);
	const [announcement, setAnnouncement] = useState("");
	const Label = headingLevel ? (`h${headingLevel}` as const) : "p";
	const labelId = useId();

	useEffect(() => {
		// The first value appears as it is; only later changes nudge.
		nudgeChanged(digits.current, drawn.current, text);
		drawn.current = text;
		if (heard.current === text) return;
		const timer = window.setTimeout(() => {
			heard.current = text;
			setAnnouncement(`${label}: ${spoken}`);
		}, announceAfterMs);
		return () => window.clearTimeout(timer);
	}, [text, spoken, label, announceAfterMs]);

	return (
		<section
			aria-labelledby={labelId}
			data-slot="result-figure"
			className={s.root({ class: className })}
		>
			<Label id={labelId} className={s.label()}>
				{label}
			</Label>
			<p
				data-slot="result-amount"
				data-figure={figure}
				data-sen={figure === undefined ? undefined : amount}
				className={s.amount()}
				style={
					text.length > FITS_CHARACTERS
						? ({
								"--amount-fit": `${(14 * FITS_CHARACTERS) / text.length}cqi`,
							} as CSSProperties)
						: undefined
				}
			>
				{prefix ? (
					<span aria-hidden="true" className={s.prefix()}>
						{prefix}{" "}
					</span>
				) : null}
				<span ref={digits} aria-hidden="true">
					{[...text].map((character, index) => {
						const pos = text.length - 1 - index;
						return (
							<span
								key={pos}
								data-pos={pos}
								className={s.character({
									quiet: index === rmAt || index === rmAt + 1,
								})}
							>
								{character}
							</span>
						);
					})}
				</span>
				<span className="sr-only">{spoken}</span>
			</p>
			{context ? <div className={s.context()}>{context}</div> : null}
			{/* biome-ignore lint/a11y/useSemanticElements: an <output> isn't announced reliably as a live region; role="status" is. */}
			<div role="status" className="sr-only">
				{announcement}
			</div>
		</section>
	);
}

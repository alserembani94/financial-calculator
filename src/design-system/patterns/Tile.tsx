import type { LucideIcon } from "lucide-react";
import { type CSSProperties, type ReactNode, useId } from "react";
import { Link as RACLink } from "react-aria-components";
import { ContourLines } from "../brand/ContourLines";
import { tv } from "../lib/tv";

/** A tile's look: `plain`, `hero` (the page's one main figure) or `prompt` (nothing to show yet). */
export type TileVariant = "plain" | "hero" | "prompt";

const tile = tv({
	slots: {
		// The tile's container: what shows inside follows the tile's own width, not the screen's. A
		// box of its own around the card, so the tile-* steps are the tile's whole width, border and
		// padding included, as the tokens say (QA419-5), whatever the padding at this screen width.
		frame: "@container/tile flex min-w-0",
		// The card. The focus ring goes around the whole tile when its link has keyboard focus
		// (#414's audit).
		root: [
			"relative flex min-w-0 flex-1 flex-col gap-3 rounded-card border p-(--padding-card)",
			"has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-interactive-primary",
			"transition-colors duration-(--motion-hover) ease-standard hover:border-interactive-primary",
		],
		// Not positioned: the title link's ::after covers the tile, not the header.
		header: "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2",
		heading: "min-w-0",
		// The link covers the whole tile (its ::after), so the tile opens the page wherever it's
		// pressed. Below tile-link the icon sits over the title.
		link: [
			"flex min-h-11 min-w-0 flex-col items-start gap-2 rounded-control outline-none",
			"@tile-link/tile:flex-row @tile-link/tile:items-center @tile-link/tile:gap-3",
			"after:absolute after:inset-0 after:rounded-card after:content-['']",
		],
		badge: "grid size-9 shrink-0 place-items-center rounded-control",
		title: "min-w-0 text-small font-semibold wrap-break-word",
		line: "text-small text-content-secondary wrap-break-word",
		lines:
			"relative col-start-2 row-start-1 -me-(--padding-card) -mt-(--padding-card) hidden @tile-lg/tile:block",
		see: "mt-auto hidden text-small text-interactive-primary @tile-link/tile:block",
	},
	variants: {
		variant: {
			plain: {
				root: "border-line-neutral bg-surface-elevated",
				badge: "bg-surface-neutral text-content-secondary",
				title: "text-content-secondary",
			},
			// The accent surface and the contour lines, in the top-end corner: a column of their own
			// beside the header's text, a third of the tile wide, out to the tile's edges. The text
			// stays in the first column, and the lines don't show in tiles narrower than tile-lg,
			// so no line is ever behind text.
			hero: {
				root: "isolate overflow-hidden border-line-neutral bg-surface-accent",
				header:
					"@tile-lg/tile:grid-cols-[minmax(0,1fr)_calc(100cqi/3-var(--padding-card))]",
				badge: "bg-surface-elevated text-interactive-primary",
				title: "text-content-primary",
			},
			// A dashed edge in a 3:1 ink tells it apart without colour (WCAG 1.4.11).
			prompt: {
				root: "border-dashed border-line-mark bg-surface-screen",
				badge: "bg-surface-neutral text-content-secondary",
				title: "text-content-secondary",
				line: "text-body",
			},
		},
	},
	defaultVariants: { variant: "plain" },
});

const figure = tv({
	slots: {
		// Its own container (the figure's line), so the amount can shrink to the room it has.
		root: "@container min-w-0 font-sans font-semibold tabular-nums text-content-primary",
		// The amount never breaks: not after a leading minus, not inside the digits (QA419-2). Its
		// step holds every usual amount; a longer one (millions) shrinks to fit its line.
		amount: "figure-fit",
		unit: "text-body font-normal text-content-secondary",
	},
	variants: {
		size: {
			// Steps up as the tile widens, so the whole amount fits on one line (#414's audit).
			hero: {
				root: "text-title-sm @tile-link/tile:text-title-md @tile-sm/tile:text-title-lg @tile-md/tile:text-amount-hero",
			},
			standard: { root: "text-title-sm @tile-link/tile:text-title-md" },
		},
	},
	defaultVariants: { size: "standard" },
});

export interface TileFigureProps {
	/**
	 * The figure as text: an amount from `formatRinggit` ("RM 2,113.37", "-RM 872.80"). It stays on
	 * one line, never broken inside, and shrinks only when its step can't hold it (millions in a
	 * narrow tile).
	 */
	children: string;
	/** A unit after it ("a month"), which wraps to the next line when it doesn't fit. */
	unit?: string;
	/** `hero` for the hero tile's figure. @default "standard" */
	size?: "standard" | "hero";
	/** Data attributes for tests and links, such as `{ "data-figure": "left-after" }`. */
	data?: Record<`data-${string}`, string | number>;
}

/** A tile's figure, with an optional unit. */
export function TileFigure({
	children,
	unit,
	size = "standard",
	data,
}: TileFigureProps) {
	const s = figure({ size });
	return (
		<p className={s.root()}>
			<span
				{...data}
				className={s.amount()}
				style={{ "--figure-chars": children.length } as CSSProperties}
			>
				{children}
			</span>
			{unit ? (
				<>
					{" "}
					<span className={s.unit()}>{unit}</span>
				</>
			) : null}
		</p>
	);
}

export interface TileProps {
	/** @default "plain" */
	variant?: TileVariant;
	/** The tile's name: "Take-home". The title link's text. */
	title: string;
	/** The source page's own Lucide icon, beside the title. */
	icon: LucideIcon;
	/** Where the tile leads: the page that holds its detail, or, for a prompt, the page that fills it. */
	href: string;
	/** The title's heading level, to fit the page outline. @default 2 */
	headingLevel?: 2 | 3;
	/** A `TileFigure`. */
	figure?: ReactNode;
	/** One short line under the figure; a prompt's sentence ("Add what you own to see this."). */
	line?: ReactNode;
	/** The small data picture, and any detail under it. Size-dependent detail uses container queries. */
	children?: ReactNode;
	/**
	 * "See Commitments": shown at the foot of tiles from tile-link wide, with an arrow, and read as
	 * the title link's description. The title link still opens the page in narrower tiles.
	 */
	see?: string;
	/** Adds to the tile's styles. */
	className?: string;
}

/**
 * One measure on an overview: an icon and title that link to the page holding its detail, a
 * figure with an optional unit, a line, and a small picture. The whole tile is the link's target,
 * and keyboard focus draws the ring around the whole tile.
 *
 * **Use it** in a `BentoGrid`, one tile per measure. **Don't use it** for inputs, or with a second
 * link or button inside (the title link covers the tile).
 *
 * **Variants:**
 * - `plain`: the usual tile.
 * - `hero`: the one main figure on the screen (Your map's Left after commitments), on the accent
 *   surface with ContourLines in the header's top-end corner, hidden below tile-lg (28rem). One
 *   per screen, as the contour lines are.
 * - `prompt`: nothing to show yet: a dashed edge, a short line saying what to add, and the link to
 *   the page that fills it.
 *
 * **Sizes:** what shows follows the tile's own width, border and padding included (container
 * queries, `@…/tile:`), never a prop: below tile-link (12rem) the icon stacks over the title and
 * "See …" hides; the hero figure steps from title-sm to title-md (tile-link, 12rem), title-lg
 * (tile-sm, 16rem) and amount-hero (tile-md, 24rem). An amount is never broken over two lines.
 *
 * **Good:**
 * ```tsx
 * <Tile title="Take-home" icon={Briefcase} href="/salary" see="See Salary"
 *   figure={<TileFigure unit="a month">{formatRinggit(426820)}</TileFigure>}
 *   line="From RM 5,000.00 gross" />
 * ```
 *
 * **Bad:** a coloured tile fill, or a score in the figure. Chart colours stay inside the picture.
 */
export function Tile({
	variant = "plain",
	title,
	icon: Icon,
	href,
	headingLevel = 2,
	figure: figureNode,
	line,
	children,
	see,
	className,
}: TileProps) {
	const s = tile({ variant });
	const seeId = useId();
	const Heading = `h${headingLevel}` as "h2" | "h3";
	// The contour lines' column spans the header's rows: the title, the figure and the line.
	const rows = 1 + (figureNode ? 1 : 0) + (line ? 1 : 0);
	return (
		<div className={s.frame()}>
			<div data-tile-variant={variant} className={s.root({ class: className })}>
				<div className={s.header()}>
					{variant === "hero" ? (
						<div
							data-contour=""
							className={s.lines()}
							style={{ gridRow: `1 / span ${rows}` }}
						>
							<ContourLines
								placement="corner"
								className="absolute inset-0 size-full opacity-60"
							/>
						</div>
					) : null}
					<Heading className={s.heading({ class: "col-start-1" })}>
						<RACLink
							href={href}
							className={s.link()}
							aria-describedby={see ? seeId : undefined}
						>
							<span aria-hidden="true" className={s.badge()}>
								<Icon size={18} strokeWidth={1.5} />
							</span>
							<span className={s.title()}>{title}</span>
						</RACLink>
					</Heading>
					{figureNode ? (
						<div className="col-start-1 min-w-0">{figureNode}</div>
					) : null}
					{line ? (
						<div className={s.line({ class: "col-start-1" })}>{line}</div>
					) : null}
				</div>
				{children}
				{see ? (
					<p className={s.see()} aria-hidden="true">
						<span id={seeId}>{see}</span> →
					</p>
				) : null}
			</div>
		</div>
	);
}

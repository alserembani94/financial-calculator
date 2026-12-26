import type { LucideIcon } from "lucide-react";
import {
	type CSSProperties,
	type KeyboardEvent,
	type ReactNode,
	useId,
} from "react";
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
		// `group/tile` with `data-rows`: a tile's content can show less in a one-row tile.
		frame: "group/tile @container/tile flex min-w-0",
		// The card. The focus ring goes around the whole tile when its link has keyboard focus
		// (#414's audit).
		root: [
			"relative flex min-w-0 flex-1 flex-col gap-3 rounded-card border p-(--padding-card)",
			"has-[[data-tile-title]:focus-visible]:outline-2 has-[[data-tile-title]:focus-visible]:outline-offset-2 has-[[data-tile-title]:focus-visible]:outline-interactive-primary",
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
			"relative col-start-2 row-start-1 -me-(--padding-card) -mt-(--padding-card) hidden @tile-lg/tile:block print:hidden",
		see: "mt-auto hidden text-small text-interactive-primary @tile-link/tile:block",
		// Arranging: the title is a button that picks the tile up, not a link (CR419-13).
		handle: [
			"flex min-h-11 min-w-0 flex-col items-start gap-2 rounded-control text-start outline-none",
			"@tile-link/tile:flex-row @tile-link/tile:items-center @tile-link/tile:gap-3",
			"cursor-grab aria-pressed:cursor-grabbing",
		],
		// The ⋯ menu's place: above the title link's cover, at the top end (wide grids) or the
		// bottom end (phones).
		action: "absolute end-2 z-10 flex print:hidden",
		// A pointer-only control in the bottom-end corner (a resize handle), above the cover.
		corner: "absolute end-0 bottom-0 z-10 flex print:hidden",
	},
	variants: {
		picked: { true: {}, false: {} },
		// Arranging: no text selection or long-press callout, so a finger's press and hold picks the
		// tile up (#426) in place of selecting its words.
		arranging: {
			true: { root: "select-none [-webkit-touch-callout:none]" },
			false: {},
		},
		// Draggable with a mouse: the whole tile shows it can be grabbed (#425).
		draggable: { true: { root: "cursor-grab" }, false: {} },
		// Being dragged: lifted, under the pointer.
		dragging: {
			true: { root: "cursor-grabbing shadow-overlay" },
			false: {},
		},
		actionAt: {
			top: { action: "top-2", header: "pe-12" },
			bottom: { action: "bottom-2", root: "pb-16" },
			none: {},
		},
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
	compoundVariants: [
		// Picked up: a dashed ring in the interactive ink, so it's told apart without colour.
		{
			picked: true,
			class: {
				root: "border-interactive-primary outline-2 outline-offset-2 outline-interactive-primary outline-dashed",
			},
		},
	],
	defaultVariants: { variant: "plain" },
});

const figure = tv({
	slots: {
		// Its own container (the figure's line), so the amount can shrink to the room it has.
		root: "@container min-w-0 font-sans font-semibold tabular-nums text-content-primary",
		// The amount never breaks: not after a leading minus, not inside the digits (QA419-2). Its
		// step holds every usual amount; a longer one (millions) shrinks to fit its line.
		amount: "figure-fit",
		// Never broken inside: "a month" goes to the next line whole, not "a" and then "month".
		unit: "whitespace-nowrap text-body font-normal text-content-secondary",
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
	/** A unit after it ("a month"), which goes to the next line whole when it doesn't fit. */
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
					<span data-unit="" className={s.unit()}>
						{unit}
					</span>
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
	/**
	 * How many rows the tile spans where it's drawn now, as `data-rows` on its frame: content can
	 * show less in a one-row tile with `group-data-[rows=1]/tile:` (widths can't tell 2x1 from 2x2).
	 */
	rows?: number;
	/** Arranging: the title becomes a button that picks the tile up, and the action slot shows. */
	arrange?: TileArrange;
}

/** A tile while the page is being arranged (Your map's arrange mode). */
export interface TileArrange {
	/** The title button's name: the title first, then where it sits ("Net worth, row 2 column 3, size small"). */
	label: string;
	/** The id of the keyboard help the title button points to. */
	describedBy?: string;
	/** Picked up with the keyboard: pressed, with a dashed ring. */
	picked: boolean;
	/** Space or Enter on the title button (or a press). */
	onPress: () => void;
	/** Arrow keys and Escape on the title button. */
	onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
	/** The tile's own controls: a `Menu`. Sits above the tile, at `actionAt`. */
	action?: ReactNode;
	/** Where the action sits: top end on wide grids, bottom end on phones. @default "top" */
	actionAt?: "top" | "bottom";
	/** The whole tile can be dragged with a mouse: a grab cursor. (No tile's text is selectable while arranging.) */
	draggable?: boolean;
	/** Being dragged now: lifted with a shadow, pressed, with the dashed ring of `picked`. */
	dragging?: boolean;
	/**
	 * A pointer-only control in the bottom-end corner, above the tile (a resize handle). Whatever it
	 * does must also be in `action`, for the keyboard and for people who can't drag (WCAG 2.5.7).
	 */
	corner?: ReactNode;
}

/**
 * One measure on an overview: an icon and title that link to the page holding its detail, a
 * figure with an optional unit, a line, and a small picture. The whole tile is the link's target,
 * and keyboard focus draws the ring around the whole tile.
 *
 * **Use it** in a `BentoGrid`, one tile per measure. **Don't use it** for inputs, or with a second
 * link or button inside (the title link covers the tile): the one place for a control is
 * `arrange.action`, which sits above the link's cover.
 *
 * **Arranging** (`arrange`): the title is a button (`data-tile-title`, `aria-pressed` while picked
 * up) in place of the link, so the tile never opens a page while it's being arranged, and the
 * action slot shows (a `Menu`), top end or bottom end. "See …" hides. Nothing is dimmed.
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
	rows: spans,
	arrange,
}: TileProps) {
	const s = tile({
		variant,
		picked: (arrange?.picked || arrange?.dragging) ?? false,
		arranging: arrange !== undefined,
		draggable: arrange?.draggable ?? false,
		dragging: arrange?.dragging ?? false,
		actionAt: arrange?.action ? (arrange.actionAt ?? "top") : "none",
	});
	const seeId = useId();
	const Heading = `h${headingLevel}` as "h2" | "h3";
	// The contour lines' column spans the header's rows: the title, the figure and the line.
	const rows = 1 + (figureNode ? 1 : 0) + (line ? 1 : 0);
	return (
		<div className={s.frame()} data-rows={spans}>
			<div
				data-tile-variant={variant}
				data-arranging={arrange ? "" : undefined}
				className={s.root({ class: className })}
			>
				<div data-tile-header="" className={s.header()}>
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
						{arrange ? (
							<button
								type="button"
								data-tile-title=""
								aria-label={arrange.label}
								aria-describedby={arrange.describedBy}
								aria-pressed={arrange.picked || (arrange.dragging ?? false)}
								onClick={arrange.onPress}
								onKeyDown={arrange.onKeyDown}
								className={s.handle()}
							>
								<span aria-hidden="true" className={s.badge()}>
									<Icon size={18} strokeWidth={1.5} />
								</span>
								<span className={s.title()}>{title}</span>
							</button>
						) : (
							<RACLink
								href={href}
								data-tile-title=""
								className={s.link()}
								aria-describedby={see ? seeId : undefined}
							>
								<span aria-hidden="true" className={s.badge()}>
									<Icon size={18} strokeWidth={1.5} />
								</span>
								<span className={s.title()}>{title}</span>
							</RACLink>
						)}
					</Heading>
					{figureNode ? (
						<div className="col-start-1 min-w-0">{figureNode}</div>
					) : null}
					{line ? (
						<div className={s.line({ class: "col-start-1" })}>{line}</div>
					) : null}
				</div>
				{children}
				{arrange?.action ? (
					<div
						className={s.action()}
						data-action-at={arrange.actionAt ?? "top"}
					>
						{arrange.action}
					</div>
				) : null}
				{arrange?.corner ? (
					<div className={s.corner()}>{arrange.corner}</div>
				) : null}
				{see && !arrange ? (
					<p className={s.see()} aria-hidden="true">
						<span id={seeId}>{see}</span> →
					</p>
				) : null}
			</div>
		</div>
	);
}

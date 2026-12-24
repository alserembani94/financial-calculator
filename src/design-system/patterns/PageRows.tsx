import type { ReactNode } from "react";
import { tv } from "../lib/tv";
import { useSticksWhileFits } from "../lib/useSticksWhileFits";

const styles = tv({
	slots: {
		root: "flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8 lg:gap-y-6",
		side: "flex min-w-0 flex-col gap-6",
		// Inside a side as tall as its row: a sticky grid item is held by the whole grid, not by its row,
		// so on its own it would slide over the rows below.
		held: "flex min-w-0 flex-col gap-6",
		// What the held block moves within: the side down to what comes after it, so it never covers that.
		room: "",
		heading: "text-title-md wrap-break-word lg:col-span-12",
	},
	variants: {
		span: {
			4: { side: "lg:col-span-4" },
			5: { side: "lg:col-span-5" },
			6: { side: "lg:col-span-6" },
			7: { side: "lg:col-span-7" },
			8: { side: "lg:col-span-8" },
			// Far wider than a line should be, so its paragraphs keep to the reading measure.
			12: { side: "lg:reading-paragraphs lg:col-span-12" },
		},
		sticky: { true: { side: "lg:self-stretch" }, false: {} },
		sticks: {
			true: { held: "lg:sticky lg:top-8", room: "lg:grow" },
			false: {},
		},
	},
});

/** How many of the row's twelve parts a side takes, from `lg`. */
export type PageSpan = 4 | 5 | 6 | 7 | 8 | 12;

/** A row's two sides, in twelfths. */
export type PageSplit = "4/8" | "5/7" | "6/6" | "7/5";

const SPANS: Record<PageSplit, readonly [start: PageSpan, end: PageSpan]> = {
	"4/8": [4, 8],
	"5/7": [5, 7],
	"6/6": [6, 6],
	"7/5": [7, 5],
};

export interface PageRowsProps {
	/** The rows: `PageRow`s, or `PageSide`s whose spans add up to twelve. */
	children: ReactNode;
	/** Adds to the root's styles: the page's width and padding, when the root is the `main`. */
	className?: string;
	/** The root's element. @default "div" */
	as?: "div" | "main";
}

/**
 * A page laid out in rows for what it holds (#522, spec #521): from `lg` (72.5rem) each row is full
 * width or split 4/8, 5/7, 6/6 or 7/5; below it the page is one column. Reading and keyboard order
 * are the order on screen, left then right, row by row, at every width.
 *
 * **Use it** for a page whose rows hold different concerns: what's typed beside the result it
 * changes, then related cards side by side, then reference at the end.
 * **Don't use it** for reading pages (articles, guides), or to put a block on the left that comes
 * later in the markup: the keyboard would jump across the page.
 *
 * **Good:**
 * ```tsx
 * <PageRows as="main" className="mx-auto page-width px-(--gutter-page) py-6">
 *   <PageRow split="5/7" sticky="start" start={<DetailsCard … />} end={<ResultFigure … />} />
 *   <PageRow split="6/6" start={<ZakatCard … />} end={<EmployerCard … />} />
 * </PageRows>
 * ```
 *
 * **Bad:** a second `sticky` on the page: one block at most stays in view.
 *
 * A landmark that starts partway through a row (Salary's "Your breakdown") holds `PageSide`s and
 * `PageRow`s itself, with `lg:contents`, so they're still this grid's items.
 */
export function PageRows({
	children,
	className,
	as: Root = "div",
}: PageRowsProps) {
	return <Root className={styles().root({ className })}>{children}</Root>;
}

export interface PageSideProps {
	/** One card, or several stacked. */
	children: ReactNode;
	/** Its share of the row's twelve parts, from `lg`. */
	span: PageSpan;
	/**
	 * Stays in view, 2rem from the top, while its row scrolls: from `lg`, and only while it fits the
	 * window with 2rem to spare (`data-sticks` while it does). One a page. @default false
	 */
	sticky?: boolean;
	/**
	 * With `sticky`: what follows the block and scrolls with the page. While the block sticks, this
	 * waits at the foot of the row, so the block can't cover it; else it's right under the block (#528).
	 */
	after?: ReactNode;
	/** Adds to its styles, such as the dimming of figures that are out of date. */
	className?: string;
}

/**
 * One side of a row. `PageRow` renders it; a page renders it by hand only where a landmark starts
 * partway through a row (see `PageRows`).
 */
export function PageSide({
	children,
	span,
	sticky = false,
	after,
	className,
}: PageSideProps) {
	const { watch, sticks } = useSticksWhileFits(sticky);
	const { side, held, room } = styles({ span, sticky, sticks });
	return (
		<div data-span={span} className={side({ className })}>
			{sticky ? (
				<>
					<div className={room()}>
						<div
							ref={watch}
							data-slot="page-side-held"
							data-sticks={sticks ? "" : undefined}
							className={held()}
						>
							{children}
						</div>
					</div>
					{after}
				</>
			) : (
				children
			)}
		</div>
	);
}

export interface PageRowProps {
	split: PageSplit;
	/** On the left from `lg`; first in reading order. Null when the page has nothing to show there. */
	start: ReactNode;
	/** On the right from `lg`; after `start` in reading order. Null as `start`. */
	end: ReactNode;
	/** Names the row, over both sides (an `h2`, so its cards' headings are `h3`). */
	heading?: string;
	/** The side that stays in view (`PageSide`'s `sticky`). */
	sticky?: "start" | "end";
	/** Adds to both sides' styles. */
	className?: string;
}

/**
 * A split row. A side left out (null) gives the other the full row, so there's no blank half; with
 * neither, nothing shows, its heading included. The page says a side is out by passing null: a
 * component that renders nothing still counts as there.
 */
export function PageRow({
	split,
	start,
	end,
	heading,
	sticky,
	className,
}: PageRowProps) {
	const [startSpan, endSpan] = SPANS[split];
	const hasStart = start !== null && start !== undefined && start !== false;
	const hasEnd = end !== null && end !== undefined && end !== false;
	if (!hasStart && !hasEnd) return null;
	return (
		<>
			{heading ? <h2 className={styles().heading()}>{heading}</h2> : null}
			{hasStart ? (
				<PageSide
					span={hasEnd ? startSpan : 12}
					sticky={sticky === "start"}
					className={className}
				>
					{start}
				</PageSide>
			) : null}
			{hasEnd ? (
				<PageSide
					span={hasStart ? endSpan : 12}
					sticky={sticky === "end"}
					className={className}
				>
					{end}
				</PageSide>
			) : null}
		</>
	);
}

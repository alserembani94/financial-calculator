import type { ReactNode } from "react";
import { tv } from "../lib/tv";
import { useSticksWhileFits } from "../lib/useSticksWhileFits";

/**
 * The two-column page's places, as class names, for a page that can't use `TwoColumnPage` as it
 * is: one that draws its result in another place below `lg` (Commitments, Tax relief and What you
 * own, below). Such a page renders its result column with `TwoColumnResult` (never
 * with the `result` slot by hand: that component owns the sticking), and gives the wrappers
 * between the root and the places `lg:contents`, so the places are the root's grid items from `lg`.
 *
 * Rows from `lg`: the inputs fill the first row and `more` the second, which takes the rest
 * (`auto 1fr`). The result spans both, so a result taller than the inputs never opens a gap
 * between the inputs and `more`.
 *
 * Below `lg` every class here but the root's is about stacking alone (`flex flex-col gap-6`), so
 * the page is one column in its own order, as it was.
 *
 * A page that draws a block in another place by width (Commitments, Tax relief and What you own:
 * the result above the inputs below `lg`, in its column from `lg`) calls
 * `useKeepFocusAcrossLayout(wide)`, and holds each moved `Disclosure`'s open state in its own
 * state, so crossing `lg` keeps both.
 */
export const twoColumnPage = tv({
	slots: {
		root: "flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-6",
		inputs: "flex flex-col gap-6 lg:col-start-1 lg:row-start-1 lg:min-w-0",
		result:
			"flex flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-w-0",
		more: "flex flex-col gap-6 lg:col-start-1 lg:row-start-2 lg:min-w-0",
	},
	variants: {
		/** Set by `TwoColumnResult`: the result column stays in view while the page scrolls. */
		sticks: { true: { result: "lg:sticky lg:top-8" }, false: {} },
		/**
		 * The inputs column stays in view instead (`TwoColumnPage sticky="inputs"`): from `lg`, always,
		 * so the page keeps it within the window itself (the Simulator's settings scroll inside).
		 */
		inputsStick: { true: { inputs: "lg:sticky lg:top-8 lg:z-10" }, false: {} },
	},
	defaultVariants: { sticks: false, inputsStick: false },
});

export interface TwoColumnResultProps {
	/** The result and its side explanation. */
	children: ReactNode;
}

/**
 * The result column of a two-column page: on the right from `lg`, sticking 2rem from the top
 * while it fits the window (`data-sticks` while it does), and scrolling with the page when it
 * doesn't. `TwoColumnPage` renders it; a page that lays out `twoColumnPage`'s places itself
 * renders it in the result's place. One per page.
 */
export function TwoColumnResult({ children }: TwoColumnResultProps) {
	const { watch, sticks } = useSticksWhileFits(true);
	return (
		<div
			ref={watch}
			data-column="result"
			data-sticks={sticks ? "" : undefined}
			className={twoColumnPage({ sticks }).result()}
		>
			{children}
		</div>
	);
}

export interface TwoColumnPageProps {
	/** What the person fills in: first in reading and keyboard order, on the left from `lg`. */
	inputs: ReactNode;
	/**
	 * The result and its side explanation: after the inputs in reading order, on the right from
	 * `lg`, staying in view while the page scrolls if it fits the window.
	 */
	result: ReactNode;
	/** The rest of the page, after the result in reading order, under the inputs from `lg`. */
	more?: ReactNode;
	/** Adds to the root's styles: the page's width and padding, when the root is the `main`. */
	className?: string;
	/** The root's element. @default "div" */
	as?: "div" | "main";
	/**
	 * Which column stays in view while the page scrolls; there's only ever one.
	 * - `"result"`: the result column, while it fits the window (`TwoColumnResult`).
	 * - `"inputs"`: the inputs column, from `lg`, always, for a page whose inputs are what the person
	 *   keeps changing while they read a long result (the Simulator's settings beside its chart).
	 *   The result then scrolls with the page. The page must keep the inputs within the window
	 *   itself, `top-8` and 2rem under them: a scroll box of their own, focusable while it scrolls,
	 *   as the Simulator's settings card.
	 * @default "result"
	 */
	sticky?: "result" | "inputs";
}

/**
 * A page in two columns from `lg` (72.5rem): inputs on the left; the result and its side
 * explanation on the right, in a column that stays in view while the inputs scroll (prototype
 * variant B, spec #415). Below `lg` it's one column in the page's own order: inputs, result, more.
 * Reading and keyboard order are that order at every width; only the placement changes.
 *
 * **Use it** for a calculator page whose result belongs beside the fields that make it.
 * **Don't use it** for reading pages (articles, guides), or for a second sticky column on a page
 * that already has one: a page has one sticky column at most.
 *
 * **Default variant:** the result column sticks, only while it fits the window
 * (`TwoColumnResult`); taller, it scrolls with the page. `sticky="inputs"` sticks the inputs
 * instead, for a page that already kept its inputs in view (the Simulator): still one column.
 *
 * **Good:**
 * ```tsx
 * <TwoColumnPage as="main" className="mx-auto page-width px-(--gutter-page) py-6"
 *   inputs={<DetailsCard … />}
 *   result={<ResultFigure label="Take-home a month" … />}
 *   more={<SourcesSection … />} />
 * ```
 *
 * **Bad:** a result placed before the inputs in the markup and moved after them with CSS: the
 * keyboard would reach the result first.
 *
 * Pages whose result moves by width use `twoColumnPage`'s class names and `TwoColumnResult`
 * instead (Commitments, Tax relief, What you own). `PageRows` replaces this layout, page by page
 * (#521).
 */
export function TwoColumnPage({
	inputs,
	result,
	more,
	className,
	as: Root = "div",
	sticky = "result",
}: TwoColumnPageProps) {
	const places = twoColumnPage({ inputsStick: sticky === "inputs" });
	return (
		<Root className={places.root({ className })}>
			<div data-column="inputs" className={places.inputs()}>
				{inputs}
			</div>
			{sticky === "result" ? (
				<TwoColumnResult>{result}</TwoColumnResult>
			) : (
				<div data-column="result" className={places.result()}>
					{result}
				</div>
			)}
			{more ? (
				<div data-column="more" className={places.more()}>
					{more}
				</div>
			) : null}
		</Root>
	);
}

import { type ReactNode, useEffect, useState } from "react";
import { watchFits } from "../lib/fits-window";
import { tv } from "../lib/tv";
import { LG_QUERY, useMediaQuery } from "../lib/useMediaQuery";

/**
 * The two-column page's places, as class names, for a page that can't use `TwoColumnPage` as it
 * is: one whose result and the content under the inputs sit inside one landmark (Salary's
 * "Your breakdown" region). Such a page gives the wrappers between the root and the places
 * `lg:contents`, so the places are the root's grid items from `lg`.
 *
 * Below `lg` every class here but the root's is about stacking alone (`flex flex-col gap-6`), so
 * the page is one column in its own order, as it was.
 */
export const twoColumnPage = tv({
	slots: {
		root: "flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-6",
		inputs: "flex flex-col gap-6 lg:col-start-1 lg:row-start-1 lg:min-w-0",
		result:
			"flex flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-w-0",
		more: "flex flex-col gap-6 lg:col-start-1 lg:row-start-2 lg:min-w-0",
	},
	variants: {
		/** From `useStickyResult`: the result column stays in view while the page scrolls. */
		sticks: { true: { result: "lg:sticky lg:top-8" }, false: {} },
	},
	defaultVariants: { sticks: false },
});

/**
 * Whether the result column sticks: from `lg`, and only while it fits the window with 2rem above
 * and below it. Taller (large text, a short window, a long result), it scrolls with the page, so
 * none of it is out of reach for good (WCAG 2.4.11). Pass `watch` as the result column's `ref`.
 * (Not named `ref`: the React Compiler would take the whole object for a ref and not compile.)
 */
export function useStickyResult() {
	const wide = useMediaQuery(LG_QUERY);
	const [column, setColumn] = useState<HTMLElement | null>(null);
	const [fits, setFits] = useState(true);
	useEffect(() => {
		if (!column || !wide) return;
		return watchFits(column, setFits);
	}, [column, wide]);
	return { watch: setColumn, sticks: wide && fits };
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
 * **Default variant:** there's one. The result column sticks only while it fits the window
 * (`useStickyResult`); taller, it scrolls with the page.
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
 * Pages whose result and `more` share one landmark use `twoColumnPage`'s class names and
 * `useStickyResult` instead (Salary).
 */
export function TwoColumnPage({
	inputs,
	result,
	more,
	className,
	as: Root = "div",
}: TwoColumnPageProps) {
	const { watch, sticks } = useStickyResult();
	const places = twoColumnPage({ sticks });
	return (
		<Root className={places.root({ className })}>
			<div data-column="inputs" className={places.inputs()}>
				{inputs}
			</div>
			<div
				ref={watch}
				data-column="result"
				data-sticks={sticks ? "" : undefined}
				className={places.result()}
			>
				{result}
			</div>
			{more ? (
				<div data-column="more" className={places.more()}>
					{more}
				</div>
			) : null}
		</Root>
	);
}

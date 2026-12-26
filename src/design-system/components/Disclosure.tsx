import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import {
	DisclosurePanel,
	Heading,
	Button as RACButton,
	Disclosure as RACDisclosure,
	type DisclosureProps as RACDisclosureProps,
} from "react-aria-components";
import { composeTailwindRenderProps, focusRing } from "../lib/styles";
import { tv } from "../lib/tv";

const trigger = tv({
	extend: focusRing,
	base: [
		"flex min-h-11 w-full cursor-default items-center justify-between gap-3 rounded-control px-4 py-2 text-start text-body font-semibold text-content-primary",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-interactive-subtle",
		"data-disabled:text-content-tertiary",
	],
});

export interface DisclosureProps extends Omit<RACDisclosureProps, "children"> {
	/** The always-visible heading that opens and closes the content: "Assumptions used". */
	title: string;
	/** Heading level of the title, to fit the page outline. @default 3 */
	level?: 2 | 3 | 4;
	/**
	 * The trigger's name for screen readers when several disclosures on a page share a title:
	 * begin it with the title, then say which ("Try other numbers here: ASB"). @default the title
	 */
	triggerLabel?: string;
	/** The content shown when open. */
	children: ReactNode;
}

/**
 * A heading that shows or hides the detail under it, for content most people
 * can skip, such as the assumptions behind a figure or the long explanation of
 * a rule.
 *
 * **Use it** to keep a screen short while leaving detail one tap away. **Don't
 * use it** to hide anything needed to understand or trust a result: sources,
 * the basis of a figure and warnings stay visible. Don't nest disclosures.
 *
 * **Default variant:** there's one: closed, on a `surface-neutral` card.
 *
 * **Good:**
 * ```tsx
 * <Disclosure title="Assumptions used">
 *   <ul>…dividend rates, salary growth, inflation…</ul>
 * </Disclosure>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Disclosure title="See your result">{takeHome}</Disclosure>   // the result is never hidden
 * ```
 *
 * **States:**
 * - **Hovered** (`data-hovered` on the trigger): a quiet sea-teal fill.
 * - **Keyboard focus** (`data-focus-visible`): a 2px ring around the trigger.
 * - **Expanded** (`isExpanded`, `data-expanded`): the content shows and the chevron flips. The panel's height animates over `--motion-panel`; with less motion it opens instantly.
 * - **Disabled** (`isDisabled`): muted and can't be opened.
 *
 * Takes every React Aria `Disclosure` prop (`isExpanded`, `defaultExpanded`,
 * `onExpandedChange`, …). `className` adds to the outer card's styles.
 */
export function Disclosure({
	title,
	level = 3,
	triggerLabel,
	className,
	children,
	...props
}: DisclosureProps) {
	return (
		<RACDisclosure
			{...props}
			className={composeTailwindRenderProps(
				className,
				"group rounded-card bg-surface-neutral",
			)}
		>
			<Heading level={level} className="m-0">
				<RACButton
					slot="trigger"
					aria-label={triggerLabel}
					className={trigger()}
				>
					<span>{title}</span>
					<ChevronDown
						aria-hidden="true"
						className="size-5 shrink-0 text-content-secondary transition-transform duration-(--motion-micro) group-data-expanded:rotate-180 motion-reduce:transition-none"
					/>
				</RACButton>
			</Heading>
			{/* On paper an open panel is at its full height at once: a page that opens one to print it
			    (#586) would otherwise print the first frame of the opening. */}
			<DisclosurePanel className="h-(--disclosure-panel-height) overflow-clip transition-[height] duration-(--motion-panel) ease-standard motion-reduce:transition-none print:h-auto print:transition-none">
				<div className="px-4 pb-4 text-small text-content-secondary">
					{children}
				</div>
			</DisclosurePanel>
		</RACDisclosure>
	);
}

import { Check, Minus } from "lucide-react";
import { type ReactNode, useId } from "react";
import {
	composeRenderProps,
	Checkbox as RACCheckbox,
	type CheckboxProps as RACCheckboxProps,
} from "react-aria-components";
import { composeTailwindRenderProps } from "../lib/styles";
import { tv } from "../lib/tv";

const box = tv({
	base: [
		"flex size-5 shrink-0 items-center justify-center rounded-checkbox border-2 border-interactive-secondary bg-surface-elevated text-on-interactive",
		"transition-colors duration-(--motion-hover) ease-standard [&_svg]:size-4",
		"group-data-hovered:border-content-secondary",
		"group-data-selected:border-interactive-primary group-data-selected:bg-interactive-primary",
		"group-data-indeterminate:border-interactive-primary group-data-indeterminate:bg-interactive-primary",
		"group-data-invalid:border-negative",
		"group-data-disabled:border-line-neutral group-data-disabled:bg-surface-neutral",
		"group-data-disabled:group-data-selected:border-content-tertiary group-data-disabled:group-data-selected:bg-content-tertiary",
		"group-data-focus-visible:outline-2 group-data-focus-visible:outline-offset-2 group-data-focus-visible:outline-focus-ring",
	],
});

export interface CheckboxProps extends RACCheckboxProps {
	/** The label, saying what turning it on means: "Show zakat on income". */
	children: ReactNode;
	/** One sentence under the label saying what it changes. Read by screen readers too. */
	description?: string;
}

/**
 * A yes/no choice that takes effect when the person moves on or submits, such
 * as including an optional section. Several checkboxes in a list are
 * independent of each other.
 *
 * **Use it** for an independent yes/no, or to agree to something. **Don't use
 * it** for a setting that applies straight away (use `Switch`), or for one
 * choice among several (use `RadioGroup`).
 *
 * **Default variant:** there's one.
 *
 * **Good:**
 * ```tsx
 * <Checkbox description="Information only. It isn't taken from the breakdown.">
 *   Show zakat on income
 * </Checkbox>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Checkbox>Don't exclude SKBBK</Checkbox>  // a negative label makes "on" mean "off"
 * ```
 *
 * **States:**
 * - **Hovered** (`data-hovered`): the box's edge darkens.
 * - **Selected** (`isSelected`, `data-selected`): filled sea-teal with a check.
 * - **Indeterminate** (`isIndeterminate`): filled with a dash, for "some of these".
 * - **Keyboard focus** (`data-focus-visible`): a 2px ring around the box.
 * - **Invalid** (`isInvalid`, `data-invalid`): the box's edge turns `negative`.
 * - **Disabled** (`isDisabled`, `data-disabled`): muted and not focusable.
 *
 * The whole row is the touch target (at least 44px tall). Takes every React
 * Aria `Checkbox` prop (`isSelected`, `defaultSelected`, `onChange`, `value`, …).
 * `className` adds to the row's styles.
 */
export function Checkbox({
	description,
	className,
	children,
	...props
}: CheckboxProps) {
	const descriptionId = useId();
	return (
		<div className="flex flex-col">
			<RACCheckbox
				{...props}
				aria-describedby={
					description ? descriptionId : props["aria-describedby"]
				}
				className={composeTailwindRenderProps(
					className,
					"group flex min-h-11 cursor-default items-center gap-3 text-body text-content-primary data-disabled:text-content-tertiary",
				)}
			>
				{composeRenderProps(
					children,
					(children, { isSelected, isIndeterminate }) => (
						<>
							<span className={box()}>
								{isIndeterminate ? (
									<Minus aria-hidden="true" strokeWidth={3} />
								) : isSelected ? (
									<Check aria-hidden="true" strokeWidth={3} />
								) : null}
							</span>
							<span>{children}</span>
						</>
					),
				)}
			</RACCheckbox>
			{description ? (
				<p
					id={descriptionId}
					className="ps-8 text-small text-content-secondary"
				>
					{description}
				</p>
			) : null}
		</div>
	);
}

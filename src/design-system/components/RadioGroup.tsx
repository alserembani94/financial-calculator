import { createContext, type ReactNode, use } from "react";
import {
	composeRenderProps,
	Radio as RACRadio,
	RadioGroup as RACRadioGroup,
	type RadioGroupProps as RACRadioGroupProps,
	type RadioProps as RACRadioProps,
	type ValidationResult,
} from "react-aria-components";
import { composeTailwindRenderProps, focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { Description, FieldError, Label } from "./Field";

type RadioVariant = "default" | "segmented" | "compact";
const VariantContext = createContext<RadioVariant>("default");

const options = tv({
	variants: {
		variant: {
			default: "flex flex-col",
			segmented: "flex rounded-control bg-surface-neutral p-1",
			compact:
				"inline-flex w-fit max-w-full flex-wrap gap-0.5 rounded-control border border-line-neutral p-0.5",
		},
		stackWhenNarrow: { true: "" },
	},
	compoundVariants: [
		{
			variant: "segmented",
			stackWhenNarrow: true,
			class: "flex-col @sm:flex-row",
		},
	],
});

const radio = tv({
	variants: {
		variant: {
			default: [
				"group flex min-h-11 cursor-default items-center gap-3 text-body text-content-primary",
				"data-disabled:text-content-tertiary",
			],
			segmented: [
				"flex min-h-11 flex-1 cursor-default items-center justify-center rounded-chip px-3 py-2 text-center text-small font-semibold text-content-secondary",
				"transition-colors duration-(--motion-hover) ease-standard",
				"data-hovered:text-content-primary",
				"data-selected:bg-interactive-primary data-selected:text-on-interactive",
				"data-disabled:text-content-tertiary data-disabled:data-selected:bg-content-tertiary data-disabled:data-selected:text-on-interactive",
			],
			compact: [
				"inline-flex min-h-11 min-w-11 cursor-default items-center justify-center gap-1.5 rounded-chip px-2.5 text-small text-content-secondary [&_svg]:size-4",
				"transition-colors duration-(--motion-hover) ease-standard",
				"data-hovered:bg-surface-neutral data-hovered:text-content-primary",
				"data-selected:bg-interactive-subtle data-selected:font-semibold data-selected:text-interactive-primary",
				"data-disabled:text-content-tertiary data-disabled:data-selected:bg-surface-neutral data-disabled:data-selected:text-content-tertiary",
			],
		},
	},
});

const circle = tv({
	base: [
		"flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-interactive-secondary bg-surface-elevated",
		"transition-colors duration-(--motion-micro) ease-standard",
		"group-data-hovered:border-content-secondary",
		"group-data-selected:border-interactive-primary group-data-selected:bg-interactive-primary",
		"group-data-invalid:border-negative",
		"group-data-disabled:border-line-neutral group-data-disabled:bg-surface-neutral",
		"group-data-disabled:group-data-selected:border-content-tertiary group-data-disabled:group-data-selected:bg-content-tertiary",
		"group-data-focus-visible:outline-2 group-data-focus-visible:outline-offset-2 group-data-focus-visible:outline-focus-ring",
	],
});

export interface RadioGroupProps extends RACRadioGroupProps {
	/**
	 * The visible label for the group. Leave it out only when something next to
	 * the group already names it, and give `aria-label` instead.
	 */
	label?: string;
	/** One sentence of guidance under the options, read with them by screen readers. */
	description?: string;
	/** Shown while the group is invalid. Say what to do: "Please choose a year." */
	errorMessage?: string | ((validation: ValidationResult) => string);
	/**
	 * - `default`: a list of round radio buttons, one per row. For 2 to 6 options, or when options need a sentence each.
	 * - `segmented`: a row of joined buttons, like a switch with more than two positions. For 2 to 4 short options (one or two words), such as a year or an appearance.
	 * - `compact`: a small row of 2 to 4 options of an icon and one word each, inside a thin outline,
	 *   with the chosen one tinted. For a settings panel or a drawer where a segmented row is too
	 *   heavy (the appearance and motion choices' `size="compact"`). Each option is still a 44px
	 *   target (spec #13 §8), as the header's panel and the phone's drawer need. Never stacks; it wraps onto a second line only when there's no room (large text). Keep the words short.
	 * @default "default"
	 */
	variant?: RadioVariant;
	/**
	 * For `segmented` only: stack the options in a column while the group is narrower than 24rem
	 * (which grows with the text size), so three or four options never run off a small phone or
	 * squeeze at large text. Arrow keys work the same either way.
	 * The group measures its own width, so give it a width from its parent (a block or a
	 * stretched flex item): inside a box that shrinks to its content it would collapse.
	 * @default false
	 */
	stackWhenNarrow?: boolean;
	/** The `Radio` options. */
	children: ReactNode;
}

/**
 * One choice from a small set, with every option visible at once.
 *
 * **Use it** for 2 to 6 options people should compare before choosing. **Don't
 * use it** for longer lists (use `Select`) or for a yes/no (use `Checkbox` or
 * `Switch`).
 *
 * **Default variant:** `default` (a list). Use `segmented` for 2 to 4 short
 * options, with `stackWhenNarrow` when it may sit in a narrow column, and `compact` for icon-and-word
 * options in a small panel.
 *
 * **Good:**
 * ```tsx
 * <RadioGroup label="Financial year" variant="segmented" defaultValue="2026">
 *   <Radio value="2025">2025</Radio>
 *   <Radio value="2026">2026</Radio>
 * </RadioGroup>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <RadioGroup variant="segmented">…five long options…</RadioGroup>  // they won't fit; use the list
 * ```
 *
 * **States** (per `Radio`):
 * - **Hovered** (`data-hovered`): list: the circle's edge darkens; segmented: the text darkens;
 *   compact: a neutral fill.
 * - **Selected** (`data-selected`): list: a filled circle with a dot; segmented: a sea-teal fill;
 *   compact: a light sea-teal tint, sea-teal semibold text.
 * - **Keyboard focus** (`data-focus-visible`): a 2px ring around the circle or the segment. Arrow keys move between options.
 * - **Invalid** (`isInvalid`): list circles' edges turn `negative` and `errorMessage` shows below.
 * - **Disabled** (`isDisabled` on the group or one `Radio`): muted and not selectable.
 *
 * Takes every React Aria `RadioGroup` prop (`value`, `defaultValue`,
 * `onChange`, `isRequired`, `orientation`, …). `className` adds to the outer
 * wrapper's styles.
 */
export function RadioGroup({
	label,
	description,
	errorMessage,
	variant = "default",
	stackWhenNarrow = false,
	className,
	children,
	...props
}: RadioGroupProps) {
	return (
		<RACRadioGroup
			{...props}
			orientation={variant === "default" ? props.orientation : "horizontal"}
			className={composeTailwindRenderProps(
				className,
				stackWhenNarrow
					? "@container flex flex-col gap-2"
					: "flex flex-col gap-2",
			)}
		>
			{label ? <Label>{label}</Label> : null}
			<div className={options({ variant, stackWhenNarrow })}>
				<VariantContext value={variant}>{children}</VariantContext>
			</div>
			{description ? <Description>{description}</Description> : null}
			<FieldError>{errorMessage}</FieldError>
		</RACRadioGroup>
	);
}

export interface RadioProps extends RACRadioProps {
	/** The option's text. Keep it short in a segmented group. */
	children: ReactNode;
}

/**
 * One option in a `RadioGroup`. Its look follows the group's `variant`. Give it
 * a `value`; that's what the group's `onChange` reports.
 */
export function Radio({ className, children, ...props }: RadioProps) {
	const variant = use(VariantContext);
	return (
		<RACRadio
			{...props}
			className={composeTailwindRenderProps(
				className,
				`${radio({ variant })} ${variant === "default" ? "" : focusRing()}`,
			)}
		>
			{composeRenderProps(children, (children) =>
				variant !== "default" ? (
					children
				) : (
					<>
						<span className={circle()}>
							<span className="size-2 rounded-full bg-on-interactive opacity-0 group-data-selected:opacity-100" />
						</span>
						<span>{children}</span>
					</>
				),
			)}
		</RACRadio>
	);
}

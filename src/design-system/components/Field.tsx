import { CircleX } from "lucide-react";
import {
	composeRenderProps,
	FieldError as RACFieldError,
	type FieldErrorProps as RACFieldErrorProps,
	Group as RACGroup,
	type GroupProps as RACGroupProps,
	Input as RACInput,
	type InputProps as RACInputProps,
	Label as RACLabel,
	type LabelProps as RACLabelProps,
	Text,
	type TextProps,
} from "react-aria-components";
import { composeTailwindRenderProps } from "../lib/styles";
import { tv } from "../lib/tv";

/**
 * The visible label of a form field. Every field has one: placeholders vanish
 * as soon as someone types, so they can't stand in for a label.
 *
 * **Use it** inside a field component (`TextField`, `NumberField`, `Select`,
 * `RadioGroup`); they render it for you from their `label` prop. **Don't use
 * it** as a heading or as free text.
 *
 * **Good:** `<Label>Monthly salary</Label>`
 *
 * **Bad:** `<Label>Enter your monthly salary here:</Label>` (an instruction,
 * not a name; put guidance in `Description`).
 *
 * **States:** none of its own.
 */
export function Label({ className, ...props }: RACLabelProps) {
	return (
		<RACLabel
			{...props}
			className={tv({
				base: "w-fit text-body font-medium text-content-primary",
			})({ class: className })}
		/>
	);
}

/**
 * Guidance under a field: what to enter and what it's for. Screen readers read
 * it with the field. Keep it to one sentence.
 *
 * **Good:** `<Description>Before deductions, without allowances, overtime or bonus.</Description>`
 *
 * **Bad:** `<Description>Required</Description>` (say what's needed, not that it's needed).
 *
 * **States:** none of its own.
 */
export function Description({ className, ...props }: TextProps) {
	return (
		<Text
			{...props}
			slot="description"
			className={tv({ base: "text-small text-content-secondary" })({
				class: className,
			})}
		/>
	);
}

/**
 * The error under a field, shown only while the field is invalid. It says what
 * to do, starts with "Please" when it gives an instruction, and never blames.
 * It always has an icon, so it doesn't rely on colour.
 *
 * **Good:** "Please enter a monthly salary of RM 1 or more."
 *
 * **Bad:** "Invalid input." (says nothing about how to fix it)
 *
 * **States:** hidden while the field is valid; shown, with a cross icon in
 * `negative`, while it's invalid. Without children it shows the browser's or
 * React Aria's validation message. A message that quotes a long amount may
 * break inside it rather than run past a narrow sheet at 200% text; offer
 * breaks after the amount's thousands commas (`<wbr>`) so it breaks between
 * digit groups.
 */
export function FieldError({
	className,
	children,
	...props
}: RACFieldErrorProps) {
	return (
		<RACFieldError
			{...props}
			className={composeTailwindRenderProps(
				className,
				"flex items-start gap-1.5 text-small text-negative",
			)}
		>
			{composeRenderProps(children, (children, { validationErrors }) => (
				<>
					<CircleX aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
					<span className="min-w-0 wrap-anywhere">
						{children ?? validationErrors.join(" ")}
					</span>
				</>
			))}
		</RACFieldError>
	);
}

/**
 * Shared look of a field's box: 48px tall, outlined, with a focus ring while
 * anything inside has focus (a text cursor needs it even for mouse users).
 */
export const fieldBox = tv({
	base: [
		"flex h-12 items-center rounded-control border border-interactive-secondary bg-surface-elevated text-body text-content-primary",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:border-content-tertiary",
		"data-invalid:border-negative",
		"data-disabled:border-line-neutral data-disabled:bg-surface-neutral data-disabled:text-content-tertiary",
	],
	variants: {
		focus: {
			self: "outline-none data-focused:outline-2 data-focused:outline-solid data-focused:outline-offset-2 data-focused:outline-focus-ring",
			within:
				"outline-none data-focus-within:outline-2 data-focus-within:outline-solid data-focus-within:outline-offset-2 data-focus-within:outline-focus-ring",
		},
	},
});

/**
 * A text input with the field box look. Used by `TextField`; use `TextField`
 * rather than this directly, so the label, description and error are wired up.
 *
 * **States:** hovered (darker edge), focused (ring), invalid (`negative` edge),
 * disabled (filled, muted text). Placeholders use `content-tertiary`.
 */
export function Input({ className, ...props }: RACInputProps) {
	return (
		<RACInput
			{...props}
			className={composeTailwindRenderProps(
				className,
				fieldBox({
					focus: "self",
					class: "w-full min-w-0 px-4 placeholder:text-content-tertiary",
				}),
			)}
		/>
	);
}

/**
 * A field box that holds an input plus buttons or adornments, such as
 * `NumberField`'s stepper. The focus ring shows while anything inside has focus.
 */
export function FieldGroup({ className, ...props }: RACGroupProps) {
	return (
		<RACGroup
			{...props}
			className={composeTailwindRenderProps(
				className,
				fieldBox({ focus: "within" }),
			)}
		/>
	);
}

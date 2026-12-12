import type { ReactNode } from "react";
import {
	TextField as RACTextField,
	type TextFieldProps as RACTextFieldProps,
	type ValidationResult,
} from "react-aria-components";
import { composeTailwindRenderProps } from "../lib/styles";
import { Description, FieldError, Input, Label } from "./Field";

export interface TextFieldProps extends RACTextFieldProps {
	/** The visible label. Name the thing, don't instruct: "Employer name", not "Enter your employer". */
	label: string;
	/** One sentence of guidance under the field, read with it by screen readers. */
	description?: string;
	/**
	 * Shown while the field is invalid (set `isInvalid`, or use `validate` or
	 * native constraints such as `isRequired`). Say what to do: "Please enter
	 * your employer's name." Without it, the built-in validation message shows.
	 * Text, or text with line breaks offered in it (`<wbr>`), such as after an
	 * amount's thousands commas, as `NumberField`'s.
	 */
	errorMessage?: ReactNode | ((validation: ValidationResult) => string);
	/** An example of the expected text. Never a replacement for the label. */
	placeholder?: string;
}

/**
 * A single line of free text, with its label, guidance and error wired up.
 *
 * **Use it** for short text that has no fixed set of answers. **Don't use it**
 * for numbers or money (use `NumberField`, which formats and validates them) or
 * for a choice from a known list (use `Select` or `RadioGroup`). The exception
 * is a number kept as the exact decimal text typed, such as What you own's
 * units and price, which `NumberField` would turn into floating point.
 *
 * **Default variant:** there's one.
 *
 * **Good:**
 * ```tsx
 * <TextField label="Employer name" description="As it appears on your payslip." />
 * ```
 *
 * **Bad:**
 * ```tsx
 * <TextField label="" placeholder="Employer name" />  // the placeholder vanishes as you type
 * <TextField label="Monthly salary" />                // amounts need NumberField
 * ```
 *
 * **States:**
 * - **Hovered** (`data-hovered`): the edge darkens.
 * - **Focused** (`data-focused`): a 2px sea-teal ring with a 2px gap, for mouse and keyboard alike, because a text cursor needs to be found.
 * - **Invalid** (`isInvalid`, `data-invalid`): the edge turns `negative` and `errorMessage` shows below, with an icon.
 * - **Disabled** (`isDisabled`, `data-disabled`): filled, muted and not focusable.
 * - **Read-only** (`isReadOnly`): looks normal and can be selected and copied, but not changed.
 *
 * Takes every React Aria `TextField` prop (`value`, `defaultValue`, `onChange`,
 * `isRequired`, `validate`, `type`, `autoComplete`, …). `className` adds to the
 * outer wrapper's styles.
 */
export function TextField({
	label,
	description,
	errorMessage,
	placeholder,
	className,
	...props
}: TextFieldProps) {
	return (
		<RACTextField
			{...props}
			className={composeTailwindRenderProps(className, "flex flex-col gap-2")}
		>
			<Label>{label}</Label>
			<Input placeholder={placeholder} />
			{description ? <Description>{description}</Description> : null}
			<FieldError>{errorMessage}</FieldError>
		</RACTextField>
	);
}

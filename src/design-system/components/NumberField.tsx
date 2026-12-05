import { Minus, Plus } from "lucide-react";
import {
	Button as RACButton,
	Input as RACInput,
	NumberField as RACNumberField,
	type NumberFieldProps as RACNumberFieldProps,
	type ValidationResult,
} from "react-aria-components";
import { composeTailwindRenderProps, focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { Description, FieldError, FieldGroup, Label } from "./Field";

const stepButton = tv({
	extend: focusRing,
	base: [
		"grid size-11 shrink-0 place-items-center rounded-control text-interactive-primary",
		"transition-colors duration-(--motion-hover) ease-standard [&_svg]:size-5",
		"data-hovered:bg-interactive-subtle data-pressed:bg-interactive-subtle",
		"data-disabled:text-content-tertiary",
	],
});

const numberInput = tv({
	base: "h-full w-full min-w-0 bg-transparent px-4 tabular-nums outline-none placeholder:text-content-tertiary",
	variants: { stepper: { true: "w-16 px-0 text-center" } },
});

export interface NumberFieldProps extends RACNumberFieldProps {
	/** The visible label. Name the number: "Age", "Children under 18". */
	label: string;
	/** One sentence of guidance under the field, read with it by screen readers. */
	description?: string;
	/**
	 * Shown while the field is invalid. Say what to do: "Please enter an age
	 * between 16 and 100." Without it, the built-in validation message shows.
	 */
	errorMessage?: string | ((validation: ValidationResult) => string);
	/** An example value. Never a replacement for the label. */
	placeholder?: string;
	/**
	 * Show − and + buttons either side of the value, for small whole numbers
	 * people adjust by one (children, years). Leave off for free entry such as
	 * an age or an amount.
	 * @default false
	 */
	showStepper?: boolean;
}

/**
 * A number, typed or stepped, formatted for the reader's locale when they leave
 * the field (never while typing). It opens the numeric or decimal keypad on
 * phones and rejects anything that isn't a number.
 *
 * **Use it** for any number someone enters. For money, pass
 * `formatOptions={{ style: "currency", currency: "MYR" }}` and convert the
 * ringgit value to sen at the edge; amounts in the app are always whole sen.
 * **Don't use it** for identifiers that only look numeric (IC or phone
 * numbers); use `TextField`.
 *
 * **Default variant:** free entry, no stepper.
 *
 * **Good:**
 * ```tsx
 * <NumberField label="Age" minValue={16} maxValue={100} />
 * <NumberField label="Children under 18" showStepper minValue={0} maxValue={20} defaultValue={0} />
 * <NumberField label="Monthly salary" minValue={1}
 *   formatOptions={{ style: "currency", currency: "MYR" }} />
 * ```
 *
 * **Bad:**
 * ```tsx
 * <NumberField label="IC number" />          // not a quantity; leading zeros and dashes matter
 * <NumberField label="Age" showStepper />    // nobody clicks + thirty times
 * ```
 *
 * **States:**
 * - **Hovered** (`data-hovered`): the box's edge darkens; stepper buttons get a quiet fill.
 * - **Focused** (`data-focus-within`): a 2px sea-teal ring around the whole box.
 * - **At a limit:** the − or + button disables itself at `minValue` or `maxValue`.
 * - **Invalid** (`isInvalid`, `data-invalid`): the edge turns `negative` and `errorMessage` shows below, with an icon.
 * - **Disabled** (`isDisabled`, `data-disabled`): filled, muted and not focusable.
 *
 * The stepper buttons get "Increase" and "Decrease" names from React Aria,
 * translated with the app's locale. Takes every React Aria `NumberField` prop
 * (`value`, `defaultValue`, `onChange`, `minValue`, `maxValue`, `step`,
 * `formatOptions`, …). `className` adds to the outer wrapper's styles.
 */
export function NumberField({
	label,
	description,
	errorMessage,
	placeholder,
	showStepper = false,
	className,
	...props
}: NumberFieldProps) {
	return (
		<RACNumberField
			{...props}
			className={composeTailwindRenderProps(className, "flex flex-col gap-2")}
		>
			<Label>{label}</Label>
			<FieldGroup className={showStepper ? "w-fit px-0.5" : undefined}>
				{showStepper ? (
					<RACButton slot="decrement" className={stepButton()}>
						<Minus aria-hidden="true" />
					</RACButton>
				) : null}
				<RACInput
					placeholder={placeholder}
					className={numberInput({ stepper: showStepper })}
				/>
				{showStepper ? (
					<RACButton slot="increment" className={stepButton()}>
						<Plus aria-hidden="true" />
					</RACButton>
				) : null}
			</FieldGroup>
			{description ? <Description>{description}</Description> : null}
			<FieldError>{errorMessage}</FieldError>
		</RACNumberField>
	);
}

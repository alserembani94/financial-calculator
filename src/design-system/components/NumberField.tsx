import { NumberFormatter, NumberParser } from "@internationalized/number";
import { Minus, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
	Button as RACButton,
	Input as RACInput,
	NumberField as RACNumberField,
	type NumberFieldProps as RACNumberFieldProps,
	TextField as RACTextField,
	useLocale,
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
	base: "h-full w-full min-w-0 bg-transparent px-(--padding-field-x) tabular-nums outline-none placeholder:text-content-tertiary",
	variants: { stepper: { true: "w-16 px-0 text-center" } },
});

/** What every number field takes, with or without a stepper. */
export interface NumberFieldBaseProps
	extends Omit<
		RACNumberFieldProps,
		"className" | "incrementAriaLabel" | "decrementAriaLabel"
	> {
	/** Adds to the outer wrapper's styles. */
	className?: string;
	/**
	 * The visible label. Name the number: "Age", "Children under 18". In a list of rows that each
	 * have one, a `VisuallyHidden` part can name the row first, as `Select`'s label can.
	 */
	label: ReactNode;
	/** One sentence of guidance under the field, read with it by screen readers. */
	description?: string;
	/**
	 * Shown while the field is invalid. Say what to do: "Please enter an age
	 * between 16 and 100." Without it, the built-in validation message shows.
	 * Text, or text with line breaks offered in it (`<wbr>`), such as after an
	 * amount's thousands commas.
	 */
	errorMessage?: ReactNode | ((validation: ValidationResult) => string);
	/** An example value. Never a replacement for the label. */
	placeholder?: string;
	/**
	 * Called on every keystroke with the number as typed, rounded as it will show, or `null` while
	 * the text isn't a number yet (empty, "-"). Use it to update a result once typing pauses.
	 * `onChange` still fires only on leaving the field or Enter, and the field still formats only
	 * then. A parent may feed this number back as `value`: while it matches what's typed, the
	 * text is left alone.
	 */
	onLiveChange?: (value: number | null) => void;
}

/** A field with a stepper names its buttons, in the site's words; free entry has no buttons. */
export type NumberFieldProps = NumberFieldBaseProps &
	(
		| {
				/**
				 * Show − and + buttons either side of the value, for small whole numbers
				 * people adjust by one (children, years). Leave off for free entry such as
				 * an age or an amount.
				 */
				showStepper: boolean;
				/** The + button's name, from the site's wording: `CONTROLS.increase(label)`. */
				incrementAriaLabel: string;
				/** The − button's name, from the site's wording: `CONTROLS.decrease(label)`. */
				decrementAriaLabel: string;
		  }
		| {
				showStepper?: false;
				incrementAriaLabel?: undefined;
				decrementAriaLabel?: undefined;
		  }
	);

/**
 * A number, typed or stepped, formatted for the reader's locale when they leave
 * the field (never while typing). It opens the numeric or decimal keypad on
 * phones and refuses typing that couldn't become a number.
 *
 * Free entry is a plain text box that reads and formats the number itself, so
 * screen readers hear what's typed and nothing else. (React Aria's spin button
 * announced the whole value on every keystroke, with no way to turn it off.)
 * Free entry doesn't enforce `minValue` or `maxValue`: a value outside them, a
 * minus sign included, stays as typed, so the screen can say what to do. Check
 * the range yourself and pass `isInvalid`. The limits never refuse a key: a
 * refused minus once let "-500" in as 500 (#436). Money takes no more decimal
 * places than it shows, and a whole-number field keeps "27.5" as typed, so
 * money and whole numbers are never rounded away; other formats (a rate, a
 * percent) round to their decimal places on leaving. Its phone
 * keypad has no minus key, so use free entry for numbers that aren't negative.
 * The stepper keeps React Aria's spin button, where each press should be heard,
 * and holds the value within its limits.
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
 * <NumberField label="Age" formatOptions={{ maximumFractionDigits: 0 }}
 *   isInvalid={ageWrong} errorMessage="Please enter an age from 16 to 100." />  // the range is checked by the screen
 * <NumberField label="Children under 18" showStepper minValue={0} maxValue={20} defaultValue={0}
 *   incrementAriaLabel={CONTROLS.increase("Children under 18")}
 *   decrementAriaLabel={CONTROLS.decrease("Children under 18")} />
 * <NumberField label="Monthly salary"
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
 * - **At a limit:** with the stepper, the − or + button disables itself at `minValue` or `maxValue`, and a typed value outside them is brought back to the limit on leaving the field. Free entry keeps it as typed.
 * - **Invalid** (`isInvalid`, `data-invalid`): the edge turns `negative` and `errorMessage` shows below, with an icon.
 * - **Disabled** (`isDisabled`, `data-disabled`): filled, muted and not focusable.
 *
 * The stepper buttons are named by `incrementAriaLabel` and `decrementAriaLabel`, which a field
 * with `showStepper` must have, so React Aria's own English names never show. Takes React Aria
 * `NumberField`'s props
 * (`value`, `defaultValue`, `onChange`, `minValue`, `maxValue`,
 * `formatOptions`, …); `step`, `validate` and the wheel and stepper-label
 * props apply to the stepper only, and so does enforcing `minValue` and
 * `maxValue`. `onChange` gets `NaN` when the field is
 * cleared, as in React Aria. `className` adds to the outer wrapper's styles.
 */
export function NumberField(props: NumberFieldProps) {
	return props.showStepper ? (
		<StepperNumberField {...props} />
	) : (
		<TypedNumberField {...props} />
	);
}

/** React Aria's spin button, for the stepper: each press is announced. */
function StepperNumberField({
	label,
	description,
	errorMessage,
	placeholder,
	showStepper: _,
	onLiveChange,
	className,
	...props
}: NumberFieldProps) {
	const { locale } = useLocale();
	const parser = new NumberParser(locale, props.formatOptions);
	return (
		<RACNumberField
			{...props}
			className={composeTailwindRenderProps(className, "flex flex-col gap-2")}
		>
			<Label>{label}</Label>
			<FieldGroup className="w-fit px-0.5">
				<RACButton slot="decrement" className={stepButton()}>
					<Minus aria-hidden="true" />
				</RACButton>
				<RACInput
					placeholder={placeholder}
					onInput={(event) => {
						const text = event.currentTarget.value;
						// React Aria refuses what couldn't become a number; so does onLiveChange.
						if (
							text.trim() !== "" &&
							!parser.isValidPartialNumber(text, props.minValue, props.maxValue)
						)
							return;
						onLiveChange?.(parseNumber(parser, text));
					}}
					className={numberInput({ stepper: true })}
				/>
				<RACButton slot="increment" className={stepButton()}>
					<Plus aria-hidden="true" />
				</RACButton>
			</FieldGroup>
			{description ? <Description>{description}</Description> : null}
			<FieldError>{errorMessage}</FieldError>
		</RACNumberField>
	);
}

/** The number in `text`, or `null` when it isn't one yet (or is too large to hold). */
function parseNumber(parser: NumberParser, text: string): number | null {
	const trimmed = text.trim();
	if (trimmed === "") return null;
	const n = parser.parse(trimmed);
	// A pasted run of hundreds of digits parses to Infinity: treat it as not a number.
	return Number.isFinite(n) ? n : null;
}

/** The number as the format shows it: "1.23456" shows 1.235, so it gives 1.235. */
const asShown = (
	parser: NumberParser,
	formatter: NumberFormatter,
	n: number | null,
) => (n === null ? null : parser.parse(formatter.format(n)));

/**
 * How many digits `text` has after its decimal separator, as `formatter` writes it ("." in en-MY
 * and ms-MY). None without one.
 */
function fractionDigits(formatter: NumberFormatter, text: string) {
	const decimal = formatter
		.formatToParts(1.5)
		.find((part) => part.type === "decimal")?.value;
	const at = decimal === undefined ? -1 : text.indexOf(decimal);
	return at === -1 ? 0 : (text.slice(at + 1).match(/\p{Nd}/gu)?.length ?? 0);
}

/** Equal numbers, counting "no number" (null, undefined, NaN) as one value. */
const sameNumber = (
	a: number | null | undefined,
	b: number | null | undefined,
) => Object.is(a ?? Number.NaN, b ?? Number.NaN);

/** The input's text with the selection replaced by `data`: what a keystroke would make it. */
const afterInput = (input: HTMLInputElement, data: string) =>
	input.value.slice(0, input.selectionStart ?? input.value.length) +
	data +
	input.value.slice(input.selectionEnd ?? input.value.length);

const formatNumber = (
	formatter: NumberFormatter,
	n: number | null | undefined,
) =>
	n === undefined || n === null || Number.isNaN(n) ? "" : formatter.format(n);

/**
 * The most decimal places a whole-number field keeps of what's typed, so "27.5" stays 27.5 and
 * "27.04" stays 27.04, not 27 passing as whole.
 */
const TYPED_DECIMALS = 10;

/**
 * Free entry: a plain text box. It refuses typing that couldn't become a number, reports the
 * number as typed through `onLiveChange`, and formats and calls `onChange` on leaving the field or
 * Enter. Values outside `minValue`/`maxValue` stay as typed, a minus sign included: the limits
 * never refuse a key, so the caller's own check shows what's wrong (#436). Money refuses a digit
 * past the format's decimal places (a third after "." in ringgit), so typing can't round away.
 * A whole-number field takes a decimal point and keeps "27.5" as 27.5, for the caller to say
 * it isn't whole. The phone keypad (numeric or decimal) has no minus key, so free entry is for
 * numbers that aren't negative.
 */
function TypedNumberField({
	label,
	description,
	errorMessage,
	placeholder,
	showStepper: _,
	onLiveChange,
	className,
	formatOptions,
	value,
	defaultValue,
	onChange,
	// Limits are the caller's to check (#436): they never refuse a key here.
	minValue: _min,
	maxValue: _max,
	onBlur,
	onKeyDown,
	// Stepper-only props: a text box has no use for them.
	step: _step,
	validate: _validate,
	isWheelDisabled: _wheel,
	decrementAriaLabel: _dec,
	incrementAriaLabel: _inc,
	render: _render,
	style: _style,
	children: _children,
	...props
}: NumberFieldProps) {
	const { locale } = useLocale();
	const strict = new NumberFormatter(locale, formatOptions);
	const shown = strict.resolvedOptions();
	const money = shown.style === "currency";
	// A whole-number field reads and shows a fraction typed, rather than refusing the point and
	// turning "27.5" into 275 (#436). A whole number shows as before: no decimal places are added.
	const wholeOnly = shown.maximumFractionDigits === 0;
	const readOptions = wholeOnly
		? { ...formatOptions, maximumFractionDigits: TYPED_DECIMALS }
		: formatOptions;
	const parser = new NumberParser(locale, readOptions);
	const formatter = new NumberFormatter(locale, readOptions);
	const [text, setText] = useState(() =>
		formatNumber(formatter, value ?? defaultValue),
	);
	// The last number handed out (or given), so `onChange` fires only on a change.
	const [committed, setCommitted] = useState(() => value ?? defaultValue);
	// No limits here: with `minValue` 0 or more, React Aria's check refuses a minus sign, and the
	// digits after it went in as a positive number (#436). The caller checks the range.
	const isValid = (next: string) =>
		next.trim() === "" ||
		(parser.isValidPartialNumber(next) &&
			(!money ||
				fractionDigits(strict, next) <= (shown.maximumFractionDigits ?? 0)));
	// A controlled value changed from outside replaces the text ("derive state while rendering"),
	// unless it's the number already typed: a parent feeding `onLiveChange` back as `value`.
	const [seen, setSeen] = useState(value);
	if (!Object.is(value, seen)) {
		setSeen(value);
		if (
			!sameNumber(value, asShown(parser, formatter, parseNumber(parser, text)))
		) {
			setCommitted(value);
			setText(formatNumber(formatter, value));
		}
	}
	const commit = () => {
		// Hand out the number as shown, rounded by the format ("1.23456" shows and gives 1.235).
		// Money can't be typed past its decimal places, so it never rounds here.
		// `+ 0` turns -0 into 0, so "-0" shows 0, never "-RM 0.00" (CR436-6).
		const n =
			(asShown(parser, formatter, parseNumber(parser, text)) ?? Number.NaN) + 0;
		setText(formatNumber(formatter, n));
		if (sameNumber(n, committed)) return;
		setCommitted(n);
		onChange?.(n);
		// Controlled: show what the parent holds. If it takes n, or changes it, the new value
		// replaces this on the next render; if it keeps its old value, that's what shows.
		if (value !== undefined) {
			setCommitted(value);
			setText(formatNumber(formatter, value));
		}
	};
	return (
		<RACTextField
			{...props}
			value={text}
			inputMode={shown.maximumFractionDigits === 0 ? "numeric" : "decimal"}
			onChange={(next) => {
				// A backstop for paste and drop; typed keys are refused before they land.
				if (!isValid(next)) return;
				setText(next);
				onLiveChange?.(asShown(parser, formatter, parseNumber(parser, next)));
			}}
			onBlur={(event) => {
				commit();
				onBlur?.(event);
			}}
			onKeyDown={(event) => {
				if (event.key === "Enter") commit();
				// React Aria stops a key here once a handler is given; let every other key go on, so
				// Escape still reaches a dialog the field is in and closes it (#218).
				else event.continuePropagation();
				onKeyDown?.(event);
			}}
			className={composeTailwindRenderProps(className, "flex flex-col gap-2")}
		>
			<Label>{label}</Label>
			<FieldGroup>
				<RACInput
					placeholder={placeholder}
					// Refuse a key before it lands, so the cursor stays where it was.
					onBeforeInput={(event) => {
						// React's own `data`: filled from textInput or keypress, whichever the browser has.
						const { data } = event;
						if (data && !isValid(afterInput(event.currentTarget, data)))
							event.preventDefault();
					}}
					className={numberInput()}
				/>
			</FieldGroup>
			{description ? <Description>{description}</Description> : null}
			<FieldError>{errorMessage}</FieldError>
		</RACTextField>
	);
}

import {
	NumberField,
	type NumberFieldBaseProps,
} from "../components/NumberField";
import type { Sen } from "../lib/money";

const ringgit = { style: "currency", currency: "MYR" } as const;

// `+ 0` turns -0 into 0, so "-0" shows RM 0.00, never "-RM 0.00" (CR436-6).
const toSen = (rm: number) => Math.round(rm * 100) + 0;
const toRinggit = (sen: Sen | null | undefined) =>
	sen === undefined ? undefined : sen === null ? Number.NaN : sen / 100;

export interface MoneyFieldProps
	extends Omit<
		NumberFieldBaseProps,
		| "value"
		| "defaultValue"
		| "onChange"
		| "minValue"
		| "maxValue"
		| "step"
		| "formatOptions"
		| "onLiveChange"
	> {
	/** The amount in whole sen, or `null` when the field is empty. Makes the field controlled. */
	value?: Sen | null;
	/** The starting amount in whole sen, for an uncontrolled field. */
	defaultValue?: Sen;
	/** Called with the amount in whole sen when it changes, or `null` when the field is cleared. */
	onChange?: (sen: Sen | null) => void;
	/**
	 * The smallest amount meant, in sen. Not enforced: free entry keeps an amount below it, a minus
	 * sign included, as typed (#436). Check it yourself and pass `isInvalid` (CR436-3).
	 */
	minValue?: Sen;
	/**
	 * The largest amount meant, in sen. Not enforced either: an amount above it stays as typed, for
	 * the screen to check and say what to do. Check it yourself and pass `isInvalid`.
	 */
	maxValue?: Sen;
	/**
	 * Called on every keystroke with the amount as typed, in whole sen, or `null` while it isn't an
	 * amount yet ("-" alone). Use it to update a result once typing pauses; `onChange` still fires only on
	 * leaving the field or Enter.
	 */
	onLiveChange?: (sen: Sen | null) => void;
}

/**
 * An amount of ringgit, typed by the person and handed to the app as whole sen.
 * It shows "RM 5,000.00" once the person leaves the field (never while they
 * type), opens the decimal keypad on phones, and rejects anything that isn't
 * an amount.
 *
 * **Use it** for every money input: a salary, a repayment, a balance. **Don't
 * use it** for percentages or counts (use `NumberField`), or for amounts the
 * app works out (show those with `AmountRow` or `ResultFigure`).
 *
 * **Default variant:** there's one. `minValue` and `maxValue` aren't enforced:
 * a minus sign can be typed whatever they say, so check the amount and show an
 * error for one outside them.
 *
 * **Good:**
 * ```tsx
 * <MoneyField label="Monthly salary" isInvalid={salaryWrong} errorMessage={minimumWageError}
 *   description="Before deductions, without allowances, overtime or bonus."
 *   value={salarySen} onChange={setSalarySen} />
 * ```
 *
 * **Bad:**
 * ```tsx
 * <NumberField label="Monthly salary" onChange={(rm) => setSalary(rm)} />  // ringgit floats drift; use sen
 * ```
 *
 * **States:** as `NumberField` (hovered, focused, invalid, disabled). A third
 * decimal place can't be typed, so "1.005" never becomes RM 1.01 unseen
 * (#436). Rounding
 * to the sen happens here, at the edge, so the rest of the app only ever sees
 * whole sen. "RM" sits inside the value once it's formatted, and pasting
 * "RM 3,500.50" works.
 */
export function MoneyField({
	value,
	defaultValue,
	onChange,
	minValue,
	maxValue,
	onLiveChange,
	...props
}: MoneyFieldProps) {
	return (
		<NumberField
			{...props}
			formatOptions={ringgit}
			value={toRinggit(value)}
			defaultValue={toRinggit(defaultValue)}
			minValue={minValue === undefined ? undefined : minValue / 100}
			maxValue={maxValue === undefined ? undefined : maxValue / 100}
			onLiveChange={
				onLiveChange
					? (rm) => onLiveChange(rm === null ? null : toSen(rm))
					: undefined
			}
			onChange={(rm) => onChange?.(Number.isNaN(rm) ? null : toSen(rm))}
		/>
	);
}

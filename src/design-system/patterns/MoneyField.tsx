import { NumberField, type NumberFieldProps } from "../components/NumberField";
import type { Sen } from "../lib/money";

const ringgit = { style: "currency", currency: "MYR" } as const;

const toRinggit = (sen: Sen | null | undefined) =>
	sen === undefined ? undefined : sen === null ? Number.NaN : sen / 100;

export interface MoneyFieldProps
	extends Omit<
		NumberFieldProps,
		| "value"
		| "defaultValue"
		| "onChange"
		| "minValue"
		| "maxValue"
		| "step"
		| "formatOptions"
		| "showStepper"
	> {
	/** The amount in whole sen, or `null` when the field is empty. Makes the field controlled. */
	value?: Sen | null;
	/** The starting amount in whole sen, for an uncontrolled field. */
	defaultValue?: Sen;
	/** Called with the amount in whole sen when it changes, or `null` when the field is cleared. */
	onChange?: (sen: Sen | null) => void;
	/** The smallest amount allowed, in sen. @default 0 */
	minValue?: Sen;
	/** The largest amount allowed, in sen. */
	maxValue?: Sen;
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
 * **Default variant:** there's one. Amounts can't go below RM 0 unless
 * `minValue` says otherwise.
 *
 * **Good:**
 * ```tsx
 * <MoneyField label="Monthly salary" minValue={100}
 *   description="Before deductions, without allowances, overtime or bonus."
 *   value={salarySen} onChange={setSalarySen} />
 * ```
 *
 * **Bad:**
 * ```tsx
 * <NumberField label="Monthly salary" onChange={(rm) => setSalary(rm)} />  // ringgit floats drift; use sen
 * ```
 *
 * **States:** as `NumberField` (hovered, focused, invalid, disabled). Rounding
 * to the sen happens here, at the edge, so the rest of the app only ever sees
 * whole sen.
 */
export function MoneyField({
	value,
	defaultValue,
	onChange,
	minValue = 0,
	maxValue,
	...props
}: MoneyFieldProps) {
	return (
		<NumberField
			{...props}
			formatOptions={ringgit}
			value={toRinggit(value)}
			defaultValue={toRinggit(defaultValue)}
			minValue={minValue / 100}
			maxValue={maxValue === undefined ? undefined : maxValue / 100}
			onChange={(rm) =>
				onChange?.(Number.isNaN(rm) ? null : Math.round(rm * 100))
			}
		/>
	);
}

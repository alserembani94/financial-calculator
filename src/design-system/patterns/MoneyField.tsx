import { NumberField, type NumberFieldProps } from "../components/NumberField";
import type { Sen } from "../lib/money";

const ringgit = { style: "currency", currency: "MYR" } as const;

const toSen = (rm: number) => Math.round(rm * 100);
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
		| "onLiveChange"
	> {
	/** The amount in whole sen, or `null` when the field is empty. Makes the field controlled. */
	value?: Sen | null;
	/** The starting amount in whole sen, for an uncontrolled field. */
	defaultValue?: Sen;
	/** Called with the amount in whole sen when it changes, or `null` when the field is cleared. */
	onChange?: (sen: Sen | null) => void;
	/** The smallest amount allowed, in sen. @default 0 */
	minValue?: Sen;
	/**
	 * The largest amount allowed, in sen. With `minValue`, it only limits what can be typed (no
	 * minus sign when `minValue` is 0 or more); an amount outside them stays as typed, for the
	 * screen to check.
	 */
	maxValue?: Sen;
	/**
	 * Called on every keystroke with the amount as typed, in whole sen, or `null` while it isn't an
	 * amount yet. Use it to update a result once typing pauses; `onChange` still fires only on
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
 * whole sen. "RM" sits inside the value once it's formatted, and pasting
 * "RM 3,500.50" works.
 */
export function MoneyField({
	value,
	defaultValue,
	onChange,
	minValue = 0,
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
			minValue={minValue / 100}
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

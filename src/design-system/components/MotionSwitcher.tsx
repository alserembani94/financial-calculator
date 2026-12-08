import { type MotionPreference, motionStorageKey } from "../lib/motion";
import { usePersistedPreference } from "../lib/preference";
import { composeTailwindRenderProps } from "../lib/styles";
import { Radio, RadioGroup, type RadioGroupProps } from "./RadioGroup";

const choices = ["device", "reduced", "full"] as const;

/**
 * The group is named by a visible `label` or, when something next to it already names it, by
 * `aria-label`: one of the two, from the site's wording ("Motion").
 */
type MotionSwitcherName =
	| { label: string; "aria-label"?: undefined }
	| { label?: undefined; "aria-label": string };

export type MotionSwitcherProps = Omit<
	RadioGroupProps,
	| "children"
	| "variant"
	| "value"
	| "defaultValue"
	| "onChange"
	| "label"
	| "aria-label"
> &
	MotionSwitcherName & {
		/** Label of the option that follows the device's reduce-motion setting: "Same as device". */
		deviceLabel: string;
		/** "Less motion". */
		reducedLabel: string;
		/** "Full motion". */
		fullLabel: string;
	};

/**
 * The motion choice: "Same as device" (the default), "Less motion" or "Full
 * motion". It sets `data-motion` on `<html>`, which the motion-safe: and
 * motion-reduce: variants and `isMotionReduced()` follow, so it reaches every
 * component and the ambient motion. The choice is kept in this browser only.
 *
 * "Less motion" keeps short fades and colour changes, which WCAG 2.3.3 doesn't
 * count as motion, and drops movement: slides, travel, height changes, springs,
 * draw-ins and keyframe animations. Many people never find their device's
 * setting, so the app offers its own.
 *
 * **Use it** once, next to the `ThemeSwitcher`, in settings or a page footer.
 * **Don't** build another motion control, or set `data-motion` anywhere else.
 *
 * **Default variant:** a segmented `RadioGroup` that stacks when narrow, with a visible `label`, or
 * an `aria-label` when something next to it already names it. Every word comes from the caller.
 *
 * **Good:**
 * ```tsx
 * <MotionSwitcher label={DISPLAY.motion} deviceLabel={DISPLAY.motions.device}
 *   reducedLabel={DISPLAY.motions.reduced} fullLabel={DISPLAY.motions.full} className="max-w-md" />
 * ```
 *
 * **Bad:** a "Disable animations" checkbox that only some components read.
 *
 * **States:** as `RadioGroup` (segmented). The saved choice is applied before
 * the page paints, by `public/preferences.js`.
 */
export function MotionSwitcher({
	"aria-label": ariaLabel,
	deviceLabel,
	reducedLabel,
	fullLabel,
	className,
	...props
}: MotionSwitcherProps) {
	const [motion, setMotion] = usePersistedPreference<MotionPreference>({
		storageKey: motionStorageKey,
		attribute: "data-motion",
		allowed: choices,
		fallback: "device",
	});

	return (
		<RadioGroup
			{...props}
			aria-label={ariaLabel}
			variant="segmented"
			stackWhenNarrow
			value={motion}
			onChange={(value) => setMotion(value as MotionPreference)}
			className={composeTailwindRenderProps(className, "w-full")}
		>
			<Radio value="device">{deviceLabel}</Radio>
			<Radio value="reduced">{reducedLabel}</Radio>
			<Radio value="full">{fullLabel}</Radio>
		</RadioGroup>
	);
}

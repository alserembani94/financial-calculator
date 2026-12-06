import { type MotionPreference, motionStorageKey } from "../lib/motion";
import { usePersistedPreference } from "../lib/preference";
import { composeTailwindRenderProps } from "../lib/styles";
import { Radio, RadioGroup, type RadioGroupProps } from "./RadioGroup";

const choices = ["device", "reduced", "full"] as const;

export interface MotionSwitcherProps
	extends Omit<
		RadioGroupProps,
		"children" | "variant" | "value" | "defaultValue" | "onChange"
	> {
	/** Accessible name of the group, when no visible label is given. @default "Motion" */
	"aria-label"?: string;
	/** Label of the option that follows the device's reduce-motion setting. @default "Same as device" */
	deviceLabel?: string;
	/** @default "Less motion" */
	reducedLabel?: string;
	/** @default "Full motion" */
	fullLabel?: string;
}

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
 * **Default variant:** a segmented `RadioGroup` that stacks when narrow, named "Motion" for screen
 * readers. Give `label` to show a visible label instead.
 *
 * **Good:**
 * ```tsx
 * <MotionSwitcher className="max-w-md" />
 * ```
 *
 * **Bad:** a "Disable animations" checkbox that only some components read.
 *
 * **States:** as `RadioGroup` (segmented). The saved choice is applied before
 * the page paints, by a small script in `index.html`.
 */
export function MotionSwitcher({
	"aria-label": ariaLabel = "Motion",
	deviceLabel = "Same as device",
	reducedLabel = "Less motion",
	fullLabel = "Full motion",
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
			aria-label={props.label ? undefined : ariaLabel}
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

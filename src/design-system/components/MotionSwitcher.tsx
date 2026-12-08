import { Monitor, Snail, Sparkles } from "lucide-react";
import { type MotionPreference, motionStorageKey } from "../lib/motion";
import { usePersistedPreference } from "../lib/preference";
import { composeTailwindRenderProps } from "../lib/styles";
import { Icon } from "./Icon";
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
		/**
		 * - `default`: the segmented row, which stacks when narrow. For a settings panel with room.
		 * - `compact`: a small row of an icon and a short word each ("Device", "Light", "Dark"), for
		 *   a drawer or a popover. Pass short words with it: the option labels are what it shows.
		 * @default "default"
		 */
		size?: "default" | "compact";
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
 * **Compact** (`size="compact"`): an icon and a short word per option, in `RadioGroup`'s `compact`
 * look, for the header's drawer or display popover. Still a radio group: arrow keys move the choice.
 *
 * **States:** as `RadioGroup` (segmented, or compact). The saved choice is applied before
 * the page paints, by `public/preferences.js`.
 */
export function MotionSwitcher({
	"aria-label": ariaLabel,
	deviceLabel,
	reducedLabel,
	fullLabel,
	size = "default",
	className,
	...props
}: MotionSwitcherProps) {
	const isCompact = size === "compact";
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
			variant={isCompact ? "compact" : "segmented"}
			stackWhenNarrow={!isCompact}
			value={motion}
			onChange={(value) => setMotion(value as MotionPreference)}
			className={composeTailwindRenderProps(
				className,
				isCompact ? "" : "w-full",
			)}
		>
			<Radio value="device">
				{isCompact ? <Icon icon={Monitor} size="small" /> : null}
				{deviceLabel}
			</Radio>
			<Radio value="reduced">
				{isCompact ? <Icon icon={Snail} size="small" /> : null}
				{reducedLabel}
			</Radio>
			<Radio value="full">
				{isCompact ? <Icon icon={Sparkles} size="small" /> : null}
				{fullLabel}
			</Radio>
		</RadioGroup>
	);
}

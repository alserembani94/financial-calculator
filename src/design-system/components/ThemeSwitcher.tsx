import { Monitor, Moon, Sun } from "lucide-react";
import { usePersistedPreference } from "../lib/preference";
import { composeTailwindRenderProps } from "../lib/styles";
import { Icon } from "./Icon";
import { Radio, RadioGroup, type RadioGroupProps } from "./RadioGroup";

export type Theme = "device" | "light" | "dark";

/** Where the choice is kept: this browser only (ADR-0002). public/preferences.js reads it before the first paint. */
export const themeStorageKey = "petawang-theme";

const choices = ["device", "light", "dark"] as const;

/**
 * The group is named by a visible `label` or, when something next to it already names it, by
 * `aria-label`: one of the two, from the site's wording ("Appearance").
 */
type ThemeSwitcherName =
	| { label: string; "aria-label"?: undefined }
	| { label?: undefined; "aria-label": string };

export type ThemeSwitcherProps = Omit<
	RadioGroupProps,
	| "children"
	| "variant"
	| "value"
	| "defaultValue"
	| "onChange"
	| "label"
	| "aria-label"
> &
	ThemeSwitcherName & {
		/** Label of the option that follows the device's setting: "Same as device". */
		deviceLabel: string;
		/** "Light". */
		lightLabel: string;
		/** "Dark". */
		darkLabel: string;
		/**
		 * - `default`: the segmented row, which stacks when narrow. For a settings panel with room.
		 * - `compact`: a small row of an icon and a short word each ("Device", "Light", "Dark"), for
		 *   a drawer or a popover. Pass short words with it: the option labels are what it shows.
		 * @default "default"
		 */
		size?: "default" | "compact";
	};

/**
 * The appearance choice: "Same as device" (the default), "Light" or "Dark".
 * "Same as device" follows the system's `prefers-color-scheme`; the other two
 * set `data-theme` on `<html>`, which wins over the device. The choice is kept
 * in this browser only.
 *
 * **Use it** once, in settings or a page footer. **Don't** build another theme
 * control, or set `data-theme` anywhere else; this is the one place.
 *
 * **Default variant:** a segmented `RadioGroup` that stacks when narrow, with a visible `label`, or
 * an `aria-label` when something next to it already names it. Every word comes from the caller.
 *
 * **Good:**
 * ```tsx
 * <ThemeSwitcher label={DISPLAY.appearance} deviceLabel={DISPLAY.themes.device}
 *   lightLabel={DISPLAY.themes.light} darkLabel={DISPLAY.themes.dark} className="max-w-md" />
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Button onPress={() => document.documentElement.dataset.theme = "dark"}>Dark mode</Button>
 * ```
 *
 * **Compact** (`size="compact"`): an icon and a short word per option, in `RadioGroup`'s `compact`
 * look, for the header's drawer or display popover. Still a radio group: arrow keys move the choice.
 *
 * **States:** as `RadioGroup` (segmented, or compact). On first load the saved choice is
 * applied before the page paints, by `public/preferences.js`, so there's
 * no flash of the wrong theme.
 */
export function ThemeSwitcher({
	"aria-label": ariaLabel,
	deviceLabel,
	lightLabel,
	darkLabel,
	size = "default",
	className,
	...props
}: ThemeSwitcherProps) {
	const isCompact = size === "compact";
	const [theme, setTheme] = usePersistedPreference<Theme>({
		storageKey: themeStorageKey,
		attribute: "data-theme",
		allowed: choices,
		fallback: "device",
	});

	return (
		<RadioGroup
			{...props}
			aria-label={ariaLabel}
			variant={isCompact ? "compact" : "segmented"}
			stackWhenNarrow={!isCompact}
			value={theme}
			onChange={(value) => setTheme(value as Theme)}
			className={composeTailwindRenderProps(
				className,
				isCompact ? "" : "w-full",
			)}
		>
			<Radio value="device">
				{isCompact ? <Icon icon={Monitor} size="small" /> : null}
				{deviceLabel}
			</Radio>
			<Radio value="light">
				{isCompact ? <Icon icon={Sun} size="small" /> : null}
				{lightLabel}
			</Radio>
			<Radio value="dark">
				{isCompact ? <Icon icon={Moon} size="small" /> : null}
				{darkLabel}
			</Radio>
		</RadioGroup>
	);
}

import { usePersistedPreference } from "../lib/preference";
import { composeTailwindRenderProps } from "../lib/styles";
import { Radio, RadioGroup, type RadioGroupProps } from "./RadioGroup";

export type Theme = "device" | "light" | "dark";

/** Where the choice is kept: this browser only (ADR-0002). public/preferences.js reads it before the first paint. */
export const themeStorageKey = "petawang-theme";

const choices = ["device", "light", "dark"] as const;

export interface ThemeSwitcherProps
	extends Omit<
		RadioGroupProps,
		"children" | "variant" | "value" | "defaultValue" | "onChange"
	> {
	/** Accessible name of the group, when no visible label is given. @default "Appearance" */
	"aria-label"?: string;
	/** Label of the option that follows the device's setting. @default "Same as device" */
	deviceLabel?: string;
	/** @default "Light" */
	lightLabel?: string;
	/** @default "Dark" */
	darkLabel?: string;
}

/**
 * The appearance choice: "Same as device" (the default), "Light" or "Dark".
 * "Same as device" follows the system's `prefers-color-scheme`; the other two
 * set `data-theme` on `<html>`, which wins over the device. The choice is kept
 * in this browser only.
 *
 * **Use it** once, in settings or a page footer. **Don't** build another theme
 * control, or set `data-theme` anywhere else; this is the one place.
 *
 * **Default variant:** a segmented `RadioGroup` that stacks when narrow, named "Appearance" for screen
 * readers. Give `label` to show a visible label instead.
 *
 * **Good:**
 * ```tsx
 * <ThemeSwitcher className="max-w-md" />
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Button onPress={() => document.documentElement.dataset.theme = "dark"}>Dark mode</Button>
 * ```
 *
 * **States:** as `RadioGroup` (segmented). On first load the saved choice is
 * applied before the page paints, by `public/preferences.js`, so there's
 * no flash of the wrong theme.
 */
export function ThemeSwitcher({
	"aria-label": ariaLabel = "Appearance",
	deviceLabel = "Same as device",
	lightLabel = "Light",
	darkLabel = "Dark",
	className,
	...props
}: ThemeSwitcherProps) {
	const [theme, setTheme] = usePersistedPreference<Theme>({
		storageKey: themeStorageKey,
		attribute: "data-theme",
		allowed: choices,
		fallback: "device",
	});

	return (
		<RadioGroup
			{...props}
			aria-label={props.label ? undefined : ariaLabel}
			variant="segmented"
			stackWhenNarrow
			value={theme}
			onChange={(value) => setTheme(value as Theme)}
			className={composeTailwindRenderProps(className, "w-full")}
		>
			<Radio value="device">{deviceLabel}</Radio>
			<Radio value="light">{lightLabel}</Radio>
			<Radio value="dark">{darkLabel}</Radio>
		</RadioGroup>
	);
}

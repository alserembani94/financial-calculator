// Petawang design system. Import components and helpers from "#/design-system".
// Tokens live in src/styles.css; rules in .claude/rules/design-system.md.

export { ContourLines, type ContourLinesProps } from "./brand/ContourLines";
export { MapSketch, type MapSketchProps } from "./brand/MapSketch";
export { Mark, type MarkProps } from "./brand/Mark";
export { Wordmark, type WordmarkProps } from "./brand/Wordmark";

export { Button, type ButtonProps } from "./components/Button";
export { Card, type CardProps } from "./components/Card";
export { Checkbox, type CheckboxProps } from "./components/Checkbox";
export { Dialog, type DialogProps } from "./components/Dialog";
export { Disclosure, type DisclosureProps } from "./components/Disclosure";
export {
	Description,
	FieldError,
	FieldGroup,
	Input,
	Label,
} from "./components/Field";
export { Icon, type IconProps } from "./components/Icon";
export { InlineAlert, type InlineAlertProps } from "./components/InlineAlert";
export { Link, type LinkProps } from "./components/Link";
export {
	MotionSwitcher,
	type MotionSwitcherProps,
} from "./components/MotionSwitcher";
export { NumberField, type NumberFieldProps } from "./components/NumberField";
export { Popover, type PopoverProps } from "./components/Popover";
export {
	Radio,
	RadioGroup,
	type RadioGroupProps,
	type RadioProps,
} from "./components/RadioGroup";
export {
	Select,
	SelectItem,
	type SelectItemProps,
	type SelectProps,
} from "./components/Select";
export { Switch, type SwitchProps } from "./components/Switch";
export { TextField, type TextFieldProps } from "./components/TextField";
export {
	type Theme,
	ThemeSwitcher,
	type ThemeSwitcherProps,
	themeStorageKey,
} from "./components/ThemeSwitcher";
export {
	VisuallyHidden,
	type VisuallyHiddenProps,
} from "./components/VisuallyHidden";
export { formatRinggit, type Sen } from "./lib/money";
export {
	isMotionReduced,
	type MotionPreference,
	motionStorageKey,
	watchMotionPreference,
} from "./lib/motion";
export { tv } from "./lib/tv";

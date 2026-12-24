// Petawang design system. Import components and helpers from "#/design-system".
// Tokens live in src/styles.css; rules in .claude/rules/design-system.md.

export {
	ContourLines,
	type ContourLinesProps,
	type ContourPlacement,
} from "./brand/ContourLines";
export { MapSketch, type MapSketchProps } from "./brand/MapSketch";
export { Mark, type MarkProps } from "./brand/Mark";
export { Wordmark, type WordmarkProps } from "./brand/Wordmark";

export {
	Button,
	type ButtonProps,
	buttonStyles,
} from "./components/Button";
export { Card, type CardProps } from "./components/Card";
export { Checkbox, type CheckboxProps } from "./components/Checkbox";
export { Dialog, type DialogProps } from "./components/Dialog";
export { Disclosure, type DisclosureProps } from "./components/Disclosure";
export { Drawer, type DrawerProps } from "./components/Drawer";
export {
	Description,
	FieldError,
	FieldGroup,
	Input,
	Label,
} from "./components/Field";
export { Icon, type IconProps } from "./components/Icon";
export { InlineAlert, type InlineAlertProps } from "./components/InlineAlert";
export { Link, type LinkProps, ownLineLink } from "./components/Link";
export {
	Menu,
	MenuItem,
	type MenuItemProps,
	type MenuProps,
	MenuSection,
	type MenuSectionProps,
	MenuSeparator,
} from "./components/Menu";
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
export {
	NavItem,
	type NavItemProps,
	NavMenu,
	type NavMenuEntry,
	type NavMenuProps,
	SiteNav,
	type SiteNavProps,
} from "./components/SiteNav";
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
export { Money } from "./lib/MoneyText";
export { formatBasisPoints, formatRinggit, type Sen } from "./lib/money";
export {
	isMotionReduced,
	type MotionPreference,
	motionStorageKey,
	watchMotionPreference,
} from "./lib/motion";
export { tv } from "./lib/tv";
export { useKeepFocusAcrossLayout } from "./lib/useKeepFocusAcrossLayout";
// FLIP slides for elements that change place (#425; spec #415: in the motion folder).
export {
	FLIP_TIMING,
	type FlipOptions,
	type FlipSnapshot,
	flip,
	snapshot,
} from "./motion/flip";
export { AmountRow, type AmountRowProps } from "./patterns/AmountRow";
export {
	AmountTable,
	type AmountTableColumn,
	type AmountTableProps,
	type AmountTableRow,
} from "./patterns/AmountTable";
export {
	BenchmarkScale,
	type BenchmarkScaleProps,
} from "./patterns/BenchmarkScale";
export {
	BENTO_COLUMNS,
	type BentoColumns,
	BentoGrid,
	type BentoGridProps,
	type BentoItem,
	type BentoPlace,
	bentoReadingOrder,
} from "./patterns/BentoGrid";
export {
	BreakdownBar,
	type BreakdownBarProps,
	type BreakdownSegment,
	type ChartSeries,
} from "./patterns/BreakdownBar";
export {
	DataTable,
	type DataTableColumn,
	type DataTableGroup,
	type DataTableProps,
	type DataTableRow,
} from "./patterns/DataTable";
// Tile pictures (#420).
export {
	type KindBar,
	KindBars,
	type KindBarsProps,
} from "./patterns/KindBars";
export { MeasureCard, type MeasureCardProps } from "./patterns/MeasureCard";
// MiniCurve (#421).
export { MiniCurve, type MiniCurveProps } from "./patterns/MiniCurve";
export { MoneyField, type MoneyFieldProps } from "./patterns/MoneyField";
export {
	MonthCells,
	type MonthCellsProps,
} from "./patterns/MonthCells";
export type { MarkFill } from "./patterns/mark-fill";
export {
	OwnOweBar,
	type OwnOweBarProps,
	type OwnOweSide,
} from "./patterns/OwnOweBar";
// Page layouts (#417, #522).
export {
	PageRow,
	type PageRowProps,
	PageRows,
	type PageRowsProps,
	PageSide,
	type PageSideProps,
	type PageSpan,
	type PageSplit,
} from "./patterns/PageRows";
export {
	ProjectionChart,
	type ProjectionChartProps,
	type ProjectionCompare,
	type ProjectionPoint,
	type ProjectionReading,
	type ProjectionTier,
} from "./patterns/ProjectionChart";
// ReliefMarks (#422).
export { ReliefMarks, type ReliefMarksProps } from "./patterns/ReliefMarks";
export { ResultFigure, type ResultFigureProps } from "./patterns/ResultFigure";
export { Signal, type SignalProps, type SignalTone } from "./patterns/Signal";
export { SourceNote, type SourceNoteProps } from "./patterns/SourceNote";
export {
	SplitBar,
	type SplitBarProps,
	type SplitPart,
} from "./patterns/SplitBar";
export { TermHint, type TermHintProps } from "./patterns/TermHint";
export {
	Tile,
	type TileArrange,
	TileFigure,
	type TileFigureProps,
	type TileProps,
	type TileVariant,
} from "./patterns/Tile";
export {
	TwoColumnPage,
	type TwoColumnPageProps,
	TwoColumnResult,
	type TwoColumnResultProps,
	twoColumnPage,
} from "./patterns/TwoColumnPage";

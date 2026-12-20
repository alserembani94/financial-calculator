// The fill of a small picture's marks (#420): a chart series' colour, or `ink`, the 3:1 ink of a
// non-text mark (content-tertiary, as line-mark). One map for SplitBar, MonthCells, KindBars and
// OwnOweBar, so chart colours stay the chart's (CHART_FILL) wherever a picture draws them.

import { CHART_FILL, type ChartSeries } from "./BreakdownBar";

/** A mark's colour: a chart series, or `ink` for a mark that isn't one. */
export type MarkFill = ChartSeries | "ink";

export const MARK_FILL: Record<MarkFill, string> = {
	ink: "bg-content-tertiary",
	...CHART_FILL,
};

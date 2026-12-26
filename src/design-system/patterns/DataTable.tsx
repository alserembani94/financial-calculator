import { type ReactNode, useId, useRef } from "react";
import { tv } from "../lib/tv";
import { useScrollsSideways } from "../lib/useScrollsSideways";

const dataTable = tv({
	// A plain box, so its ring is on the browser's own `focus-visible`: React Aria sets no state here.
	base: "min-w-0 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
	slots: {
		root: "block w-full text-start",
		head: "sr-only",
		columnHeader: "",
		group: "block pt-4 first-of-type:pt-0",
		groupRow: "block",
		groupHeader:
			"block text-start text-small font-semibold text-content-secondary",
		// A group's own heading for a column: stacked, each value shows it, so it's for screen readers.
		groupColumn: "sr-only",
		groupFill: "hidden",
		item: "block border-t border-line-neutral py-2 data-first:border-t-0",
		// As many values side by side as fit, each under its column's label.
		row: "flex flex-wrap gap-x-4 gap-y-1",
		rowHeader:
			"block min-w-0 basis-full pt-1 text-start text-body font-normal wrap-anywhere",
		cell: "flex min-w-0 flex-1 basis-32 flex-col text-body",
		// The column's name over its value. Screen readers have it from the column's header.
		label: "text-small text-content-secondary",
		value: "min-w-0",
		detailRow: "block",
		detail: "block py-1",
		openRow: "block",
		open: "block py-2",
	},
	variants: {
		align: {
			start: {},
			end: { value: "tabular-nums" },
		},
		hideLabel: {
			true: { cell: "ms-auto max-w-full flex-none basis-auto self-end" },
		},
		// Beside the name when stacked, not under it: the box that chooses the row.
		besideName: { true: { cell: "-me-4 flex-none basis-auto" } },
		// A field needs the row's width on a phone.
		ownLine: { true: { cell: "basis-full" } },
		nameAfter: { true: { rowHeader: "grow basis-1/2 self-center pt-0" } },
		nameFirst: { true: {} },
		detailsAcross: { true: {}, false: {} },
		wraps: { true: {} },
		// Stacked below `lg` and a table from it, or stacked at every width.
		layout: {
			auto: {
				// The box clips at its edges, so it leaves room for the focus rings inside it.
				base: "lg:-m-1 lg:overflow-x-auto lg:p-1",
				root: "lg:table lg:border-collapse",
				head: "lg:not-sr-only lg:table-header-group",
				columnHeader:
					"lg:px-3 lg:pb-2 lg:align-bottom lg:text-small lg:font-semibold lg:whitespace-nowrap lg:text-content-secondary lg:first:ps-0 lg:last:pe-0",
				group: "lg:table-row-group",
				groupRow: "lg:table-row",
				groupHeader:
					"lg:table-cell lg:border-t lg:border-line-neutral lg:pt-5 lg:pb-1 lg:align-bottom",
				groupColumn:
					"lg:not-sr-only lg:table-cell lg:border-t lg:border-line-neutral lg:pt-5 lg:pb-1",
				groupFill: "lg:table-cell lg:border-t lg:border-line-neutral",
				item: "lg:table-row-group",
				row: "lg:table-row",
				rowHeader:
					"lg:table-cell lg:w-full lg:px-3 lg:pt-2 lg:pb-0 lg:align-baseline lg:first:ps-0",
				cell: "lg:table-cell lg:px-3 lg:py-2 lg:align-baseline lg:whitespace-nowrap lg:first:ps-0 lg:last:pe-0 lg:[&_wbr]:hidden",
				label: "lg:hidden",
				detailRow: "lg:table-row",
				// Under the row's name: its other cells run down beside both rows.
				detail: "lg:table-cell lg:px-3 lg:pt-0 lg:pb-2 lg:align-top",
				openRow: "lg:table-row",
				open: "lg:table-cell lg:px-0 lg:pt-0 lg:pb-3",
			},
			stacked: {},
			// A table once its own box is 18rem wide, so on a phone too; stacked below that (large text).
			compact: {
				// Its focus rings need room where the box clips.
				base: "@container -m-1 overflow-x-auto p-1",
				root: "@2xs:table @2xs:border-collapse",
				head: "@2xs:not-sr-only @2xs:table-header-group",
				columnHeader:
					"@2xs:px-1 @2xs:pb-2 @2xs:align-bottom @2xs:text-caption @2xs:font-normal @2xs:wrap-anywhere @xs:text-small @2xs:text-content-secondary @2xs:first:ps-0 @2xs:last:pe-0 @sm:px-3",
				item: "@2xs:table-row-group",
				row: "@2xs:table-row",
				rowHeader:
					"@2xs:table-cell @2xs:pt-0 @2xs:align-middle @2xs:wrap-normal",
				cell: "@2xs:table-cell @2xs:px-1 @2xs:py-2 @2xs:align-middle @2xs:text-caption @2xs:font-normal @2xs:whitespace-nowrap @2xs:last:pe-0 @xs:text-small @sm:px-3 @sm:text-body",
				label: "@2xs:hidden",
				openRow: "@2xs:table-row",
				open: "@2xs:table-cell @2xs:pt-0 @2xs:pb-3",
			},
		},
	},
	compoundVariants: [
		// Room for the notes under the name, or for the name alone.
		{
			layout: "auto",
			detailsAcross: false,
			class: { rowHeader: "lg:min-w-48" },
		},
		{
			layout: "auto",
			detailsAcross: true,
			class: { rowHeader: "lg:min-w-24" },
		},
		{
			layout: "auto",
			wraps: true,
			class: { columnHeader: "lg:min-w-16 lg:whitespace-normal" },
		},
		// By its top: a field taller than the name, lined up by its words, would run past the row.
		{ layout: "auto", ownLine: true, class: { cell: "lg:align-top" } },
		// In line with the names when they start the row.
		{ layout: "auto", nameFirst: true, class: { detail: "lg:ps-0" } },
		{
			layout: "auto",
			align: "start",
			class: { columnHeader: "lg:text-start" },
		},
		{
			layout: "auto",
			align: "end",
			class: { columnHeader: "lg:text-end", cell: "lg:text-end" },
		},
		{
			layout: "compact",
			align: "start",
			class: { columnHeader: "@2xs:text-start" },
		},
		{
			layout: "compact",
			align: "end",
			class: { columnHeader: "@2xs:text-end", cell: "@2xs:text-end" },
		},
	],
	defaultVariants: { align: "start", layout: "auto", detailsAcross: false },
});

export interface DataTableColumn {
	/** Key used in each row's `cells`. */
	id: string;
	/** The column's heading, and its label over each value in the stacked form: "Now". */
	label: string;
	/** `end` for amounts, so they line up down the column. `start`, the default, for words. */
	align?: "start" | "end";
	/** Keeps the heading for screen readers alone: a column of buttons that say what they do. */
	hideLabel?: boolean;
	/** Lets a heading much longer than its values take more than one line in the table. */
	wraps?: boolean;
	/**
	 * Keeps its cell beside the row's name in the stacked form, without its label: a checkbox before
	 * the name, which says itself what it does. For a column before the `rowHeader` one.
	 */
	besideName?: boolean;
	/** Gives its cell a line of its own in the stacked form: a field, whose words need the width. */
	ownLine?: boolean;
}

export interface DataTableRow {
	/** A stable key for the row, on its rows' body as `data-row`. */
	id: string;
	/** What kind of row it is, as `data-kind`, for a page that styles or reads its rows by kind. */
	kind?: string;
	/**
	 * What each column shows for this row, by column id: words, a link, a button, a checkbox, an
	 * amount or a range. Never leave one out: say why there's no figure.
	 */
	cells: Record<string, ReactNode>;
	/** One statement in place of several columns' cells, from `from` to `to`: "Not entered yet". */
	across?: { from: string; to: string; content: ReactNode };
	/** The row's own details, under its name: notes, one a line. Leave it out when there are none. */
	details?: ReactNode;
	/** What a button in the row has opened, under it across the table's width. Nothing when closed. */
	open?: ReactNode;
}

export interface DataTableGroup {
	/** A stable key for the group. */
	id: string;
	/** The heading over the group's rows: "Investments". */
	label?: string;
	/**
	 * Other headings for some of the columns in this group alone, by column id, shown on the group's
	 * heading row: "Yours after the loan" where the others have a projection. Needs `label`.
	 */
	columnLabels?: Record<string, string>;
	/** The rows, in order. */
	rows: readonly DataTableRow[];
}

export interface DataTableProps {
	/** What the table shows, for screen readers; also the scrolling box's name. */
	caption: string;
	/** The columns, in reading order. */
	columns: readonly DataTableColumn[];
	/** The id of the column that names each row: its cells are the row headers. */
	rowHeader: string;
	/** The rows, in one group or several. */
	groups: readonly DataTableGroup[];
	/**
	 * In the table, runs each row's details from its name across to the last column, in place of under
	 * the name alone: for a table with little room for the names (#527).
	 */
	detailsAcross?: boolean;
	/**
	 * `auto`, the default, is a table from `lg` and stacked below it. `stacked` is stacked always.
	 * `compact` is a table on a phone too, stacked only in a box under 18rem: for a short name and up
	 * to three short values, with no group headings or details (Pay changes' two months, #578).
	 */
	layout?: "auto" | "stacked" | "compact";
	/** Adds to the outer container's styles. */
	className?: string;
}

/**
 * Similar things compared down columns, whatever their cells hold: text, links, buttons, a
 * checkbox, amounts and ranges, with group headings between rows, room for a row's own details under
 * its name, and for what a button in the row opens, across the table (#527). From `lg` it's a table. Below it the same elements stack: each row's name, then each
 * value under its column's label, then its details, so focus, open details and typed values
 * survive crossing `lg`.
 *
 * **Use it** for a list of similar things with two or more facts each, which people compare or look
 * up. **Don't use it** for amounts alone (use `AmountTable`), for one list of amounts (use
 * `AmountRow`s), or to place blocks on a page (use `PageRows`).
 *
 * **Default variant:** `layout="auto"`, columns aligned to the start.
 *
 * **Good:**
 * ```tsx
 * <DataTable caption="What you own" rowHeader="item"
 *   columns={[{ id: "item", label: "Item" }, { id: "now", label: "Now", align: "end" }]}
 *   groups={[{ id: "money", label: "Money and schemes", rows: [
 *     { id: "1", cells: { item: "Bank account", now: formatRinggit(1250050) } }] }]} />
 * ```
 *
 * **Bad:** an empty cell where there's no figure. A blank doesn't say whether it's none, not known
 * or still to come; say which, or use `across`.
 *
 * **States:** if the table is wider than its place (large text), its box scrolls sideways, and only
 * then takes keyboard focus, named by `caption`. Changing a `display` drops a table's meaning in
 * some browsers, so each part has its table role written on it, and each cell names its headers.
 */
export function DataTable({
	caption,
	columns,
	rowHeader,
	groups,
	detailsAcross = false,
	layout = "auto",
	className,
}: DataTableProps) {
	const box = useRef<HTMLDivElement>(null);
	const scrolls = useScrollsSideways(box);
	const id = useId();
	const s = dataTable({ layout });
	const columnId = (column: string) => `${id}-${column}`;
	return (
		<div
			ref={box}
			className={s.base({ class: className })}
			{...(scrolls && { role: "group", "aria-label": caption, tabIndex: 0 })}
		>
			<table {...ROLE.table} className={s.root()}>
				<caption className="sr-only">{caption}</caption>
				<thead {...ROLE.rowgroup} className={s.head()}>
					<tr {...ROLE.row}>
						{columns.map((column) => (
							<th
								key={column.id}
								{...ROLE.columnheader}
								id={columnId(column.id)}
								scope="col"
								className={s.columnHeader({
									align: column.align,
									wraps: column.wraps,
								})}
							>
								{column.hideLabel ? (
									<span className="sr-only">{column.label}</span>
								) : (
									column.label
								)}
							</th>
						))}
					</tr>
				</thead>
				{groups.map((group) => (
					<Group
						key={group.id}
						id={`${id}-${group.id}`}
						group={group}
						columns={columns}
						columnId={columnId}
						rowHeader={rowHeader}
						detailsAcross={detailsAcross}
						layout={layout}
					/>
				))}
			</table>
		</div>
	);
}

/**
 * The parts' own roles, written out: Safari and older Chromium drop a table's meaning once its
 * parts are laid out as blocks, as the stacked form does (#525).
 */
const ROLE = {
	table: { role: "table" },
	rowgroup: { role: "rowgroup" },
	row: { role: "row" },
	columnheader: { role: "columnheader" },
	rowheader: { role: "rowheader" },
	cell: { role: "cell" },
} as const;

/** One group: its heading's row, then a body for each row and its details, which belong together. */
function Group({
	id,
	group,
	columns,
	columnId,
	rowHeader,
	detailsAcross,
	layout,
}: {
	id: string;
	group: DataTableGroup;
	columns: readonly DataTableColumn[];
	columnId: (column: string) => string;
	rowHeader: string;
	detailsAcross: boolean;
	layout: NonNullable<DataTableProps["layout"]>;
}) {
	const s = dataTable({ layout });
	const nameAfter = columns.some((column) => column.besideName);
	const nameAt = columns.findIndex((column) => column.id === rowHeader);
	const own = group.columnLabels ?? {};
	// The heading runs up to the first column that this group names itself.
	const firstOwn = columns.findIndex((column) => column.id in own);
	const span = firstOwn === -1 ? columns.length : firstOwn;
	const labelOf = (column: DataTableColumn) => own[column.id] ?? column.label;
	const headerOf = (column: DataTableColumn) =>
		column.id in own ? `${id}-of-${column.id}` : columnId(column.id);
	return (
		<>
			{group.label === undefined ? null : (
				<tbody {...ROLE.rowgroup} className={s.group()}>
					<tr {...ROLE.row} className={s.groupRow()}>
						<th
							{...ROLE.columnheader}
							id={id}
							scope="col"
							colSpan={span}
							data-group={group.id}
							className={s.groupHeader()}
						>
							{group.label}
						</th>
						{columns.slice(span).map((column) =>
							column.id in own ? (
								<th
									key={column.id}
									{...ROLE.columnheader}
									id={headerOf(column)}
									scope="col"
									className={s.columnHeader({
										align: column.align,
										class: s.groupColumn(),
									})}
								>
									{own[column.id]}
								</th>
							) : (
								<td key={column.id} {...ROLE.cell} className={s.groupFill()} />
							),
						)}
					</tr>
				</tbody>
			)}
			{group.rows.map((row, i) => {
				const rowId = `${id}-${row.id}`;
				const named = group.label === undefined ? rowId : `${id} ${rowId}`;
				const from = columns.findIndex((each) => each.id === row.across?.from);
				const to = columns.findIndex((each) => each.id === row.across?.to);
				// From `lg` the details sit under the name, beside the cells that run down both rows: all
				// the others, or with `detailsAcross` only those before the name.
				const rowSpanAt = (at: number) =>
					row.details && !(detailsAcross && at > nameAt) ? 2 : undefined;
				return (
					<tbody
						key={row.id}
						{...ROLE.rowgroup}
						className={s.item()}
						data-row={row.id}
						data-kind={row.kind}
						data-first={i === 0 ? "" : undefined}
					>
						<tr {...ROLE.row} className={s.row()}>
							{columns.map((column, at) => {
								if (column.id === rowHeader)
									return (
										<th
											key={column.id}
											{...ROLE.rowheader}
											id={rowId}
											scope="row"
											className={s.rowHeader({ nameAfter, detailsAcross })}
										>
											{row.cells[column.id]}
										</th>
									);
								if (row.across && at >= from && at <= to)
									return at > from ? null : (
										<td
											key={column.id}
											{...ROLE.cell}
											headers={named}
											colSpan={to - from + 1}
											rowSpan={rowSpanAt(at)}
											className={s.cell({ align: "end" })}
										>
											<div className={s.value()}>{row.across.content}</div>
										</td>
									);
								return (
									<td
										key={column.id}
										{...ROLE.cell}
										headers={`${headerOf(column)} ${named}`}
										rowSpan={rowSpanAt(at)}
										className={s.cell({
											align: column.align,
											hideLabel: column.hideLabel,
											besideName: column.besideName,
											ownLine: column.ownLine,
										})}
									>
										{column.hideLabel || column.besideName ? null : (
											<span aria-hidden="true" className={s.label()}>
												{labelOf(column)}
											</span>
										)}{" "}
										<div className={s.value({ align: column.align })}>
											{row.cells[column.id]}
										</div>
									</td>
								);
							})}
						</tr>
						{row.details ? (
							<tr {...ROLE.row} className={s.detailRow()}>
								<td
									{...ROLE.cell}
									headers={named}
									colSpan={detailsAcross ? columns.length - nameAt : undefined}
									className={s.detail({
										nameFirst: columns[0]?.id === rowHeader,
									})}
								>
									{row.details}
								</td>
							</tr>
						) : null}
						{row.open ? (
							<tr {...ROLE.row} className={s.openRow()}>
								<td
									{...ROLE.cell}
									headers={named}
									colSpan={columns.length}
									className={s.open()}
								>
									{row.open}
								</td>
							</tr>
						) : null}
					</tbody>
				);
			})}
		</>
	);
}

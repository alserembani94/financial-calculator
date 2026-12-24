import { useRef } from "react";
import { Money } from "../lib/MoneyText";
import type { Sen } from "../lib/money";
import { tv } from "../lib/tv";
import { useScrollsSideways } from "../lib/useScrollsSideways";

const table = tv({
	slots: {
		container: "@container",
		wrapper:
			"hidden overflow-x-auto rounded-card border border-line-neutral outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring @sm:block",
		root: "w-full min-w-xs border-collapse text-body",
		head: "bg-surface-neutral text-small text-content-secondary",
		columnHeader: "px-4 py-3 text-end font-semibold first:text-start",
		rowHeader: "px-4 py-3 text-start font-normal",
		cell: "whitespace-nowrap px-4 py-3 text-end font-numeric text-amount-row",
		row: "",
		// Nothing is clipped: the first and last groups round their own corners.
		stack:
			"divide-y divide-line-neutral rounded-card border border-line-neutral @sm:hidden",
		group:
			"px-(--padding-inset) py-3 first:rounded-t-card last:rounded-b-card @2xs:px-4",
		groupLabel: "text-body text-content-primary",
		pairs: "mt-1 flex flex-col gap-y-0.5",
		// When the label and amount don't fit on one line, the amount drops under the label.
		pair: "flex flex-wrap items-baseline gap-x-4",
		pairLabel: "flex-auto text-small text-content-secondary",
		pairAmount:
			"ms-auto text-end font-numeric text-amount-row text-content-primary",
	},
	variants: {
		// The totals row: on a quiet fill, its label bold.
		isTotal: {
			true: {
				row: "bg-surface-neutral font-semibold",
				rowHeader: "font-semibold",
				group: "bg-surface-neutral",
				groupLabel: "font-semibold",
			},
		},
	},
});

export interface AmountTableColumn {
	/** Key used in each row's `amounts`. */
	id: string;
	/** Column heading: "You pay". */
	label: string;
}

export interface AmountTableRow {
	/** A stable key for the row. */
	id: string;
	/** Row heading: "EPF". */
	label: string;
	/** One amount in whole sen per column id. */
	amounts: Record<string, Sen>;
	/**
	 * Words shown once across every amount column, in place of amounts that would all read the same:
	 * "More than RM 1,000,000,000,000" where the Simulator's figures stop (PM438-1, QA438-2).
	 */
	across?: string;
}

export interface AmountTableProps {
	/** What the table shows, for screen readers: "What you and your employer pay each month". */
	caption: string;
	/** The heading of the row-label column: "Scheme". */
	rowHeader: string;
	/** The amount columns, in order. */
	columns: AmountTableColumn[];
	/** The rows, in order. */
	rows: AmountTableRow[];
	/** An optional totals row, shown last on a quiet fill. */
	total?: AmountTableRow;
	/** Marks each amount with `data-figure="<row>-<column>"` and its whole sen,
	 * for screens whose figures scripts may read (Salary). Off for examples. */
	figures?: boolean;
	/**
	 * In the stacked form, lets an amount that doesn't fit on its own line break between its digit
	 * groups, never inside one: large amounts at 320px with 200% text (the Simulator, #317).
	 */
	breakable?: boolean;
	/** Amounts in whole ringgit: projections already rounded (the Simulator's, #317). */
	whole?: boolean;
	/** Adds to the outer container's styles. */
	className?: string;
}

/**
 * Amounts compared across columns, such as what you pay against what your
 * employer pays for each scheme. Amounts are right-aligned in Geist Mono, with
 * a quiet "RM", and never wrap. In a container narrower than 24rem (a 320–375px
 * phone), where the columns can't fit, each row becomes a small group instead:
 * its label, then "You pay RM 550.00" and "Your employer pays RM 650.00" on
 * lines of their own. Only one form is shown at a time, so screen readers
 * hear it once.
 *
 * **Use it** only when people compare across columns. **Don't use it** for a
 * single list of amounts (use `AmountRow`s) or for anything that isn't money.
 *
 * **Default variant:** there's one.
 *
 * **Good:**
 * ```tsx
 * <AmountTable caption="What you and your employer pay each month" rowHeader="Scheme"
 *   columns={[{ id: "you", label: "You pay" }, { id: "employer", label: "Your employer pays" }]}
 *   rows={[{ id: "epf", label: "EPF", amounts: { you: 55000, employer: 65000 } }]} />
 * ```
 *
 * **Bad:** a table with one amount column (that's a list).
 *
 * **States:** if the table is wider than its place (large text), its box scrolls sideways, and only
 * then takes keyboard focus, named by `caption` (#480). In the table, row and column headers are real table
 * headers, so screen readers name each amount by its row and column. In the
 * stacked form, each amount follows its column's label in a description list.
 */
export function AmountTable({
	caption,
	rowHeader,
	columns,
	rows,
	total,
	figures = false,
	breakable = false,
	whole = false,
	className,
}: AmountTableProps) {
	const s = table();
	const box = useRef<HTMLDivElement>(null);
	const scrolls = useScrollsSideways(box);
	const body = total ? [...rows, total] : rows;
	return (
		<div className={s.container({ class: className })}>
			<div
				ref={box}
				className={s.wrapper()}
				{...(scrolls && { role: "group", "aria-label": caption, tabIndex: 0 })}
			>
				<table className={s.root()}>
					<caption className="sr-only">{caption}</caption>
					<thead className={s.head()}>
						<tr>
							<th scope="col" className={s.columnHeader()}>
								{rowHeader}
							</th>
							{columns.map((column) => (
								<th key={column.id} scope="col" className={s.columnHeader()}>
									{column.label}
								</th>
							))}
						</tr>
					</thead>
					<tbody className="divide-y divide-line-neutral">
						{body.map((row) => (
							<tr key={row.id} className={s.row({ isTotal: row === total })}>
								<th
									scope="row"
									className={s.rowHeader({ isTotal: row === total })}
								>
									{row.label}
								</th>
								{row.across !== undefined ? (
									<td
										colSpan={columns.length}
										data-figure={figures ? `${row.id}-across` : undefined}
										className={s.cell()}
									>
										{row.across}
									</td>
								) : (
									columns.map((column) => (
										<td
											key={column.id}
											data-figure={
												figures ? `${row.id}-${column.id}` : undefined
											}
											data-sen={
												figures ? (row.amounts[column.id] ?? 0) : undefined
											}
											className={s.cell()}
										>
											<Money sen={row.amounts[column.id] ?? 0} whole={whole} />
										</td>
									))
								)}
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<ul aria-label={caption} className={s.stack()}>
				{body.map((row) => (
					<li key={row.id} className={s.group({ isTotal: row === total })}>
						<p className={s.groupLabel({ isTotal: row === total })}>
							{row.label}
						</p>
						{row.across !== undefined ? (
							<p
								data-figure={figures ? `${row.id}-across` : undefined}
								className={s.pairs({ class: "text-body text-content-primary" })}
							>
								{row.across}
							</p>
						) : (
							<dl className={s.pairs()}>
								{columns.map((column) => (
									<div key={column.id} className={s.pair()}>
										<dt className={s.pairLabel()}>{column.label}</dt>
										<dd
											data-figure={
												figures ? `${row.id}-${column.id}` : undefined
											}
											data-sen={
												figures ? (row.amounts[column.id] ?? 0) : undefined
											}
											className={s.pairAmount({
												class: breakable ? undefined : "whitespace-nowrap",
											})}
										>
											<Money
												sen={row.amounts[column.id] ?? 0}
												breakable={breakable}
												whole={whole}
											/>
										</dd>
									</div>
								))}
							</dl>
						)}
					</li>
				))}
			</ul>
		</div>
	);
}

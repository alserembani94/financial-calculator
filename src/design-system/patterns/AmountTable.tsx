import { formatRinggit, type Sen } from "../lib/money";
import { tv } from "../lib/tv";

const table = tv({
	slots: {
		wrapper: "overflow-x-auto rounded-card border border-line-neutral",
		root: "w-full min-w-xs border-collapse text-body",
		head: "bg-surface-neutral text-small text-content-secondary",
		columnHeader: "px-4 py-3 text-end font-semibold first:text-start",
		rowHeader: "px-4 py-3 text-start font-normal",
		cell: "whitespace-nowrap px-4 py-3 text-end font-numeric text-amount-row",
		total: "bg-surface-neutral font-semibold",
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
	/** Adds to the outer wrapper's styles. */
	className?: string;
}

/**
 * Amounts compared across columns, such as what you pay against what your
 * employer pays for each scheme. Amounts are right-aligned in Geist Mono and
 * never wrap; the table scrolls sideways on narrow screens rather than
 * squeezing.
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
 * **States:** none. Row and column headers are real table headers, so screen
 * readers name each amount by its row and column.
 */
export function AmountTable({
	caption,
	rowHeader,
	columns,
	rows,
	total,
	className,
}: AmountTableProps) {
	const s = table();
	const body = total ? [...rows, total] : rows;
	return (
		<div className={s.wrapper({ class: className })}>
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
						<tr key={row.id} className={row === total ? s.total() : undefined}>
							<th
								scope="row"
								className={s.rowHeader({
									class: row === total ? "font-semibold" : undefined,
								})}
							>
								{row.label}
							</th>
							{columns.map((column) => (
								<td key={column.id} className={s.cell()}>
									{formatRinggit(row.amounts[column.id] ?? 0)}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

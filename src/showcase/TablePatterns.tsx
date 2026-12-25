// Showcase only: the table for similar things (#525), in each of its forms, with every kind of cell.

import {
	Button,
	Card,
	Checkbox,
	DataTable,
	type DataTableProps,
	formatRinggit,
	Link,
} from "#/design-system";

const whole = (sen: number) => formatRinggit(sen, { whole: true });

const edit = (name: string) => (
	<Button
		variant="tertiary"
		aria-label={`Edit ${name}`}
		className="min-w-11 justify-end px-0"
	>
		Edit
	</Button>
);

const TABLE: Omit<DataTableProps, "caption"> = {
	rowHeader: "item",
	columns: [
		{ id: "counted", label: "Counted" },
		{ id: "item", label: "Item" },
		{ id: "now", label: "Now", align: "end" },
		{ id: "at", label: "At 60, in today's money", align: "end" },
		{ id: "edit", label: "Edit", hideLabel: true },
	],
	groups: [
		{
			id: "money",
			label: "Money and schemes",
			rows: [
				{
					id: "bank",
					cells: {
						counted: <Checkbox defaultSelected>Everyday account</Checkbox>,
						item: "Everyday account",
						now: formatRinggit(920_000),
						at: `${whole(700_000)} to ${whole(800_000)}`,
						edit: edit("Everyday account"),
					},
					details: (
						<p className="text-small text-content-secondary">
							Bank account. A row's own notes sit under its name.
						</p>
					),
				},
				{
					id: "epf",
					cells: {
						counted: <Checkbox isDisabled>EPF</Checkbox>,
						item: "EPF",
						edit: edit("EPF"),
					},
					across: { from: "now", to: "at", content: "Not entered yet" },
				},
			],
		},
		{
			id: "things",
			label: "Things",
			columnLabels: { at: "Yours after the loan" },
			rows: [
				{
					id: "home",
					cells: {
						counted: "Not counted",
						item: <Link href="/commitments">Apartment</Link>,
						now: formatRinggit(43_000_000),
						at: formatRinggit(9_200_000),
						edit: edit("Apartment"),
					},
				},
			],
		},
	],
};

/** A row with its box beside its name, notes across the table, and what its button opened (#527). */
const OPEN: Omit<DataTableProps, "caption"> = {
	rowHeader: "item",
	detailsAcross: true,
	columns: [
		{
			id: "counted",
			label: "Counted in the total",
			wraps: true,
			besideName: true,
		},
		{ id: "item", label: "Item" },
		{ id: "now", label: "Now", align: "end" },
		{ id: "try", label: "Try other numbers", hideLabel: true },
	],
	groups: [
		{
			id: "all",
			rows: [
				{
					id: "bank",
					cells: {
						counted: (
							<Checkbox
								defaultSelected
								aria-label="Include Everyday account"
								className="min-w-11 gap-0"
							>
								{null}
							</Checkbox>
						),
						item: "Everyday account",
						now: formatRinggit(920_000),
						try: (
							<Button variant="tertiary" aria-expanded>
								Try other numbers here
							</Button>
						),
					},
					details: (
						<p className="text-small text-content-secondary">
							Notes run from the name across to the last column.
						</p>
					),
					open: (
						<p className="rounded-card bg-surface-neutral p-4 text-small">
							What the button opens, across the table's width.
						</p>
					),
				},
			],
		},
	],
};

/** Two short values and what's between them, in line on a phone too (#578). */
const COMPACT: Omit<DataTableProps, "caption"> = {
	rowHeader: "figure",
	columns: [
		{ id: "figure", label: "Figure", hideLabel: true },
		{ id: "first", label: "June", align: "end" },
		{ id: "second", label: "July", align: "end" },
		{ id: "change", label: "Change", align: "end" },
	],
	groups: [
		{
			id: "all",
			rows: [
				{
					id: "pay",
					cells: {
						figure: "Pay",
						first: "5,000.00",
						second: "6,000.00",
						change: "+1,000.00",
					},
				},
				{
					id: "epf",
					cells: {
						figure: "EPF",
						first: "550.00",
						second: "660.00",
						change: "+110.00",
					},
				},
			],
		},
	],
};

/** The table in each form: as the page's width gives it, stacked at every width, and

 * compact. */
export function TablePatterns() {
	return (
		<div className="flex min-w-0 flex-col gap-6">
			<div>
				<h3 className="text-title-sm">DataTable</h3>
				<p className="mt-1 max-w-2xl text-small text-content-secondary">
					From lg (1160): a table, amounts in line at the right, a group's own
					heading for a column on its heading row. Below lg, the same elements
					stacked. A table wider than its place scrolls sideways in its own box,
					which takes focus only then.
				</p>
			</div>
			<Card>
				<DataTable caption="Sample table" {...TABLE} />
			</Card>
			<Card>
				<DataTable caption="Sample table with an open row" {...OPEN} />
			</Card>
			<Card className="max-w-md">
				<DataTable
					caption="Sample table, stacked"
					layout="stacked"
					{...TABLE}
				/>
			</Card>
			<Card className="max-w-md">
				<DataTable
					caption="Sample table, compact"
					layout="compact"
					{...COMPACT}
				/>
			</Card>
		</div>
	);
}

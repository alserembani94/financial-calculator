// Showcase only: the table for similar things (#525), in both its forms, with every kind of cell.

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

/** The table in both forms: as the page's width gives it, and stacked at every width. */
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
			<Card className="max-w-md">
				<DataTable
					caption="Sample table, stacked"
					layout="stacked"
					{...TABLE}
				/>
			</Card>
		</div>
	);
}

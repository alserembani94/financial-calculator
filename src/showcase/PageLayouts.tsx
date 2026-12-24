// Showcase only: the page layouts (#417), with sample fields and figures.

import {
	Card,
	MoneyField,
	PageRow,
	PageRows,
	type PageSplit,
	ResultFigure,
	TextField,
	TwoColumnPage,
} from "#/design-system";

/**
 * The two-column page with Salary-like content. From lg the take-home sits on the right and stays
 * in view while the fields and the cards under them scroll; below lg it's one column.
 */
export function PageLayouts() {
	return (
		<div className="flex min-w-0 flex-col gap-4">
			<PageRowsSample />
			<div>
				<h3 className="text-title-sm">TwoColumnPage</h3>
				<p className="mt-1 max-w-2xl text-small text-content-secondary">
					From lg (1160): inputs on the left; the result and its side
					explanation on the right, sticking 2rem from the top while it fits the
					window with 2rem to spare (taller, it scrolls with the page); the rest
					under the inputs. Below lg: one column, inputs, result, rest. Reading
					and keyboard order are that order at every width. One sticky column
					per page.
				</p>
			</div>
			<div data-testid="two-column-sample">
				<TwoColumnPage
					inputs={
						<Card>
							<h4 className="text-title-sm">Your details</h4>
							<MoneyField label="Monthly salary" defaultValue={500000} />
							<TextField label="Age" defaultValue="30" />
						</Card>
					}
					result={
						<>
							<ResultFigure
								label="Take-home a month"
								figure="take-home"
								amount={426820}
								context="85.4% of RM 5,000.00"
							/>
							<Card>
								<h4 className="text-title-sm">Side explanation</h4>
								<p className="text-body">
									A short explanation that belongs beside the result, such as
									how a deduction is worked out.
								</p>
							</Card>
						</>
					}
					more={[
						"Where your salary goes",
						"What your employer pays",
						"Sources",
					].map((title) => (
						<Card key={title} className="min-h-64">
							<h4 className="text-title-sm">{title}</h4>
						</Card>
					))}
				/>
			</div>
			<div>
				<h3 className="text-title-sm">TwoColumnPage sticky="inputs"</h3>
				<p className="mt-1 max-w-2xl text-small text-content-secondary">
					For a page whose inputs are what the person keeps changing while they
					read a long result (the Simulator): from lg the inputs column sticks
					instead, always, and the result scrolls with the page. Still one
					sticky column. The page keeps the inputs within the window (the
					Simulator's settings scroll inside their card).
				</p>
			</div>
			<div data-testid="two-column-inputs-sample">
				<TwoColumnPage
					sticky="inputs"
					inputs={
						<Card>
							<h4 className="text-title-sm">Your settings</h4>
							<TextField label="Retirement age" defaultValue="60" />
						</Card>
					}
					result={["At 60", "Projection to 60", "What's in it"].map((title) => (
						<Card key={title} className="min-h-64">
							<h4 className="text-title-sm">{title}</h4>
						</Card>
					))}
				/>
			</div>
		</div>
	);
}

const SPLITS: readonly PageSplit[] = ["7/5", "4/8", "6/6"];

const sample = (title: string) => (
	<Card>
		<h4 className="text-title-sm">{title}</h4>
		<p className="text-body">Sample content.</p>
	</Card>
);

/** The page in rows (#522): each split, a side that stays in view, and a side left out. */
function PageRowsSample() {
	return (
		<>
			<div>
				<h3 className="text-title-sm">PageRows</h3>
				<p className="mt-1 max-w-2xl text-small text-content-secondary">
					From lg (1160): rows split 5/7, 7/5, 4/8 or 6/6, or full width. In the
					first row the left side stays in view while its row scrolls, only
					while it fits the window with 2rem to spare; one a page. A side left
					out gives the other the full row. A page can put a block after the one
					that stays in view (PageSide's after): it waits at the foot of the
					row, so it's never covered. Below lg: one column in the same
					order.
				</p>
			</div>
			<div data-testid="page-rows-sample">
				<PageRows>
					<PageRow
						split="5/7"
						sticky="start"
						start={sample("5 of 12, stays in view")}
						end={
							<Card className="min-h-240">
								<h4 className="text-title-sm">7 of 12</h4>
							</Card>
						}
					/>
					{SPLITS.map((split) => {
						const [start, end] = split.split("/");
						return (
							<PageRow
								key={split}
								split={split}
								start={sample(`${start} of 12`)}
								end={sample(`${end} of 12`)}
							/>
						);
					})}
					<PageRow
						split="6/6"
						heading="A row with a heading"
						start={null}
						end={sample("Alone in its row")}
					/>
				</PageRows>
			</div>
		</>
	);
}

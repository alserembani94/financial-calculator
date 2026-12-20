// Showcase only: the page layouts (#417), with sample fields and figures.

import {
	Card,
	MoneyField,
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
		</div>
	);
}

// Showcase only: the page layout (#522), with sample cards.

import { Card, PageRow, PageRows, type PageSplit } from "#/design-system";

const SPLITS: readonly PageSplit[] = ["7/5", "4/8", "6/6"];

const sample = (title: string) => (
	<Card>
		<h4 className="text-title-sm">{title}</h4>
		<p className="text-body">Sample content.</p>
	</Card>
);

/** The page in rows (#522): each split, a side that stays in view, and a side left out. */
export function PageLayouts() {
	return (
		<div className="flex min-w-0 flex-col gap-4">
			<div>
				<h3 className="text-title-sm">PageRows</h3>
				<p className="mt-1 max-w-2xl text-small text-content-secondary">
					From lg (1160): rows split 5/7, 7/5, 4/8 or 6/6, or full width. In the
					first row the left side stays in view while its row scrolls, only
					while it fits the window with 2rem to spare; one a page. A side left
					out gives the other the full row. A page can put a block after the one
					that stays in view (PageSide's after): it waits at the foot of the
					row, so it's never covered. Below lg: one column in the same order.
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
		</div>
	);
}

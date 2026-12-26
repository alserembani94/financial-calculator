// What the page says above the list when something changed elsewhere (#585): the salary on Salary,
// or the year.

import { useId } from "react";
import type { Sen, Year } from "#/breakdown";
import { Button, Card } from "#/design-system";
import { useWords } from "#/site/page-language";
import { PAY_CHANGES_WORDS } from "./words";

/** A long answer takes more lines on a narrow phone with large text, and its button grows. */
const WRAPS = "h-auto min-h-12 py-2";

/** Asked once: either answer keeps today's salary with the changes, so it doesn't come back. */
export function SalaryChanged({
	year,
	was,
	now,
	full,
	onYes,
	onNo,
}: {
	year: Year;
	was: Sen;
	now: Sen;
	/** Why the old salary can't be added, when the list holds no more. */
	full: string | null;
	onYes: () => void;
	onNo: () => void;
}) {
	const { CHANGED } = useWords(PAY_CHANGES_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{CHANGED.heading(year)}
				</h2>
				<p className="text-body wrap-break-word">{CHANGED.since(now, was)}</p>
				<p className="text-body wrap-break-word">
					{full ?? CHANGED.yesKeeps(was)}
				</p>
				<div className="flex flex-wrap gap-2">
					{full ? null : (
						<Button className={WRAPS} onPress={onYes}>
							{CHANGED.yes}
						</Button>
					)}
					<Button variant="secondary" className={WRAPS} onPress={onNo}>
						{CHANGED.no}
					</Button>
				</div>
			</Card>
		</section>
	);
}

/** From 1 January, while the page is still about the year before. */
export function OldYear({
	year,
	thisYear,
	next,
	kept,
}: {
	year: Year;
	thisYear: number;
	/** The year a reset starts, once its rules are in Petawang. */
	next: Year | null;
	/** The salary kept for the old year, and Salary's now, when they differ. */
	kept: { pay: Sen; now: Sen } | null;
}) {
	const { OLD_YEAR } = useWords(PAY_CHANGES_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{OLD_YEAR.heading(year)}
				</h2>
				<p className="text-body wrap-break-word">
					{next ? OLD_YEAR.ready(year, next) : OLD_YEAR.waiting(thisYear)}
				</p>
				{kept ? (
					<p className="text-body wrap-break-word">
						{OLD_YEAR.kept(kept.pay, kept.now)}
					</p>
				) : null}
			</Card>
		</section>
	);
}

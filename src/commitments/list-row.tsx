// A row of Commitments' lists, and its short facts: the two lists and the Zakat sheet's (#651) share
// them, so a zakat reads as any other payment.

import { Fragment } from "react";
import { useWords } from "#/site/page-language";
import { type Counted, monthsApart, type Often, type Sen } from "./index";
import { COMMITMENTS_WORDS } from "./words";

/** A list's row: the name and its facts, then the figure. */
export const ROW =
	"flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";
/** A row's figure: beside the name while it fits, under it at large text. */
export const FIGURE = "ms-auto min-w-0 py-2.5 tabular-nums wrap-anywhere";
/** A row's name and what's under it. */
export const ROW_TEXT = "flex min-w-0 flex-[1_1_12rem] flex-col items-start";

/** What's paid each time, and when it's next due, for one that isn't monthly; else nothing. */
export function useOftenFacts(month: string) {
	const { LISTS } = useWords(COMMITMENTS_WORDS);
	return (
		often: Often | undefined,
		amount: Sen,
		monthly: Sen,
		due: string | null,
	) => {
		const apart = monthsApart(often);
		if (apart === null || apart === 1) return [];
		// With its due month, what it counts a month is left to the row's own figure (#638).
		const share = due === null ? monthly : null;
		return [
			LISTS.facts.everyMonths(amount, apart, share),
			due === null
				? null
				: due === month
					? LISTS.facts.dueNow
					: LISTS.facts.nextDue(due),
		].filter((fact) => fact !== null);
	};
}

/** A line's short facts, in `month`. */
export function useLineFacts(month: string) {
	const oftenFacts = useOftenFacts(month);
	const { LISTS } = useWords(COMMITMENTS_WORDS);
	return ({ line, monthly, countdown, ended, due }: Counted) => {
		const counting = countdown !== null && !ended ? countdown : null;
		return [
			line.kind === "card"
				? LISTS.facts.card(line.amount, line.statement)
				: null,
			line.kind === "bnpl" && counting ? LISTS.facts.bnpl(counting.left) : null,
			...oftenFacts(line.often, line.amount, monthly, due),
			line.interest === "flat" && line.flatRate !== undefined
				? LISTS.facts.flatRate(line.flatRate)
				: null,
			line.kind !== "bnpl" && counting
				? LISTS.facts.ends(counting.lastMonth)
				: null,
		].filter((fact) => fact !== null);
	};
}

/** A line's facts, each kept whole as they wrap, with its "·" at its end, never starting a line. */
export function Parts({ parts }: { parts: readonly string[] }) {
	const { LISTS } = useWords(COMMITMENTS_WORDS);
	return parts.map((part, i) => (
		<Fragment key={part}>
			{i > 0 ? " " : null}
			<span
				className={`inline-block max-w-full ${part === LISTS.facts.dueNow ? "font-semibold text-content-primary" : ""}`}
			>
				{i < parts.length - 1 ? `${part}\u00a0·` : part}
			</span>
		</Fragment>
	));
}

/** A line's gentle note: entered 6 months ago or more, or a card's old statement (#223). */
export function LineReminder({ reminder }: Pick<Counted, "reminder">) {
	const { LISTS } = useWords(COMMITMENTS_WORDS);
	return reminder ? (
		<span
			className="text-small text-content-secondary"
			data-reminder={reminder.kind}
		>
			{reminder.kind === "statement"
				? LISTS.reminders.statement(reminder.statement)
				: LISTS.reminders.stillSame(reminder.enteredIn)}
		</span>
	) : null;
}

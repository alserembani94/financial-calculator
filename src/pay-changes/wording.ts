// Pay changes' words (spec #575). Drafts until the owner has read them. The calculation returns
// figures and facts; this file turns them into the lines people read.

import type { Sen, Year } from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";
import { formatMonthName, shortMonthName } from "#/site/language";
import type { LinkSentence } from "#/site/link-sentence";
import type { EntryType, MonthProblem, PayProblem } from "./change-form";
import type { Month } from "./changes";
import type { Reason, Row } from "./months";
import type { Change, Payslip } from "./year";

const monthName = (month: Month) => formatMonthName(month, "en");

/** "January to June", or "June" alone. */
const months = (from: Month, to: Month) =>
	from === to ? monthName(from) : `${monthName(from)} to ${monthName(to)}`;

const howLong = (from: Month, to: Month) => {
	const n = to - from + 1;
	return n === 1 ? "1 month" : `${n} months`;
};

/** An amount without its "RM", for a column that says its unit once: "-43.00". */
const bare = (sen: Sen) => formatRinggit(sen).replace(/RM\s*/u, "");

export const PAGE = {
	heading: "Pay changes",
	intro:
		"See what a raise, a lower salary or months without pay do to your take-home, month by month.",
	privacy:
		"What you enter stays on this device. Petawang doesn't send it anywhere.",
	noSalary: {
		title: "Start with your salary",
		line: "This page starts from your pay on Salary. Then you add what was different during the year.",
		button: "Add your salary",
	},
	estimate: (year: Year) =>
		`These are estimates, using ${year} rules. Nothing you add here changes Salary or any other page.`,
} as const;

export const LIST = {
	heading: (year: Year) => `Your pay in ${year}`,
	intro:
		"This starts from your pay on Salary. Add what changed during the year.",
	/** A salary's months, and how long it lasted. */
	when: (from: Month, to: Month) =>
		from === 1 && to === 12
			? "All year"
			: `${months(from, to)}, ${howLong(from, to)}`,
	kind: {
		earlier: "Earlier salary",
		today: "Your salary now",
		later: "New salary",
		none: "No pay",
	},
	editLabel: (kind: string, from: Month, to: Month) =>
		`Edit ${kind.charAt(0).toLowerCase()}${kind.slice(1)}, ${months(from, to)}`,
	/** Today's salary when the other salaries cover the whole year. */
	todayUnused: (pay: Sen, year: Year) =>
		`Your pay on Salary, ${formatRinggit(pay)}, isn't in this list: the salaries you added cover all of ${year}.`,
	otherPay: "Other pay from Salary, every month",
	toSalary: "Change your pay on Salary",
	add: "Add a change",
	full: (most: number) =>
		`You've added ${most} salaries, the most this list holds. Remove one to add another.`,
	reset: "Reset your changes",
	resetConfirm:
		"Remove every change you added on this page? Salary and the other pages stay as they are.",
	resetYes: "Reset",
	resetKeep: "Keep them",
	saved: "Saved on this device.",
	blocked:
		"This browser isn't saving details, so what you add here lasts only while this tab is open.",
} as const;

export const SHEET = {
	pickTitle: (year: Year) => `What changed, or will change, in ${year}?`,
	pick: {
		earlier: {
			name: "My salary was different earlier",
			help: "Before a raise, a lower salary, or months without pay.",
		},
		later: {
			name: "My salary will change",
			help: "A new salary that starts later this year. Salary keeps your pay now.",
		},
	} satisfies Record<EntryType, { name: string; help: string }>,
	title: {
		add: { earlier: "Add an earlier salary", later: "Add a new salary" },
		edit: { earlier: "Edit earlier salary", later: "Edit new salary" },
	},
	/** The back button's name for screen readers: it shows an arrow only. */
	back: "Back to the kinds of change",
	pay: { earlier: "Monthly salary then", later: "New monthly salary" },
	payHelp: {
		earlier: () =>
			"Before deductions, without other pay. Enter 0 for months without pay.",
		later: (now: Sen) =>
			`Before deductions, without other pay. Your salary now is ${formatRinggit(now)}.`,
	},
	month: {
		earlier: "Last month at that salary",
		later: "First month at that salary",
	},
	choose: "Choose a month",
	monthName,
	/** A month in the list with how long the salary lasts up to it. */
	monthOption: (from: Month, to: Month) =>
		`${monthName(to)}, ${howLong(from, to)}`,
	nextYear: (year: Year) => `January ${year + 1} or later`,
	/** Under the month once it's picked: the salary's months, then what follows. */
	monthHelp: {
		earlier: (from: Month, to: Month, paidAfter: boolean) =>
			`${months(from, to)}, ${howLong(from, to)}. ${paidAfter ? "Your next salary starts" : "Your months without pay start"} in ${monthName(to + 1)}.`,
		later: (from: Month, to: Month) =>
			`${months(from, to)}, ${howLong(from, to)}.`,
	},
	payErrors: {
		empty: "Enter the salary",
		belowMinimum: "Enter an amount from RM1,700, the minimum wage",
		tooLarge: "Enter an amount up to RM100,000",
	} satisfies Record<PayProblem, string>,
	/** An earlier salary's, where RM0 is allowed too. */
	belowMinimumOrNone:
		"Enter an amount from RM1,700, the minimum wage, or 0 for no pay",
	monthError: (type: EntryType, problem: MonthProblem, year: Year) => {
		switch (problem.why) {
			case "empty":
				return "Choose a month";
			case "taken":
				return type === "earlier"
					? "Another earlier salary already ends in that month. Choose a different month."
					: "Another new salary already starts in that month. Choose a different month.";
			case "december":
				return "Choose November or earlier. A salary you had until December is the whole year's, so it goes on Salary.";
			case "january":
				return "Choose February or later. A salary from January is the whole year's, so it goes on Salary.";
			case "overlaps":
				return type === "earlier"
					? `Your new salary starts in ${monthName(problem.month)}. Choose a month before it.`
					: `Your earlier salary runs until ${monthName(problem.month)}. Choose a month after it.`;
			case "nextYear":
				return `This page covers ${year} only.`;
		}
	},
	/** Beside the next-January error: where that salary goes instead. */
	nextYearSalary: [
		"To see a full year at your new salary, enter it on ",
		"Salary",
		".",
	] as LinkSentence,
	saveAdd: "Add",
	saveEdit: "Save changes",
	cancel: "Cancel",
	remove: "Remove this salary",
	removeConfirm: (from: Month, to: Month, pay: Sen) =>
		`Remove ${formatRinggit(pay)}, ${months(from, to)}?`,
	removeYes: "Remove",
	removeKeep: "Keep",
} as const;

export const RESULT = {
	in: (month: Month) => `Your take-home in ${monthName(month)}`,
	everyMonth: "Your take-home each month",
	usualMonth: "Your take-home in a usual month",
	nothingYet:
		"The same pay every month. Add a change to see what it does to your take-home.",
	than: (difference: Sen, month: Month) =>
		difference === 0
			? `The same as in ${monthName(month)}`
			: `${formatRinggit(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than in ${monthName(month)}`,
} as const;

/** A sentence for the counted pay of the two months: "RM 5,000.00 in June and RM 6,000.00 in July". */
const inBoth = ([a, b]: readonly [Sen, Sen], first: Month, second: Month) =>
	`${formatRinggit(a)} in ${monthName(first)} and ${formatRinggit(b)} in ${monthName(second)}`;

const payParts = (m: Payslip) => {
	const other = m.pay - m.salary - m.bonus;
	const parts = [
		m.salary > 0 ? `${formatRinggit(m.salary)} salary` : "",
		other > 0 ? `${formatRinggit(other)} other pay` : "",
		m.bonus > 0 ? `${formatRinggit(m.bonus)} bonus` : "",
	].filter(Boolean);
	return `${monthName(m.month)}: ${parts.join(" + ") || "no pay"}.`;
};

const moreOrLess = (what: string, difference: Sen, are: "is" | "are") =>
	difference === 0
		? `${what} ${are} the same`
		: `${what} ${are} ${formatRinggit(Math.abs(difference))} ${difference > 0 ? "more" : "less"}`;

export const COMPARE = {
	heading: (first: Month, second: Month) =>
		`${monthName(first)} and ${monthName(second)}, side by side`,
	note: "In ringgit. Open a row to see why it changed.",
	/** The buttons that jump to a change's two months. */
	jump: "Go to a change",
	change: (changes: readonly Change[], month: Month) =>
		`${changes.map(changeName).join(", ")}, ${monthName(month)}`,
	first: "Compare",
	second: "With",
	column: { figure: "Figure", change: "Change" },
	monthName,
	/** Over a column, where a phone has no room for "September". */
	shortMonth: (month: Month) => shortMonthName(month, "en"),
	row: {
		pay: "Pay",
		epf: "EPF",
		socso: "SOCSO",
		eis: "EIS",
		pcb: "PCB",
		takeHome: "Take-home",
		intoEpf: "Into EPF",
	} satisfies Record<Row, string>,
	/** Under "Into EPF": whose money it is. */
	withEmployer: "with employer",
	bare,
	difference: (sen: Sen) =>
		sen === 0 ? "Same" : `${sen > 0 ? "+" : ""}${bare(sen)}`,
	reason: (row: Row, reason: Reason, first: Month, second: Month): string => {
		const name = COMPARE.row[row];
		switch (reason.why) {
			case "unpaid":
				return `There was no pay in ${monthName(reason.month)}, so nothing was taken or paid in.`;
			case "pay":
				return reason.months.map(payParts).join(" ");
			case "age":
				return `None from age ${reason.from}.`;
			case "underAge":
				return "None under 18.";
			case "epf":
				return `Your share is 11% of the pay EPF counts: ${inBoth(reason.counted, first, second)}.`;
			case "limit":
				return reason.same
					? `${name} stops rising above ${formatRinggit(reason.limit)}, so it's the same in both months.`
					: `${name} stops rising above ${formatRinggit(reason.limit)}, so only part of the difference in pay counts.`;
			case "counted":
				return `${name} follows the pay it counts: ${inBoth(reason.counted, first, second)}. It stops rising above ${formatRinggit(reason.limit)}.`;
			case "noTax":
				return "No PCB in either month. None is taken when a month's PCB would be under RM10.";
			case "pcb": {
				const how = `Taxed pay is ${inBoth(reason.taxed, first, second)}. PCB spreads the year's tax over the months. Each month's is worked out from your pay so far, as if every month left in the year paid the same.`;
				if (reason.year === "more")
					return `${how} More pay means more tax for the year, and part of it can be taxed at a higher rate.`;
				if (reason.year === "less")
					return `${how} Less pay means less tax for the year.`;
				return `${how} What you were paid earlier in the year counts too, so PCB doesn't always move with your pay.`;
			}
			case "takeHome":
				return `${moreOrLess("Your pay", reason.pay, "is")}, and ${moreOrLess("your deductions", reason.deductions, "are")}.`;
			case "intoEpf":
				return `From your pay: ${inBoth(reason.you, first, second)}. From your employer: ${inBoth(reason.employer, first, second)}. ${reason.rates ? "An employer's minimum is 13% while the pay EPF counts is RM5,000 or less, and 12% above that. " : ""}Some employers pay more than the minimum.`;
		}
	},
	/** When a full year on this pay has a different PCB from this year's (#579). */
	fullYear: (pcb: Sen, takeHome: Sen, lowerNow: boolean, year: Year) =>
		`In a full year on this pay, PCB would be ${formatRinggit(pcb)} a month and your take-home ${formatRinggit(takeHome)}, using ${year} rules. PCB is ${lowerNow ? "lower" : "higher"} for the rest of this year because the months before count too.`,
} as const;

/** What a change is called on its button. */
function changeName(change: Change): string {
	switch (change.type) {
		case "salary":
			if (change.after === 0) return "No pay";
			if (change.before === 0) return "Pay starts again";
			if (change.newEmployer) return "New employer";
			if (change.after === change.before) return "Same salary";
			return change.after > change.before ? "Raise" : "Lower salary";
		case "allowance":
			return "Allowance starts";
		case "allowance-stops":
			return "Allowance stops";
		case "one-month":
			return { bonus: "Bonus", overtime: "Overtime", commission: "Commission" }[
				change.kind
			];
	}
}

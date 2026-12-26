// Pay changes' words (spec #575). Drafts until the owner has read them. The calculation returns
// figures and facts; this file turns them into the lines people read.

import type { AllowanceKind, Sen, Year } from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";
import { taxFreeLimit } from "#/salary/facts";
import { otherPayName } from "#/salary/wording";
import { formatMonthName, shortMonthName } from "#/site/language";
import type { LinkSentence } from "#/site/link-sentence";
import { lowerFirst } from "#/site/lower-first";
import type { EntryType, MonthProblem, PayProblem } from "./change-form";
import type { Month } from "./changes";
import type { Moment, Reason, Row } from "./months";
import type {
	Kind,
	MonthsProblem,
	OnceKind,
	OnceMonthProblem,
	OnceProblem,
	UnpaidProblem,
} from "./other-form";
import type { Payslip, YearLimit } from "./year";

const monthName = (month: Month) => formatMonthName(month, "en");

/** "January to June", or "June" alone. */
const months = (from: Month, to: Month) =>
	from === to ? monthName(from) : `${monthName(from)} to ${monthName(to)}`;

const howLong = (from: Month, to: Month) => {
	const n = to - from + 1;
	return n === 1 ? "1 month" : `${n} months`;
};

const yearlyLimit = (kind: AllowanceKind, year: Year) =>
	formatRinggit((taxFreeLimit(kind, year) ?? 0) * 12);

/** An amount without its "RM", for a column that says its unit once: "-43.00". */
const bare = (sen: Sen) => formatRinggit(sen).replace(/RM\s*/u, "");

const ONCE = {
	bonus: "Bonus",
	overtime: "Overtime",
	commission: "Commission",
} satisfies Record<OnceKind, string>;

export const PAGE = {
	heading: "Pay changes",
	intro:
		"See what a raise, a new job, a bonus or months without pay do to your take-home, month by month.",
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
	/** In its place while a prefilled link's unsaved details show (#585). */
	introLink:
		"This starts from the pay in the link you opened, which isn't saved yet. What you add here is saved only if you save the link's details.",
	/** A salary's months, and how long it lasted. */
	when: (from: Month, to: Month) =>
		from === 1 && to === 12
			? "All year"
			: `${months(from, to)}, ${howLong(from, to)}`,
	kind: {
		earlier: "Earlier salary",
		today: "Your salary now",
		/** In a year with months without pay, whose salary may have ended (#593). */
		onSalary: "Your salary on Salary",
		/** In an old year, once Salary has another (#585). */
		before: "Your salary then",
		later: "New salary",
		unpaid: "No pay",
	},
	/** `what` is the change's name in the list: "Edit earlier salary, January to June". */
	editLabel: (what: string, from: Month, to: Month) =>
		`Edit ${lowerFirst(what)}, ${months(from, to)}`,
	/** After a salary's months, when it's with another employer than the one before it. */
	newEmployer: "New employer",
	once: ONCE,
	/** Under a salary below the minimum wage (#596). */
	belowMinimum: (least: Sen) =>
		`Below the minimum wage, ${formatRinggit(least)} a month`,
	/** Once, after the list, when any salary in it is below. */
	minimumWage:
		"The minimum wage is the rate for full-time work (Minimum Wages Order 2024). The deductions here are worked out on the pay you entered.",
	/** The one amount for another employer's other allowances, under its salary. */
	extra: (amount: Sen) =>
		`Other allowances there: ${formatRinggit(amount)} a month`,
	/** Under a line of Salary's own other pay: the months it's paid in, and where its amount is. */
	onSalary: (runs: readonly (readonly [Month, Month])[]) => {
		if (runs.length === 0) return "Not paid in any month here";
		const [[from, to]] = runs;
		return from === 1 && to === 12
			? "Every month, from Salary"
			: `${runs.map((run) => months(...run)).join(", ")}. Its amount is on Salary.`;
	},
	/** Under one month's pay: the month, and the usual amount it takes the place of. */
	inMonth: (month: Month, usual: Sen) =>
		usual > 0
			? `${monthName(month)}, instead of your usual ${formatRinggit(usual)}`
			: monthName(month),
	unpaidMonth: "There's no pay that month, so this isn't counted.",
	unpaidMonths: "Months without pay aren't counted.",
	/** When a year's untaxed travel or childcare allowance goes past what LHDN leaves untaxed. */
	limit: ({ kind, paid, limit, over }: YearLimit, year: Year) =>
		`LHDN doesn't tax the first ${formatRinggit(limit)} a year of a ${kind === "travel" ? "travel allowance for official duties" : "childcare allowance"}. Yours comes to ${formatRinggit(paid)} in ${year}, so ${formatRinggit(over)} of it is taxed, shared over the months you get it.`,
	/** Today's salary when the other salaries cover the whole year. */
	todayUnused: (pay: Sen, year: Year) =>
		`Your pay on Salary, ${formatRinggit(pay)}, isn't in this list: the salaries you added cover all of ${year}.`,
	otherPay: "Other pay",
	toSalary: "Change your pay on Salary",
	add: "Add a change",
	full: (most: number) =>
		`You've added ${most} changes, the most this list holds. Remove one to add another.`,
	reset: "Reset your changes",
	resetConfirm:
		"Remove every change you added on this page? Salary and the other pages stay as they are.",
	resetYes: "Reset",
	resetKeep: "Keep them",
	saved: "Saved on this device.",
	blocked:
		"This browser isn't saving details, so what you add here lasts only while this tab is open.",
} as const;

/** After Salary's salary changes: whether that belongs in the year (#585). */
export const CHANGED = {
	heading: (year: Year) => `Did your salary change in ${year}?`,
	since: (now: Sen, was: Sen) =>
		`Your pay on Salary is ${formatRinggit(now)} now. It was ${formatRinggit(was)} when you added the changes here.`,
	yesKeeps: (was: Sen) =>
		was === 0
			? "If it changed, the months before can stay here as months without pay."
			: `If it changed, ${formatRinggit(was)} can stay here as an earlier salary.`,
	yes: "Yes, it changed",
	no: "No, add nothing",
} as const;

/** From 1 January, while the changes are still the year before's (#585). */
export const OLD_YEAR = {
	heading: (year: Year) => `This page is still for ${year}`,
	ready: (year: Year, next: Year) =>
		`Your changes stay here until you choose to start ${next}. To start, use "${LIST.reset}" below. It removes what you added for ${year}.`,
	waiting: (thisYear: number) =>
		`Petawang doesn't have the rules for ${thisYear} yet. Once it does, you can start ${thisYear} here. What you add stays until you reset it.`,
	kept: (pay: Sen, now: Sen) =>
		`This page uses ${formatRinggit(pay)}, your salary when you added these changes. Your pay on Salary is ${formatRinggit(now)} now.`,
} as const;

export const SHEET = {
	pickTitle: (year: Year) => `What changed, or will change, in ${year}?`,
	pick: {
		earlier: {
			name: "My salary was different earlier",
			help: "Before a raise, a lower salary or a new job.",
		},
		later: {
			name: "My salary will change",
			help: "A raise or a new job later this year. Salary keeps your pay now.",
		},
		unpaid: {
			name: "Months without pay",
			help: "No job, or unpaid leave, in any months of the year.",
		},
		bonus: { name: "A bonus", help: "Paid once, such as a yearly bonus." },
		part: {
			name: "An allowance for part of the year",
			help: "One that starts later, or has stopped.",
		},
		start: {
			name: "An allowance on Salary started this year",
			help: "Its amount stays on Salary. You add its first month.",
		},
		overtime: {
			name: "Overtime in one month",
			help: "A month that was different from usual.",
		},
		commission: {
			name: "Commission in one month",
			help: "A month that was different from usual.",
		},
	} satisfies Record<Kind, { name: string; help: string }>,
	/** In place of the two salary choices once every salary is used. */
	salariesFull: (most: number) =>
		`You've added ${most} salaries, the most this page holds. Remove one to add another.`,
	allowanceTitle: "What kind of allowance?",
	backToAllowances: "Back to the kinds of allowance",
	title: {
		add: {
			earlier: "Add an earlier salary",
			later: "Add a new salary",
			unpaid: "Add months without pay",
			bonus: "Add a bonus",
			part: "Add an allowance",
			start: "Add an allowance's first month",
			overtime: "Add one month's overtime",
			commission: "Add one month's commission",
		},
		edit: {
			earlier: "Edit earlier salary",
			later: "Edit new salary",
			unpaid: "Edit months without pay",
			bonus: "Edit bonus",
			part: "Edit allowance",
			start: "Edit an allowance's first month",
			overtime: "Edit one month's overtime",
			commission: "Edit one month's commission",
		},
		oldSalary: "Add your earlier salary",
	} satisfies Record<"add" | "edit", Record<Kind, string>> & {
		oldSalary: string;
	},
	/** Above the form when a planned salary has come true (#585). */
	fromPlan: (from: Month) =>
		`This takes the place of the new salary you planned from ${monthName(from)}, since it's on Salary now.`,
	/** The back button's name for screen readers: it shows an arrow only. */
	back: "Back to the kinds of change",
	pay: { earlier: "Monthly salary then", later: "New monthly salary" },
	payHelp: {
		earlier: () => "Before deductions, without other pay.",
		later: (now: Sen | null) =>
			`Before deductions, without other pay.${now === null ? "" : ` Your pay on Salary is ${formatRinggit(now)}.`}`,
	},
	/** In place of the help once RM0 is typed (#593). */
	noPay: "RM0 counts as months without pay.",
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
		earlier: (from: Month, to: Month, next: "pay" | "noPay" | null) =>
			`${months(from, to)}, ${howLong(from, to)}.${next ? ` ${next === "pay" ? "Your next salary starts" : "Your months without pay start"} in ${monthName(to + 1)}.` : ""}`,
		later: (from: Month, to: Month) =>
			`${months(from, to)}, ${howLong(from, to)}.`,
	},
	payErrors: {
		empty: "Enter the salary",
		negative: "Enter RM0 or more",
		tooLarge: "Enter an amount up to RM100,000",
	} satisfies Record<PayProblem, string>,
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
			case "noPay":
				return SHEET.unpaidErrors.wholeYear;
		}
	},
	/** Beside the next-January error: where that salary goes instead. */
	nextYearSalary: [
		"To see a full year at your new salary, enter it on ",
		"Salary",
		".",
	] as LinkSentence,
	/** Whether the employer changed with the salary (#580). */
	employer: {
		label: { earlier: "What came next?", later: "Why does it change?" },
		same: {
			earlier: "My pay changed, same employer",
			later: "My pay changes, same employer",
		},
		moved: {
			earlier: "I moved to a new employer",
			later: "I'm moving to a new employer",
		},
	},
	keeps: {
		earlier: "Which of these did you get there too?",
		later: "Which of these will you get there too?",
	},
	keepsHelp: "These are your allowances on Salary.",
	extra: "Other allowances there, a month (optional)",
	extraHelp:
		"One amount for all of them. Petawang counts it for EPF, SOCSO, EIS and tax.",
	/** When Salary has overtime or commission. */
	usualThere:
		"Your usual overtime and commission from Salary count there too. You can add a month that was different.",
	partMonth:
		"When a job starts partway through a month, its first payslip can be smaller. This page counts whole months.",
	firstMonth: "First month",
	lastMonth: "Last month",
	monthsErrors: {
		empty: "Choose a month",
		backwards: "Choose the first month or a later one",
		wholeYear: "An allowance for all 12 months goes on Salary",
	} satisfies Record<MonthsProblem, string>,
	/** Above the first and last month without pay (#593). */
	unpaidHelp:
		"Any months after these have your salary again. If it's a different salary or a new employer by then, add that too.",
	unpaidErrors: {
		empty: "Choose a month",
		backwards: "Choose the first month or a later one",
		taken:
			"You've already added months without pay in this time. Choose other months, or edit the ones you added.",
		noPay:
			"Some of these months have no pay already, from a salary of RM0. Choose other months.",
		wholeYear: "Leave at least one month of the year with pay",
	} satisfies Record<UnpaidProblem, string>,
	which: "Which allowance?",
	startMonth: "First month you got it",
	startAmount: (amount: Sen): LinkSentence => [
		`${formatRinggit(amount)} a month. You can change the amount on `,
		"Salary",
		".",
	],
	/** In place of Salary's, whose limit is a month's: here it's the year's (#581). */
	taxedHelp: (kind: AllowanceKind, year: Year): string | undefined => {
		const limit = yearlyLimit(kind, year);
		if (kind === "travel")
			return `LHDN doesn't tax the first ${limit} a year of an allowance for official duties. With No, only what's above it in the year is taxed.`;
		if (kind === "childcare")
			return `LHDN doesn't tax the first ${limit} a year, for children up to 12. With No, only what's above it in the year is taxed.`;
	},
	nameHelp: "Such as Housing or Phone.",
	onceAmount: {
		bonus: "Bonus before deductions",
		overtime: "Overtime that month",
		commission: "Commission that month",
	} satisfies Record<OnceKind, string>,
	onceHelp: (kind: OnceKind, usual: Sen) =>
		kind === "bonus"
			? "SOCSO and EIS aren't taken from a bonus. If yours is paid more than once a year, add it as commission."
			: `The whole amount for that month, or 0 for none.${usual > 0 ? ` It replaces your usual ${formatRinggit(usual)}.` : ""}`,
	onceMonth: "Month it's paid",
	onceErrors: {
		empty: "Enter the amount",
		zero: "Enter an amount above RM0",
		tooLarge: "Enter an amount up to RM100,000",
		bonusTooLarge: "Enter an amount up to RM1,000,000",
	} satisfies Record<OnceProblem, string>,
	onceMonthErrors: {
		empty: "Choose a month",
		taken:
			"You've already added this for that month. Choose a different month, or edit that one.",
		unpaid: "There's no pay in that month. Choose a month with pay.",
	} satisfies Record<OnceMonthProblem, string>,
	removeOther: "Remove this change",
	/** `what` is the change's name in the list. */
	removeOtherConfirm: (what: string, from: Month, to: Month) =>
		`Remove ${lowerFirst(what)}, ${months(from, to)}?`,
	removeUnpaidConfirm: (from: Month, to: Month) =>
		`Remove the months without pay, ${months(from, to)}?`,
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

/** Months without pay say how far they go. Nothing else changes in the first of them (#593). */
const when = ([first]: readonly Moment[], month: Month) =>
	first?.type === "unpaid" ? months(first.month, first.to) : monthName(month);

export const COMPARE = {
	heading: (first: Month, second: Month) =>
		`${monthName(first)} and ${monthName(second)}, side by side`,
	note: "In ringgit. Open a row to see why it changed.",
	/** The buttons that jump to a change's two months. */
	jump: "Go to a change",
	change: (changes: readonly Moment[], month: Month) =>
		`${changes
			.map((change, i) =>
				i === 0 || ("item" in change && "name" in change.item)
					? changeName(change)
					: lowerFirst(changeName(change)),
			)
			.join(", ")}, ${when(changes, month)}`,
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
		const bonus =
			"bonus" in reason && reason.bonus
				? ` ${name} isn't taken from the bonus.`
				: "";
		switch (reason.why) {
			case "unpaid":
				return `No pay in ${monthName(reason.month)}, so nothing is taken or paid in.`;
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
					? `${name} stops rising above ${formatRinggit(reason.limit)}, so it's the same in both months.${bonus}`
					: `${name} stops rising above ${formatRinggit(reason.limit)}, so only part of the difference in pay counts.${bonus}`;
			case "counted":
				return `${name} follows the pay it counts: ${inBoth(reason.counted, first, second)}. It stops rising above ${formatRinggit(reason.limit)}.${bonus}`;
			case "noTax":
				return "No PCB in either month. None is taken when a month's PCB would be under RM10.";
			case "pcb": {
				const how = `Taxed pay is ${inBoth(reason.taxed, first, second)}. PCB spreads the year's tax over the months. Each month's is worked out from your pay so far, as if every month left in the year paid the same.`;
				if (reason.year === "more")
					return `${how} More pay means more tax for the year, and part of it can be taxed at a higher rate.`;
				if (reason.year === "less")
					return `${how} Less pay means less tax for the year.`;
				return `${how} What you were paid earlier in the year counts too, and so do months without pay, so PCB doesn't always move with your pay.`;
			}
			case "bonusPcb":
				return `Taxed pay is ${inBoth(reason.taxed, first, second)}. PCB on a bonus is worked out separately: the year's tax with the bonus, less the year's tax without it. It's added to that month's usual PCB, all in one month.`;
			case "takeHome":
				return `${moreOrLess("Your pay", reason.pay, "is")}, and ${moreOrLess("your deductions", reason.deductions, "are")}.`;
			case "intoEpf":
				return `From your pay: ${inBoth(reason.you, first, second)}. From your employer: ${inBoth(reason.employer, first, second)}. ${reason.rates ? "An employer's minimum is 13% while the pay EPF counts, without a bonus, is RM5,000 or less, and 12% above that. " : ""}Some employers pay more than the minimum.`;
		}
	},
	/** When a full year on this pay has a different PCB from this year's (#579). */
	fullYear: (pcb: Sen, takeHome: Sen, lowerNow: boolean, year: Year) =>
		`In a full year on this pay, PCB would be ${formatRinggit(pcb)} a month and your take-home ${formatRinggit(takeHome)}, using ${year} rules. PCB is ${lowerNow ? "lower" : "higher"} for the rest of this year because the months before count too.`,
} as const;

/** With and without the form that carries earlier pay to a new employer (#580). Described only. */
export const TP3 = {
	heading: "With and without Form TP3",
	intro:
		"Form TP3 tells a new employer what you were paid earlier in the year, and the EPF and PCB taken from it. The figures on this page count it.",
	row: "Figure",
	with: "With it",
	without: "Without it",
	pcb: (month: Month) => `PCB in ${monthName(month)}`,
	yearEnd: "After the year ends",
	/** Under the amount, when there is one. */
	settled: (sen: Sen) =>
		sen === 0 ? "Nothing to settle" : sen > 0 ? "refund" : "to pay",
	why: "Without the form, the new employer works out PCB as if you had no pay before. That can be too little for the whole year's pay, and the rest of the tax is settled when you file.",
	reliefs:
		'The tax here counts only the reliefs PCB counts, so the relief for SOCSO and EIS, and any others you claim, lower it. "Check the details" counts them.',
} as const;

/** How the changes add up over the year (#583). */
export const ADDS = {
	heading: (year: Year) => `How your changes add up in ${year}`,
	difference: (sen: Sen) =>
		sen === 0
			? "You take home the same this year as if nothing had changed."
			: `You take home ${formatRinggit(Math.abs(sen))} ${sen > 0 ? "more" : "less"} this year than if nothing had changed.`,
	unchanged: "If nothing had changed",
	/** `from` is the first month with pay. */
	unchangedBasis: (from: Month) =>
		from === 1
			? "January's pay for 12 months"
			: `Your first pay of the year, ${monthName(from)}'s, for 12 months`,
	/** The list's name for screen readers. */
	list: "What each change adds or takes away",
	total: (year: Year) => `Your take-home in ${year}`,
	/** Above where one change's money goes. */
	split: (pay: Sen) =>
		pay === 0
			? "The same pay for the year before deductions. What moves:"
			: `${formatRinggit(Math.abs(pay))} ${pay > 0 ? "more" : "less"} pay for the year before deductions. Where it shows:`,
	epf: (now: Sen, more: Sen) =>
		`${formatRinggit(now)} goes into your EPF this year, ${more === 0 ? "the same as" : `${formatRinggit(Math.abs(more))} ${more > 0 ? "more" : "less"} than`} if nothing had changed.`,
	epfNote:
		"That's your share and your employer's. It isn't your EPF balance, which also has earlier savings and dividends.",
} as const;

export const CHART = {
	heading: (year: Year) => `Your pay in ${year}, month by month`,
	part: {
		takeHome: "Take-home",
		epf: "EPF",
		socsoEis: "SOCSO and EIS",
		pcb: "PCB",
	},
	/** `exact` when every month is the same to the sen. */
	line: (sen: Sen, exact: boolean) =>
		`Take-home if nothing had changed: ${exact ? "" : "about "}${formatRinggit(sen)} a month`,
	/** One month's bar, for screen readers. */
	month: (m: Payslip) =>
		m.pay === 0
			? `${monthName(m.month)}: no pay`
			: `${monthName(m.month)}: take-home ${formatRinggit(m.takeHome)}, EPF ${formatRinggit(m.epf)}, SOCSO and EIS ${formatRinggit(m.socso + m.eis)}, PCB ${formatRinggit(m.pcb)}`,
} as const;

/** The details a person checks against their payslips, closed at first (#584). */
export const CHECK = {
	title: "Check the details",
	settled: {
		title: (back: Sen, year: Year) =>
			back < 0 ? `Tax left to pay for ${year}` : `Possible refund for ${year}`,
		pcb: "PCB for the year",
		/** When the year's PCB counts reliefs the payslips here don't. */
		pcbWith: {
			tp1: "With the reliefs on your Form TP1, as you answered on Tax relief. The breakdowns on this page don't count them.",
			withoutTp1:
				"With the disabled person's relief, which payroll counts once your employer knows. The breakdowns on this page don't count it.",
		},
		tax: "Tax for the year",
		withReliefs: (year: Year) =>
			`After the reliefs you've added for ${year} on Tax relief, and the ones that come from your pay and family`,
		noReliefs: (year: Year) =>
			`After the reliefs that come from your pay and family. You haven't added others for ${year} on Tax relief`,
		result: (back: Sen) => (back < 0 ? "Left to pay" : "Possible refund"),
		estimate:
			"This is an estimate. LHDN decides what counts when it assesses your return.",
		sameAllYear:
			"Tax relief's own refund uses your pay on Salary for all 12 months, so it can be different.",
		noZakat: "Your zakat isn't counted on this page. Tax relief counts it.",
		edit: ["Add or change your reliefs on ", "Tax relief", "."] as LinkSentence,
	},
	payslips: {
		title: "Each month's breakdown",
		months: "Months",
		when: months,
		/** When months with the same pay have PCB a few sen apart. */
		rounding:
			"Months with the same pay can have PCB a few sen apart, because each month's PCB is rounded up to 5 sen.",
		lindung:
			"LINDUNG 24 Jam only started in June 2026. Payslips from January to May didn't have it, so SOCSO was a little lower and take-home a little higher than here.",
	},
	toDate: {
		title: "Year to date",
		upTo: "Up to the end of",
	},
	differs: {
		title: "Why your payslip can differ",
		reasons: [
			"You started, left or took unpaid leave partway through a month. This page counts whole months.",
			"Your payslip has something this page doesn't, such as claims, back pay or benefits in kind.",
			"You or your employer pay more than the minimum into EPF.",
			"Your payslip's PCB can count reliefs from Form TP1, or zakat taken from your pay. The breakdowns here don't.",
		],
	},
} as const;

/** What a change is called on its button. */
function changeName(change: Moment): string {
	switch (change.type) {
		case "salary":
			if (change.newEmployer) return "New employer";
			if (change.after === change.before) return "Same salary";
			return change.after > change.before ? "Raise" : "Lower salary";
		case "unpaid":
			return "No pay";
		case "pay-starts":
			return "Pay starts";
		case "allowance":
			return `${otherPayName(change.item)} starts`;
		case "allowance-stops":
			return `${otherPayName(change.item)} stops`;
		case "one-month":
			return ONCE[change.kind];
	}
}

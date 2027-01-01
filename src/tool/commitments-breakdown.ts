// The Commitments calculator tool's core (ADR-0010): someone's loans, cards and other regular
// payments as monthly amounts, with their totals, and, given a salary or take-home, what's left
// of it, DSR and NDI beside the published benchmarks. The same calculation and words as the
// Commitments page. Pure, as salary-breakdown.ts: nothing browser-only, stored or logged.

import { z } from "zod";
import {
	breakdown,
	DEFAULT_OPTIONS,
	LATEST_YEAR,
	SALARY_MAX,
	type Sen,
	varies,
	withoutVarying,
} from "#/breakdown";
import {
	AMOUNT_MAX,
	AMOUNT_MIN,
	commitments,
	GROUP_OF,
	type Kind,
	LINES_MAX,
	type Line,
	type Measures,
	monthlyAmount,
	type Often,
	oftenFits,
	PAYMENTS_LEFT_MAX,
	PAYMENTS_LEFT_MIN,
} from "#/commitments";
import {
	type CommitmentsSource,
	FSR_2024_H1,
	PIDM_DSR,
} from "#/commitments/sources";
import { ringgitToSen, writeLines, writeLink } from "#/prefill/link";
import { ORIGIN } from "#/seo/origin";
import type { Lang } from "#/site/language";
import {
	amount,
	checkSalaryFields,
	detailsFrom,
	grossMeans,
	listOf,
	malaysianYear,
	money,
	PAGE_MAXIMUM,
	ringgit,
	salaryAssumptions,
	salaryFields,
	salaryWarnings,
	skbbkField,
	warning,
} from "./shared";
import { TOOL_WORDS } from "./words";

/** What an assistant calls each kind: whole names, since "house" alone could be a rented one. */
const KIND_OF = {
	"house-loan": "house",
	"car-loan": "car",
	"personal-loan": "personal",
	"study-loan": "ptptn",
	bnpl: "bnpl",
	"other-loan": "otherLoan",
	rent: "rent",
	insurance: "insurance",
	"other-payment": "otherPayment",
} as const satisfies Record<string, Kind>;
type SentKind = keyof typeof KIND_OF;
const KINDS = Object.keys(KIND_OF) as [SentKind, ...SentKind[]];

const OFTEN = {
	month: "monthly",
	"two-weeks": "fortnightly",
	"three-months": "quarterly",
	"six-months": "halfYearly",
	year: "yearly",
} as const satisfies Record<string, Often>;
type SentOften = keyof typeof OFTEN;
const EVERY_NAMES = Object.keys(OFTEN) as [SentOften, ...SentOften[]];

/** As in shared.ts, every message gives the field's limits, never the value sent (ADR-0010). */
const PAYMENTS = `a list of payments, each with a kind and an amount. payments and cardsOwed hold at least 1 and at most ${LINES_MAX} between them`;
const PAYMENT = "an object with a kind and an amount";
const KIND = `one of ${KINDS.join(", ")}. A credit card's balance goes in cardsOwed`;
const AMOUNT = `ringgit, from 0.01 to ${ringgit(AMOUNT_MAX)}, both each time and as a month, with at most two decimal places (850 or 850.50)`;
const EVERY =
	"month (the default) for any kind, two-weeks for bnpl only, and three-months, six-months or year for insurance and other-payment only. For any other, send what's paid a month";
const LEFT = `a whole number from ${PAYMENTS_LEFT_MIN} to ${PAYMENTS_LEFT_MAX}, for bnpl only`;
const CARDS = `a list of what's owed on each credit card. payments and cardsOwed hold at least 1 and at most ${LINES_MAX} between them`;
const OWED = `what's owed on the card's latest statement in ringgit, above 0 and up to ${ringgit(AMOUNT_MAX)}, with at most two decimal places (3200 or 3200.50)`;
const SALARY =
	"an object with gross, age and status, and spouse when status is married. Leave salary out when the person didn't give it";
const TAKE_HOME = `the take-home a month in ringgit, above 0 and up to ${ringgit(AMOUNT_MAX)}, with at most two decimal places. Send takeHome or salary, not both`;
/** Gemini put a take-home inside salary. Told only that the key is unknown, it dropped the figure. */
const misplacedTakeHome = (keys: string[]) =>
	`Unrecognized ${keys.length > 1 ? "keys" : "key"}: ${keys.map((key) => `"${key}"`).join(", ")}. takeHome goes beside salary, not inside it. When the person gave their take-home, send takeHome and leave salary out`;
const LANGUAGE = "en (English) or ms (Malay)";

/** Ringgit as a number or as text, in sen; null outside a line's limits. */
const lineSen = (value: number | string): Sen | null => {
	const sen = ringgitToSen(String(value));
	return sen !== null && sen > 0 && sen <= AMOUNT_MAX ? sen : null;
};
const ringgitField = (error: string) =>
	z
		.union([z.number(), z.string()], { error })
		.refine((value) => lineSen(value) !== null, { error });

const payment = z
	.object(
		{
			kind: z
				.enum(KINDS, { error: KIND })
				.describe(
					"What it is. Loans and credit, counted in DSR and NDI: house-loan, car-loan (motorbikes too), personal-loan, study-loan (PTPTN or another), bnpl (buy now, pay later) and other-loan (cooperative, family or any other). Other payments, not counted in them: rent, insurance (takaful too) and other-payment, such as childcare, family support, utilities, subscriptions or zakat the person pays directly.",
				),
			amount: ringgitField(AMOUNT).describe(
				"What the person pays each time, in ringgit: the instalment, never the loan's balance. For one shared with someone, such as a joint loan, ask what the person pays and say that's what was counted.",
			),
			every: z
				.enum(EVERY_NAMES, { error: EVERY })
				.optional()
				.describe(
					"How often it's paid. Defaults to month. two-weeks is for bnpl only, and three-months, six-months and year for insurance and other-payment only. The tool turns it into a monthly amount.",
				),
			paymentsLeft: z
				.number({ error: LEFT })
				.int({ error: LEFT })
				.min(PAYMENTS_LEFT_MIN, { error: LEFT })
				.max(PAYMENTS_LEFT_MAX, { error: LEFT })
				.optional()
				.describe(
					"For bnpl only: how many payments are left. It changes the figure only when every is two-weeks: a short plan is spread over the months it's still paid in. Ask for it then.",
				),
		},
		{
			error: (issue) => (issue.code === "invalid_type" ? PAYMENT : undefined),
		},
	)
	.strict()
	.superRefine(({ kind, amount: value, every, paymentsLeft }, ctx) => {
		const line = { kind: KIND_OF[kind], often: OFTEN[every ?? "month"] };
		if (!oftenFits(line.kind, line.often))
			ctx.addIssue({ code: "custom", path: ["every"], message: EVERY });
		if (paymentsLeft !== undefined && kind !== "bnpl")
			ctx.addIssue({ code: "custom", path: ["paymentsLeft"], message: LEFT });
		// The limits are for the month too, or the page wouldn't take the link: a payment every two
		// weeks comes to more than each one, and a few sen a year to nothing.
		const sen = lineSen(value);
		const monthly =
			sen === null
				? null
				: monthlyAmount({ ...line, amount: sen, paymentsLeft });
		if (monthly !== null && (monthly < AMOUNT_MIN || monthly > AMOUNT_MAX))
			ctx.addIssue({ code: "custom", path: ["amount"], message: AMOUNT });
	});

const salary = z
	.object(
		{
			...salaryFields,
			gross: salaryFields.gross.describe(
				grossMeans("leave salary out and send takeHome"),
			),
			skbbk: skbbkField,
		},
		{
			error: (issue) => {
				if (issue.code === "invalid_type") return SALARY;
				if (
					issue.code === "unrecognized_keys" &&
					issue.keys.includes("takeHome")
				)
					return misplacedTakeHome(issue.keys);
			},
		},
	)
	.strict()
	.superRefine(checkSalaryFields);

export const commitmentsBreakdownInput = z
	.object({
		payments: listOf(payment, LINES_MAX, PAYMENTS)
			.optional()
			.describe(
				`The loans and other regular payments the person makes, one for each. With cardsOwed, up to ${LINES_MAX}. Include one taken straight from the salary, such as PTPTN, but never EPF, SOCSO, EIS or PCB, which the take-home already leaves out. Leave out day-to-day spending such as food and petrol.`,
			),
		cardsOwed: listOf(ringgitField(OWED), LINES_MAX, CARDS)
			.optional()
			.describe(
				"For each credit card, the whole amount owed on its latest statement, in ringgit, not what the person pays. The tool counts the minimum payment. Leave out a card that owes nothing. For an easy payment plan on a card, add its instalment to payments as other-loan.",
			),
		salary: salary
			.optional()
			.describe(
				"The person's salary details, for the take-home that what's left, DSR and NDI are worked out from. Nothing is kept between calls, so send them again even if another Petawang tool had them. gross, age, status and the rest go inside it, and gross is before deductions. If they gave their take-home, send takeHome in its place. Leave both out when they only want the totals, or gave neither: the answer says so in a warning. The latest rules are used.",
			),
		takeHome: ringgitField(TAKE_HOME)
			.optional()
			.describe(
				"The person's own take-home in a usual month, in ringgit, when they gave that and not a salary: pay after EPF, SOCSO, EIS and PCB. Use it for DSR as it is, with no need to ask for the salary. If it isn't clear whether a figure is before or after deductions, ask. Leave out a bonus, ask for a month's when they gave a year's, and ask for the person's own when they gave a couple's. If payroll also takes out something in payments, such as PTPTN, insurance or a cooperative loan, add it back, or it's counted twice. Never work out a take-home from a salary yourself: send salary. Not with salary.",
			),
		language: z
			.enum(["en", "ms"], { error: LANGUAGE })
			.optional()
			.describe(
				"The language of the words and link: en (English, the default) or ms (Malay).",
			),
	})
	// Warn or reject (ADR-0010). Refused, since working it out would mean guessing:
	// - nothing in payments or cardsOwed, or more than the page's list holds;
	// - a salary without its age or status, or contradicting itself (checkSalaryFields);
	// - how often a payment is made, or payments left, for a kind that doesn't have it: the amount
	//   may be for another period than the one sent;
	// - a salary and a take-home together: which one to use would be a guess;
	// - an unknown key: a mistyped one would go unnoticed.
	// Worked out with a warning: neither of them (no-salary), a take-home as the person gave it, which
	// the link can't carry (take-home-as-given), one worked out as RM0 or less
	// (no-measures), and what salaryWarnings says about the salary.
	.strict()
	.superRefine(({ payments = [], cardsOwed = [], salary, takeHome }, ctx) => {
		if (salary !== undefined && takeHome !== undefined)
			ctx.addIssue({ code: "custom", path: ["takeHome"], message: TAKE_HOME });
		const count = payments.length + cardsOwed.length;
		if (count < 1 || count > LINES_MAX)
			ctx.addIssue({ code: "custom", path: ["payments"], message: PAYMENTS });
	});
export type CommitmentsBreakdownInput = z.infer<
	typeof commitmentsBreakdownInput
>;

const benchmark = z.looseObject({
	id: z.string().describe("Which benchmark: the same in every language."),
	text: z
		.string()
		.describe(
			"Where the figure stands, or what the body says, as Petawang words it.",
		),
	meaning: z
		.string()
		.optional()
		.describe("What the body's analysis found. Only on the side it marks."),
	source: z.looseObject({
		publisher: z.string(),
		title: z.string(),
		checkedOn: z
			.string()
			.describe("The day Petawang last checked it, YYYY-MM-DD."),
		href: z.string(),
	}),
});
const ratio = z.looseObject({
	basisPoints: z
		.number()
		.int()
		.describe("Hundredths of a percent: 2706 is 27.06%."),
	text: z.string(),
});
const basis = z
	.string()
	.describe("How it's worked out, as Petawang's Commitments page says it.");

/** Most important first, and every object open, as `salaryBreakdownOutput`. */
export const commitmentsBreakdownOutput = z.looseObject({
	leftAfterCommitments: amount
		.optional()
		.describe(
			"Take-home less every commitment, a month. Below zero when they're more than the take-home. Only with a salary or a take-home.",
		),
	takeHome: amount
		.optional()
		.describe(
			"The take-home a month the figures use, worked out as salary_breakdown does, or as the person gave it. Only with one of them. With other pay, it's for a usual month: say so.",
		),
	total: amount.describe("Every commitment a month."),
	loansAndCredit: amount.describe(
		"Loans, cards and buy now, pay later a month: what DSR and NDI count.",
	),
	otherPayments: amount.describe(
		"Rent, insurance and other payments a month: not counted in DSR and NDI.",
	),
	dsr: ratio
		.extend({ basis, benchmarks: z.array(benchmark) })
		.optional()
		.describe(
			"Debt service ratio: loansAndCredit as a share of take-home. Give each benchmark with its publisher, and add no verdict of your own. Absent without a salary or take-home, without loans or credit, or when take-home isn't above RM0.",
		),
	ndi: amount
		.extend({ basis, benchmarks: z.array(benchmark), lenders: z.string() })
		.optional()
		.describe(
			"Net disposable income: take-home less loansAndCredit. It doesn't take off otherPayments, so it differs from leftAfterCommitments. Absent when dsr is.",
		),
	withoutOvertimeAndCommission: z
		.looseObject({
			takeHome: amount,
			leftAfterCommitments: amount,
			dsr: ratio.optional(),
			ndi: amount.optional(),
		})
		.optional()
		.describe(
			"The same in a month without the overtime and commission sent, which can change each month. Only when some was.",
		),
	lines: z
		.array(
			z.looseObject({
				kind: z.string().describe("As sent, or card for each of cardsOwed."),
				name: z.string().describe("The kind's name, in the result's language."),
				group: z.string().describe("loans or payments."),
				monthly: amount.describe("What it counts a month."),
				basis: z
					.string()
					.optional()
					.describe(
						"How that was worked out, when it isn't the amount sent. Pass on a card's: it's an estimate of the minimum payment.",
					),
			}),
		)
		.describe("Each payment in the order sent, then each card."),
	warnings: z
		.array(warning)
		.describe(
			`What to know before relying on these figures: neither a salary nor a take-home was sent, so there are totals only (no-salary), the take-home is the person's own and the link leaves it out (take-home-as-given), the calendar has passed the latest rules (year-not-available), the pay is below the minimum wage (below-minimum-wage), the salary is above ${PAGE_MAXIMUM}, the Salary page's limit (no-page-link), the link leaves out the other pay (link-salary-only), spouse working was sent with a status other than married and left out (spouse-ignored), or the take-home isn't above RM0 (no-measures). Otherwise empty.`,
		),
	link: z
		.string()
		.nullable()
		.describe(
			`Opens the same commitments, as monthly amounts, on Petawang's Commitments page, on the person's own device, with the salary when one was sent. The details are after the #, which a browser doesn't send. Null when the salary is above ${PAGE_MAXIMUM}: the page doesn't take it.`,
		),
	assumptions: z.array(z.string()).describe("What the figures assume."),
	notAdvice: z
		.string()
		.describe(
			"Petawang's own line that these are estimates, not financial advice. Pass it on.",
		),
	rulesYear: z
		.number()
		.int()
		.optional()
		.describe("The year whose rules gave the take-home. Only with a salary."),
	language: z.enum(["en", "ms"]),
});
export type CommitmentsBreakdownOutput = z.infer<
	typeof commitmentsBreakdownOutput
>;

/** What was sent, as the page's list holds it, for input the schema has checked. */
function linesFrom({
	payments = [],
	cardsOwed = [],
}: CommitmentsBreakdownInput): { sent: string; line: Line }[] {
	const checked = (value: number | string): Sen => {
		const sen = lineSen(value);
		// The schema has checked it; this keeps the type honest without repeating the value.
		if (sen === null) throw new Error("the amount wasn't checked");
		return sen;
	};
	// No month is counted from, so the one it was entered in is never read.
	const common = { name: "", enteredIn: "" };
	return [
		...payments.map(({ kind, amount: value, every, paymentsLeft }) => ({
			sent: kind,
			line: {
				kind: KIND_OF[kind],
				amount: checked(value),
				often: OFTEN[every ?? "month"],
				...(paymentsLeft !== undefined && { paymentsLeft }),
			},
		})),
		...cardsOwed.map((value) => ({
			sent: "card",
			line: { kind: "card" as const, amount: checked(value) },
		})),
	].map(({ sent, line }, at) => ({
		sent,
		line: { ...common, ...line, id: at + 1 },
	}));
}

/** The breakdown for input that passed `commitmentsBreakdownInput`. */
export function commitmentsBreakdown(
	input: CommitmentsBreakdownInput,
	/** The calendar year now: there's a warning when it's past the latest rules. */
	calendarYear: number = malaysianYear(),
): CommitmentsBreakdownOutput {
	const language: Lang = input.language ?? "en";
	const words = TOOL_WORDS[language];
	const own = words.commitments;
	const sent = linesFrom(input);
	const lines = sent.map(({ line }) => line);

	const details = input.salary && detailsFrom(input.salary);
	const options = {
		...DEFAULT_OPTIONS,
		skbbk: input.salary?.skbbk ?? DEFAULT_OPTIONS.skbbk,
	};
	const b = details && breakdown(details, options);
	const takeHome =
		b?.takeHome ??
		(input.takeHome === undefined ? null : lineSen(input.takeHome));
	const against = commitments(lines, takeHome);
	const steady =
		details?.otherPay.some(varies) &&
		breakdown(withoutVarying(details), options).takeHome;
	const without =
		typeof steady === "number" ? commitments(lines, steady) : null;

	const warnings: CommitmentsBreakdownOutput["warnings"] = [];
	if (!input.salary || !details || !b)
		warnings.push(
			takeHome === null
				? { id: "no-salary", text: own.noSalary }
				: { id: "take-home-as-given", text: own.takeHomeAsGiven },
		);
	else {
		const year = words
			.notes(b, options, calendarYear)
			.find((note) => note.id === "calendar");
		if (year)
			warnings.push({
				id: "year-not-available",
				text: `${year.title}. ${year.sentence}`,
			});
		warnings.push(
			...salaryWarnings(input.salary, details, b, LATEST_YEAR, own),
		);
		if (against.measures === null)
			warnings.push({ id: "no-measures", text: own.noMeasures });
	}

	const sourceOf = (source: CommitmentsSource, title: string) => ({
		publisher: source.publisher,
		title,
		checkedOn: source.checkedOn,
		href: source.href[language],
	});
	const fsr = sourceOf(FSR_2024_H1, own.dsr.sources.fsr);
	const pidm = sourceOf(PIDM_DSR, own.dsr.sources.pidm);
	const ratioOf = ({ basisPoints }: NonNullable<Measures["dsr"]>) => ({
		basisPoints,
		text: own.dsr.percent(basisPoints),
	});
	const { dsr, ndi } = against.measures ?? { dsr: null, ndi: null };

	// Each line as what it counts a month, which the page's own link holds, a card as what's owed.
	const linked = writeLines(
		lines.map((line) => ({
			kind: line.kind,
			amount: line.kind === "card" ? line.amount : monthlyAmount(line),
		})),
	);
	const salaryLink =
		details &&
		writeLink({
			salary: details.salary,
			age: details.age,
			status: details.status,
			children: details.status === "single" ? null : details.children,
			skbbk: options.skbbk,
			zakat: null,
			wifeDeduction: null,
			savings: null,
			savingsType: null,
			year: null,
		});
	const hash = [salaryLink, linked].filter(Boolean).join("&");

	return {
		...(takeHome !== null &&
			against.leftAfter && {
				leftAfterCommitments: money(against.leftAfter.amounts.left),
				takeHome: money(takeHome),
			}),
		total: money(against.total),
		loansAndCredit: money(against.totals.loans),
		otherPayments: money(against.totals.payments),
		...(takeHome !== null &&
			dsr && {
				dsr: {
					...ratioOf(dsr),
					basis: own.dsr.working(against.totals.loans, takeHome),
					benchmarks: [
						{
							id: "bnm-high-dsr",
							text: own.dsr.signal[dsr.side],
							...(dsr.side === "above" && { meaning: own.dsr.above }),
							source: fsr,
						},
						{ id: "pidm-advisable", text: own.dsr.pidm, source: pidm },
					],
				},
			}),
		...(takeHome !== null &&
			ndi && {
				ndi: {
					...money(ndi.sen),
					basis: own.ndi.working(takeHome, against.totals.loans),
					benchmarks: [
						{
							id: "bnm-low-ndi",
							text: own.ndiSignal[ndi.side],
							...(ndi.side === "concern" && { meaning: own.ndi.concern }),
							source: fsr,
						},
					],
					lenders: own.ndi.lenders,
				},
			}),
		...(without?.leftAfter && {
			withoutOvertimeAndCommission: {
				takeHome: money(without.leftAfter.takeHome),
				leftAfterCommitments: money(without.leftAfter.amounts.left),
				...(without.measures?.dsr && { dsr: ratioOf(without.measures.dsr) }),
				...(without.measures?.ndi && { ndi: money(without.measures.ndi.sen) }),
			},
		}),
		lines: sent.map(({ sent: kind, line }) => {
			const monthly = monthlyAmount(line);
			const how = own.basis(line, monthly);
			return {
				kind,
				name: own.kindNames[line.kind],
				group: GROUP_OF[line.kind],
				monthly: money(monthly),
				...(how && { basis: how }),
			};
		}),
		warnings,
		link:
			details && details.salary > SALARY_MAX
				? null
				: `${ORIGIN}/go/${language === "ms" ? "ms/" : ""}commitments#${hash}`,
		assumptions: [
			own.onlyListed,
			...(details ? salaryAssumptions(words, details.otherPay.length > 0) : []),
		],
		notAdvice: words.disclaimer,
		...(details && { rulesYear: LATEST_YEAR }),
		language,
	};
}

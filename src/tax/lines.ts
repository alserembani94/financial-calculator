// Tax relief: the Commitments lines (#330, spec #305 stories 36-47, decided on #291 and #293). Pure:
// which lines the page asks about, what each one's "Counts as" offers, the year's figure for an
// answered line, and those figures as the sources the working-out counts beside what's added on the
// page. Money is whole sen. The screen supplies every word.
//
// Asked here (#291.3): insurance, and other payments for childcare, family, subscriptions,
// utilities or something else; and a house loan, as a first home's loan interest (#331), with the
// price band and the year's interest from the bank's statement, or an estimate (./first-home.ts).
// Never asked, as no relief exists for them: the other loans, cards, BNPL, rent, road tax and
// property charges. Zakat lines aren't asked: zakat is a rebate, counted once (./calculate.ts
// `zakatFor`).

import type { Sen, Year } from "#/breakdown";
import type { Line } from "#/commitments";
import { estimateFor } from "./first-home";
import type { HousePrice, ReliefId } from "./ids";
import type { OwnScheme } from "./own";
import { firstHomeCap, reliefFor, reliefsFor } from "./reliefs";
import {
	answerFor,
	type LineAnswer,
	overrideFor,
	type PaidEntry,
	statementFor,
	type TaxRecord,
} from "./storage";
import type { DonationChoiceId } from "./wording";

/**
 * What a line's "Counts as" asks, by what it is: an insurance line, a house loan (#331), or an
 * other payment's purpose.
 */
export type Asked =
	| "house"
	| "insurance"
	| "childcare"
	| "family"
	| "subscriptions"
	| "utilities"
	| "other";

/** Where a line belongs on the page: asked, never a relief, or zakat. */
export type LineGroup = Asked | "noRelief" | "zakat";

/** Where a line belongs. An other payment with no purpose said is asked as "Something else". */
export function groupOf(line: Pick<Line, "kind" | "purpose">): LineGroup {
	switch (line.kind) {
		case "insurance":
			return "insurance";
		case "house":
			return "house";
		case "otherPayment":
			switch (line.purpose) {
				case "zakat":
					return "zakat";
				case "roadTax":
				case "property":
					return "noRelief";
				case "childcare":
				case "family":
				case "subscriptions":
				case "utilities":
					return line.purpose;
				default:
					return "other";
			}
		default:
			return "noRelief";
	}
}

const isAsked = (group: LineGroup): group is Asked =>
	group !== "noRelief" && group !== "zakat";

/** A line's asked group, or null for a line the page doesn't ask about. */
export function askedAs(line: Pick<Line, "kind" | "purpose">): Asked | null {
	const group = groupOf(line);
	return isAsked(group) ? group : null;
}

/**
 * One "Counts as" choice: its key in the select, and what it files the line under (a relief, with
 * a donation's choice), or null for "Doesn't count". `label` names its words (./wording.ts
 * `FROM_COMMITMENTS.answers`); "relief" is the relief's own name, from the year's list.
 */
export interface Choice {
	key: string;
	relief: ReliefId | null;
	donation?: DonationChoiceId;
	label:
		| { from: "answer"; asked: Exclude<Asked, "other">; id: string }
		| { from: "relief"; id: ReliefId; donation?: DonationChoiceId }
		| { from: "none" };
}

/** A choice's key in the select: the relief, a donation's choice after it, or "none". */
export const choiceKey = (
	relief: ReliefId | null,
	donation?: DonationChoiceId,
): string =>
	relief === null ? "none" : donation ? `${relief}:${donation}` : relief;

const NONE: Choice = { key: "none", relief: null, label: { from: "none" } };

/** The fixed choices of each asked kind (copy §6.2), by the answer's words' id. */
const FIXED: Record<
	Exclude<Asked, "other">,
	readonly { id: string; relief: ReliefId }[]
> = {
	house: [{ id: "yes", relief: "firstHomeLoanInterest" }],
	insurance: [
		{ id: "life", relief: "lifeInsurance" },
		{ id: "medical", relief: "educationMedicalInsurance" },
	],
	childcare: [{ id: "yes", relief: "childcare" }],
	family: [{ id: "parents", relief: "parentsMedical" }],
	subscriptions: [
		{ id: "sports", relief: "sports" },
		{ id: "lifestyle", relief: "lifestyle" },
	],
	utilities: [{ id: "internet", relief: "lifestyle" }],
};

/**
 * What a line's "Counts as" offers in a year, "Doesn't count" last. "Something else" offers every
 * main relief of the year in its order (#293 decision 6), donations once for each of its choices.
 * A relief not in the year's list isn't offered.
 */
export function choicesFor(asked: Asked, year: Year): Choice[] {
	if (asked !== "other")
		return [
			...FIXED[asked]
				.filter(({ relief }) => reliefFor(year, relief))
				.map(
					({ id, relief }): Choice => ({
						key: choiceKey(relief),
						relief,
						label: { from: "answer", asked, id },
					}),
				),
			NONE,
		];
	return [
		...reliefsFor(year)
			.filter((r) => r.tier === "main")
			.flatMap((r): Choice[] =>
				r.input === "donation"
					? r.choices.map((c) => ({
							key: choiceKey(r.id, c.id),
							relief: r.id,
							donation: c.id,
							label: { from: "relief", id: r.id, donation: c.id },
						}))
					: r.input === "amount"
						? [
								{
									key: choiceKey(r.id),
									relief: r.id,
									label: { from: "relief", id: r.id },
								},
							]
						: [],
			),
		NONE,
	];
}

/**
 * A line's figure for a year from Commitments (#291.5): a yearly line's amount, else a month's × 12.
 * The lines asked have no end on Commitments (only loans and BNPL plans count down), so every month
 * of the year counts.
 */
export const commitmentsYear = (line: Pick<Line, "amount" | "often">): Sen =>
	line.often === "yearly" ? line.amount : line.amount * 12;

/**
 * A house loan's first-home figures for a year (#331): the price band and its limit, the interest
 * from the bank's statement as typed, and the estimate from Commitments' details.
 */
export interface HouseFigures {
	/** The price band; null until it's answered. */
	price: HousePrice | null;
	/** The band's limit for the year; null above RM750,000, or with no band yet. */
	cap: Sen | null;
	/** "Interest paid in {year}", typed from the bank's yearly statement; null when blank. */
	statement: Sen | null;
	/**
	 * The estimate from the amount owed, instalment and months left; null without them, and for a
	 * year before this one, as Commitments' details are today's (CR331-1).
	 */
	estimate: Sen | null;
	/** What the year's figure is: the statement's, else the estimate; null with neither. */
	from: "statement" | "estimate" | null;
}

/** One asked line as the page shows it for a year. */
export interface AskedLine {
	line: Line;
	asked: Asked;
	/** Its answer, if one still names the line; none while it's to check. */
	answer: LineAnswer | undefined;
	/** The year's figure from Commitments. */
	fromCommitments: Sen;
	/** The year's figure changed here, if it was; it counts in place of Commitments'. */
	override: Sen | null;
	/** What counts for the year: the changed figure, else Commitments'. */
	figure: Sen;
	/** Answered with a relief that isn't one in this year: kept, and counts nothing. */
	notThisYear: boolean;
	/** A house loan's first-home figures (#331); null for every other line. */
	house: HouseFigures | null;
}

/** A house loan's figures for the year (#331). */
function houseFigures(
	record: TaxRecord,
	year: Year,
	line: Line,
	answer: LineAnswer | undefined,
	earlier: boolean,
): HouseFigures {
	const price = answer?.price ?? null;
	const statement = statementFor(record, year, line)?.amount ?? null;
	const estimate = earlier ? null : estimateFor(line);
	return {
		price,
		cap: price === null ? null : firstHomeCap(year, price),
		statement,
		estimate,
		from:
			statement !== null ? "statement" : estimate !== null ? "estimate" : null,
	};
}

/**
 * The lines asked about, in Commitments' order, each with its answer and the year's figure.
 * `earlier`: the year is before this one, so a house loan's interest isn't estimated from today's
 * details; only the statement's figure counts (CR331-1).
 */
export function askedLines(
	record: TaxRecord,
	year: Year,
	lines: readonly Line[],
	earlier = false,
): AskedLine[] {
	return lines.flatMap((line): AskedLine[] => {
		const asked = askedAs(line);
		if (asked === null) return [];
		const answer = answerFor(record, line);
		if (asked === "house") {
			const house = houseFigures(record, year, line, answer, earlier);
			const figure =
				house.from === "statement"
					? (house.statement ?? 0)
					: house.from === "estimate"
						? (house.estimate ?? 0)
						: 0;
			return [
				{
					line,
					asked,
					answer,
					fromCommitments: figure,
					override: null,
					figure,
					notThisYear:
						answer?.countsAs === "firstHomeLoanInterest" &&
						!reliefFor(year, "firstHomeLoanInterest"),
					house,
				},
			];
		}
		const fromCommitments = commitmentsYear(line);
		const override = overrideFor(record, year, line)?.amount ?? null;
		const counted =
			answer && answer.countsAs !== "none" ? answer.countsAs : null;
		return [
			{
				line,
				asked,
				answer,
				fromCommitments,
				override,
				figure: override ?? fromCommitments,
				notThisYear:
					counted !== null &&
					!choicesFor(asked, year).some(
						(c) =>
							c.relief === counted &&
							(c.donation ?? null) === (answer?.donation ?? null),
					),
				house: null,
			},
		];
	});
}

/**
 * An amount the working-out counts: an entry added on the page, or (with `line`) an answered
 * Commitments line's figure for the year, filed under its answer's relief (#291.7: both count when
 * the same spending is in both places).
 */
export type Source = PaidEntry & {
	/** The Commitments line it comes from; none for an entry added on the page. */
	line?: Line;
	/**
	 * The line's own limit, for a relief whose limit depends on the line: a first home's, by its
	 * price band (#331). The relief's limit is the lowest of its lines'.
	 */
	cap?: Sen;
	/** The figure is an estimate, not the bank statement's (#331). */
	estimate?: true;
	/** The What you own scheme it comes from (#439); none for an entry or a Commitments line. */
	own?: OwnScheme;
};

/** Whether an answered line counts for the year: a relief this year, and a house loan complete. */
const counts = ({ answer, notThisYear, house, figure }: AskedLine) =>
	answer !== undefined &&
	answer.countsAs !== "none" &&
	!notThisYear &&
	(house === null || (house.cap !== null && house.from !== null && figure > 0));

/**
 * The answered lines' figures for the year as sources: each under its relief, in the line's order.
 * Unanswered, "Doesn't count", and not a relief in the year count nothing (#291.4); so does a
 * house loan without its price band, above RM750,000, or with neither the statement's interest
 * nor an estimate (#331).
 */
export const commitmentSources = (asked: readonly AskedLine[]): Source[] =>
	asked.flatMap((each): Source[] => {
		const { line, answer, figure, house } = each;
		if (!answer || answer.countsAs === "none" || !counts(each)) return [];
		return [
			{
				id: line.id,
				relief: answer.countsAs,
				amount: figure,
				name: line.name,
				...(answer.donation && { donation: answer.donation }),
				...(house?.cap != null && { cap: house.cap }),
				...(house?.from === "estimate" && { estimate: true as const }),
				line,
			},
		];
	});

/** A source's key among a relief's sources: an entry's id, its Commitments line's, or its scheme's. */
export const sourceKey = (source: Source) =>
	source.line
		? `line-${source.line.id}`
		: source.own
			? `own-${source.own}`
			: `entry-${source.id}`;

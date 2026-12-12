// Tax relief: the Commitments lines (#330, spec #305 stories 36-47, decided on #291 and #293). Pure:
// which lines the page asks about, what each one's "Counts as" offers, the year's figure for an
// answered line, and those figures as the sources the working-out counts beside what's added on the
// page. Money is whole sen. The screen supplies every word.
//
// Asked here (#291.3): insurance, and other payments for childcare, family, subscriptions,
// utilities or something else. A house loan is asked too, as first-home loan interest, which comes
// with #331; until then it isn't shown. Never asked, as no relief exists for them: the other loans,
// cards, BNPL, rent, road tax and property charges. Zakat lines aren't asked: zakat is a rebate,
// counted once (./calculate.ts `zakatFor`).

import type { Sen, Year } from "#/breakdown";
import type { Line } from "#/commitments";
import type { ReliefId } from "./ids";
import { reliefFor, reliefsFor } from "./reliefs";
import {
	answerFor,
	type LineAnswer,
	overrideFor,
	type PaidEntry,
	type TaxRecord,
} from "./storage";
import type { DonationChoiceId } from "./wording";

/** What a line's "Counts as" asks, by what it is: an insurance line, or an other payment's purpose. */
export type Asked =
	| "insurance"
	| "childcare"
	| "family"
	| "subscriptions"
	| "utilities"
	| "other";

/** Where a line belongs on the page: asked, never a relief, zakat, or a house loan (#331). */
export type LineGroup = Asked | "noRelief" | "zakat" | "house";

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
	group !== "noRelief" && group !== "zakat" && group !== "house";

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
}

/** The lines asked about, in Commitments' order, each with its answer and the year's figure. */
export function askedLines(
	record: TaxRecord,
	year: Year,
	lines: readonly Line[],
): AskedLine[] {
	return lines.flatMap((line): AskedLine[] => {
		const asked = askedAs(line);
		if (asked === null) return [];
		const answer = answerFor(record, line);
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
};

/**
 * The answered lines' figures for the year as sources: each under its relief, in the line's order.
 * Unanswered, "Doesn't count", and not a relief in the year count nothing (#291.4).
 */
export const commitmentSources = (asked: readonly AskedLine[]): Source[] =>
	asked.flatMap(({ line, answer, figure, notThisYear }): Source[] =>
		answer && answer.countsAs !== "none" && !notThisYear
			? [
					{
						id: line.id,
						relief: answer.countsAs,
						amount: figure,
						name: line.name,
						...(answer.donation && { donation: answer.donation }),
						line,
					},
				]
			: [],
	);

/** A source's key among a relief's sources: an entry's id, or its Commitments line's. */
export const sourceKey = (source: Source) =>
	source.line ? `line-${source.line.id}` : `entry-${source.id}`;

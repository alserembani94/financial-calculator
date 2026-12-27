// The What you own calculator tool's core (ADR-0010): what someone owns, split by when the money
// can be used, less what they owe, with net worth and the figure without EPF. The same calculation
// and words as the What you own page. No projection: ADR-0003's range and what it assumes stay
// together, on the page. Pure, as salary-breakdown.ts: nothing browser-only, stored or logged.

import { z } from "zod";
import { AGE_MAX, AGE_MIN, type Sen } from "#/breakdown";
import { OWN_MAX, ringgitToSen, writeOwn } from "#/prefill/link";
import { ORIGIN } from "#/seo/origin";
import type { Lang } from "#/site/language";
import {
	type FormKind,
	type Item,
	VALUE_MAX,
	VALUE_MIN,
	valueMin,
} from "#/what-you-own";
import {
	ACCESS_ORDER,
	itemGroups,
	itemValue,
	whatYouOwn,
} from "#/what-you-own/calculate";
import {
	EPF_ACCOUNT_MAX,
	EPF_FROM55_AGE,
	type EpfAccounts,
	isFrom55,
	isFrom55Age,
} from "#/what-you-own/epf";
import { amount, listOf, money, ringgit, warning } from "./shared";
import { TOOL_WORDS } from "./words";

/** What an assistant calls each kind: whole names where the page's id is a short one. */
const KIND_OF = {
	bank: "bank",
	"fixed-deposit": "fd",
	asnb: "asnb",
	"tabung-haji": "th",
	sspn: "sspn",
	prs: "prs",
	"unit-trust": "unittrust",
	shares: "shares",
	gold: "gold",
	"other-investment": "otherinvest",
	property: "property",
	vehicle: "vehicle",
	"other-thing": "other",
} as const satisfies Record<string, FormKind>;
type SentKind = keyof typeof KIND_OF;
const KINDS = Object.keys(KIND_OF) as [SentKind, ...SentKind[]];

const UNDER_55 = ["persaraan", "sejahtera", "fleksibel"] as const;
const FROM_55 = ["akaun55", "emas"] as const;
const OWED_MAX_COUNT = 20;

/** As in shared.ts, every message gives the field's limits, never the value sent (ADR-0010). */
const ITEMS = `a list of up to ${OWN_MAX} things owned, each with a kind and a value. At least one of items and epf is needed`;
const ITEM = "an object with a kind and a value";
const KIND = `one of ${KINDS.join(", ")}. EPF goes in epf`;
const VALUE = `ringgit, from ${ringgit(VALUE_MIN)} (0 for bank) to ${ringgit(VALUE_MAX)}, with at most two decimal places (12000 or 12000.50)`;
const EPF = `an object with age and the balance of each account: ${UNDER_55.join(", ")} before ${EPF_FROM55_AGE}, ${FROM_55.join(" and ")} from ${EPF_FROM55_AGE}`;
const AGE = `whole years, from ${AGE_MIN} to ${AGE_MAX}`;
const ACCOUNT = `the account's balance in ringgit, from 0 to ${ringgit(EPF_ACCOUNT_MAX)}, with at most two decimal places`;
const NEEDED_UNDER_55 = `${ACCOUNT}. Before ${EPF_FROM55_AGE}, all of ${UNDER_55.join(", ")} are needed, 0 for an empty one, and no other account`;
const NEEDED_FROM_55 = `${ACCOUNT}. From ${EPF_FROM55_AGE}, both ${FROM_55.join(" and ")} are needed, 0 for an empty one, and no other account`;
const OWED = `a list of up to ${OWED_MAX_COUNT} amounts still owed`;
const OWED_AMOUNT = `the amount still owed in ringgit, from 0 to ${ringgit(VALUE_MAX)}, with at most two decimal places`;
const LANGUAGE = "en (English) or ms (Malay)";

/** Ringgit as a number or as text, in sen; null outside the limits. */
const senWithin = (
	value: number | string,
	least: Sen,
	most: Sen,
): Sen | null => {
	const sen = ringgitToSen(String(value));
	return sen !== null && sen >= least && sen <= most ? sen : null;
};
const ringgitField = (error: string, least: Sen, most: Sen) =>
	z
		.union([z.number(), z.string()], { error })
		.refine((value) => senWithin(value, least, most) !== null, { error });

const item = z
	.object(
		{
			kind: z
				.enum(KINDS, { error: KIND })
				.describe(
					"What it is. bank: a savings or current account. asnb: ASB, ASM and other ASNB funds. prs: Private Retirement Scheme. unit-trust: any other unit trust fund. shares: shares, ETFs and REITs. gold: bars, coins or a gold account. property: a house, flat or land. vehicle: a car or motorbike. other-investment: any other, such as crypto or part of a private business. other-thing: such as jewellery or money lent.",
				),
			value: ringgitField(VALUE, 0, VALUE_MAX).describe(
				"What it's worth today in ringgit, as the person gives it: never look up or guess a value. For property, vehicle and other-thing, what it would sell for, before any loan on it: the loan's balance goes in owed. For something owned with someone, the person's share of it.",
			),
		},
		{
			error: (issue) => (issue.code === "invalid_type" ? ITEM : undefined),
		},
	)
	.strict()
	.superRefine(({ kind, value }, ctx) => {
		const sen = senWithin(value, 0, VALUE_MAX);
		if (sen !== null && sen < valueMin(KIND_OF[kind]))
			ctx.addIssue({ code: "custom", path: ["value"], message: VALUE });
	});

const account = (what: string) =>
	ringgitField(ACCOUNT, 0, EPF_ACCOUNT_MAX).optional().describe(what);

const epfInput = z
	.object(
		{
			age: z
				.number({ error: AGE })
				.int({ error: AGE })
				.min(AGE_MIN, { error: AGE })
				.max(AGE_MAX, { error: AGE })
				.describe(
					"The person's age in whole years: it decides which accounts there are, and when each can be used.",
				),
			persaraan: account("Akaun Persaraan's balance. Before 55 only."),
			sejahtera: account("Akaun Sejahtera's balance. Before 55 only."),
			fleksibel: account("Akaun Fleksibel's balance. Before 55 only."),
			akaun55: account("Akaun 55's balance. From 55 only."),
			emas: account("Akaun Emas's balance. From 55 only."),
		},
		{ error: (issue) => (issue.code === "invalid_type" ? EPF : undefined) },
	)
	.strict()
	.superRefine((input, ctx) => {
		const from55 = isFrom55Age(input.age);
		for (const key of [...UNDER_55, ...FROM_55]) {
			const belongs = (FROM_55 as readonly string[]).includes(key) === from55;
			if ((input[key] !== undefined) !== belongs)
				ctx.addIssue({
					code: "custom",
					path: [key],
					message: from55 ? NEEDED_FROM_55 : NEEDED_UNDER_55,
				});
		}
	});

export const whatYouOwnBreakdownInput = z
	.object({
		items: listOf(item, OWN_MAX, ITEMS)
			.optional()
			.describe(
				`What the person owns besides EPF, one for each, up to ${OWN_MAX}. At least one of items and epf is needed. Two of one kind can be sent apart or added up.`,
			),
		epf: epfInput
			.optional()
			.describe(
				"EPF, by account, as the KWSP app shows it. Ask if they have any when they didn't say, and leave it out when they have none. If they gave only one total, ask for each account: each can be used at a different time.",
			),
		owed: listOf(ringgitField(OWED_AMOUNT, 0, VALUE_MAX), OWED_MAX_COUNT, OWED)
			.optional()
			.describe(
				"The amount still owed on each loan and card, in ringgit: the balance, never the monthly payment. For a loan shared with someone, the person's share, as for what it paid for. Ask about loans, cards and buy now, pay later, and for the balance of any they mentioned. If they don't know one, send the rest and say which isn't counted. Send an empty list when they owe nothing. Leave it out only when none is known: the answer says so in a warning.",
			),
		language: z
			.enum(["en", "ms"], { error: LANGUAGE })
			.optional()
			.describe(
				"The language of the words and link: en (English, the default) or ms (Malay).",
			),
	})
	// Warn or reject (ADR-0010). Refused, since working it out would mean guessing:
	// - nothing owned at all;
	// - EPF without the age or one of the age's accounts, or with an account that age doesn't have:
	//   which can be used now would be a guess;
	// - an unknown key, such as a salary or a rate.
	// Worked out with a warning: nothing said about what's owed (owed-not-given), and what the link
	// can't carry (link-without-owed, link-without-epf).
	.strict()
	.superRefine(({ items = [], epf }, ctx) => {
		if (items.length === 0 && epf === undefined)
			ctx.addIssue({ code: "custom", path: ["items"], message: ITEMS });
	});
export type WhatYouOwnBreakdownInput = z.infer<typeof whatYouOwnBreakdownInput>;

/** Most important first, and every object open, as `salaryBreakdownOutput`. */
export const whatYouOwnBreakdownOutput = z.looseObject({
	netWorth: amount.describe(
		"What's owned less what's owed. Below zero when more is owed.",
	),
	netWorthWithoutEpf: amount
		.optional()
		.describe("The same without EPF. Only when EPF was sent."),
	owned: amount.describe("Everything sent in items and epf."),
	owed: amount.describe("Everything sent in owed."),
	groups: z
		.array(
			amount.extend({
				id: z
					.string()
					.describe("now, set, locked or things: the same in every language."),
				name: z.string(),
				note: z.string().describe("What the group means."),
				share: z
					.looseObject({
						basisPoints: z
							.number()
							.int()
							.describe("Hundredths of a percent: 2706 is 27.06%."),
						text: z.string(),
					})
					.describe("Its share of owned, rounded on its own."),
			}),
		)
		.describe(
			"What's owned, split by when the money can be used. The four add up to owned.",
		),
	items: z
		.array(
			amount.extend({
				kind: z.string().describe("As sent, or epf."),
				name: z.string().describe("The kind's name, in the result's language."),
				groups: z
					.array(z.string())
					.describe("The groups its value is in, by id."),
			}),
		)
		.describe("Each item in the order sent, then EPF."),
	warnings: z
		.array(warning)
		.describe(
			"What to know before relying on these figures: owed wasn't sent, so net worth is what's owned (owed-not-given), the link leaves out EPF from 55 (link-without-epf), or it leaves out what's owed (link-without-owed), so net worth there differs. Otherwise empty.",
		),
	link: z
		.string()
		.nullable()
		.describe(
			"Opens what's owned on Petawang's What you own page, on the person's own device. The details are after the #, which a browser doesn't send. Anything saved there that the link leaves out, such as loans on Commitments, still counts there. Null when the link would be empty: EPF from 55 alone.",
		),
	assumptions: z.array(z.string()).describe("What the figures assume."),
	notAdvice: z
		.string()
		.describe(
			"Petawang's own line that these are estimates, not financial advice. Pass it on.",
		),
	language: z.enum(["en", "ms"]),
});
export type WhatYouOwnBreakdownOutput = z.infer<
	typeof whatYouOwnBreakdownOutput
>;

/** An amount in sen, for input the schema has checked. */
function checked(value: number | string | undefined): Sen {
	const sen = value === undefined ? null : ringgitToSen(String(value));
	// The schema has checked it; this keeps the type honest without repeating the value.
	if (sen === null) throw new Error("the amount wasn't checked");
	return sen;
}

const accountsFrom = (
	epf: NonNullable<WhatYouOwnBreakdownInput["epf"]>,
): EpfAccounts =>
	isFrom55Age(epf.age)
		? { akaun55: checked(epf.akaun55), emas: checked(epf.emas) }
		: {
				persaraan: checked(epf.persaraan),
				sejahtera: checked(epf.sejahtera),
				fleksibel: checked(epf.fleksibel),
			};

/** The breakdown for input that passed `whatYouOwnBreakdownInput`. */
export function whatYouOwnBreakdown(
	input: WhatYouOwnBreakdownInput,
): WhatYouOwnBreakdownOutput {
	const language: Lang = input.language ?? "en";
	const words = TOOL_WORDS[language];
	const own = words.whatYouOwn;
	const age = input.epf?.age ?? null;
	// Each value counts as given: no month is read, so none is set.
	const common = { name: "", asAt: "" };
	const sent = (input.items ?? []).map(({ kind, value }, at) => ({
		sent: kind as string,
		item: { ...common, id: at + 1, kind: KIND_OF[kind], value: checked(value) },
	}));
	const accounts = input.epf && accountsFrom(input.epf);
	const all: { sent: string; item: Item }[] = [
		...sent,
		...(accounts
			? [
					{
						sent: "epf",
						item: {
							...common,
							id: sent.length + 1,
							kind: "epf" as const,
							epf: accounts,
							enteredOn: "",
						},
					},
				]
			: []),
	];
	const result = whatYouOwn(
		all.map(({ item }) => item),
		{ age },
	);
	const owed = (input.owed ?? []).reduce<Sen>(
		(sum, value) => sum + checked(value),
		0,
	);

	// The link has EPF before 55 only (`writeOwn`).
	const under55 = accounts && !isFrom55(accounts) ? accounts : null;
	const hash = writeOwn(
		sent.map(({ item: { kind, value } }) => ({ kind, value })),
		under55,
	);
	const warnings: WhatYouOwnBreakdownOutput["warnings"] = [];
	if (input.owed === undefined)
		warnings.push({ id: "owed-not-given", text: own.warnings.owedNotGiven });
	if (accounts && !under55)
		warnings.push({
			id: "link-without-epf",
			text: hash ? own.warnings.linkWithoutEpf : own.warnings.noLinkEpf,
		});
	if (hash && owed > 0)
		warnings.push({
			id: "link-without-owed",
			text: own.warnings.linkWithoutOwed,
		});

	return {
		netWorth: money(result.own - owed),
		...(accounts && {
			netWorthWithoutEpf: money(result.own - result.epf - owed),
		}),
		owned: money(result.own),
		owed: money(owed),
		groups: ACCESS_ORDER.map((id) => ({
			id,
			...own.access[id],
			...money(result.groups[id]),
			share: {
				basisPoints: result.shares[id],
				text: own.percent(result.shares[id]),
			},
		})),
		items: all.map(({ sent: kind, item: one }) => ({
			kind,
			name: own.kinds[one.kind].name,
			...money(itemValue(one)),
			groups: itemGroups(one, age)
				.filter(([, sen]) => sen > 0)
				.map(([group]) => group),
		})),
		warnings,
		link: hash
			? `${ORIGIN}/go/${language === "ms" ? "ms/" : ""}what-you-own#${hash}`
			: null,
		assumptions: [
			own.valuesGiven,
			...(accounts ? [under55 ? own.working.epf : own.working.epf55] : []),
			...(sent.some(({ item: { kind } }) => kind === "prs")
				? [own.working.prs]
				: []),
		],
		notAdvice: words.disclaimer,
		language,
	};
}

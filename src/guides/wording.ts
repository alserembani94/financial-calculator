// The Guides pages' words (#224, #225, spec #205 "Guides pages"): "What is CCRIS?" and "How loan
// interest works", in the Loans and credit group. Every string is the approved copy,
// docs/research/commitments-copy.md §14 (and the explainer's first two paragraphs, §7.1) and §15,
// word for word, but for the ones marked "draft", which are listed in the copy file as drafts for
// Atif's review. Each string is a whole sentence, for translation (docs/brand.md). Never a lender or
// a credit bureau by name, never a word about the state of anyone's own record (spec #205, out of
// scope).

import { flatExample } from "#/commitments";
import { formatRinggit, formatBasisPoints as percent } from "#/design-system";

/**
 * What every guide page shares: its licence line. Its sources' heading and updated line are the
 * site's `READING`, as the education pages' are.
 */
export const GUIDE_TEXT = {
	/**
	 * The licence line, as the education pages have theirs. Draft (#224): a guide has no rules, so
	 * it names the text only (docs/licence.md).
	 */
	licence: ["This text is shared under ", "CC BY 4.0", "."],
	/**
	 * A source with no Malay version, named in the page's language: the English page names it as
	 * it is, and the Malay page says it is in English, as /ms/commitments does for PIDM (#225).
	 */
	englishOnly: (title: string): string => title,
} as const;

/** "What is CCRIS?" (copy §14). */
export const CCRIS = {
	title: "What is CCRIS?",
	whatItIs: {
		heading: "What it is",
		/** The explainer's first two paragraphs (copy §7.1). */
		text: [
			"CCRIS (Central Credit Reference Information System) is Bank Negara Malaysia's record of the loans and credit people have with banks and some other lenders. For each one it keeps the amount, what's left to pay, and whether each of the last 12 monthly repayments was on time.",
			"It's a record, not a blacklist and not a score. It doesn't approve or turn down anyone: each lender makes its own decision.",
		],
	},
	holds: {
		heading: "What it holds",
		text: "Each loan and credit facility from a lender that takes part: the amount, the balance, and the last 12 months of repayments. Loans you've guaranteed for someone else show too. Settled arrears show from the month they're settled, but earlier missed payments stay visible for 12 months.",
	},
	doesNotHold: {
		/** Draft (#224): the copy gives this section no heading of its own. */
		heading: "What it doesn't hold",
		text: "Not every lender takes part. Some buy now, pay later providers, many cooperatives and licensed moneylenders, and family loans don't appear. CCRIS holds no score: credit scores come from private credit reporting agencies approved by BNM, which may charge.",
	},
	whoCanSee: {
		heading: "Who can see it",
		/** The copy's three sentences, one for each who, as a list. */
		items: [
			"You, for free on eCCRIS or at AKPK's kiosks.",
			"Lenders that take part, when you apply.",
			"Approved credit reporting agencies, only with your consent.",
		],
	},
	wrong: {
		heading: "If an entry is wrong",
		text: "Only the lender that reported it can correct it. Contact its complaints unit. Changes show in CCRIS on the 10th of the next month.",
	},
	toCommitments: "See which of your loans are the kind that show in CCRIS",
} as const;

/**
 * "How loan interest works" (#225, copy §15). The worked example's figures are the Commitments
 * form's own, from `flatExample` (#222), never typed in: the instalment and the yearly rate on the
 * balance come from the same conversion the form uses.
 */
export const INTEREST = {
	title: "How loan interest works",
	twoWays: {
		heading: "Two ways to charge interest",
		onBalance:
			"On the balance: interest is worked out each month on what you still owe. As you pay, the interest part of each instalment shrinks. House loans work this way, and from January 2027 so must new personal loans from banks.",
		flat: "Flat rate: interest is worked out once on the full amount, for the whole loan, and spread evenly over the instalments. A flat rate looks lower than the same loan's yearly rate on the balance.",
	},
	example: {
		heading: "The same loan, both ways",
		text: (() => {
			const { principal, years, flatRate, interest, instalment, onBalance } =
				flatExample();
			return `${formatRinggit(principal)} over ${years} years at a ${percent(flatRate)} flat rate: ${formatRinggit(interest)} of interest and an instalment of ${formatRinggit(instalment)}. The same instalment on the balance is a yearly rate of about ${percent(onBalance)}.`;
		})(),
	},
	changed: {
		heading: "What changed",
		car: "Car and motorbike loans (hire purchase): the Hire-Purchase (Amendment) Act 2026 came into effect on 1 June 2026. New loans charge interest on the balance. Lenders have until 31 March 2027 to switch. Loans signed under the old rules keep their terms.",
		personal:
			"Personal loans: from 1 January 2027, banks and other lenders Bank Negara Malaysia regulates can't offer personal financing at a flat rate or with the Rule of 78. Cooperatives and moneylenders aren't covered by this rule.",
	},
	early: {
		heading: "Paying off early",
		text: "On the balance, paying off early stops the interest from that day. On a flat rate, the lender gives back part of the interest as a rebate, worked out by the Rule of 78, which gives back less than the months left suggest. Islamic financing gives a rebate called ibra'.",
	},
	yours: {
		/** Draft (#225): the copy gives "Where to find yours" no heading row; its name is used. */
		heading: "Where to find yours",
		text: "Your agreement or Product Disclosure Sheet says which method your loan uses.",
	},
	/** Draft (#225): the copy has no link to Commitments for this page, as §14 has for CCRIS. */
	toCommitments:
		"See a flat rate as a yearly rate on the balance in Commitments",
} as const;

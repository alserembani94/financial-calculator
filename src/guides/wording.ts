// The Guides pages' words (#224, spec #205 "Guides pages"): "What is CCRIS?", in the Loans and
// credit group. Every string is the approved copy, docs/research/commitments-copy.md §14 (and the
// explainer's first two paragraphs, §7.1), word for word, but for the ones marked "draft", which
// are listed in the copy file as drafts for Atif's review. Each string is a whole sentence, for
// translation (docs/brand.md). Never a lender or a credit bureau by name, never a word about the
// state of anyone's own record (spec #205, out of scope).

import {
	CCRIS_PARTICIPANTS,
	CCRIS_REPORT,
	ECCRIS_FAQ,
} from "#/commitments/sources";
import { formatDate } from "#/site/language";

/** What every guide page shares: its sources' heading, licence line and updated line. */
export const GUIDE_TEXT = {
	/** The education pages' word (src/education/wording.ts). */
	sources: "Sources",
	/**
	 * The licence line, as the education pages have theirs. Draft (#224): a guide has no rules, so
	 * it names the text only (docs/licence.md).
	 */
	licence: ["This text is shared under ", "CC BY 4.0", "."],
	/** The education pages' words (src/education/wording.ts). */
	updated: (iso: string) => `Page updated ${formatDate(iso, "en")}.`,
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
	/** The sources' titles, each after its publisher in a source note, linked, with its checked date. */
	sources: {
		report: CCRIS_REPORT.title.en,
		faq: ECCRIS_FAQ.title.en,
		participants: `${CCRIS_PARTICIPANTS.title.en}, ${formatDate(CCRIS_PARTICIPANTS.dated, "en")}`,
	},
} as const;

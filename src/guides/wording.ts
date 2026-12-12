// The Guides pages' words (#224, #225, #334, spec #205 "Guides pages"): "What is CCRIS?" and "How
// loan interest works", in the Loans and credit group, and "How tax relief works" under Deductions
// (docs/research/tax-relief-copy.md §15). Every string is the approved copy,
// docs/research/commitments-copy.md §14 (and the explainer's first two paragraphs, §7.1) and §15,
// word for word, but for the ones marked "draft", which are listed in the copy file as drafts for
// Atif's review. Each string is a whole sentence, for translation (docs/brand.md). Never a lender or
// a credit bureau by name, never a word about the state of anyone's own record (spec #205, out of
// scope).

import { LATEST_YEAR } from "#/breakdown/years";
import { flatExample } from "#/commitments";
import { formatRinggit, formatBasisPoints as percent } from "#/design-system";
import { PAGE as TAX_PAGE } from "#/tax/wording";
import { guideMoney, guideRate, reliefsGuideFigures } from "./relief-example";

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

/**
 * "How tax relief works" (#334, tax-relief-copy.md §15), under Guides: Deductions. Every figure is
 * the latest year's, worked out by `reliefsGuideFigures` from the year's rules (the limits, the
 * rebate and the donations' share from the year files, the tax from Salary's `annualTax()`), never
 * typed in: RM 59,000, RM 2,490, RM 110, RM 660 and RM 200 for 2026, as the LHDN check confirmed.
 * Nothing from a Budget that isn't law, and no advice: it says how the working goes, not what to do.
 */
export const RELIEFS = (() => {
	const f = reliefsGuideFigures(LATEST_YEAR);
	const rm = guideMoney;
	return {
		title: "How tax relief works",
		ways: {
			heading: "Three ways tax comes down",
			relief: `A tax relief is taken off your income for the year before the tax is worked out, so your chargeable income is lower. Each kind has its own limit, such as ${rm(f.lifeInsuranceCap)} for life insurance.`,
			rebate: `A rebate is taken off the tax itself, ringgit for ringgit. The common ones are ${rm(f.rebate)} when chargeable income is ${rm(f.rebateUpTo)} or less, and zakat. Rebates can bring the tax down to zero, but not below: the rest isn't refunded.`,
			donation: `A donation to a body LHDN has approved is taken off even earlier, before reliefs, up to ${guideRate(f.donationShareBp)} of your income for the year. A donation to the government has no limit. Donations only count when you file.`,
		},
		example: {
			heading: `The same ${rm(f.amount)}, three ways`,
			base: `With ${f.year} rules, and counting only the reliefs PCB already counts, someone single earning ${rm(f.salary)} a month has chargeable income of ${rm(f.chargeable)} and tax of ${rm(f.tax)} for the year.`,
			relief: `${rm(f.amount)} more of tax relief lowers the tax by ${rm(f.lessByRelief)}, because the rate on the top part of their chargeable income is ${guideRate(f.rateBp)}.`,
			donation: `${rm(f.amount)} to an approved body lowers it by the same ${rm(f.lessByDonation)}.`,
			rebate: `${rm(f.amount)} of zakat lowers it by ${rm(f.lessByZakat)}.`,
			edge: `Near ${rm(f.rebateUpTo)} it's different. On chargeable income of ${rm(f.edge.from)} the tax is ${rm(f.edge.taxFrom)}. ${rm(f.amount)} of relief brings it to ${rm(f.edge.to)}, where the ${rm(f.rebate)} rebate applies, so the tax falls to ${rm(f.edge.taxTo)}: ${rm(f.edge.less)} less.`,
		},
		order: {
			heading: "The order it's worked out in",
			/** The steps, in order, as a numbered list. */
			steps: [
				"Income for the year: salary, bonus, allowances and any other income.",
				`Less donations: to approved bodies, up to ${guideRate(f.donationShareBp)} of that income, and to the government.`,
				"Less tax reliefs, each up to its own limit. What's left is chargeable income.",
				"Tax at the year's rates.",
				`Less rebates, such as ${rm(f.rebate)} and zakat.`,
				"Compared with the PCB taken during the year: the difference comes back as a refund, or is paid as a balance.",
			],
			petawang:
				"Petawang's Tax relief page starts from your salary only, without bonus, allowances or other income.",
		},
		pcb: {
			heading: "What PCB already counts, and Form TP1",
			counts: `Monthly PCB already counts relief for yourself, for a spouse with no income, for each child, and for EPF up to ${rm(f.epfCap)}.`,
			tp1: "Most other reliefs, and zakat paid outside payroll, can be given to your employer on Form TP1. PCB then counts them each month, so less tax is taken during the year instead of coming back after it.",
			same: "Form TP1 is a choice. The tax for the year is the same either way. Donations can't go on it.",
		},
		when: {
			heading: "When reliefs are claimed",
			filing:
				"Reliefs not given on Form TP1 are claimed when you file your return for the year: Form BE for most employees, on LHDN's MyTax portal.",
			/** 30 April, hedged (Atif, decision 5): LHDN announces each year's dates. */
			dates:
				"LHDN opens e-Filing for each year's return early in the next year, usually around March, and announces the dates. For employees, the return is usually due by 30 April, as LHDN announces each year.",
			/** PCB as final tax (s.77C): in the guide only, never on the page (Atif, decision 4). */
			finalTax:
				"If your only income is your salary from one employer, with PCB taken every month, you can choose not to file. PCB is then your final tax, and reliefs not on Form TP1, donations and any refund aren't counted.",
		},
		receipts: {
			heading: "Keeping receipts",
			text: "Keep receipts and other proof for 7 years after the end of the year they're for. LHDN can ask to see them, and a relief without proof can be disallowed (Income Tax Act 1967, s.82A(1)).",
		},
		petawang: {
			heading: "What Petawang does",
			/** The Tax relief page's own line (copy §2 `page.onlyWorking`, Atif's rule, #303). */
			text: TAX_PAGE.onlyWorking,
		},
		toTool: "See your reliefs against each limit on Tax relief",
	} as const;
})();

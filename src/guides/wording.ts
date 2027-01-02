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
import type { FirmRegister, FirmSection } from "./check-a-firm";
import { guideMoney, guideRate, reliefsGuideFigures } from "./relief-example";
import type { SavingsKind } from "./savings-kinds";
import {
	ASNB_FIXED_PRICE,
	EMERGENCY_CASH,
	PIDM_LIMIT,
} from "./savings-sources";
import {
	less,
	TAX_WALKTHROUGH_EXAMPLE,
	type WalkStep,
	type WalkthroughFigures,
	walkthroughFigures,
} from "./tax-walkthrough";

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
	/** A source with only a Malay page (Tabung Haji's, #308): the English page says so. */
	malayOnly: (title: string): string => `${title} (in Malay)`,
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

/** A sentence that ends in a link to a register or record: its words, then the link's words. */
export interface Linked {
	text: string;
	link: string;
}

/** A fact about a kind: a sentence, or a sentence that ends in a link (`KIND_SOURCES`). */
export type Fact = string | Linked;

/** One kind's words on "Kinds of savings and investments" (#308). */
export interface KindWords {
	/** Its name and line, as What you own's picker names it (copy §9). */
	name: string;
	line: string;
	whatItIs: string;
	value: string;
	oversight: string;
	takingOut: string;
	/** Only where the scheme, or the SC's list, says it: in its own words, never Petawang's. */
	shariah?: Fact;
	taxRelief: string;
	record: Fact;
	/** The register to check, as copy §9's "check" line for the kind. */
	check?: Linked;
}

/**
 * "Doesn't count for tax relief.": LHDN's list of reliefs names none of these kinds (`LHDN_RELIEFS`;
 * docs/research/data/tax-ya2026.json). Property's line says what of it can (CR308-1).
 */
const NO_RELIEF = "Doesn't count for tax relief.";

/** "Is the bank licensed? Bank Negara Malaysia's list" (copy §9, bank's check line). */
const BANK_CHECK = {
	text: "Is the bank licensed?",
	link: "Bank Negara Malaysia's list",
} as const;
/** "Check a firm: the Securities Commission's Investment Checker" (copy §9). */
const FIRM_CHECK = {
	text: "Check a firm:",
	link: "the Securities Commission's Investment Checker",
} as const;
/** PIDM's limit, as the bank account's and fixed deposit's lines give it. */
const pidmLimit = formatRinggit(PIDM_LIMIT.amount);

/**
 * "Kinds of savings and investments" (#308, #301's resolution), the first page of the Guides'
 * "Savings and investments" group. Every string is a draft for Atif's review (copy §16), but for
 * the kinds' names and lines, the access groups and their notes, and the "check" lines, which are
 * copy §9 and §4 word for word. No rate, dividend or distribution figure, never two schemes side by
 * side, no "best", and no platform, app or firm named (#301; the guide's tests hold all three).
 * Shariah status only in a scheme's own words, with its source. Tax relief is named as a fact.
 * TODO(#326): link "tax relief" to the Tax relief page (/tax-relief) once #326 ships it.
 */
export const SAVINGS = {
	title: "Kinds of savings and investments",
	intro: [
		"Fourteen kinds of savings, investments and things people own, grouped by when the money can be used. For each: what it is, what moves its value, who oversees or protects it, when money can be taken out, whether it counts for tax relief, and where its own record is published.",
		"Petawang doesn't compare the kinds, show their rates or suggest any of them. Each register and record is linked on its publisher's own site.",
	],
	/** The heading of the list of links to the access groups, after the intro (copy §16.1). */
	contents: "On this page",
	/**
	 * After a kind's "Where to check" line (#321, copy §26, draft; QA321-2): the words before the
	 * link to "How to check a firm or scheme", whose own words (its title) end the line.
	 */
	checkGuide: "More on each register:",
	/**
	 * After EPF's "Taking money out" line (#321, copy §26, owner approved the link, 2026-12-14;
	 * wording draft): the words before the link to "Your EPF accounts" on the EPF page, whose own
	 * words (the Guides' name for it) end the line.
	 */
	accountsGuide: "More on each account:",
	/** The facts' names, the same for every kind. */
	labels: {
		whatItIs: "What it is",
		value: "What moves its value",
		oversight: "Who oversees or protects it",
		takingOut: "Taking money out",
		shariah: "Shariah status",
		taxRelief: "Tax relief",
		record: "Its own record",
		check: "Where to check",
	},
	/** The access groups and their notes (copy §4, word for word). */
	groups: {
		now: {
			heading: "Available now",
			note: "Money you could take out or sell within days.",
		},
		set: {
			heading: "Set purposes or later",
			note: "Can be used for set purposes, such as housing or education, or after a wait.",
		},
		locked: {
			heading: "Locked until 55 or 60",
			note: "Can't be taken out until 55 or 60, except in cases the scheme sets.",
		},
		things: {
			heading: "Property and things",
			note: "Worth what you could sell them for, at your own estimate.",
		},
	},
	/**
	 * The national figure under "Available now" (#301; source check row 28): BNM's survey, never
	 * FEN's, as a dated fact about the country and never a measure of the reader.
	 */
	emergencyCash: (() => {
		const { amount, share, earlierYear, earlierShare, source } = EMERGENCY_CASH;
		return `In Bank Negara Malaysia's ${source.title.en}, ${share}% of Malaysians reported difficulty getting ${formatRinggit(amount)} in emergency cash (${earlierYear}: ${earlierShare}%). A national figure, not a measure of anyone's own savings.`;
	})(),
	kinds: {
		bank: {
			name: "Bank account",
			line: "Savings or current account",
			whatItIs: "Money in a savings or current account at a bank.",
			value:
				"The interest or profit the bank pays, at a rate it sets and can change.",
			oversight: `Banks are licensed by Bank Negara Malaysia (BNM). PIDM protects deposits up to ${pidmLimit} per depositor at each member bank, with Islamic and conventional deposits protected separately.`,
			takingOut: "Any day.",
			taxRelief: NO_RELIEF,
			record:
				"BNM publishes the average savings deposit rates of banks each month, in its Monthly Highlights and Statistics. Each bank states its own rates.",
			check: BANK_CHECK,
		},
		asnb: {
			name: "ASNB unit trust",
			line: "ASB, ASM and other ASNB funds",
			whatItIs: `Units in a fund run by Amanah Saham Nasional Berhad (ASNB). Fixed-price funds stay at ${formatRinggit(ASNB_FIXED_PRICE.amount)} a unit and pay a yearly distribution. Variable-price funds are priced at their net asset value, which moves with what the fund holds.`,
			value:
				"For a fixed-price fund, the distribution ASNB declares once a year, added to the account as new units. For a variable-price fund, the price of its units.",
			oversight:
				"The Securities Commission Malaysia (SC) regulates unit trusts. PIDM doesn't protect unit trusts.",
			takingOut:
				"Units in a fixed-price fund are bought back on the spot, with no charge. In funds that take EPF's Members Investment Scheme, units bought through it are paid back to EPF.",
			shariah: {
				text: "ASNB says the national and state fatwa councils have ruled its unit trust funds, and their dividends and bonuses, harus (permissible):",
				link: "Ruling on ASB/ASN Investments",
			},
			taxRelief: NO_RELIEF,
			record: "Each fund's page on ASNB's site lists its recent distributions.",
		},
		th: {
			name: "Tabung Haji",
			line: "Savings with Lembaga Tabung Haji",
			whatItIs:
				"Savings by Muslims with Lembaga Tabung Haji (TH), mainly towards the hajj.",
			value:
				"The profit distribution TH declares once a year, after its accounts are audited and zakat is paid on depositors' behalf.",
			oversight:
				"Section 24 of the Tabung Haji Act 1995 gives a Government guarantee of payments: withdrawals the fund can't meet are paid from the Consolidated Fund.",
			takingOut:
				"Savings can be taken out. To keep a place in the hajj queue, a depositor keeps the balance TH sets.",
			taxRelief: NO_RELIEF,
			record:
				"Under section 22 of the Tabung Haji Act 1995, TH may declare a profit distribution for a year once it has ended, with the Minister's approval.",
		},
		unittrust: {
			name: "Unit trust",
			line: "Other unit trust funds",
			whatItIs:
				"Units in a fund that pools many people's money to buy shares, bonds, sukuk or money market instruments.",
			value:
				"The fund's price per unit, its net asset value, which goes up and down with what the fund holds.",
			oversight:
				"The SC regulates unit trust funds and the firms that offer them. PIDM doesn't protect unit trusts.",
			takingOut: "Units are sold back to the fund at its price per unit.",
			shariah: {
				text: "Petawang doesn't label funds. Shariah-compliant securities are listed by the SC's Shariah Advisory Council:",
				link: "List of Shariah-Compliant Securities",
			},
			taxRelief: NO_RELIEF,
			record: "Each fund publishes its own price per unit and reports.",
			check: FIRM_CHECK,
		},
		shares: {
			name: "Shares, ETFs or REITs",
			line: "On Bursa Malaysia or abroad",
			whatItIs:
				"A part of a company, a fund or a property trust, bought and sold on a stock exchange.",
			value:
				"The price, which changes every trading day, and any dividends or distributions paid.",
			oversight:
				"The SC regulates the capital market and supervises its exchanges. Malaysian shares are listed on Bursa Malaysia. PIDM doesn't protect stocks and shares.",
			takingOut: "Sold on the exchange, on a trading day.",
			shariah: {
				text: "The SC's Shariah Advisory Council lists the Shariah-compliant securities on Bursa Malaysia:",
				link: "List of Shariah-Compliant Securities",
			},
			taxRelief: NO_RELIEF,
			record: "The exchange publishes prices every trading day.",
			check: FIRM_CHECK,
		},
		gold: {
			name: "Gold",
			line: "Bars, coins or a gold account",
			whatItIs: "Gold you hold, or gold kept for you in an account.",
			value: "The price of gold, for the grams held.",
			oversight: "PIDM doesn't protect gold-related investments or accounts.",
			takingOut: "Sold at the price a buyer offers.",
			taxRelief: NO_RELIEF,
			record:
				"No public body publishes the value of gold you hold: the price is the buyer's or the account's own.",
		},
		fd: {
			name: "Fixed deposit",
			line: "Money placed for a fixed time",
			whatItIs: "Money placed with a bank for a fixed time at a fixed rate.",
			value:
				"The interest or profit agreed when it's placed, paid at maturity or along the way.",
			oversight: `As a bank account: banks are licensed by BNM, and PIDM protects deposits up to ${pidmLimit} per depositor at each member bank, interest or profit included.`,
			takingOut:
				"At maturity. Taking it out early can cost some of the interest or profit.",
			taxRelief: NO_RELIEF,
			record:
				"BNM publishes the average fixed deposit rates of banks for each term every month, in its Monthly Highlights and Statistics.",
			check: BANK_CHECK,
		},
		sspn: {
			name: "SSPN",
			line: "Education savings with PTPTN",
			whatItIs: "Savings for a child's higher education, run by PTPTN.",
			value: "The dividend PTPTN declares once a year.",
			oversight:
				"PTPTN (Perbadanan Tabung Pendidikan Tinggi Nasional) runs it.",
			takingOut:
				"Savings can be taken out. What's taken out in a year lowers what counts for that year's tax relief.",
			taxRelief:
				"What's put in, less what's taken out in the year, counts for tax relief, up to the limit LHDN sets.",
			record:
				"PTPTN announces each year's dividend, usually in the first half of the following year.",
		},
		epf: {
			name: "EPF",
			line: "Persaraan, Sejahtera and Fleksibel",
			whatItIs:
				"Retirement savings with the Employees Provident Fund (EPF), from the employee's and the employer's contributions and any voluntary ones. Under 55 they're kept in three accounts: Akaun Persaraan, Akaun Sejahtera and Akaun Fleksibel.",
			value:
				"Contributions, and the dividend EPF declares once a year, at the same rate on every account.",
			oversight: "EPF runs it under the Employees Provident Fund Act 1991.",
			takingOut:
				"Akaun Fleksibel: any time, on EPF's terms. Akaun Sejahtera: for set purposes such as housing, education, health, insurance protection and the hajj, and at 50. Akaun Persaraan: from 55. Before 55, all three can also be taken out in cases EPF sets, such as disability, death or leaving the country. At 55 the savings in all three move to Akaun 55, which can then be taken out; new contributions go to Akaun Emas, which can be taken out from 60.",
			shariah:
				"Savings are kept as Simpanan Konvensional or Simpanan Shariah, as the member chooses, and EPF declares a dividend for each.",
			taxRelief:
				"What the employee contributes counts for tax relief, up to the limit LHDN sets.",
			record: "EPF publishes each year's dividend on its site.",
		},
		prs: {
			name: "PRS",
			line: "Private Retirement Scheme",
			whatItIs: "A voluntary retirement fund, open to anyone aged 18 and over.",
			value:
				"The price of the funds chosen. PRS funds have no guarantee and no minimum dividend.",
			oversight:
				"The SC regulates PRS. The Private Pension Administrator (PPA) keeps each member's central record.",
			takingOut:
				"70% of each contribution stays until 55. The other 30% can be taken out once a year, from a year after joining, with an 8% tax penalty, or without one for housing or healthcare.",
			shariah:
				"Funds are offered as conventional or Shariah-based, as the member chooses.",
			taxRelief:
				"What's put in counts for tax relief, up to the limit LHDN sets.",
			record:
				"Each fund's price is published by its provider, and PPA sends each member a yearly statement.",
			check: {
				text: "PRS providers:",
				link: "the Private Pension Administrator's list",
			},
		},
		property: {
			name: "Property",
			line: "House, flat or land",
			whatItIs:
				"A home or land you own, at your own estimate of what it would sell for today.",
			value: "What a buyer would pay. No public body values a single property.",
			oversight:
				"Ownership is registered on its title at the land office. No scheme protects its value.",
			takingOut:
				"By selling it, which usually takes months and has costs such as legal fees and stamp duty.",
			// LHDN's relief for first-home loan interest (`LHDN_RELIEFS`, s.46B; CR308-1): sale and
			// purchase agreements from 1 January 2025 to 31 December 2027, so checked again by YA2027.
			taxRelief:
				"Its value doesn't count for tax relief. Interest on a loan for a first home whose sale and purchase agreement was signed from 2025 to 2027 can count, for a home within LHDN's price limits and up to the amount LHDN sets. A gain on selling it can be taxed, as real property gains tax (RPGT).",
			record: "Its title, at the land office.",
		},
		vehicle: {
			name: "Vehicle",
			line: "Car or motorbike",
			whatItIs:
				"A car or motorbike you own, at your own estimate of what it would sell for today.",
			value:
				"Its age, its condition and the market for used vehicles. It usually loses value over time.",
			oversight: "No public body publishes vehicle values or protects them.",
			takingOut: "By selling it, less any loan still owed on it.",
			taxRelief: NO_RELIEF,
			record:
				"For a private car, the market value on its insurance or takaful renewal notice: BNM has required insurers and takaful operators to give it since 2011.",
		},
		otherinvest: {
			name: "Other investment",
			line: "Anything not listed above",
			whatItIs:
				"An investment not in this list, such as crypto or a share in a private business.",
			value: "Whatever its own market or a buyer sets, at your own estimate.",
			oversight:
				"Depends on what it is. The SC regulates digital asset exchanges and lists those registered with it. Crypto isn't legal tender, and no deposit protection covers it.",
			takingOut:
				"Depends on what it is: some can be sold within days, others can take years.",
			taxRelief:
				"Depends on what it is: LHDN's list of reliefs names each kind that counts.",
			record: {
				text: "The SC lists the registered digital asset exchanges:",
				link: "List of Registered Digital Asset Exchanges",
			},
			check: {
				text: "Before you pay anyone:",
				link: "the Securities Commission's Investor Alert List",
			},
		},
		other: {
			name: "Other thing you own",
			line: "Jewellery, money lent and more",
			whatItIs: "Something else you could sell, or money someone owes you.",
			value:
				"What it would sell for, or what's still owed to you, at your own estimate.",
			oversight: "No scheme protects it, and money lent may not be paid back.",
			takingOut: "By selling it, or when the money is paid back.",
			taxRelief: NO_RELIEF,
			record: "None beyond your own estimate.",
		},
	} satisfies Record<SavingsKind, KindWords>,
} as const;

/** A register on "How to check a firm or scheme" (#321): its name, what it tells you, and its link's words. */
export interface RegisterWords {
	name: string;
	text: string;
	link: string;
}

/**
 * "How to check a firm or scheme" (#321, #301's resolution), in the Guides' "Savings and
 * investments" group: each public register and what it tells you, by the body that keeps it, then
 * the warning signs the SC and BNM describe, quoted in their own words (`check-a-firm.ts`), never
 * Petawang's. Every string is a draft for Atif's review (copy §26). No firm, platform or app is
 * named, not even as an example; registers are linked, never copied; no checklist of Petawang's own.
 */
export const CHECK_FIRM = {
	title: "How to check a firm or scheme",
	intro: [
		"Malaysia's regulators and other public bodies keep registers of the firms they license or protect, and lists of firms and schemes found operating without a licence. This page says what each one tells you, and links to it on its publisher's own site.",
		"Petawang doesn't check firms, keep a list of its own or name any firm. A register shows what its publisher knows on the day you look.",
	],
	sections: {
		sc: {
			heading: "Investments: the Securities Commission",
			note: "The Securities Commission Malaysia (SC) regulates the capital market, including unit trusts, private retirement schemes and shares, and the firms and people that deal in them.",
			registers: {
				checker: {
					// As the SC's page heads it, with its Malay name, which the page marks as Malay.
					name: "Investment Checker (Semak Sebelum Labur)",
					text: "Whether a person or firm is licensed or registered by the SC to offer, promote or sell capital market products and services in Malaysia. A search also shows names on the SC's Investor Alert List.",
					link: "The SC's Investment Checker",
				},
				licensed: {
					name: "Licensed and registered persons",
					text: "The SC's public register of the firms and people it licenses or registers, and those it did in the past, so the public can tell whether they're dealing with one.",
					link: "The SC's register of licensed and registered persons",
				},
				alerts: {
					name: "Investor Alert List",
					text: "Firms, people and websites the SC has found to be unauthorised, including possible clones that pretend to be a legitimate firm. The SC says the list isn't complete, and that investing through an unauthorised firm or person isn't protected under Malaysia's securities laws.",
					link: "The SC's Investor Alert List",
				},
				shariah: {
					name: "List of Shariah-Compliant Securities",
					text: "The shares and other investments listed on Bursa Malaysia that the SC's Shariah Advisory Council has classified as Shariah-compliant. The council approves the list periodically.",
					link: "The SC's List of Shariah-Compliant Securities",
				},
			},
		},
		bnm: {
			heading: "Banks, insurers and takaful: Bank Negara Malaysia",
			note: "Bank Negara Malaysia (BNM) licenses banks, insurers and takaful operators, money changers and remittance services. BNM says only those it licenses may offer these financial services in Malaysia. Investments in the capital market are regulated by the SC.",
			registers: {
				directories: {
					name: "Directories of financial service providers",
					text: "Every financial service provider BNM has licensed, approved or registered: banks, insurers and takaful operators, development financial institutions, payment service providers, money services businesses and more.",
					link: "BNM's directories",
				},
				alerts: {
					name: "Financial Consumer Alert List",
					text: "Firms and schemes that may falsely claim to be licensed, authorised or regulated by BNM, added from the public's reports and BNM's checks of them. BNM says a firm or scheme that isn't on the list, or has been taken off it, isn't necessarily licensed or regulated by BNM.",
					link: "BNM's Financial Consumer Alert List",
				},
			},
		},
		pidm: {
			heading: "Deposit protection: PIDM",
			note: `Perbadanan Insurans Deposit Malaysia (PIDM) protects deposits up to ${pidmLimit} per depositor at each member bank. It doesn't protect investments such as unit trusts or shares.`,
			registers: {
				members: {
					name: "Member banks",
					text: "Every commercial bank and Islamic bank licensed in Malaysia is a PIDM member by law, and shows PIDM's sign at the entrance of its branches.",
					link: "PIDM's list of member banks",
				},
			},
		},
		ppa: {
			heading: "Private Retirement Schemes: PPA",
			note: "The SC regulates Private Retirement Schemes (PRS). The Private Pension Administrator (PPA) keeps each member's central record.",
			registers: {
				providers: {
					name: "PRS providers",
					text: "The firms that offer PRS funds, as PPA lists them, with how to contact each.",
					link: "PPA's list of PRS providers",
				},
			},
		},
	} satisfies {
		[S in FirmSection]: {
			heading: string;
			note: string;
			registers: Record<FirmRegister<S>, RegisterWords>;
		};
	},
	/**
	 * The page's licence line (CR321-7, an owner question, copy §26): the quoted warning signs are
	 * the SC's and BNM's, so CC BY 4.0 covers only Petawang's own text.
	 */
	licence: [
		"This text is shared under ",
		"CC BY 4.0",
		", except the warning signs quoted from the SC and BNM, which are theirs.",
	],
	signs: {
		heading: "Warning signs, in the regulators' words",
		intro:
			"The SC and BNM describe how scams and illegal schemes often look. They're quoted below in their own words. Petawang adds no list of its own.",
		/** Before the SC's "TIPU" lines. */
		tipu: "The promises the SC names, whose first letters spell TIPU, Malay for cheat:",
		/** Before the SC's characteristics: all but the one that names platforms (#301, PM321-1). */
		scList:
			"The signs the SC lists for current investment scams, leaving out one that names social media platforms:",
		scLink: "The SC's Beware of Scams page",
		bnmList: "What BNM says about scams and illegal investment schemes:",
		/**
		 * BNM's page, for its steps for anyone who has been scammed, which aren't quoted: only warning
		 * signs are (#301, CR321-2).
		 */
		bnmLink: "What BNM says to do if you've been scammed",
	},
} as const;

/**
 * "One year's tax, step by step" (spec #370, #371; copy §15 `guide.walk.*`): every string, with the
 * figures `walkthroughFigures` works out from the year's rules. The step sentences make claims a
 * later year could make untrue (the RM400 rebate doesn't apply, the result is a refund);
 * tax-walkthrough.test.ts checks each one for every year.
 */
function walkWords(f: WalkthroughFigures) {
	const rm = guideMoney;
	const rate = guideRate;
	const last = f.slices.length - 1;
	const slices: WalkStep[] = f.slices.map((s, k) => ({
		id: `slice-${k + 1}`,
		heading: `The ${rate(s.rateBp)} slice`,
		sentence:
			k === 0 && s.tax === 0
				? `The first ${rm(s.width)} is taxed at ${rate(s.rateBp)}, so it adds no tax.`
				: k === last && k > 0
					? `The last ${rm(s.width)} is the only part taxed at ${rate(s.rateBp)}: ${rate(s.rateBp)} of ${rm(s.width)} is ${rm(s.tax)}.`
					: `The ${k === 0 ? "first" : "next"} ${rm(s.width)} is taxed at ${rate(s.rateBp)}: ${rate(s.rateBp)} of ${rm(s.width)} is ${rm(s.tax)}.`,
		sums: [
			{ label: "This slice", value: rm(s.width) },
			{ label: "Rate", value: rate(s.rateBp) },
			{ label: "Tax on this slice", value: rm(s.tax) },
			{ label: "Tax so far", value: rm(s.taxSoFar), total: true },
		],
	}));
	const steps: WalkStep[] = [
		{
			id: "income",
			heading: "Income for the year",
			sentence:
				"12 months of salary plus the bonus make the income for the year.",
			sums: [
				{ label: `Salary, 12 × ${rm(f.salary)}`, value: rm(f.salaryYear) },
				{ label: "Bonus", value: rm(f.bonus) },
				{ label: "Income for the year", value: rm(f.income), total: true },
			],
		},
		{
			id: "donations",
			heading: "Less donations",
			sentence: `A donation to a body LHDN has approved comes off first, before any relief, up to ${rate(f.donationShareBp)} of income.`,
			sums: [
				{ label: "Income for the year", value: rm(f.income) },
				{ label: "Donation to an approved body", value: less(rm(f.donation)) },
				{ label: "After donations", value: rm(f.afterDonations), total: true },
			],
		},
		{
			id: "reliefs",
			heading: "Less tax reliefs",
			sentence:
				"Each relief comes off, up to its own limit. What's left is chargeable income, the amount the tax rates apply to.",
			sums: [
				{ label: "After donations", value: rm(f.afterDonations) },
				{ label: "Yourself", value: less(rm(f.reliefs.self)) },
				{
					label: `EPF, up to ${rm(f.reliefs.epfCap)}`,
					value: less(rm(f.reliefs.epf)),
				},
				{
					label: `SOCSO and EIS, up to ${rm(f.reliefs.socsoEisCap)}`,
					value: less(rm(f.reliefs.socsoEis)),
				},
				...(f.reliefs.lindung > 0
					? [
							{
								label: `LINDUNG 24 Jam, up to ${rm(f.reliefs.lindungCap)}`,
								value: less(rm(f.reliefs.lindung)),
							},
						]
					: []),
				{
					label: `Life insurance, up to ${rm(f.reliefs.lifeInsuranceCap)}`,
					value: less(rm(f.reliefs.lifeInsurance)),
				},
				{ label: "Chargeable income", value: rm(f.chargeable), total: true },
			],
		},
		{
			id: "bands",
			heading: "Cut into the year's bands",
			sentence:
				"Chargeable income is cut into slices, one for each band of the year's rates. Each rate applies only to the slice inside its band, never to the whole amount.",
			sums: f.slices.map((s, k) => ({
				label: `${k === 0 ? "First" : k === last ? "Last" : "Next"} ${rm(s.width)}`,
				value: rate(s.rateBp),
			})),
		},
		...slices,
		{
			id: "added",
			heading: "The slices added up",
			sentence:
				"Added together, the tax on each slice is the tax at the rates. No rebate has come off yet.",
			sums: [
				...f.slices.map((s) => ({
					label: `${rate(s.rateBp)} × ${rm(s.width)}`,
					value: rm(s.tax),
				})),
				{ label: "Tax at the rates", value: rm(f.taxAtRates), total: true },
			],
		},
		{
			id: "rebates",
			heading: "Less rebates",
			sentence: `A rebate comes off the tax itself, ringgit for ringgit, and zakat is one. The ${rm(f.rebate.amount)} rebate doesn't apply here, because it's only for chargeable income of ${rm(f.rebate.upTo)} or less.`,
			sums: [
				{ label: "Tax at the rates", value: rm(f.taxAtRates) },
				{ label: "Zakat", value: less(rm(f.zakat)) },
				{ label: "Tax for the year", value: rm(f.taxForYear), total: true },
			],
		},
		{
			id: "pcb",
			heading: "Compared with PCB",
			sentence:
				"Without Form TP1, the PCB taken each month counted only relief for yourself and for EPF. The donation, life insurance, SOCSO and EIS, and zakat weren't counted, so more was taken than the year's tax. The difference is a refund, paid after the return is filed. If PCB had been less than the year's tax, the difference would be a balance, paid on filing.",
			sums: [
				{
					// Draft (CR443-4): the 12 deductions, about the month each.
					label: `PCB on salary, 12 months of about ${rm(f.pcbMonth)}`,
					value: rm(f.pcbOnSalary),
				},
				{ label: "PCB on the bonus", value: rm(f.pcbOnBonus) },
				{ label: "PCB taken in the year", value: rm(f.pcbForYear) },
				{ label: "Tax for the year", value: less(rm(f.taxForYear)) },
				{ label: "Refund", value: rm(f.refund), total: true },
			],
			/** LHDN's client charter (#360), checked on hasil.gov.my on 13 December 2026. */
			small:
				"LHDN's client charter gives 30 working days to pay a refund after an e-Filed return, and 90 after a paper one, when filed by the deadline. (Source: LHDN, Tax refund, checked 13 December 2026.)",
		},
	];
	return {
		heading: "One year's tax, step by step",
		intro: `Follow one year's tax as it's worked out. The example is someone single, aged ${TAX_WALKTHROUGH_EXAMPLE.age}, who earns ${rm(f.salary)} a month and gets a ${rm(f.bonus)} bonus, under ${f.year} rules.`,
		counter: (n: number, total: number) => `Step ${n} of ${total}`,
		back: "Back",
		next: "Next",
		again: "Start again",
		/** What the live region reads on Back or Next, before the step's sentence. */
		announce: (n: number, total: number, heading: string) =>
			`Step ${n} of ${total}, ${heading}.`,
		textVersion: "See every step as text",
		// The size button (#375): its label names the size shown; its name adds what a press does.
		size: {
			zoomed: "Zoomed in size",
			actual: "Actual size",
			toActual: "Switch to actual size.",
			toZoomed: "Switch to zoomed in size.",
		},
		/** Its last sentence is a draft (CR443-4). */
		note: `Example figures under ${f.year} rules. PCB on the bonus is shown as the extra tax for the year that the bonus brings, which is how LHDN's method works it out at this salary. PCB on salary is the 12 deductions LHDN's method makes, each rounded up to 5 sen; a real payslip can still differ slightly.`,
		/** The Tax relief line (#361), under the walkthrough. */
		petawang:
			"Petawang's Tax relief page starts from the pay you enter on Salary, without bonus or other income.",
		steps,
		/** The drawing's labels (#372): visual only, every figure is in the sums too. */
		drawing: {
			key: "In the drawing",
			income: "Salary and bonus",
			afterDonations: "After donations",
			chargeable: "Chargeable income",
			donation: "Donation",
			reliefs: "Reliefs",
			zakat: "Zakat",
			taxSoFar: "Tax so far",
			atRates: "Tax at the rates",
			year: "Tax for the year",
			notYet: "not worked out yet",
			pcb: "PCB taken in the year",
			refund: "Refund",
			share: (pct: string, income: string) => `${pct} of ${income}`,
			shareBefore: (pct: string, income: string) =>
				`${pct} of ${income}, before rebates`,
		},
	};
}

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
			rebate: `A rebate is taken off the tax itself, ringgit for ringgit. The common ones are ${rm(f.rebate)} when chargeable income is ${rm(f.rebateUpTo)} or less, and zakat. Rebates can bring the tax down to zero, but not below: the rest isn't refunded. Every kind of zakat you pay in the year counts together, fitrah included, when you have the receipt.`,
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
		walk: walkWords(walkthroughFigures(LATEST_YEAR)),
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

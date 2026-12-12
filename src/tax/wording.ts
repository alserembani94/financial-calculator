// Tax relief: each relief's name, hint and kinds (#325), from docs/research/tax-relief-copy.md §8
// (#298), word for word, but for the lines marked draft. Names and hints are kept by text id, not
// by relief id, so a year can use another wording of one relief (childcare's care centres from
// 2026) by naming it in that year's list (./reliefs.ts), without a code change. Every figure comes
// from the year file through `HintFacts` or a kind's cap; none is typed here.

import type { Sen } from "../breakdown/money";
import { formatRinggit } from "../design-system/lib/money";

/** The figures a hint can say: the year, the relief's limit, and the limit it spills into. */
export interface HintFacts {
	year: number;
	/** The relief's limit (0 where it has none, such as donations). */
	cap: Sen;
	/** The limit it can also use (voluntary EPF into life insurance's), or 0. */
	overflowCap: Sen;
}

const ringgit = (sen: Sen) => formatRinggit(sen, { whole: true });

/** One relief's words: what each entry of `RELIEFS` has. */
export interface ReliefWords {
	readonly name: string;
	readonly hint: string | ((f: HintFacts) => string);
	readonly note?: string;
	readonly answer?: string;
}

/**
 * Each relief's words, by text id. `hint` is a function where it says a figure. `note` and
 * `answer` are only where the copy has them: a fact under the tile, and the yes answer of a
 * relief that takes no amount (#293).
 */
export const RELIEFS = {
	medical: {
		name: "Medical treatment",
		hint: "For you, your spouse or your child: serious illness, fertility, vaccination, dental, check-ups and mental health, and a child's learning disability.",
	},
	parentsMedical: {
		name: "Parents' and grandparents' care",
		hint: "Medical treatment, special needs and carer costs. Money for their living costs doesn't count.",
	},
	educationSelf: {
		name: "Course fees for yourself",
		hint: "Fees for your own studies at a recognised institution or body.",
	},
	lifestyle: {
		name: "Books, gadgets and internet",
		hint: "Books, magazines and newspapers, a computer, phone or tablet for your own use, internet in your name, and self-enrichment courses. For you, your spouse or your child.",
	},
	sports: {
		name: "Sports",
		hint: "Equipment, facility rental, competition fees, and gym or training fees. For you, your spouse, your child or your parents.",
	},
	/** Childcare to 2025: TASKA and TADIKA only. */
	childcareTaskaTadika: {
		name: "Childcare",
		hint: "Fees at a registered TASKA or TADIKA for a child 6 or under.",
	},
	/** Childcare from 2026: care centres too, to age 12. */
	childcareWithCareCentres: {
		name: "Childcare",
		hint: "Fees at a registered TASKA or TADIKA for a child 6 or under, or at a registered care centre for a child 12 or under.",
	},
	/** Life insurance to 2025: you and your spouse. */
	lifeInsuranceSelfSpouse: {
		name: "Life insurance or family takaful",
		hint: "Premiums for you or your spouse, for policies not on Commitments.",
	},
	/** Life insurance from 2026: your child too. */
	lifeInsuranceWithChild: {
		name: "Life insurance or family takaful",
		hint: "Premiums for you, your spouse or your child, for policies not on Commitments.",
	},
	educationMedicalInsurance: {
		name: "Medical or education insurance",
		hint: "Premiums for you, your spouse or your child, for policies not on Commitments. For a medical rider, only the rider's premium counts.",
	},
	sspn: {
		name: "SSPN savings",
		hint: "Deposits in the year less withdrawals, for your own child. Withdrawals for the child's higher education don't reduce it.",
		note: "The limit is the same however many children. A married couple assessed separately: only one of them can claim it.",
	},
	prsDeferredAnnuity: {
		name: "Private Retirement Scheme (PRS)",
		hint: "Contributions to a PRS, and deferred annuity premiums.",
	},
	voluntaryEpf: {
		name: "Voluntary EPF",
		hint: (f: HintFacts) =>
			`Shares the EPF relief's ${ringgit(f.cap)} with the EPF from your salary. Above that, it can use life insurance's ${ringgit(f.overflowCap)}.`,
	},
	donations: {
		name: "Donations",
		hint: "Money given to a body LHDN has approved, or to the government. Only counted when you file.",
		note: "Money given to a person, or to a fund LHDN hasn't approved, doesn't count. Keep the official receipt.",
	},
	disabledSelf: {
		name: "You're a registered disabled person (OKU)",
		hint: "Registered with the Department of Social Welfare (JKM). On top of the relief for yourself.",
		answer: "Yes, I'm registered",
	},
	disabledSpouse: {
		name: "Your spouse is a registered disabled person (OKU)",
		hint: "Only where spouse relief applies: your spouse has no income, or you're assessed jointly.",
		answer: "Yes, registered",
	},
	supportingEquipment: {
		name: "Equipment for a disabled family member",
		hint: "Basic supporting equipment for you, your spouse, your child or a parent who is disabled.",
	},
	breastfeeding: {
		name: "Breastfeeding equipment",
		hint: "For a working mother with a child 2 or under. Not claimed in the year right after a claim.",
	},
	/** EV charging and composters, to 2025. */
	evCompost: {
		name: "EV charger or composter",
		hint: "Buying, installing, renting or subscribing to EV charging at home, or buying a household food-waste composter.",
		// Draft: the copy's note, with only the composter, which is all 2025 has.
		note: "A composter can be claimed in one year only while the relief runs.",
	},
	/** EV charging, composters, food-waste grinders and home CCTV, from 2026. */
	evCompostGrinderCctv: {
		name: "EV charger, composter, food-waste grinder or home CCTV",
		hint: "Buying, installing, renting or subscribing to EV charging at home, or buying a household food-waste composter or grinder, or home CCTV.",
		// Draft in the copy.
		note: "A composter, grinder or CCTV can be claimed in one year only while the relief runs.",
	},
	tourismAdmission: {
		name: "Tourist attractions and cultural events",
		hint: (f: HintFacts) =>
			`Entrance fees to tourist attractions, and tickets to cultural or arts events. Only in ${f.year}.`,
	},
	alimony: {
		name: "Alimony to a former wife",
		hint: (f: HintFacts) =>
			`Shares the ${ringgit(f.cap)} limit with spouse relief.`,
	},
} as const satisfies Record<string, ReliefWords>;

export type TextId = keyof typeof RELIEFS;

/**
 * The kinds a relief asks for (#293), by kind id: the year file's sub-limit ids, and the kinds
 * the copy adds with no sub-limit of their own. `name` is the add sheet's (copy §8): a kind with a
 * sub-limit says it, from the file. `short` has no limit, for a line that says the limit itself,
 * such as Limits used's "{kind}: its {cap} limit reached" (copy §9).
 */
export const KINDS = {
	seriousDisease: { name: "Serious illness", short: "Serious illness" },
	fertility: {
		name: "Fertility treatment, for a married couple",
		short: "Fertility treatment",
	},
	vaccination: {
		name: (cap: Sen) => `Vaccination, up to ${ringgit(cap)}`,
		short: "Vaccination",
	},
	dental: {
		name: (cap: Sen) => `Dental check-ups and treatment, up to ${ringgit(cap)}`,
		short: "Dental",
	},
	checkupMentalHealthTests: {
		name: (cap: Sen) =>
			`Full check-ups, mental health, disease-detection tests and self-test kits, up to ${ringgit(cap)}`,
		short: "Check-ups and tests",
	},
	learningDisabilityChild: {
		name: (cap: Sen) =>
			`A child's learning disability, 18 or under: diagnosis, early intervention or therapy, up to ${ringgit(cap)}`,
		short: "A child's learning disability",
	},
	parentsCare: {
		name: "Treatment, special needs or a carer",
		short: "Treatment, special needs or a carer",
	},
	parentsFullCheckupVaccination: {
		name: (cap: Sen) => `Full check-up or vaccination, up to ${ringgit(cap)}`,
		short: "Check-up or vaccination",
	},
	courseLawTechnical: {
		name: "A course up to degree level in law, accounting, Islamic finance, or a technical, vocational, industrial, scientific or technology field",
		short: "A course up to degree level",
	},
	coursePostgraduate: {
		name: "A master's degree or doctorate, any field",
		short: "A master's degree or doctorate",
	},
	upskilling: {
		name: (cap: Sen) =>
			`An up-skilling course recognised by the Department of Skills Development, up to ${ringgit(cap)}`,
		short: "Up-skilling courses",
	},
} as const;

export type KindId = keyof typeof KINDS;

/** The donation tile's two choices (#293). `percent` is the approved bodies' share, from the file. */
export const DONATION_CHOICES = {
	approvedBody: (percent: number) =>
		`To an LHDN-approved body (up to ${percent}% of your salary for the year)`,
	government: "To the government or a local council (no limit)",
} as const;

export type DonationChoiceId = keyof typeof DONATION_CHOICES;

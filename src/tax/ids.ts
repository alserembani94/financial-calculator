// Tax relief's ids alone (#327): which reliefs, kinds and donation choices there are, with nothing
// else. The saved record (./storage.ts) checks what it reads against these, and Salary's "Clear
// saved details" imports that record, so this stays light: no year file, no wording, so Salary's
// chunk doesn't carry the relief list.

import type { ZakatKind } from "#/commitments";
import type { DonationChoiceId, KindId } from "./wording";

/**
 * The kinds of zakat paid once (#656): Commitments' without zakat pendapatan, which is Salary's or
 * regular, and three that only come up here. Other zakat is last, for what none of them names.
 */
export const ONCE_KINDS = [
	"fitrah",
	"savings",
	"gold",
	"shares",
	"digital",
	"business",
	"epfWithdrawal",
	"arrears",
	"asnb",
	"other",
] as const;
export type OnceKind = (typeof ONCE_KINDS)[number];
const onceListed: Missing<Exclude<ZakatKind, "pendapatan">, OnceKind> = true;
void onceListed;

export const isOnceKind = (value: unknown): value is OnceKind =>
	(ONCE_KINDS as readonly unknown[]).includes(value);

/**
 * Whether how it's paid is asked (#626): the person always pays fitrah themselves, and ASNB takes
 * Class B's from the person's own units.
 */
export const asksPaid = (kind: OnceKind): boolean =>
	kind !== "fitrah" && kind !== "asnb";

/** The reliefs the page lists, in any year. */
export const RELIEF_IDS = [
	"medical",
	"parentsMedical",
	"educationSelf",
	"lifestyle",
	"sports",
	"childcare",
	"lifeInsurance",
	"educationMedicalInsurance",
	"sspn",
	"prsDeferredAnnuity",
	"voluntaryEpf",
	"donations",
	"disabledSelf",
	"disabledSpouse",
	"supportingEquipment",
	"breastfeeding",
	"evChargingCompost",
	"tourismAdmission",
	"alimony",
	"firstHomeLoanInterest",
] as const;
export type ReliefId = (typeof RELIEF_IDS)[number];

/**
 * The reliefs counted only through a Commitments line, never added on the page: a first home's
 * loan interest, from a house loan's row (#331).
 */
export const LINE_ONLY_RELIEFS = [
	"firstHomeLoanInterest",
] as const satisfies readonly ReliefId[];

export const isLineOnly = (id: ReliefId): boolean =>
	(LINE_ONLY_RELIEFS as readonly ReliefId[]).includes(id);

/**
 * A first home's price in the sale and purchase agreement (#292.1), as the house loan's row asks
 * it: up to RM500,000 ("low"), RM500,001 to RM750,000 ("mid"), or above RM750,000 ("high"), which
 * has no relief.
 */
export const HOUSE_PRICES = ["low", "mid", "high"] as const;
export type HousePrice = (typeof HOUSE_PRICES)[number];

export const isHousePrice = (value: unknown): value is HousePrice =>
	(HOUSE_PRICES as readonly unknown[]).includes(value);

/** Every kind a relief asks for (./wording.ts `KINDS`), each once. */
export const KIND_IDS = [
	"seriousDisease",
	"fertility",
	"vaccination",
	"dental",
	"checkupMentalHealthTests",
	"learningDisabilityChild",
	"postnatalCare",
	"breastfeedingEquipment",
	"parentsCare",
	"parentsFullCheckupVaccination",
	"courseLawTechnical",
	"coursePostgraduate",
	"upskilling",
	"recognisedCourse",
	"otherCourses",
	"sportsActivities",
	"sportsShoes",
] as const satisfies readonly KindId[];

/** The donation tile's choices (./wording.ts `DONATION_CHOICES`). */
export const DONATION_CHOICE_IDS = [
	"approvedBody",
	"government",
] as const satisfies readonly DonationChoiceId[];

// Both lists name every id the wording has: a kind or choice added there and not here fails here.
type Missing<All, Listed> = Exclude<All, Listed> extends never ? true : never;
const kindsListed: Missing<KindId, (typeof KIND_IDS)[number]> = true;
const choicesListed: Missing<
	DonationChoiceId,
	(typeof DONATION_CHOICE_IDS)[number]
> = true;
void kindsListed;
void choicesListed;

export const isReliefId = (value: unknown): value is ReliefId =>
	(RELIEF_IDS as readonly unknown[]).includes(value);
export const isKindId = (value: unknown): value is KindId =>
	(KIND_IDS as readonly unknown[]).includes(value);
export const isDonationChoiceId = (value: unknown): value is DonationChoiceId =>
	(DONATION_CHOICE_IDS as readonly unknown[]).includes(value);

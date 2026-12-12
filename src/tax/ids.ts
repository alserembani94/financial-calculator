// Tax relief's ids alone (#327): which reliefs, kinds and donation choices there are, with nothing
// else. The saved record (./storage.ts) checks what it reads against these, and Salary's "Clear
// saved details" imports that record, so this stays light: no year file, no wording, so Salary's
// chunk doesn't carry the relief list.

import type { DonationChoiceId, KindId } from "./wording";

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
] as const;
export type ReliefId = (typeof RELIEF_IDS)[number];

/** Every kind a relief asks for (./wording.ts `KINDS`), each once. */
export const KIND_IDS = [
	"seriousDisease",
	"fertility",
	"vaccination",
	"dental",
	"checkupMentalHealthTests",
	"learningDisabilityChild",
	"parentsCare",
	"parentsFullCheckupVaccination",
	"courseLawTechnical",
	"coursePostgraduate",
	"upskilling",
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

// Tax relief (spec #305): each year's relief list (#325). The calculation (#297) joins it here.

export {
	type DonationChoice,
	type Input,
	type Kind,
	RELIEF_IDS,
	RELIEF_LISTS,
	type Relief,
	type ReliefId,
	reliefFor,
	reliefsFor,
	type Text,
	type Tier,
	type YearReliefs,
} from "./reliefs";
export type { DonationChoiceId, KindId } from "./wording";

// Each relief's icon in the "Add a relief" picker: a cue to find a kind in the list, beside its
// name, never in place of it. Kinds with one icon apiece; the two disability reliefs share one, as
// their names tell them apart.

import {
	Accessibility,
	Baby,
	Dumbbell,
	Ellipsis,
	GraduationCap,
	HandCoins,
	HandHeart,
	HeartHandshake,
	Hourglass,
	House,
	Laptop,
	type LucideIcon,
	Milk,
	PiggyBank,
	PlugZap,
	Scale,
	ShieldCheck,
	ShieldPlus,
	Stethoscope,
	Ticket,
	Umbrella,
	Wrench,
} from "lucide-react";
import type { ReliefId } from "./ids";

export const RELIEF_ICONS: Record<ReliefId, LucideIcon> = {
	medical: Stethoscope,
	parentsMedical: HeartHandshake,
	educationSelf: GraduationCap,
	lifestyle: Laptop,
	sports: Dumbbell,
	childcare: Baby,
	lifeInsurance: Umbrella,
	educationMedicalInsurance: ShieldPlus,
	sspn: PiggyBank,
	prsDeferredAnnuity: Hourglass,
	// EPF's own icon in the header's Guides (site-pages.ts SCHEME_ICONS).
	voluntaryEpf: ShieldCheck,
	donations: HandHeart,
	disabledSelf: Accessibility,
	disabledSpouse: Accessibility,
	supportingEquipment: Wrench,
	breastfeeding: Milk,
	evChargingCompost: PlugZap,
	tourismAdmission: Ticket,
	alimony: Scale,
	// Counted only from a house loan's line, never a tile (#331): here for a complete map.
	firstHomeLoanInterest: House,
};

/** The "Zakat paid once" tile (#656). */
export const ZAKAT_ICON: LucideIcon = HandCoins;

/** The "Other reliefs" tile, which opens the year's rarer reliefs (#328). */
export const OTHER_RELIEFS_ICON: LucideIcon = Ellipsis;

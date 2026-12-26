// Each kind's icon in the "Add other pay" picker: a cue beside its name, never in place of it.

import {
	Baby,
	BadgePercent,
	Car,
	CircleParking,
	Clock,
	type LucideIcon,
	Utensils,
	Wallet,
} from "lucide-react";
import type { OtherPayKind } from "#/breakdown";

export const OTHER_PAY_ICONS: Record<OtherPayKind, LucideIcon> = {
	travel: Car,
	meal: Utensils,
	parking: CircleParking,
	childcare: Baby,
	allowance: Wallet,
	overtime: Clock,
	commission: BadgePercent,
};

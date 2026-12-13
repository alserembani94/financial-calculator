// Each commitment kind's icon in the "Add a commitment" picker: a cue to find a kind in the list,
// beside its name, never in place of it.

import {
	Banknote,
	Car,
	CreditCard,
	GraduationCap,
	House,
	KeyRound,
	type LucideIcon,
	Repeat,
	ShoppingBag,
	Umbrella,
	Wallet,
} from "lucide-react";
import type { Kind } from "./index";

export const KIND_ICONS: Record<Kind, LucideIcon> = {
	house: House,
	car: Car,
	personal: Wallet,
	card: CreditCard,
	bnpl: ShoppingBag,
	ptptn: GraduationCap,
	otherLoan: Banknote,
	rent: KeyRound,
	insurance: Umbrella,
	otherPayment: Repeat,
};

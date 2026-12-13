// Each kind's icon in the "Add something you own" picker: a cue to find a kind in the list, beside
// its name, never in place of it (the same one-column tiles as Commitments' and Tax relief's).

import {
	Briefcase,
	Building2,
	CalendarClock,
	Car,
	ChartCandlestick,
	ChartPie,
	Gem,
	GraduationCap,
	Hourglass,
	House,
	Landmark,
	Layers,
	type LucideIcon,
	Package,
	Sprout,
} from "lucide-react";
import type { Kind } from "./index";

export const KIND_ICONS: Record<Kind, LucideIcon> = {
	bank: Landmark,
	fd: CalendarClock,
	epf: Briefcase,
	asnb: Sprout,
	th: Building2,
	sspn: GraduationCap,
	prs: Hourglass,
	// Not Coins: that is What you own's own icon in the Tools menu.
	unittrust: ChartPie,
	shares: ChartCandlestick,
	gold: Gem,
	otherinvest: Layers,
	property: House,
	vehicle: Car,
	other: Package,
};

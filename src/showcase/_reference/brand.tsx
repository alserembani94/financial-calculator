// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// The hand-drawn mock icons are replaced by Lucide; this map keeps the reference
// screens' imports working until the screens themselves are deleted.

import {
	Banknote,
	CalendarDays,
	ChevronDown,
	CircleCheck,
	CircleX,
	FileText,
	Info,
	Lock,
	Map as MapIcon,
	Minus,
	Plus,
	Sprout,
	TriangleAlert,
	X,
} from "lucide-react";
import { Icon } from "#/design-system";

export const icons = {
	salary: <Icon icon={Banknote} size="large" />,
	commitments: <Icon icon={CalendarDays} size="large" />,
	savings: <Icon icon={Sprout} size="large" />,
	map: <Icon icon={MapIcon} size="large" />,
	info: <Icon icon={Info} />,
	warning: <Icon icon={TriangleAlert} />,
	error: <Icon icon={CircleX} />,
	success: <Icon icon={CircleCheck} />,
	close: <Icon icon={X} />,
	chevron: <Icon icon={ChevronDown} />,
	plus: <Icon icon={Plus} />,
	minus: <Icon icon={Minus} />,
	source: <Icon icon={FileText} size="small" />,
	lock: <Icon icon={Lock} size="small" />,
};

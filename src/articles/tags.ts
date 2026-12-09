// The fixed list of article tags (spec #163, #141): an article may only use these, and the
// loader fails the build on any other (articles.ts). Each has its label in every page language;
// a new tag gets its Malay label when it is added (#160).

import type { Lang } from "../site/language";

export const TAGS = {
	/** On while any change the article covers hasn't started (#144). Needs a "check again by" date. */
	"not-in-effect-yet": { en: "Not in effect yet", ms: "Belum berkuat kuasa" },
	"budget-2027": { en: "Budget 2027", ms: "Belanjawan 2027" },
	"income-tax": { en: "Income tax", ms: "Cukai pendapatan" },
	"minimum-wage": { en: "Minimum wage", ms: "Gaji minimum" },
} as const satisfies Record<string, Record<Lang, string>>;

export type TagId = keyof typeof TAGS;

/** The tag that asks for a "check again by" date (#144). */
export const NOT_IN_EFFECT_YET: TagId = "not-in-effect-yet";

export function isTag(id: string): id is TagId {
	return Object.hasOwn(TAGS, id);
}

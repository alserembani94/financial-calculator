// Tests only (#308): what "Kinds of savings and investments" must never show, in English and Malay
// (the owner's rules on #301 and #308): a platform, app or firm by name, a rate or a dividend
// figure, a ranking, or a Shariah label of Petawang's own. Each check is a pattern with its own
// positive controls in SavingsPage.test.tsx, so a check that stops catching fails too.

import { NAMED_BUREAUS_AND_LENDERS } from "./names";

/**
 * Firms a page about savings and investments might be tempted to name: fund houses, brokers,
 * investing and gold apps, digital asset exchanges and PNB, on top of names.ts's banks and lenders.
 * Only the public schemes (EPF, ASNB, Tabung Haji, PRS, SSPN) and public bodies are named. Bursa
 * Malaysia runs the exchange and is named as copy §9 names it.
 */
const FIRMS = [
	// Fund houses and insurers that sell funds.
	"Public Mutual",
	"Eastspring",
	"Kenanga",
	"Affin Hwang",
	"AHAM",
	"Manulife",
	"Great Eastern",
	"Prudential",
	"AIA",
	"Etiqa",
	"Maybank Asset",
	"CIMB-Principal",
	"Permodalan Nasional",
	"PNB",
	// Investing apps and brokers.
	"StashAway",
	"Wahed",
	"Raiz",
	"MYTHEO",
	"Rakuten Trade",
	"Moomoo",
	"Webull",
	"Tiger Brokers",
	"M\\+ Global",
	"Mplus",
	"Interactive Brokers",
	"Kenanga Digital",
	"GOinvest",
	"GO\\+",
	"Touch 'n Go",
	"TNG",
	"BigPay",
	// Digital asset exchanges.
	"Luno",
	"Tokenize",
	"Sinegy",
	"MX Global",
	"Hata",
	"Binance",
	// Gold dealers.
	"Public Gold",
	"Quantum Metal",
	"HelloGold",
];

/** Names that are also ordinary words: matched only as the name is written. */
const FIRMS_AS_WRITTEN = ["Principal", "Versa"];

const FIRM_NAMES = new RegExp(
	`(?<![\\p{L}\\p{N}])(?:${FIRMS.join("|")}|${FIRMS_AS_WRITTEN.join("|")})(?![\\p{L}\\p{N}])`,
	"u",
);
const FIRM_NAMES_ANY_CASE = new RegExp(
	FIRM_NAMES.source.replace(`|${FIRMS_AS_WRITTEN.join("|")}`, ""),
	"iu",
);

/** Whether `text` names a firm: names.ts's banks and lenders, or one of `FIRMS`. */
export const namesAFirm = (text: string) =>
	NAMED_BUREAUS_AND_LENDERS.test(text) ||
	FIRM_NAMES.test(text) ||
	FIRM_NAMES_ANY_CASE.test(text);

/**
 * The only percentages the page may show, each as a whole phrase: PRS's own rules (70% stays until
 * 55, 30% can be taken out with an 8% tax penalty) and BNM's survey figure with its earlier year.
 * Narrow on purpose: a rate anywhere else on the page has no phrase to hide in.
 */
const ALLOWED_PERCENT: readonly RegExp[] = [
	/\b70% of each contribution stays until 55\b/gu,
	/\bThe other 30% can be taken out once a year\b/gu,
	/\bwith an 8% tax penalty\b/gu,
	/\b70% daripada setiap caruman disimpan hingga umur 55\b/gu,
	/\bBaki 30% boleh dikeluarkan setahun sekali\b/gu,
	/\bdengan penalti cukai 8%/gu,
	/\b61% of Malaysians reported\b/gu,
	/\b61% rakyat Malaysia melaporkan\b/gu,
	/\(2021: 47%\)/gu,
];

/** `text` with the allowed percentages taken out, and the phrases that matched. */
export function withoutAllowedPercent(text: string) {
	const used = new Set<string>();
	let rest = text;
	for (const phrase of ALLOWED_PERCENT)
		rest = rest.replace(phrase, () => {
			used.add(String(phrase));
			return "";
		});
	return { rest, used };
}

/**
 * A rate or a dividend figure: any percentage or "per cent", an amount in sen, or a dividend,
 * distribution, profit, rate or return followed closely by a ringgit amount or a figure, in
 * English or Malay ("dividen 6.15%", "agihan 5.75 sen seunit").
 */
const RATES: readonly RegExp[] = [
	/\d\s*%|\bper ?cent\b|\bperatus\b/iu,
	/\b\d+(?:[.,]\d+)?\s*sen\b/iu,
	/\b(?:dividends?|distributions?|profits?|returns?|rates?|yields?|dividen|agihan|keuntungan|kadar|pulangan|hibah)\b[^.]{0,30}?(?:RM\s?\d|\b\d+(?:\.\d+)?\b)/iu,
];

/** The rate patterns `text` matches, once the allowed percentages are taken out. */
export const ratesIn = (text: string) => {
	const { rest } = withoutAllowedPercent(text);
	return RATES.filter((pattern) => pattern.test(rest)).map(String);
};

/** A ranking, in English or Malay. */
export const RANKS =
	/\b(?:best|top|highest|lowest|safest|better|worse|winner|terbaik|tertinggi|terendah|paling selamat|lebih baik)\b/iu;

/** Petawang's own Shariah label, which ASNB's kind never carries: ASNB's word is "harus". */
export const SHARIAH_LABEL = /\bShariah[- ]compliant\b|\bpatuh Syariah\b/iu;

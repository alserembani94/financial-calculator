// Tests only (#224): names the guides must never show (spec #205, out of scope; the owner's rule
// on #224): the private credit bureaus approved by BNM and the lenders and providers a page about
// credit might be tempted to name. A guide says "credit reporting agencies approved by BNM" and
// "lenders", never one of these. Each is a whole word; case is ignored but for the names that are
// also ordinary English words, which match only as the name is written.

const NAMES = [
	// Credit reporting agencies and their products.
	"CTOS",
	"Experian",
	"RAMCI",
	"Credit Bureau Malaysia",
	"CBM",
	"iScore",
	"Info Credit",
	// Banks and other lenders.
	"Maybank",
	"CIMB",
	"Public Bank",
	"RHB",
	"Hong Leong",
	"AmBank",
	"Bank Islam",
	"Bank Rakyat",
	"BSN",
	"Agrobank",
	"Affin",
	"Alliance Bank",
	"UOB",
	"HSBC",
	"OCBC",
	"Standard Chartered",
	"MBSB",
	"Aeon",
	// Buy now, pay later providers.
	"Atome",
	"SPayLater",
	"Shopee",
	"PayLater",
];

/** Names that are also English words ("grab", "boost"): matched only as the name is written. */
const NAMES_AS_WRITTEN = ["Grab", "Boost"];

/** A name in any case, without the `i` flag: each letter as either case. */
const anyCase = (name: string) =>
	[...name]
		.map((c) =>
			c.toLowerCase() === c.toUpperCase()
				? c
				: `[${c.toLowerCase()}${c.toUpperCase()}]`,
		)
		.join("");

/** Any of the names, as a whole word: in any case, but for `NAMES_AS_WRITTEN`. */
export const NAMED_BUREAUS_AND_LENDERS = new RegExp(
	`(?<![\\p{L}\\p{N}])(?:${[...NAMES.map(anyCase), ...NAMES_AS_WRITTEN].join("|")})(?![\\p{L}\\p{N}])`,
	"u",
);

/** Every string in a wording export, however deep: the strings the names check reads. */
export const stringsIn = (value: unknown): string[] =>
	typeof value === "string"
		? [value]
		: value !== null && typeof value === "object"
			? Object.values(value).flatMap(stringsIn)
			: [];

/**
 * Words that would imply the state of the person's own CCRIS record, or ask for their report
 * (#226, spec #205 story 59, the owner's rule): "your record shows …", "your report will show …",
 * "your report doesn't show any arrears", "you have no late payments", "a clean CCRIS", "you're
 * blacklisted", a credit score, and any upload or paste, in English and Malay. Petawang never sees
 * a report, so it only ever speaks of kinds of loan. Facts about a kind ("A loan you guarantee
 * shows in your CCRIS report too") don't match: the report is where the kind shows, never what it
 * holds. "Not a score" doesn't match either: only "credit score" does.
 */
export const RECORD_STATE: readonly RegExp[] = [
	/\byour (?:CCRIS(?: record| report)?|record|report|credit(?: record| report| history)?) (?:is|isn't|is not|shows?|has|have|looks|says|will|won't|would|may|might|can|could|doesn't|does not|includes|lists|contains)\b/i,
	/\b(?:clean|clear|good|bad|healthy|poor|perfect|spotless) (?:CCRIS|credit (?:record|report|history)|record|report)\b/i,
	/\byou(?:'ve|’ve| have| had| don't have| don’t have| do not have)(?: got)? (?:(?:no|any|some|a few|\d+) )?(?:(?:late|missed|overdue) (?:re)?payments?|arrears)\b/i,
	/\bcredit scores?\b/i,
	/\bblacklisted\b/i,
	/\byou(?:'re|’re| are) (?:on|in) (?:the )?(?:CCRIS|blacklist)\b/i,
	/\b(?:upload|paste)\w*\b/i,
	/\b(?:laporan|rekod) (?:CCRIS )?anda (?:menunjukkan|bersih|baik|buruk|ada|akan|tidak|tiada|mengandungi|menyenaraikan|mempunyai)\b/i,
	/\bCCRIS anda (?:bersih|baik|buruk|menunjukkan)\b/i,
	/\banda (?:tiada|tidak ada|tidak mempunyai|mempunyai|ada) (?:sebarang )?(?:tunggakan|bayaran (?:balik )?(?:lewat|tertunggak))\b/i,
	/\bskor kredit\b/i,
	/\bdisenarai ?hitam(?:kan)?\b/i,
	/\b(?:muat naik|tampal)\w*\b/i,
];

/** The phrases of `RECORD_STATE` that `text` uses. */
export const recordState = (text: string) =>
	RECORD_STATE.filter((phrase) => phrase.test(text)).map(String);

/**
 * Words that tell the person what to do, in English and Malay (ADR-0001; brand.md's Malay voice:
 * never "anda patut" or "anda perlu"). A list of bodies says what each offers, so it never matches
 * (#227).
 */
export const TELLS_THE_PERSON =
	/\b(?:should|must|need to|recommend\w*|patut|perlu|harus|sepatutnya|sebaiknya|disarankan|syorkan|digalakkan)\b/iu;

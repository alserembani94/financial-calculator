// Tests only (#224): names the guides must never show (spec #205, out of scope; the owner's rule
// on #224): the private credit bureaus approved by BNM and the lenders and providers a page about
// credit might be tempted to name. A guide says "credit reporting agencies approved by BNM" and
// "lenders", never one of these. Case is ignored; each is a whole word.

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
	"Grab",
	"PayLater",
	"Boost",
];

/** Any of the names, as a whole word, in any case. */
export const NAMED_BUREAUS_AND_LENDERS = new RegExp(
	`(?<![\\p{L}\\p{N}])(?:${NAMES.join("|")})(?![\\p{L}\\p{N}])`,
	"iu",
);

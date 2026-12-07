// The brand's standard wording (docs/brand.md), word for word, for the screen and for the files
// the build writes (/rules.json and /llms.txt, #37). No imports, so the build can read it too.

/** The brand's one line (docs/brand.md, "About text"). */
export const ONE_LINE =
	"Petawang maps your money using Malaysia's public rules and benchmarks. Free, neutral, and private by design.";

/** The footer disclaimer, on every page (docs/brand.md, "Standard wording"). */
export const DISCLAIMER =
	"Petawang gives estimates based on public rules and benchmarks, to help you understand your money. It isn't financial advice, and it only knows what you enter. Check important figures with the official source.";

/** The brand's long about text (docs/brand.md, "About text"): the first section of /about. */
export const LONG_ABOUT =
	"Petawang (\"peta wang\", money map) is a free web app for anyone discovering personal finance in Malaysia. The information you need is public, but it's scattered across EPF, LHDN, PERKESO, Bank Negara Malaysia, DOSM and others. Petawang brings it together. Enter your salary and see your breakdown. Add your commitments and investments, and see how each measure compares with a published benchmark, with the source and date shown. Petawang doesn't give advice, recommend products or take referral fees, and it never sends your figures anywhere: they stay on your device.";

/** The privacy line (docs/brand.md, "Standard wording"). */
export const PRIVACY_LINE =
	"What you enter stays on this device. Petawang doesn't send it anywhere.";

/**
 * What Petawang is not (docs/brand.md, "What Petawang is not"), each as its bold lead and its
 * sentence, word for word without the ADR numbers, which mean nothing to a reader.
 */
export const IS_NOT = [
	["Not an adviser.", "It explains and compares; it doesn't say what to do."],
	[
		"Not a bank or a product comparison site.",
		"It doesn't connect to accounts, and it doesn't list or rate funds, cards, loans or insurance.",
	],
	[
		"Not a score.",
		"It doesn't give the person an overall rating. Each measure gets its own signal.",
	],
	["Not a data collector.", "Everything entered stays on the person's device."],
] as const;

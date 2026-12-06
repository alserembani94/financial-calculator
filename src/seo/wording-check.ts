// The brand's wording rules a machine can check (spec #27 §6.1), for the tests of the registry
// and of the files the build writes from it (#37).

/**
 * The words `docs/brand.md` lists under "Avoid" that a machine can check (spec #27 §6.1), as
 * whole words with their common endings ("goals", "recommended", "exactly", "shouldn't"),
 * case ignored.
 */
const AVOIDED = [
	"should",
	"recommend",
	"best",
	"guaranteed",
	"exact",
	"goal",
	"score",
	"rating",
	"financial freedom",
	"passive income",
	"hustle",
	"get rich",
];
const ENDINGS = "(?:s|es|d|ed|ly|ation|ations|n['’]t)?";

export function avoidedWords(text: string): string[] {
	return AVOIDED.filter((word) =>
		new RegExp(`\\b${word.replace(/ /g, "[\\s-]+")}${ENDINGS}\\b`, "i").test(
			text,
		),
	);
}

/** Whether "2027" appears anywhere but next to "not law" or "not yet law". */
export function unlawfulYear(text: string): boolean {
	const labelled =
		/2027[^.]{0,40}not (?:yet )?law\b|not (?:yet )?law\b[^.]{0,40}2027/gi;
	return /2027/.test(text.replace(labelled, ""));
}

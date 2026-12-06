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

/**
 * Whether "2027" appears anywhere but next to "not law" or "not yet law": within 40 characters
 * before or after it, in the same sentence. Each "2027" is checked on its own, so one label can
 * cover a year on each side of it ("Proposed in Budget 2027, not yet law Budget 2027 would…").
 */
export function unlawfulYear(text: string): boolean {
	return [...text.matchAll(/2027/g)].some(({ index }) => {
		const before = text.slice(Math.max(0, index - 60), index);
		const after = text.slice(index + 4, index + 64);
		return !(
			/not (?:yet )?law\b[^.]{0,40}$/i.test(before) ||
			/^[^.]{0,40}not (?:yet )?law\b/i.test(after)
		);
	});
}

// Tests only (#318; CR318-6): what a goal-seeking, judging or signalling Simulator would say or draw,
// for ../wording.test.ts (every string) and ./page-cases.tsx (the whole page). Each is tested against
// lines that must fail it, in ../wording.test.ts.

/**
 * What a goal-seeking or judging line says in English: "you need RM X more a month", "on track",
 * "RM 300 more a month would get you there", "not enough", "a gap of RM 20,000".
 */
export const GOAL_SEEKING_EN =
	/\b(?:need|needs|needed|should|must|goal|target|shortfall|short by|short|on track|behind|ahead of|to reach|save more|top up|good|bad|healthy|well done|enough|gap|required|increase|more a month|a month more|gets? you there|reach(?:es|ed)? it (?:if|by|at)|would reach|great|excellent|well on|falls? short|(?:and|then) it(?:'s| is| would be) reached|(?:add|save|put in) (?:another )?RM|below your amount|away from|missing|lacking|keep it up|nice work|try saving)\b/i;
/** The same in Malay (brand.md's Malay words to avoid, and the like). */
export const GOAL_SEEKING_MS =
	/(?:^|[^\p{L}])(?:perlu|patut|sepatutnya|harus|matlamat|sasaran|kekurangan|ketinggalan|untuk mencapai|sihat|teruk|syabas|tambah lagi|cukup|mencukupi|kurang|jurang|mesti|supaya|agar|bagi mencapai|mencapainya|bagus|hebat|tingkatkan|tambah RM|di bawah jumlah|memadai|wajib|tahniah|teruskan|hampir sampai|simpan lebih)(?=$|[^\p{L}])/iu;

/**
 * Approved words that a check would otherwise catch, by the string's key and the exact phrase:
 * taken out of that string only, so the rest of it is still checked.
 */
export const ALLOWED: Record<string, readonly string[]> = {
	// Copy §11, approved: the help says Petawang doesn't judge it.
	"simulator.SETTINGS.compareHelp": [
		"Petawang doesn't say whether it's enough.",
		"Petawang tidak menilai sama ada ia mencukupi.",
	],
	// The setting's name (copy §11): the person's own rise, not advice.
	"simulator.PAGE.intro": ["a salary increase"],
	"simulator.SETTINGS.raise": ["Salary increase"],
	// What the marks are (§27).
	"simulator.CHART.keyTiers": ["Short marks"],
	// A rule of the page, not of saving (copy §11's Malay).
	"simulator.RESULT.notAbove": ["Umur persaraan mesti lebih tinggi"],
	// "Less than RM 1,000", before a figure that rounds below it (CR438-1): an amount's size, never
	// "kurang" as short of something.
	"simulator.RESULT.lessThan": ["Kurang daripada"],
	// The same in the table's column (#527).
	"simulator.PARTS.at": ["Kurang daripada"],
	// KWSP's own name for its Adequate Savings tier.
	"simulator.RESULT.benchmarks.adequate": ["Simpanan Mencukupi"],
	"simulator.CHART.tiers.adequate": ["Simpanan Mencukupi"],
};
/** A walked string's key without its sample's name: "simulator.CHART.keyTiers(year)". */
export const keyOf = (walked: string) => walked.replace(/\(.*\)$/, "");
/**
 * A text with the approved phrases taken out: a walked string's own (by `key`), or on a whole page
 * (no key), every one, so the rest of it is still checked.
 */
export const allowedOut = (text: string, key?: string) =>
	(key === undefined
		? Object.values(ALLOWED).flat()
		: (ALLOWED[keyOf(key)] ?? [])
	).reduce(
		(rest, phrase) => rest.replaceAll(phrase, ""),
		text.replaceAll("\u2060", ""),
	);
/** A class or prop that draws in a signal colour, or gives a signal's tone. */
export const SIGNAL_CLASS =
	/\b(?:Signal|signal-[\w-]+|(?:text|bg|border|stroke|fill|outline|ring|decoration|shadow)-(?:negative|positive|warning|caution|signal)[\w-]*|warning)\b|tone=["'{]+(?:negative|positive|warning|concern|clear|caution)|--color-(?:negative|positive|warning|caution|signal)|tone=\{(?!["'])/;

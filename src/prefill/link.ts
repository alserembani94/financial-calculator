// Prefilled links (spec #181): the text after a page address's `#` read as Details and Options.
// One reader for every page; each page uses what it needs. The format and its limits are decided on
// "Which keys and values does a prefilled link use?" (#130) and published in llms.txt (#186).

import {
	CHILDREN_MAX,
	checkDetails,
	type MaritalStatus,
	type Sen,
	YEARS,
	type Year,
} from "#/breakdown";
import type { Savings } from "#/projection";
import { SAVINGS_NOW_MAX } from "#/salary/storage";

/** The newest format version this Petawang reads. A link without `v` is version 1. */
export const LINK_VERSION = 1;

/** Longer than any real link: anything past it is ignored whole. */
const MAX_LENGTH = 1000;

/**
 * What a link carried, each value checked by the page's own limits. `null` is "not in the link, or
 * not usable": the page asks for it. `status` is "married" when the link says married without
 * saying whether the spouse works: the page asks which.
 */
export interface LinkValues {
	salary: Sen | null;
	age: number | null;
	status: MaritalStatus | "married" | null;
	children: number | null;
	skbbk: boolean | null;
	zakat: boolean | null;
	wifeDeduction: boolean | null;
	/** EPF retirement savings now. */
	savings: Sen | null;
	savingsType: Savings | null;
	/** A published rules year the link asked for. */
	year: Year | null;
}

export interface LinkNotes {
	/** Some value was malformed or outside the page's limits. */
	unusable: boolean;
	/** A year the link asked for that Petawang hasn't published; the latest rules are used. */
	askedYear: number | null;
}

export type Link =
	/** No link: an empty hash, `#edit`, or nothing Petawang knows. Ignored quietly. */
	| { kind: "none" }
	/** Made for a newer format: nothing from it is used. */
	| { kind: "newer" }
	/** A link with nothing usable in it: only its notes count. */
	| { kind: "empty"; notes: LinkNotes }
	| { kind: "values"; values: LinkValues; notes: LinkNotes };

export const NO_VALUES: Readonly<LinkValues> = Object.freeze({
	salary: null,
	age: null,
	status: null,
	children: null,
	skbbk: null,
	zakat: null,
	wifeDeduction: null,
	savings: null,
	savingsType: null,
	year: null,
});

const KEYS = [
	"gross",
	"age",
	"status",
	"spouse",
	"kids",
	"epf",
	"epftype",
	"year",
	"skbbk",
	"zakat",
	"wife",
	"v",
] as const;
type Key = (typeof KEYS)[number];
const isKey = (key: string): key is Key =>
	(KEYS as readonly string[]).includes(key);

/**
 * Ringgit as written in a link ("8000", "8000.5", "8000.50") to whole sen, from the text: never
 * through floating point. No sign, commas, spaces or "RM".
 */
export function ringgitToSen(text: string): Sen | null {
	const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text);
	if (!match) return null;
	return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

const WHOLE = /^\d{1,4}$/;

function decode(text: string): string | null {
	try {
		return decodeURIComponent(text);
	} catch {
		return null;
	}
}

/** The first value of each known key; a later duplicate is ignored. */
function pairs(text: string): Map<Key, string | null> {
	const found = new Map<Key, string | null>();
	for (const part of text.split("&")) {
		const at = part.indexOf("=");
		const key = decode(at < 0 ? part : part.slice(0, at));
		if (key === null || !isKey(key) || found.has(key)) continue;
		found.set(key, at < 0 ? null : decode(part.slice(at + 1)));
	}
	return found;
}

/** Reads a page address's hash (with or without its `#`). Never throws. */
export function readLink(hash: string): Link {
	const text = hash.startsWith("#") ? hash.slice(1) : hash;
	if (text.length === 0) return { kind: "none" };
	// Too long to be a real link. If it starts like one, it's one that can't be used, so the page
	// still clears it from the address (SEC183-1); otherwise it's no link at all.
	if (text.length > MAX_LENGTH)
		return pairs(text.slice(0, MAX_LENGTH)).size === 0
			? { kind: "none" }
			: { kind: "empty", notes: { unusable: true, askedYear: null } };
	const found = pairs(text);
	if (found.size === 0) return { kind: "none" };

	let unusable = false;
	/** A value's text, or null; a key given with no usable text counts as unusable. */
	const raw = (key: Key): string | null => {
		if (!found.has(key)) return null;
		const value = found.get(key) ?? null;
		if (value === null || value === "") unusable = true;
		return value === "" ? null : value;
	};
	const check = <T>(key: Key, parse: (text: string) => T | null): T | null => {
		const text = raw(key);
		if (text === null) return null;
		const value = parse(text);
		if (value === null) unusable = true;
		return value;
	};

	const version = raw("v");
	if (version !== null) {
		if (!WHOLE.test(version) || Number(version) < 1) unusable = true;
		else if (Number(version) > LINK_VERSION) return { kind: "newer" };
	}

	const flag = (text: string) =>
		text === "1" ? true : text === "0" ? false : null;
	const salary = check("gross", (text) => {
		const sen = ringgitToSen(text);
		return sen !== null && !salaryErrors(sen) ? sen : null;
	});
	const age = check("age", (text) =>
		WHOLE.test(text) && !ageErrors(Number(text)) ? Number(text) : null,
	);
	const said = check("status", (text) =>
		text === "single" || text === "married" || text === "divorced-or-widowed"
			? text
			: null,
	);
	const spouseWorks = check("spouse", (text) =>
		text === "working" ? true : text === "not-working" ? false : null,
	);
	// Children aren't asked of someone single, so they're dropped; children above 0 with single
	// get the note, because a divorced or widowed parent written as single would otherwise lose
	// them without a word (#208). PPZ's deduction for a wife only counts when married: that key is
	// ignored quietly otherwise, whatever it holds (#130).
	const kidsText = said === "single" ? raw("kids") : null;
	if (kidsText !== null && !(WHOLE.test(kidsText) && Number(kidsText) === 0))
		unusable = true;
	const children =
		said === "single"
			? null
			: check("kids", (text) =>
					WHOLE.test(text) && Number(text) <= CHILDREN_MAX
						? Number(text)
						: null,
				);
	const savings = check("epf", (text) => {
		const sen = ringgitToSen(text);
		return sen !== null && sen <= SAVINGS_NOW_MAX ? sen : null;
	});
	const savingsType = check("epftype", (text): Savings | null =>
		text === "conventional" || text === "syariah" ? text : null,
	);
	const skbbk = check("skbbk", flag);
	const zakat = check("zakat", flag);
	const wife = said === "married" ? check("wife", flag) : null;

	// A year Petawang hasn't published is a note, not an unusable value: the latest rules are used.
	let askedYear: number | null = null;
	const yearText = raw("year");
	let year: Year | null = null;
	if (yearText !== null) {
		const asked = /^[1-9]\d{3}$/.test(yearText) ? Number(yearText) : null;
		if (asked === null) unusable = true;
		else if ((YEARS as readonly number[]).includes(asked)) year = asked as Year;
		else askedYear = asked;
	}

	const status: LinkValues["status"] =
		said === null || said === "single" || said === "divorced-or-widowed"
			? said
			: spouseWorks === null
				? "married"
				: spouseWorks
					? "married-spouse-working"
					: "married-spouse-not-working";

	const values: LinkValues = {
		salary,
		age,
		status,
		children,
		skbbk,
		zakat,
		wifeDeduction: wife,
		savings,
		savingsType,
		year,
	};
	// Nothing usable: only a version is no link; anything else is a link to note, which brings no
	// values (CR183-1).
	if (Object.values(values).every((value) => value === null))
		return !unusable && askedYear === null
			? { kind: "none" }
			: { kind: "empty", notes: { unusable, askedYear } };
	return { kind: "values", values, notes: { unusable, askedYear } };
}

const salaryErrors = (salary: Sen) =>
	checkDetails({ salary, age: 30, status: "single", children: 0 }).length > 0;
const ageErrors = (age: number) =>
	checkDetails({ salary: 500_000, age, status: "single", children: 0 }).length >
	0;

/** Values written back as a link's text, without the `#`: read again, they come back the same. */
export function writeLink(values: LinkValues): string {
	const ringgit = (sen: Sen) =>
		sen % 100 === 0
			? String(sen / 100)
			: `${Math.floor(sen / 100)}.${String(sen % 100).padStart(2, "0")}`;
	const flag = (on: boolean) => (on ? "1" : "0");
	const { status } = values;
	const parts: [Key, string | null][] = [
		["gross", values.salary === null ? null : ringgit(values.salary)],
		["age", values.age === null ? null : String(values.age)],
		[
			"status",
			status === null || status === "single" || status === "divorced-or-widowed"
				? status
				: "married",
		],
		[
			"spouse",
			status === "married-spouse-working"
				? "working"
				: status === "married-spouse-not-working"
					? "not-working"
					: null,
		],
		["kids", values.children === null ? null : String(values.children)],
		["epf", values.savings === null ? null : ringgit(values.savings)],
		["epftype", values.savingsType],
		["year", values.year === null ? null : String(values.year)],
		["skbbk", values.skbbk === null ? null : flag(values.skbbk)],
		["zakat", values.zakat === null ? null : flag(values.zakat)],
		["wife", values.wifeDeduction === null ? null : flag(values.wifeDeduction)],
	];
	return parts
		.filter((part): part is [Key, string] => part[1] !== null)
		.map(([key, value]) => `${key}=${value}`)
		.join("&");
}

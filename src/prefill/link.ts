// Prefilled links (spec #181): the text after a page address's `#` read as Details and Options.
// One reader for every page; each page uses what it needs. The format and its limits are decided on
// "Which keys and values does a prefilled link use?" (#130) and published in llms.txt (#186).
// Commitments (#229, decided on "Which commitment values go in a prefilled link?", #193) are the
// keys that repeat: one `loan`, `card`, `bnpl` or `pay` per line, up to `LINES_MAX` lines. What you
// own (#320, decided on "Which What you own values go in a prefilled link?", #283) adds `own`, which
// repeats too, one item per key up to `OWN_MAX`, and `epfs` and `epff`, EPF's other two accounts.
//
// A hash with no `=` in it is never a link: `#edit`, `#edit-epf` and `#edit-3` open a form, and an
// anchor is an anchor, whatever its name (`#epf` included).

import {
	CHILDREN_MAX,
	checkDetails,
	isYear,
	type MaritalStatus,
	type Sen,
	type Year,
} from "#/breakdown";
import {
	AMOUNT_MAX,
	AMOUNT_MIN,
	KINDS,
	type Kind,
	LINES_MAX,
	LINK_KEY,
	LINK_TYPE,
} from "#/commitments";
import { SAVINGS_NOW_MAX, type Savings } from "#/projection";
import { type FormKind, isFormKind, VALUE_MAX, valueMin } from "#/what-you-own";
import {
	type EpfAccounts,
	isFrom55,
	isFrom55Age,
	retirementSavings,
} from "#/what-you-own/epf";

/** The newest format version this Petawang reads. A link without `v` is version 1. */
export const LINK_VERSION = 1;

/**
 * Longer than any real link, 20 commitment lines and 20 What you own items included (#283, 5): a
 * line at most 27 characters (`loan=personal%3A1000000.00&`), an item at most 31
 * (`own=otherinvest%3A100000000.00&`), every details key and EPF's other two accounts under 200;
 * about 1,400 in all. Anything past it is ignored whole.
 */
export const MAX_LENGTH = 2000;

/** The most `own` items a link carries (#283, 5): the page itself holds 50. */
export const OWN_MAX = 20;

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

/**
 * One commitment a link carried (#193): its kind and the one number its form asks first, in whole
 * sen: what's paid a month, or for a credit card the amount owed on the latest statement. Only
 * the crucial part: the person adds the rest on the page.
 */
export interface LinkLine {
	kind: Kind;
	amount: Sen;
}

/** The keys that repeat, one per commitment line (#193). */
export const LINE_KEYS = ["loan", "card", "bnpl", "pay"] as const;
type LineKey = (typeof LINE_KEYS)[number];
const isLineKey = (key: string): key is LineKey =>
	(LINE_KEYS as readonly string[]).includes(key);

/** The types a `loan` or `pay` value can start with, and the kinds they are (`LINK_TYPE`). */
const typesOf = (key: "loan" | "pay"): ReadonlyMap<string, Kind> =>
	new Map(
		KINDS.filter((kind) => LINK_KEY[kind] === key).map((kind) => [
			LINK_TYPE[kind] as string,
			kind,
		]),
	);
/** `loan=<type>:<monthly>`: `house`, `car`, `personal`, `ptptn`, `other`. */
export const LOAN_TYPES = typesOf("loan");
/** `pay=<type>:<monthly>`: `rent`, `insurance`, `other`. */
export const PAY_TYPES = typesOf("pay");

/**
 * One What you own item a link carried (#283, 4): its type, which is the kind's id, and its value
 * in whole sen. Only the value: no name, month, units, rate or loan; the person adds those.
 */
export interface LinkItem {
	kind: FormKind;
	value: Sen;
}

/**
 * What you own's part of a link (#283): its items, and EPF's Akaun Sejahtera (`epfs`) and Akaun
 * Fleksibel (`epff`). `epf` stays Akaun Persaraan, in `LinkValues.savings`, as before.
 */
export interface LinkOwn {
	/** The items, in the link's order, at most `OWN_MAX`; null when it carried no usable one. */
	items: LinkItem[] | null;
	sejahtera: Sen | null;
	fleksibel: Sen | null;
}

export type Link =
	/** No link: an empty hash, `#edit`, or nothing Petawang knows. Ignored quietly. */
	| { kind: "none" }
	/** Made for a newer format: nothing from it is used. */
	| { kind: "newer" }
	/** A link with nothing usable in it: only its notes count. */
	| { kind: "empty"; notes: LinkNotes }
	| {
			kind: "values";
			values: LinkValues;
			notes: LinkNotes;
			/**
			 * The commitment lines the link carried, in its order, at most `LINES_MAX`; null when it
			 * carried no usable one. A link with any covers the whole commitments record (#193).
			 */
			lines: LinkLine[] | null;
			/**
			 * What you own's items and EPF's other two accounts (#320); null when it carried none
			 * usable. A link with any item covers the whole What you own list (#283, 6).
			 */
			own: LinkOwn | null;
	  };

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
	"epfs",
	"epff",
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

interface Pairs {
	/** The first value of each known key; a later duplicate is ignored. */
	found: Map<Key, string | null>;
	/** Every commitment key's value, in the link's order: these repeat (#193). */
	lines: { key: LineKey; value: string | null }[];
	/** Every `own` value, in the link's order: these repeat too (#283). */
	own: (string | null)[];
}

function pairs(text: string): Pairs {
	const found = new Map<Key, string | null>();
	const lines: Pairs["lines"] = [];
	const own: Pairs["own"] = [];
	for (const part of text.split("&")) {
		const at = part.indexOf("=");
		const key = decode(at < 0 ? part : part.slice(0, at));
		if (key === null) continue;
		const value = at < 0 ? null : decode(part.slice(at + 1));
		if (isLineKey(key)) lines.push({ key, value });
		else if (key === "own") own.push(value);
		else if (isKey(key) && !found.has(key)) found.set(key, value);
	}
	return { found, lines, own };
}

/** Whether any key Petawang knows is among the pairs. */
const anyKey = ({ found, lines, own }: Pairs) =>
	found.size > 0 || lines.length > 0 || own.length > 0;

/**
 * One `own` value as an item, or null when it can't be used: `<type>:<value>`, a type that's a
 * kind's id (EPF has keys of its own), and a value the form takes, RM0.01 (RM0 for a bank account, #450) to RM100,000,000.
 */
function itemFrom(value: string | null): LinkItem | null {
	if (value === null) return null;
	const at = value.indexOf(":");
	if (at < 0) return null;
	const kind = value.slice(0, at);
	const sen = ringgitToSen(value.slice(at + 1));
	return isFormKind(kind) &&
		sen !== null &&
		sen >= valueMin(kind) &&
		sen <= VALUE_MAX
		? { kind, value: sen }
		: null;
}

/** A commitment's amount as the link writes it, in whole sen, if a line's form would take it. */
function lineAmount(text: string): Sen | null {
	const sen = ringgitToSen(text);
	return sen !== null && sen >= AMOUNT_MIN && sen <= AMOUNT_MAX ? sen : null;
}

/** One commitment key's value as a line, or null when it can't be used. */
function lineFrom(key: LineKey, value: string | null): LinkLine | null {
	if (value === null) return null;
	if (key === "card" || key === "bnpl") {
		const amount = lineAmount(value);
		return amount === null ? null : { kind: key, amount };
	}
	const at = value.indexOf(":");
	if (at < 0) return null;
	const kind = (key === "loan" ? LOAN_TYPES : PAY_TYPES).get(
		value.slice(0, at),
	);
	const amount = lineAmount(value.slice(at + 1));
	return kind === undefined || amount === null ? null : { kind, amount };
}

/** Reads a page address's hash (with or without its `#`). Never throws. */
export function readLink(hash: string): Link {
	const text = hash.startsWith("#") ? hash.slice(1) : hash;
	// No `=`, no link: a form's hash (`#edit-epf`) or an anchor, never read or cleared as one.
	if (!text.includes("=")) return { kind: "none" };
	// Too long to be a real link. If it starts like one, it's one that can't be used, so the page
	// still clears it from the address (SEC183-1); otherwise it's no link at all.
	if (text.length > MAX_LENGTH) {
		return !anyKey(pairs(text.slice(0, MAX_LENGTH)))
			? { kind: "none" }
			: { kind: "empty", notes: { unusable: true, askedYear: null } };
	}
	const read = pairs(text);
	if (!anyKey(read)) return { kind: "none" };
	const { found, lines: given } = read;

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
	// EPF's other two accounts (#283, 3), each within the same limit as `epf`. From 55, when the
	// accounts merge, only `epf` is read: the page drops these then, knowing the age (#320).
	const account = (text: string) => {
		const sen = ringgitToSen(text);
		return sen !== null && sen <= SAVINGS_NOW_MAX ? sen : null;
	};
	const sejahteraGiven = check("epfs", account);
	const fleksibelGiven = check("epff", account);
	// From 55 by the link's own age they can't be used: Akaun 55 and Akaun Emas are `epf` (#283, 3).
	const from55 = age !== null && isFrom55Age(age);
	if (from55 && (sejahteraGiven !== null || fleksibelGiven !== null))
		unusable = true;
	const sejahtera = from55 ? null : sejahteraGiven;
	const fleksibel = from55 ? null : fleksibelGiven;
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
		else if (isYear(asked)) year = asked;
		else askedYear = asked;
	}

	// Commitment lines (#193): each usable one in the link's order, up to `LINES_MAX`. One that can't
	// be used, and every one past the limit, is left out with the usual note.
	const lines: LinkLine[] = [];
	for (const { key, value } of given) {
		const line = lineFrom(key, value);
		if (line === null || lines.length === LINES_MAX) unusable = true;
		else lines.push(line);
	}

	// What you own's items (#283): each usable one in the link's order, up to `OWN_MAX`; the others
	// are left out with the usual note. Two of one type are both kept.
	const items: LinkItem[] = [];
	for (const value of read.own) {
		const item = itemFrom(value);
		if (item === null || items.length === OWN_MAX) unusable = true;
		else items.push(item);
	}
	const own: LinkOwn | null =
		items.length > 0 || sejahtera !== null || fleksibel !== null
			? { items: items.length > 0 ? items : null, sejahtera, fleksibel }
			: null;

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
	if (
		Object.values(values).every((value) => value === null) &&
		lines.length === 0 &&
		own === null
	)
		return !unusable && askedYear === null
			? { kind: "none" }
			: { kind: "empty", notes: { unusable, askedYear } };
	return {
		kind: "values",
		values,
		notes: { unusable, askedYear },
		lines: lines.length > 0 ? lines : null,
		own,
	};
}

const salaryErrors = (salary: Sen) =>
	checkDetails({ salary, otherPay: [], age: 30, status: "single", children: 0 })
		.length > 0;
const ageErrors = (age: number) =>
	checkDetails({
		salary: 500_000,
		otherPay: [],
		age,
		status: "single",
		children: 0,
	}).length > 0;

/** Whole sen as ringgit in a link: "8000", "8000.50". */
const ringgit = (sen: Sen) =>
	sen % 100 === 0
		? String(sen / 100)
		: `${Math.floor(sen / 100)}.${String(sen % 100).padStart(2, "0")}`;

/** Commitment lines as a link's text, without the `#`: read again, they come back the same. */
export const writeLines = (lines: readonly LinkLine[]): string =>
	lines
		.map(({ kind, amount }) => {
			const type = LINK_TYPE[kind];
			return `${LINK_KEY[kind]}=${type ? `${type}:` : ""}${ringgit(amount)}`;
		})
		.join("&");

/**
 * What you own as a link's text, without the `#`: the items, and EPF's accounts with the age that
 * says which they are. Before 55 every account is written, an empty one too, since the page keeps
 * the saved figure for one a link leaves out; from 55 the two are one key (#283, 3).
 */
export function writeOwn({
	items,
	age,
	epf,
}: {
	items: readonly LinkItem[];
	age: number | null;
	epf: EpfAccounts | null;
}): string {
	const accounts =
		epf === null
			? []
			: isFrom55(epf)
				? [`epf=${ringgit(retirementSavings(epf))}`]
				: [
						`epf=${ringgit(epf.persaraan)}`,
						`epfs=${ringgit(epf.sejahtera)}`,
						`epff=${ringgit(epf.fleksibel)}`,
					];
	return [
		...(age === null ? [] : [`age=${age}`]),
		...accounts,
		...items.map(({ kind, value }) => `own=${kind}:${ringgit(value)}`),
	].join("&");
}

/** Values written back as a link's text, without the `#`: read again, they come back the same. */
export function writeLink(values: LinkValues): string {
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

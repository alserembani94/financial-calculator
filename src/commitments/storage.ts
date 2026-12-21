// What the Commitments page keeps on this device (spec #205 "Saved commitments", ADR-0002): its
// own record, beside the Salary one, in local storage only and never sent anywhere. Everything
// read back is checked, as Salary's is: storage can hold anything, an older version's shape, a
// hand edit, or another site's script on a shared origin. A line that fails its check is dropped
// on its own, so one bad line doesn't cost the rest, and a field added later needs no migration.

import {
	cleanName,
	isId,
	isMonth,
	NAME_MAX,
	thisMonth,
} from "#/site/device-list";
import {
	AMOUNT_MAX,
	AMOUNT_MIN,
	DETAIL_KINDS,
	flatRateProblem,
	type Guarantor,
	isAssetKind,
	isContract,
	isGuarantor,
	isInterest,
	isInterestKind,
	isKind,
	isLender,
	isPurpose,
	LINES_MAX,
	type Line,
	monthsProblem,
	OFTEN_CHOICES,
	oftenFits,
	owedProblem,
	paymentsLeftProblem,
} from "./index";

// The name and month helpers are shared with What you own (src/site/device-list.ts, CR307-4);
// they're exported from here too, for this page's own modules.
export { cleanName, NAME_MAX, thisMonth };

export const commitmentsStorageKey = "petawang-commitments";

/** What's saved, read back. With storage blocked or full, `lines` is this tab's copy. */
export interface Loaded {
	lines: Line[];
	/**
	 * The list isn't kept: the browser refuses to keep anything, or refused the last save (storage
	 * full), so what shows is this tab's copy and lasts only while the page is open (CR218-2).
	 */
	blocked: boolean;
	/**
	 * The answer to "Have you guaranteed a loan for someone else?" (#226): yes or no only, and absent
	 * until it's answered. A record saved before #226 has none, and reads as unanswered.
	 */
	guarantor?: Guarantor;
	/**
	 * The record was there but couldn't be read whole: it isn't JSON, isn't a record, or holds a
	 * line this build can't read (a hand edit, or a kind a newer build added). What shows is what
	 * could be read; a page that would act on a line being gone (Tax relief dropping its answers,
	 * #330) waits for a clean read. Absent when everything kept was read.
	 */
	unreadable?: true;
}

/**
 * This tab's copy of the last record the browser refused to save (storage blocked or full), kept
 * in memory, so the list holds until the page is closed. Null once a save succeeds.
 */
let session: { lines: Line[]; guarantor?: Guarantor; lastId?: number } | null =
	null;

/** A month as saved, "2026-11", if it's a real month and not after this one. */
const pastMonth = (value: unknown): value is string =>
	isMonth(value) && value <= thisMonth();

/**
 * A saved line, if it passes every check; otherwise null. The details #221 and #222 added are optional,
 * each checked on its own and kept only on the kind that has it, so a line saved before them (or
 * from a link) reads as it was. A bad detail costs that detail only, except how often: a yearly
 * amount read as monthly would count twelve times over, so a line with a frequency that doesn't
 * fit its kind is dropped. A null one says nothing, so it reads as missing: monthly (QA221-3).
 */
function lineFrom(value: unknown): Line | null {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return null;
	const {
		id,
		kind,
		amount,
		name,
		enteredIn,
		often,
		statement,
		paymentsLeft,
		purpose,
		interest,
		flatRate,
		agreementMonths,
		monthsLeft,
		owed,
		contract,
		lender,
		assetId,
	} = value as Record<string, unknown>;
	if (
		typeof id !== "number" ||
		!Number.isSafeInteger(id) ||
		id < 1 ||
		!isKind(kind) ||
		typeof amount !== "number" ||
		!Number.isSafeInteger(amount) ||
		amount < AMOUNT_MIN ||
		amount > AMOUNT_MAX ||
		(often != null && !oftenFits(kind, often))
	)
		return null;
	const line: Line = {
		id,
		kind,
		amount,
		// Optional: a bad name costs the name only, a bad month counts as this month.
		name: typeof name === "string" ? cleanName(name) : "",
		enteredIn: pastMonth(enteredIn) ? enteredIn : thisMonth(),
	};
	if (OFTEN_CHOICES[kind] && oftenFits(kind, often)) line.often = often;
	if (kind === "card" && pastMonth(statement)) line.statement = statement;
	if (
		kind === "bnpl" &&
		typeof paymentsLeft === "number" &&
		paymentsLeftProblem(paymentsLeft) === null
	)
		line.paymentsLeft = paymentsLeft;
	if (kind === "otherPayment" && isPurpose(purpose)) line.purpose = purpose;
	// #222: how interest is charged, as chosen; a flat rate and its months only with a flat rate.
	if (isInterestKind(kind) && isInterest(interest)) {
		line.interest = interest;
		if (interest === "flat" && isWhole(flatRate) && !flatRateProblem(flatRate))
			line.flatRate = flatRate;
		if (
			interest === "flat" &&
			isWhole(agreementMonths) &&
			!monthsProblem(agreementMonths)
		)
			line.agreementMonths = agreementMonths;
	}
	if (DETAIL_KINDS.includes(kind)) {
		if (isWhole(monthsLeft) && !monthsProblem(monthsLeft))
			line.monthsLeft = monthsLeft;
		if (isWhole(owed) && owedProblem(owed) === null) line.owed = owed;
		if (isContract(contract)) line.contract = contract;
	}
	if (kind === "otherLoan" && isLender(lender)) line.lender = lender;
	// #314: the item on What you own a house or car loan paid for, by its id there.
	if (isAssetKind(kind) && isId(assetId)) line.assetId = assetId;
	return line;
}

const isWhole = (value: unknown): value is number =>
	typeof value === "number" && Number.isSafeInteger(value);

/** Whether this browser lets the page keep anything. */
function storageWorks(): boolean {
	try {
		const probe = `${commitmentsStorageKey}-probe`;
		localStorage.setItem(probe, "1");
		localStorage.removeItem(probe);
		return true;
	} catch {
		return false;
	}
}

/**
 * Reads the saved lines, each checked on its own: a line that fails is dropped, as is a second
 * line with an id already read. At most `LINES_MAX`, the first ones.
 */
export function loadCommitments(): Loaded {
	if (!storageWorks()) {
		if (!session) return { lines: [], blocked: true };
		const { lines, guarantor } = session;
		return { lines, ...(guarantor && { guarantor }), blocked: true };
	}
	// Storage works, but refused the last save: what shows isn't what's kept (CR218-2).
	if (session) {
		const { lines, guarantor } = session;
		return { lines, ...(guarantor && { guarantor }), blocked: true };
	}
	const raw = storedRaw();
	if (raw === undefined) return { lines: [], blocked: false, unreadable: true };
	const record =
		raw !== null && typeof raw === "object" && !Array.isArray(raw)
			? (raw as Record<string, unknown>)
			: {};
	// Nothing kept reads cleanly as none; anything else that isn't a record can't be read.
	const unreadable =
		raw !== null && record !== raw ? { unreadable: true as const } : {};
	// Yes or no, read on its own: anything else in its place reads as unanswered (#226).
	const guarantor = isGuarantor(record.guarantor)
		? { guarantor: record.guarantor }
		: {};
	if (!Array.isArray(record.lines))
		return {
			lines: [],
			blocked: false,
			...guarantor,
			...(record.lines !== undefined ? { unreadable: true } : unreadable),
		};
	const lines = linesFrom(record.lines);
	// A line that didn't read back (and wasn't past the most kept) is one this build can't read.
	const partial = lines.length < Math.min(record.lines.length, LINES_MAX);
	return {
		lines,
		blocked: false,
		...guarantor,
		...(partial ? { unreadable: true } : unreadable),
	};
}

/**
 * Whether a list was ever saved and is still kept, even an empty one (#419): Your map counts a
 * saved Commitments with no lines as RM 0, a DSR of 0%, rather than asking for commitments. This
 * tab's copy counts too, while storage refuses.
 */
export function commitmentsSaved(): boolean {
	if (session) return true;
	try {
		return localStorage.getItem(commitmentsStorageKey) !== null;
	} catch {
		return false;
	}
}

/** What's kept, parsed: null for nothing kept, undefined for something that isn't JSON. */
function storedRaw(): unknown {
	try {
		return JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null");
	} catch {
		return undefined;
	}
}

/** The largest id in a list, or 0 for none. */
const largestId = (lines: readonly { id: number }[]) =>
	lines.reduce((largest, { id }) => Math.max(largest, id), 0);

/**
 * The largest id ever given to a line on this device (QA330-1): the record's `lastId`, or for a
 * record saved before it, its largest line's. A removed line's id is never given again, so an
 * answer about it on another page (Tax relief's "Counts as") never passes to a new line. 0 for
 * nothing kept.
 */
export function lastIdKept(): number {
	if (session) return session.lastId ?? largestId(session.lines);
	const raw = storedRaw();
	if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return 0;
	const { lastId, lines } = raw as Record<string, unknown>;
	const kept = isWhole(lastId) && lastId > 0 ? lastId : 0;
	const read = Array.isArray(lines) ? largestId(linesFrom(lines)) : 0;
	return Math.max(kept, read);
}

/**
 * Lines as kept, each checked on its own: a line that fails is dropped, as is a second line with an
 * id already read. At most `LINES_MAX`, the first ones. The saved record's lines, and a prefilled
 * link's lines held in the tab as the person edits them (#229), are read back through this.
 */
export function linesFrom(values: readonly unknown[]): Line[] {
	const lines: Line[] = [];
	for (const value of values) {
		const line = lineFrom(value);
		if (line && !lines.some(({ id }) => id === line.id)) lines.push(line);
		if (lines.length === LINES_MAX) break;
	}
	return lines;
}

/**
 * Saves the list, quietly, at most `LINES_MAX` lines, and the guarantor answer once given: yes or
 * no, and nothing else about it (#226). Returns false when the browser refused; this tab's copy
 * still holds it until the page is closed.
 */
export function saveCommitments(
	lines: readonly Line[],
	guarantor?: Guarantor,
): boolean {
	const list = lines.slice(0, LINES_MAX);
	// The largest id given, kept with the list once a removed line's was larger than any left, so
	// it isn't given again (QA330-1). A build before it ignores the field, and its save drops it:
	// then the largest line's id stands in.
	const lastId = Math.max(lastIdKept(), largestId(list));
	const kept = {
		lines: list,
		...(isGuarantor(guarantor) ? { guarantor } : {}),
		...(lastId > largestId(list) && { lastId }),
	};
	try {
		localStorage.setItem(commitmentsStorageKey, JSON.stringify(kept));
		session = null;
		return true;
	} catch {
		session = kept;
		return false;
	}
}

/** Clears the saved list, and this tab's copy. */
export function clearCommitments() {
	session = null;
	try {
		localStorage.removeItem(commitmentsStorageKey);
	} catch {
		// Nothing was kept.
	}
}

/**
 * The id for a new line: one more than the largest ever given (`lastIdKept`) or in the list, so a
 * removed line's id isn't given again (QA330-1).
 */
export const nextId = (lines: readonly Line[], lastId = lastIdKept()) =>
	Math.max(lastId, largestId(lines)) + 1;

/**
 * Lines as the Commitments page saves them, with each line's link to What you own as it's kept now
 * (#314): What you own sets and takes off a loan's `assetId`, so the page's own copy of it, read as
 * it arrived, may be out of date. A line kept now carries its kept link, or none; a line that isn't
 * kept (new, or removed meanwhile in another tab) carries none. So a save here never brings back a
 * link What you own took off, nor loses one it made, and an edit, which replaces a line's details
 * whole, keeps its link. Never changes `lines`.
 */
export function withKeptLinks(lines: readonly Line[]): Line[] {
	const kept = loadCommitments().lines;
	return lines.map((line) => {
		const { assetId: _shown, ...rest } = line;
		const assetId = keptAssetId(line.id, kept);
		return assetId === undefined ? rest : { ...rest, assetId };
	});
}

/**
 * The What you own item line `id` is linked to as it's kept now, not as the page's copy says: What
 * you own sets and takes it off, perhaps in another tab (`withKeptLinks`, CR437-3). None for a line
 * that isn't kept.
 */
export const keptAssetId = (
	id: number,
	kept: readonly Line[] = loadCommitments().lines,
): number | undefined => kept.find((line) => line.id === id)?.assetId;

/** A JSON object, as parsed: not null, not an array. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Links a loan to an item on What you own (#314, decision #282, 5), on the loan: `loanId`'s line
 * gets `assetId`, and any other line linked to that item loses its link, so an item has one loan at
 * most and a loan one item. `loanId` null takes the item's link off, as when the item is removed.
 * A loan that's gone, or isn't a house or car loan, is linked to nothing.
 *
 * The record is changed where it's kept, as it's kept (CR314-1): the link is written from What you
 * own, with no visit to Commitments, perhaps from a tab left open on an older build, so it never
 * goes through this build's reader, which keeps only the fields it knows. Only `assetId` changes, on
 * the lines that gain or lose it; every other field of every line, the lines past `LINES_MAX`, and
 * the record's own fields go back as kept (JSON's spacing aside). Not done while the browser isn't
 * keeping the list (`blocked`: this tab's copy may be older than what's kept), nor while it can't
 * be read whole (`unreadable`). Written only when something changed. Returns whether the list as
 * kept now has the link asked for.
 */
export function linkAsset(loanId: number | null, assetId: number): boolean {
	const now = loadCommitments();
	if (now.blocked || now.unreadable) return false;
	const raw = storedRaw();
	// Nothing kept: no loan to link, and no link to take off.
	if (raw === null) return loanId === null;
	if (!isRecord(raw) || !Array.isArray(raw.lines)) return false;
	// The line this build reads for the loan: the first kept with its id (`linesFrom`).
	const loan =
		loanId === null
			? undefined
			: now.lines.find((line) => line.id === loanId && isAssetKind(line.kind));
	const target = loan
		? raw.lines.find(
				(entry): entry is Record<string, unknown> =>
					isRecord(entry) && entry.id === loan.id,
			)
		: undefined;
	let changed = false;
	for (const entry of raw.lines) {
		if (!isRecord(entry)) continue;
		if (entry === target) {
			if (entry.assetId !== assetId) {
				entry.assetId = assetId;
				changed = true;
			}
		} else if (entry.assetId === assetId) {
			delete entry.assetId;
			changed = true;
		}
	}
	if (!changed) return loanId === null || target !== undefined;
	try {
		localStorage.setItem(commitmentsStorageKey, JSON.stringify(raw));
		return true;
	} catch {
		// Refused (storage full): nothing changed, and this tab keeps no copy of its own.
		return false;
	}
}

/** Takes an item's link off whichever loan has it (#314): the item was removed on What you own. */
export const unlinkAsset = (assetId: number) => linkAsset(null, assetId);

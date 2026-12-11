// What the Commitments page keeps on this device (spec #205 "Saved commitments", ADR-0002): its
// own record, beside the Salary one, in local storage only and never sent anywhere. Everything
// read back is checked, as Salary's is: storage can hold anything, an older version's shape, a
// hand edit, or another site's script on a shared origin. A line that fails its check is dropped
// on its own, so one bad line doesn't cost the rest, and a field added later needs no migration.

import {
	AMOUNT_MAX,
	AMOUNT_MIN,
	DETAIL_KINDS,
	flatRateProblem,
	type Guarantor,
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

export const commitmentsStorageKey = "petawang-commitments";

/** The longest name a line keeps: a nickname such as "Myvi", not a description. */
export const NAME_MAX = 40;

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
}

/**
 * This tab's copy of the last record the browser refused to save (storage blocked or full), kept
 * in memory, so the list holds until the page is closed. Null once a save succeeds.
 */
let session: { lines: Line[]; guarantor?: Guarantor } | null = null;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** This month as "2026-12", in the device's time zone. */
export function thisMonth(now = new Date()): string {
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** A month as saved, "2026-11", if it's a real month and not after this one. */
const pastMonth = (value: unknown): value is string =>
	typeof value === "string" && MONTH.test(value) && value <= thisMonth();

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
	return line;
}

const isWhole = (value: unknown): value is number =>
	typeof value === "number" && Number.isSafeInteger(value);

/** A name as kept: trimmed, then at most `NAME_MAX` characters, with no space left at the end. */
export const cleanName = (name: string) =>
	name.trim().slice(0, NAME_MAX).trimEnd();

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
	if (!storageWorks()) return { lines: [], ...session, blocked: true };
	// Storage works, but refused the last save: what shows isn't what's kept (CR218-2).
	if (session) return { ...session, blocked: true };
	let raw: unknown;
	try {
		raw = JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null");
	} catch {
		return { lines: [], blocked: false };
	}
	const record =
		raw !== null && typeof raw === "object" && !Array.isArray(raw)
			? (raw as Record<string, unknown>)
			: {};
	// Yes or no, read on its own: anything else in its place reads as unanswered (#226).
	const guarantor = isGuarantor(record.guarantor)
		? { guarantor: record.guarantor }
		: {};
	if (!Array.isArray(record.lines))
		return { lines: [], blocked: false, ...guarantor };
	return { lines: linesFrom(record.lines), blocked: false, ...guarantor };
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
	const kept = {
		lines: lines.slice(0, LINES_MAX),
		...(isGuarantor(guarantor) ? { guarantor } : {}),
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

/** The id for a new line: one more than the largest in the list. */
export const nextId = (lines: readonly Line[]) =>
	lines.reduce((largest, { id }) => Math.max(largest, id), 0) + 1;

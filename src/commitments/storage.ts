// What the Commitments page keeps on this device (spec #205 "Saved commitments", ADR-0002): its
// own record, beside the Salary one, in local storage only and never sent anywhere. Everything
// read back is checked, as Salary's is: storage can hold anything, an older version's shape, a
// hand edit, or another site's script on a shared origin. A line that fails its check doesn't show,
// and doesn't cost the rest; a save keeps it as it is, beside what another tab saved (#351). How a
// list is read, saved and numbered is `listRecord`'s, shared with What you own.

import {
	cleanName,
	isId,
	isMonth,
	isWhole,
	listRecord,
	NAME_MAX,
	thisMonth,
} from "#/site/device-list";
import { isRecord } from "#/site/device-storage";
import { earlierZakatPaid, saveSalaryZakatYears } from "#/tax/storage";
import {
	AMOUNT_MAX,
	AMOUNT_MIN,
	DETAIL_KINDS,
	flatRateProblem,
	type Guarantor,
	hasDueMonth,
	isAssetKind,
	isContract,
	isGuarantor,
	isInterest,
	isInterestKind,
	isKind,
	isLender,
	isPurpose,
	isZakat,
	isZakatKind,
	isZakatPaid,
	LINES_MAX,
	type Line,
	monthsProblem,
	OFTEN_CHOICES,
	oftenFits,
	owedProblem,
	paidOf,
	paymentsLeftProblem,
	replacesSalary,
	type SalaryPaid,
	type YearlyPaid,
	type ZakatPaid,
} from "./index";

// The name and month helpers are shared with What you own (src/site/device-list.ts, CR307-4);
// they're exported from here too, for this page's own modules.
export { cleanName, NAME_MAX, thisMonth };

export const commitmentsStorageKey = "petawang-commitments";

/** What's saved, read back. With storage blocked or full, `lines` is this tab's copy. */
export interface Loaded {
	lines: Line[];
	/**
	 * The list isn't kept: the browser refuses to keep anything, refused the last save (storage
	 * full), or a newer build saved it, so what's added is this tab's copy and lasts only while the
	 * page is open (CR218-2), or until the list changes in another tab.
	 */
	blocked: boolean;
	/** Kept lines this build can't read: not shown, kept by a save, counted towards the most. */
	unread?: number;
	/**
	 * The answer to "Have you guaranteed a loan for someone else?" (#226): yes or no only, and absent
	 * until it's answered. A record saved before #226 has none, and reads as unanswered.
	 */
	guarantor?: Guarantor;
	/** How Salary's zakat is paid (#653): it isn't a line, so it's kept beside them. */
	salaryPaid?: SalaryPaid;
	/**
	 * The record was there but couldn't be read whole: it isn't JSON, isn't a record, or holds a
	 * line this build can't read (a hand edit, or a kind a newer build added). What shows is what
	 * could be read; a page that would act on a line being gone (Tax relief dropping its answers,
	 * #330) waits for a clean read. Absent when everything kept was read.
	 */
	unreadable?: true;
}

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
		nextDue,
		statement,
		paymentsLeft,
		purpose,
		zakatKind,
		zakatPaid,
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
		!isId(id) ||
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
	// #638: the next month it's due, only on a payment that isn't monthly.
	if (hasDueMonth(line.often) && isMonth(nextDue)) line.nextDue = nextDue;
	if (kind === "card" && pastMonth(statement)) line.statement = statement;
	if (
		kind === "bnpl" &&
		typeof paymentsLeft === "number" &&
		paymentsLeftProblem(paymentsLeft) === null
	)
		line.paymentsLeft = paymentsLeft;
	if (kind === "otherPayment" && isPurpose(purpose)) line.purpose = purpose;
	// #651: a kind this build doesn't know costs the kind only, so it's asked again.
	if (line.purpose === "zakat" && isZakatKind(zakatKind))
		line.zakatKind = zakatKind;
	if (isZakat(line) && line.zakatKind !== "fitrah" && isZakatPaid(zakatPaid))
		line.zakatPaid = zakatPaid;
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

const record = listRecord({
	key: commitmentsStorageKey,
	version: 1,
	max: LINES_MAX,
	read: lineFrom,
	field: "lines",
	unversioned: true,
});

/** The guarantor's answer as kept: yes or no; anything else in its place reads as unanswered (#226). */
function guarantorKept(): Guarantor | undefined {
	const answer = record.current()?.guarantor;
	return isGuarantor(answer) ? answer : undefined;
}

/** What's kept about Salary's zakat; null for a record saved before each zakat had its answer. */
function salaryZakatKept(): Record<string, unknown> | null {
	const kept = record.current()?.salaryZakat;
	return isRecord(kept) ? kept : null;
}

/**
 * How Salary's zakat is paid, as kept here or in the tab with a link (#657), checked: the answer
 * alone, or with once a year and its due month. Anything else reads as not answered.
 */
export function salaryPaidFrom(raw: unknown): SalaryPaid | undefined {
	if (!isRecord(raw)) return isZakatPaid(raw) ? raw : undefined;
	const { paid, often, nextDue } = raw;
	if (paid !== "self" || often !== "yearly")
		return isZakatPaid(paid) ? paid : undefined;
	return { paid, often, ...(isMonth(nextDue) && { nextDue }) };
}

/**
 * Reads the saved lines, each checked on its own. At most `LINES_MAX`, the first ones.
 *
 * Until a build that has an answer for each zakat (#653) first saves, the ones given on Tax relief
 * for all of it go to the zakat they were about (#632): the saved lines, and Salary's unless a line
 * replaced it. Nothing is written here; the next save keeps them.
 */
export function loadCommitments(): Loaded {
	const { items, ...rest } = record.load();
	const guarantor = guarantorKept();
	const kept = salaryZakatKept();
	const earlier = kept ? undefined : earlierZakatPaid().paid;
	const paid = kept
		? salaryPaidFrom(kept)
		: replacesSalary(items)
			? undefined
			: earlier;
	return {
		lines: earlier
			? items.map((line) =>
					isZakat(line) && paidOf(line) === null
						? { ...line, zakatPaid: earlier }
						: line,
				)
			: items,
		...rest,
		...(guarantor && { guarantor }),
		...(paid && { salaryPaid: paid }),
	};
}

/** Whether the list holds the most it keeps, counting kept lines this build can't read. */
export const isFull = ({
	lines,
	unread = 0,
}: Pick<Loaded, "lines" | "unread">) => lines.length + unread >= LINES_MAX;

/**
 * Whether a list was ever saved and is still kept, even an empty one (#419): Your map counts a
 * saved Commitments with no lines as RM 0, a DSR of 0%, rather than asking for commitments. This
 * tab's copy counts too, while storage refuses. Salary's zakat answered on Tax relief, with no list
 * (`saveSalaryPaid`), isn't one.
 */
export function commitmentsSaved(): boolean {
	const now = record.current();
	return record.isKept() && !(now && now.lines === undefined);
}

/**
 * The largest id ever given to a line on this device (QA330-1). A removed line's id is never given
 * again, so an answer about it on another page (Tax relief's "Counts as") never passes to a new
 * line. 0 for nothing kept.
 */
export const lastIdKept = record.lastIdKept;

/**
 * Lines as kept, each checked on its own: a line that fails is dropped, as is a second line with an
 * id already read. At most `LINES_MAX`, the first ones. A prefilled link's lines, held in the tab as
 * the person edits them (#229), are read back through this.
 */
export const linesFrom = record.itemsFrom;

/**
 * Saves the list, quietly, keeping lines this build can't read, at most `LINES_MAX` in all, and the
 * answers beside it, each the one given, else the one kept: the guarantor's (#226), and how
 * Salary's zakat is paid (#653). Returns false when it isn't kept; this
 * tab's copy still holds it until the page is closed, or until the list changes in another tab.
 *
 * It writes the whole list, so what's passed starts from `loadCommitments()` read just before, never
 * from a list the page read earlier: another tab may have changed it since (#351).
 */
export function saveCommitments(
	lines: readonly Line[],
	guarantor: Guarantor | undefined = guarantorKept(),
	salaryPaid: SalaryPaid | null = loadCommitments().salaryPaid ?? null,
): boolean {
	const kept = record.save(lines, {
		...(isGuarantor(guarantor) && { guarantor }),
		...salaryZakatBeside(salaryPaid),
	});
	// Tax relief's figures for Salary's zakat go when the person's own takes its place (#655).
	if (kept && replacesSalary(lines)) saveSalaryZakatYears({});
	return kept;
}

/**
 * What's written about Salary's zakat. Left out while there's nothing to say; kept empty once an
 * answer from Tax relief was read or set aside, so that one isn't read again (`loadCommitments`).
 */
function salaryZakatBeside(paid: SalaryPaid | null): {
	salaryZakat?: { paid?: ZakatPaid } | YearlyPaid;
} {
	const kept = salaryZakatKept();
	if (!kept && !paid && !earlierZakatPaid().given) return {};
	if (!paid) return { salaryZakat: {} };
	return { salaryZakat: typeof paid === "object" ? paid : { paid } };
}

/**
 * Keeps how Salary's zakat is paid (#653), or null to ask again. With no list saved, it's kept
 * without one, so Your map doesn't take the answer for a saved Commitments with nothing in it
 * (`commitmentsSaved`).
 */
export function saveSalaryPaid(paid: SalaryPaid | null): boolean {
	if (paid === null && loadCommitments().salaryPaid === undefined) return true;
	return commitmentsSaved()
		? saveCommitments(loadCommitments().lines, undefined, paid)
		: record.saveBeside(salaryZakatBeside(paid));
}

/** Clears the saved list, and this tab's copy. */
export function clearCommitments(): void {
	record.clear();
}

/** The id for a new line: one more than the largest ever given or in the list (QA330-1). */
export const nextId = record.nextId;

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
	const raw = record.stored();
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

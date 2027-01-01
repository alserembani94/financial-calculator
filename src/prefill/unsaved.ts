// Unsaved details (spec #181, decided on "How do unsaved details move through the app?", #135):
// what a prefilled link brought into this tab, held until the person saves or discards them. Kept
// in this tab's sessionStorage as the link's own text, so reading them back goes through the same
// strict reader as the link did; in memory when sessionStorage is blocked, until the page reloads.
// Never sent anywhere, and never written to the saved record without being asked (ADR-0002).
//
// Commitments (#229, decided on #193): a link can carry commitment lines too, kept here as lines
// beside the link's text, read back through Commitments' own checked reader. The link's two parts
// each cover their own record: details (Salary and Your map) when the link carried any, and the
// whole commitments list when it carried any commitment key. A part the link didn't carry leaves
// what's saved for it alone, and shows it.
//
// What you own (#320, decided on #283): a link's `own` items and EPF keys are a third part, held
// beside the others as items, read back through What you own's own checked reader. Its items cover
// the whole list (EPF aside), and its EPF keys the one EPF value What you own and Your map share.
// In a link with any What you own key, `epf` belongs to that part, not to the details: a link of
// what someone owns, with their EPF, never replaces their saved salary.
//
// How they're held, and read back, is ./held.ts's (CR320-6); this module reads links and saves.

import { DEFAULT_OPTIONS, type OtherPay, type Sen } from "#/breakdown";
import type { Line, ZakatPaid } from "#/commitments";
import {
	lastIdKept,
	loadCommitments,
	saveCommitments,
	saveSalaryPaid,
	thisMonth,
} from "#/commitments/storage";
import { saveHeldChanges } from "#/pay-changes/storage";
import {
	type Loaded,
	type Saved,
	saveFromLink,
	savingsBandAt,
	today,
} from "#/salary/storage";
import {
	keepLinePartsMatching,
	type LineParts,
	loadTax,
	NO_LINE_PARTS,
	type SalaryZakatYears,
	saveLineParts,
	saveTax,
	withSalaryZakatYears,
	withSspnOwnChild,
	type YesNo,
} from "#/tax/storage";
import { accountsAt, epfTotal, thisDay } from "#/what-you-own/epf";
import { syncWithSalary } from "#/what-you-own/epf-store";
import {
	epfFromLink,
	from55For,
	givesEpf,
	itemsFromLink,
	type LinkEpf,
	linkFigure,
	type OwnFromLink,
	sameEpf,
	sameItems,
	withFigure,
} from "#/what-you-own/from-link";
import { isEpfItem } from "#/what-you-own/index";
import { saveOwnFromLink } from "#/what-you-own/link-store";
import {
	lastIdKept as lastOwnIdKept,
	loadWhatYouOwn,
	nextId as nextOwnId,
} from "#/what-you-own/storage";
import {
	carriesDetails,
	forgetUnsaved,
	keepUnsaved,
	readUnsaved,
	type Unsaved,
} from "./held";
import {
	type LinkLine,
	type LinkNotes,
	type LinkValues,
	NO_VALUES,
	readLink,
} from "./link";

export {
	carriesDetails,
	keepUnsaved,
	readUnsaved,
	type Unsaved,
	unsavedStorageKey,
} from "./held";

/** The commitments a link's lines are: named by their kind (no name of their own), entered now. */
export const linesFromLink = (lines: readonly LinkLine[]): Line[] =>
	lines.map(({ kind, amount }, i) => ({
		id: i + 1,
		kind,
		amount,
		name: "",
		enteredIn: thisMonth(),
	}));

/**
 * Changes some unsaved values, as the person edits them on a page. Nothing if there are none. EPF
 * savings typed on Your map change the link's EPF item too, when it carried one (#320), so What
 * you own shows the same figure; `age` is the age they're typed for.
 */
export function editUnsaved(change: Partial<LinkValues>, age?: number | null) {
	const unsaved = readUnsaved();
	if (!unsaved) return;
	const own = unsaved.own;
	keepUnsaved({
		...unsaved,
		values: carriesDetails(unsaved)
			? { ...unsaved.values, ...change }
			: unsaved.values,
		...(own?.epf &&
			change.savings !== undefined && {
				own: withLinkFigure(own, change.savings, age ?? null),
			}),
	});
}

/**
 * Changes the other pay added while a link's details show (#565). Nothing if the tab has no details
 * from a link.
 */
export function editUnsavedOtherPay(otherPay: readonly OtherPay[]) {
	const unsaved = readUnsaved();
	if (unsaved && carriesDetails(unsaved)) keepUnsaved({ ...unsaved, otherPay });
}

/** How a link's Salary zakat is paid (#653). Nothing if the tab has no details from a link. */
export function editUnsavedSalaryPaid(salaryPaid: ZakatPaid) {
	const unsaved = readUnsaved();
	if (unsaved && carriesDetails(unsaved))
		keepUnsaved({ ...unsaved, salaryPaid });
}

/** Each year's own figure for a link's Salary zakat (#655). Nothing without details from a link. */
export function editUnsavedSalaryZakat(salaryZakat: SalaryZakatYears) {
	const unsaved = readUnsaved();
	if (unsaved && carriesDetails(unsaved))
		keepUnsaved({ ...unsaved, salaryZakat });
}

/**
 * What you own's part with Your map's figure typed: in the link's EPF item. Emptied, the link no
 * longer gives it: the saved figure (none, with no EPF saved) goes back in, and the link's EPF
 * item goes once it's what's saved, as Your map's own empty field leaves the figure unsaved.
 */
function withLinkFigure(
	own: OwnFromLink,
	amount: Sen | null,
	age: number | null,
): OwnFromLink | null {
	if (!own.epf) return own;
	if (amount !== null)
		return { ...own, epf: withFigure(own.epf, amount, age, thisDay()) };
	const kept = loadWhatYouOwn().items.find(isEpfItem);
	const back = withFigure(
		own.epf,
		kept ? linkFigure(kept, age) : 0,
		age,
		thisDay(),
	);
	const same = kept
		? JSON.stringify(accountsAt(back.epf, age, back.combined).accounts) ===
			JSON.stringify(accountsAt(kept.epf, age, kept.combined).accounts)
		: epfTotal(back.epf) === 0;
	const epf = same ? null : back;
	return own.items === null && epf === null ? null : { ...own, epf };
}

/**
 * Changes What you own's part as the person edits it on What you own (#320): its items when the
 * link carried them, its EPF item when it carried EPF keys. They stay unsaved, as edits to unsaved
 * details do. EPF's figure goes to the unsaved details too, when they carry it, so Your map shows
 * what What you own shows. Nothing if the tab has no What you own part.
 */
export function editUnsavedOwn(
	change: Partial<OwnFromLink>,
	figure?: { amount: number; age: number | null },
) {
	const unsaved = readUnsaved();
	if (!unsaved?.own) return;
	const items =
		change.items !== undefined && unsaved.own.items !== null
			? change.items
			: unsaved.own.items;
	// An include box off stays only with its entry: one added in the tab may take a removed id.
	const ids = new Set(items?.map((item) => item.id));
	keepUnsaved({
		...unsaved,
		ownOff: unsaved.ownOff?.filter((id) => ids.has(id)),
		...(figure &&
			carriesDetails(unsaved) &&
			unsaved.values.savings !== null && {
				values: { ...unsaved.values, savings: figure.amount },
			}),
		own: {
			items,
			epf:
				change.epf !== undefined && unsaved.own.epf !== null
					? change.epf
					: unsaved.own.epf,
		},
	});
}

/**
 * Changes the unsaved commitment lines, as the person edits them on Commitments (#229): they stay
 * unsaved, as edits to unsaved details do. Nothing if the tab has no commitments from a link.
 * Tax relief's answers keep only those that still name a line (CR332-1): a line added in the tab
 * can take the id of one removed there, and must be asked again, not given its answer.
 */
export function editUnsavedCommitments(lines: readonly Line[]) {
	const unsaved = readUnsaved();
	if (unsaved?.commitments)
		keepUnsaved({
			...unsaved,
			commitments: [...lines],
			...(unsaved.tax && { tax: keepLinePartsMatching(unsaved.tax, lines) }),
		});
}

/**
 * Changes Tax relief's answers about the link's lines (#332): they stay in the tab, with the lines,
 * until Save or Discard. Nothing if the tab has no commitments from a link.
 */
export function editUnsavedTax(parts: LineParts) {
	const unsaved = readUnsaved();
	if (unsaved?.commitments) keepUnsaved({ ...unsaved, tax: parts });
}

/**
 * Changes Tax relief's SSPN "For your own child?" while the link's What you own part shows
 * (CR439-4): it stays in the tab, with that part, until Save or Discard. Nothing if the tab has no
 * What you own part from a link.
 */
export function editUnsavedOwnChild(answer: YesNo) {
	const unsaved = readUnsaved();
	if (unsaved?.own) keepUnsaved({ ...unsaved, ownChild: answer });
}

/**
 * Changes which of the link's entries the Simulator leaves out (#320): their include boxes, kept in
 * the tab with the link, never in the Simulator's saved settings (CR320-2). Nothing if the tab has
 * no list from a link.
 */
export function editUnsavedLeftOut(ids: readonly number[]) {
	const unsaved = readUnsaved();
	if (unsaved?.own?.items) keepUnsaved({ ...unsaved, ownOff: [...ids] });
}

/** Drops this tab's unsaved details. */
export function dropUnsaved() {
	forgetUnsaved();
}

/**
 * Whether the link's commitments are the saved list already: the lines Save would write, the same
 * kinds and amounts in the same order, with no name or detail of their own (#229).
 */
export function sameCommitments(lines: readonly LinkLine[]): boolean {
	const saved = loadCommitments().lines;
	return (
		saved.length === lines.length &&
		saved.every(({ id, enteredIn, ...line }, i) => {
			const keys = Object.keys(line).sort().join();
			return (
				keys === "amount,kind,name" &&
				line.name === "" &&
				line.kind === lines[i].kind &&
				line.amount === lines[i].amount
			);
		})
	);
}

/**
 * Whether every value the link carried is what's saved already: then the page would look the same
 * with or without it, and the link shows no band (#135; PM183-4). A year counts as a difference,
 * since it's never saved. "married" without the spouse matches either married status.
 */
export function sameAsSaved(values: LinkValues, loaded: Loaded): boolean {
	const saved = loaded.kind === "empty" ? null : loaded.saved;
	if (saved === null || values.year !== null) return false;
	const same = <T>(carried: T | null, kept: T) =>
		carried === null || carried === kept;
	return (
		same(values.salary, saved.salary) &&
		same(values.age, saved.age) &&
		(values.status === "married"
			? saved.status.startsWith("married-")
			: same(values.status, saved.status)) &&
		same(values.children, saved.children) &&
		same(values.skbbk, saved.skbbk) &&
		same(values.zakat, saved.zakat) &&
		same(values.wifeDeduction, saved.wifeDeduction) &&
		same(values.savings, saved.savingsNow?.amount ?? null) &&
		same(values.savingsType, saved.savingsType)
	);
}

/**
 * What you own's part of a link (#320), as the tab holds it, or null when the link carried none,
 * or only what's saved already. Its items are numbered after every id given on this device, so
 * none of them is an id the Simulator's include boxes or a loan already name. Its EPF item is the
 * saved one with the link's accounts, for the link's age, else the age saved with Salary's details,
 * else the one EPF's form was given. From 55 only `epf` is read (#283, 3): `epfs` and `epff` are
 * dropped then, with the usual note (`dropped`).
 */
function ownFrom(
	link: Extract<ReturnType<typeof readLink>, { kind: "values" }>,
	loaded: Loaded,
): { own: OwnFromLink | null; dropped: boolean } {
	// Your map's figure saved in Salary's record by an older build is What you own's EPF first
	// (#311), as the pages bring them into step: what's saved is compared after that.
	syncWithSalary();
	const saved = loadWhatYouOwn().items;
	const kept = saved.find(isEpfItem);
	const savedAge = loaded.kind === "empty" ? null : (loaded.saved?.age ?? null);
	const age = link.values.age ?? savedAge ?? kept?.age ?? null;
	const from55 = from55For(age, kept);
	const given: LinkEpf = {
		persaraan: link.values.savings,
		sejahtera: from55 ? null : (link.own?.sejahtera ?? null),
		fleksibel: from55 ? null : (link.own?.fleksibel ?? null),
	};
	const dropped =
		from55 && (link.own?.sejahtera != null || link.own?.fleksibel != null);
	const linkItems = link.own?.items ?? null;
	const items =
		linkItems !== null && !sameItems(saved, linkItems)
			? itemsFromLink(linkItems, lastOwnIdKept() + 1, thisDay().slice(0, 7))
			: null;
	// With no age anywhere, a link of details alone (Your map's) saves no EPF savings, as before
	// #320 (QA184-2): there's no telling which accounts they are. A link of What you own's keys
	// still brings its EPF, as accounts under 55, and EPF's form asks the age.
	const epf =
		(age !== null || link.own !== null) &&
		givesEpf(given) &&
		!sameEpf(kept, given, age)
			? epfFromLink(kept, given, {
					age,
					from55,
					// After every id given and every one of the link's items (CR320-3): an entry of the
					// link's never shares its id with EPF, in the tab or in the Simulator's boxes.
					id: nextOwnId([...saved, ...(items ?? [])]),
					today: thisDay(),
				})
			: null;
	return {
		own: items === null && epf === null ? null : { items, epf },
		dropped,
	};
}

/** What arriving at a page from a link did. */
export type Arrival =
	| { kind: "none" | "newer" | "same" | "unsaved" }
	/** A link with nothing usable: its notes show, and earlier unsaved details stay. */
	| { kind: "empty"; notes: LinkNotes };

/**
 * Reads a page's hash on arrival. A link's values become this tab's unsaved details, replacing any
 * before; a link equal to what's saved drops them instead; a link that isn't one, was made for a
 * newer Petawang, or has nothing usable in it leaves them as they are (story 27). A link equal to
 * what's saved still has its notes shown.
 */
export function arrive(hash: string, loaded: Loaded): Arrival {
	const link = readLink(hash);
	if (link.kind === "none" || link.kind === "newer") return { kind: link.kind };
	if (link.kind === "empty") return link;
	// Each part on its own (#229): details the same as what's saved, or none, leave the saved Details
	// showing; commitments the same as the saved list, or none, leave the saved list showing; What
	// you own's the same (#320). In a link with any What you own key, `epf` is that part's.
	const ownKeys = link.own !== null;
	const detailValues = ownKeys
		? { ...link.values, savings: null }
		: link.values;
	const noDetails = Object.values(detailValues).every(
		(value) => value === null,
	);
	const details = !noDetails && !sameAsSaved(detailValues, loaded);
	const lines =
		link.lines !== null && !sameCommitments(link.lines) ? link.lines : null;
	const { own, dropped } = ownFrom(link, loaded);
	const notes = dropped ? { ...link.notes, unusable: true } : link.notes;
	if (!details && lines === null && own === null) {
		dropUnsaved();
		// Nothing to choose, but anything the link couldn't use is still said (RE183-1).
		const { unusable, askedYear } = notes;
		return unusable || askedYear !== null
			? { kind: "empty", notes }
			: { kind: "same" };
	}
	keepUnsaved({
		values: details ? link.values : NO_VALUES,
		notes,
		...(!details && { details: false }),
		...(lines !== null && { commitments: linesFromLink(lines) }),
		...(own !== null && { own }),
		...(own !== null && ownKeys && { ownKeys: true }),
	});
	return { kind: "unsaved" };
}

/**
 * The record Save writes from unsaved details (#184): the whole record for Salary and Your map, so
 * Replace clears what the link didn't carry (story 17), but for one that `keepsSavedSalary`. What the link left out is written as Salary
 * starts: no salary or age, single, no children, the default Options, no EPF savings (Save keeps
 * the saved ones, #311: `saveFromLink`), conventional. EPF savings are dated today, in the band
 * for the link's age; without an age there's no band to say what they were, so they aren't saved
 * (QA184-2). The year is never saved.
 */
export function recordFrom({ values, otherPay = [] }: Unsaved): Saved {
	const { salary, age, status, children, savings } = values;
	return {
		salary,
		age,
		// A married link without the spouse is never saved (`saveUnsaved`); for Your map's
		// projection, which doesn't use the status, it reads as Salary's default.
		status: status === null || status === "married" ? "single" : status,
		// Only what was added here: a link saves over the whole record (#565).
		otherPay,
		children: children ?? 0,
		skbbk: values.skbbk ?? DEFAULT_OPTIONS.skbbk,
		zakat: values.zakat ?? DEFAULT_OPTIONS.zakat,
		wifeDeduction: values.wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
		savedOn: today(),
		savingsNow:
			savings === null || age === null
				? null
				: {
						amount: savings,
						band: savingsBandAt(age),
						enteredOn: today(),
					},
		savingsType: values.savingsType ?? "conventional",
	};
}

/**
 * Whether a link's details leave a saved salary as it is: no salary, status or anything else of
 * Salary's, only an age, EPF savings and their type, or a year. A link of what someone owns needs
 * the age from 55, and never replaces their saved salary (#320).
 */
export const keepsSavedSalary = ({ values, otherPay = [] }: Unsaved) => {
	const { age, savings, savingsType, year, ...rest } = values;
	return (
		otherPay.length === 0 &&
		Object.values(rest).every((value) => value === null)
	);
};

/**
 * Saves this tab's unsaved details, as they are now with the person's edits, as their details on
 * this device, then drops them. Not a married link that doesn't say whether the spouse works: the
 * tax category is chosen on Salary first (Atif, 2026-12-10), so nothing happens.
 *
 * Each part the link carried replaces its own record (#193): the details the Salary record, but for
 * a link that keeps the saved salary (`keepsSavedSalary`), and
 * commitments the whole saved list, which Save adds when none are saved and Replace swaps. The
 * guarantor's answer isn't a commitment, and stays. A part the link didn't carry leaves its record
 * alone. Tax relief's answers about the link's lines go with them (#332).
 */
export function saveUnsaved() {
	const unsaved = readUnsaved();
	if (unsaved?.values.status === "married") return;
	if (unsaved && carriesDetails(unsaved))
		saveFromLink(
			recordFrom(unsaved),
			keepsSavedSalary(unsaved) ? unsaved.values : null,
		);
	// What was changed on Pay changes meanwhile (#585): kept with the pay it was worked out from.
	if (unsaved?.payChanges) saveHeldChanges(unsaved.payChanges);
	// What you own's part (#320) after the details: its EPF item is the newest figure, written
	// through over the one the details just saved.
	if (unsaved?.own) saveOwnFromLink(unsaved.own);
	// Tax relief's SSPN answer given with that part (CR439-4).
	if (unsaved?.own && unsaved.ownChild)
		saveTax(withSspnOwnChild(loadTax().record, unsaved.ownChild));
	if (unsaved?.commitments) {
		// The link's lines are numbered from 1 in the tab; saved, they take ids never given on this
		// device, so an answer kept about a replaced line (Tax relief's "Counts as") never passes
		// to one of them (QA330-1).
		const last = lastIdKept();
		const lines = unsaved.commitments.map((line, i) => ({
			...line,
			id: last + i + 1,
		}));
		const kept = saveCommitments(lines, loadCommitments().guarantor);
		// Tax relief's answers about them, under the ids they're saved with (#332). Once the list is
		// kept, what was said about the lines it replaced goes with them (CR332-3); not when the
		// browser refused it, and the saved list is still the one before.
		saveLineParts(
			unsaved.tax ?? NO_LINE_PARTS,
			unsaved.commitments.map((line, i) => [line, lines[i]] as const),
			kept ? lines : undefined,
		);
	}
	// The link's salary replaced the saved one, and what was said about its zakat with it: with no
	// answer given yet, how it's paid is asked again (#653), and a year's own figure goes (#655).
	// After the lines, so an answer isn't read from the list before. A link that keeps the saved
	// salary keeps what was said about its zakat too.
	if (unsaved && carriesDetails(unsaved) && !keepsSavedSalary(unsaved)) {
		saveSalaryPaid(unsaved.salaryPaid ?? null);
		const { record } = loadTax();
		const next = withSalaryZakatYears(record, unsaved.salaryZakat ?? {});
		if (next !== record) saveTax(next);
	}
	dropUnsaved();
}

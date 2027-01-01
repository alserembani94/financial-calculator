// What the Salary screen keeps on this device (spec #13 §6, ADR-0002): local storage only,
// nothing sent anywhere. Everything read back is checked, because storage can hold anything:
// an older version's shape, a hand edit, or another site's script on a shared origin.

import {
	CHILDREN_MAX,
	checkDetails,
	DEFAULT_OPTIONS,
	isMaritalStatus,
	type MaritalStatus,
	type OtherPay,
	type Sen,
} from "#/breakdown";
import { EPF_ACCOUNTS_CHANGE_AT_AGE } from "#/breakdown/details";
import { clearCommitments } from "#/commitments/storage";
import { clearMapLayout } from "#/map/overview/saved-layout";
import { clearPayChanges } from "#/pay-changes/storage";
import { SAVINGS_NOW_MAX, type Savings } from "#/projection";
import { clearSimulator } from "#/simulator/storage";
import { deviceStorage, isRecord } from "#/site/device-storage";
import { clearTax, saveSalaryZakatYears } from "#/tax/storage";
import { clearWhatYouOwn } from "#/what-you-own/storage";
import { otherPayFrom } from "./other-pay";

export const salaryStorageKey = "petawang-salary";

/** The age band a savings figure was entered for: its accounts change at 55 (#61). */
export type SavingsBand = "under-55" | "55-to-59";

/** The age band for EPF retirement savings entered at this age. */
export const savingsBandAt = (age: number): SavingsBand =>
	age >= EPF_ACCOUNTS_CHANGE_AT_AGE ? "55-to-59" : "under-55";

/** EPF retirement savings now, as entered on Your map (#61, #89). */
export interface SavingsNow {
	amount: Sen;
	band: SavingsBand;
	/** The day it was entered, as an ISO date: "2026-12-07". */
	enteredOn: string;
}

/** What's saved. The financial year isn't: a return visit opens on the latest (§6). */
export interface Saved {
	salary: Sen | null;
	/** Allowances, overtime and commission; a record saved before #563 has none. */
	otherPay: readonly OtherPay[];
	age: number | null;
	status: MaritalStatus;
	children: number;
	skbbk: boolean;
	zakat: boolean;
	wifeDeduction: boolean;
	/** The day it was last saved, as an ISO date: "2026-06-05". */
	savedOn: string;
	/**
	 * Kept with the Details; a record saved before #89 has none. Since #311 What you own's EPF item
	 * holds the figure, and writes it here too, for builds that read it only here
	 * (src/what-you-own/epf-store.ts).
	 */
	savingsNow: SavingsNow | null;
	/**
	 * Your map's Option (#90): which dividend record EPF retirement savings use. A record saved
	 * before #90 has none, and loads as conventional, the default.
	 */
	savingsType: Savings;
}

/**
 * What's saved. With storage blocked, `saved` is this tab's in-memory copy, so the Details reach
 * Your map and back until the page is closed (#89; QA88-1). With storage full (it works, but
 * refused the last save), it's this tab's copy too, and isn't what's kept: the page says so, as
 * when blocked, but can still clear what's kept (QA89-3, CR218-2).
 */
export type Loaded =
	| { kind: "blocked"; saved: Saved | null }
	| { kind: "full"; saved: Saved }
	| { kind: "empty" }
	| { kind: "saved"; saved: Saved };

/**
 * The record in storage, and this tab's copy of one the browser refused to keep (blocked or full),
 * so what's entered still holds between screens until the page is closed, or until the record
 * changes in another tab (#501, #504). Never sent anywhere.
 */
const store = deviceStorage<Saved>(salaryStorageKey);

function savingsNowFrom(value: unknown): SavingsNow | null {
	if (value === null || typeof value !== "object" || Array.isArray(value))
		return null;
	const { amount, band, enteredOn } = value as Record<string, unknown>;
	const date = realPastDate(enteredOn);
	if (
		typeof amount !== "number" ||
		!Number.isSafeInteger(amount) ||
		amount < 0 ||
		amount > SAVINGS_NOW_MAX ||
		(band !== "under-55" && band !== "55-to-59") ||
		date === null
	)
		return null;
	return { amount, band, enteredOn: date };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar date, no later than today, as an ISO date; otherwise null. */
function realPastDate(value: unknown): string | null {
	if (typeof value !== "string" || !ISO_DATE.test(value)) return null;
	const [y, m, d] = value.split("-").map(Number);
	const date = new Date(y, m - 1, d);
	// "2026-02-30" rolls over to March, and "0000-00-00" to 1899: neither formats back the same.
	if (today(date) !== value || value > today()) return null;
	return value;
}

/**
 * Reads what's saved. Each value is checked on its own, and one that fails is dropped as if it
 * had never been saved: a bad salary or age comes back empty, a bad status or children count as
 * the default. So a broken value costs one field, not the rest.
 */
export function load(): Loaded {
	const mine = store.copy();
	if (!store.works()) return { kind: "blocked", saved: mine };
	if (mine) return { kind: "full", saved: mine };
	const r = store.parsed();
	if (!isRecord(r)) return { kind: "empty" };
	const status = isMaritalStatus(r.status) ? r.status : "single";
	const num = (v: unknown) => (typeof v === "number" ? v : null);
	const errors = checkDetails({
		salary: num(r.salary),
		otherPay: [],
		age: num(r.age),
		status,
		children: num(r.children) ?? 0,
	});
	const salaryBad = errors.some((e) => e.startsWith("salary-"));
	const ageBad = errors.some((e) => e.startsWith("age-"));
	const children = num(r.children);
	const bool = (v: unknown, fallback: boolean) =>
		typeof v === "boolean" ? v : fallback;
	return {
		kind: "saved",
		saved: {
			salary: salaryBad ? null : num(r.salary),
			otherPay: otherPayFrom(r.otherPay),
			age: ageBad ? null : num(r.age),
			status,
			// Checked even for Single, where it's kept while hidden.
			children:
				children !== null &&
				Number.isInteger(children) &&
				children >= 0 &&
				children <= CHILDREN_MAX
					? children
					: 0,
			skbbk: bool(r.skbbk, DEFAULT_OPTIONS.skbbk),
			zakat: bool(r.zakat, DEFAULT_OPTIONS.zakat),
			wifeDeduction: bool(r.wifeDeduction, DEFAULT_OPTIONS.wifeDeduction),
			savedOn: realPastDate(r.savedOn) ?? today(),
			// All or nothing: an amount without its band or date can't be shown honestly.
			savingsNow: savingsNowFrom(r.savingsNow),
			savingsType: r.savingsType === "syariah" ? "syariah" : "conventional",
		},
	};
}

/**
 * Saves, quietly. Returns false when the browser refused; this tab's copy still holds it until
 * the page is closed.
 */
export function save(saved: Saved): boolean {
	const kept = store.write(saved, saved);
	// Tax relief's figures for this salary's zakat go when its option does (#655).
	if (kept && !saved.zakat) saveSalaryZakatYears({});
	return kept;
}

/** Whether this tab's copy is what shows: the last save was refused, so it isn't kept (CR218-2). */
export const heldInTab = () => store.copy() !== null;

/**
 * Saves the whole record a prefilled link's Save writes (#184), but EPF retirement savings now the
 * link didn't carry stay as saved: since #311 they're What you own's EPF, which a link's Replace
 * never takes, and this record keeps a copy of them for older builds
 * (src/what-you-own/epf-store.ts). Taking the copy out would read as the figure emptied. `only`,
 * for a link with none of Salary's details but the age, is what it gave: the rest stays as saved.
 */
export function saveFromLink(
	record: Saved,
	only: {
		age: number | null;
		savingsType: Saved["savingsType"] | null;
	} | null = null,
): boolean {
	const loaded = load();
	const kept = loaded.kind === "empty" ? null : loaded.saved;
	return save({
		...(only && kept
			? {
					...kept,
					age: only.age ?? kept.age,
					savingsType: only.savingsType ?? kept.savingsType,
					// The day is the age's, for the 6-month note (§6): kept when the link gave none.
					...(only.age !== null && { savedOn: record.savedOn }),
				}
			: record),
		savingsNow: record.savingsNow ?? kept?.savingsNow ?? null,
	});
}

/**
 * Saves Your map's parts into the saved record (#89, #90): EPF retirement savings now (`null`
 * takes it out; since #311 What you own's EPF item writes it, as a copy older builds read) and the
 * Option, keeping the Details and their date as they are. Nothing is saved when there are no saved
 * Details to keep them with. Returns whether the record was kept.
 */
export function saveMapParts(
	parts: Partial<Pick<Saved, "savingsNow" | "savingsType">>,
): boolean {
	const loaded = load();
	const saved = loaded.kind === "empty" ? null : loaded.saved;
	return saved ? save({ ...saved, ...parts }) : false;
}

/**
 * Saves Salary's parts: the Details, the Options and the day. Your map's parts (#89, #90) are
 * kept as they are now, read at save time, since Your map in another tab may have saved either
 * since Salary opened (QA89-2, CR90-1). Returns the record it saved.
 */
export function saveSalaryParts(
	parts: Omit<Saved, "savingsNow" | "savingsType">,
): Saved {
	const loaded = load();
	const saved = loaded.kind === "empty" ? null : loaded.saved;
	const next: Saved = {
		...parts,
		savingsNow: saved?.savingsNow ?? null,
		savingsType: saved?.savingsType ?? "conventional",
	};
	save(next);
	return next;
}

/**
 * "Clear saved details": clears everything personal kept on this device, the Details and options
 * the commitments list (spec #205), the Tax relief page's record (#327), What you own's list
 * (spec #306, #307), the Simulator's settings (story 59, #315), Your map's tile layout (story
 * 79, #424) and Pay changes' list (#578); the appearance and motion choices stay.
 */
export function clear() {
	clearCommitments();
	clearMapLayout();
	clearPayChanges();
	clearTax();
	clearWhatYouOwn();
	clearSimulator();
	store.remove();
}

/** Today as an ISO date, in the device's time zone. */
export function today(now = new Date()): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whether a saved date is more than 6 months before today (§6). */
export function isStale(savedOn: string, now = new Date()): boolean {
	const [y, m, d] = savedOn.split("-").map(Number);
	// From the day after the 6-month anniversary, not on it.
	return today(now) > today(new Date(y, m - 1 + 6, d));
}

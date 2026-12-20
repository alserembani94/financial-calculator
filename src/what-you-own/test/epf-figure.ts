// Tests only (#311): Your map's EPF retirement savings now as What you own keeps it, in its EPF
// item, read back in the shape Salary's record used to keep it (`savingsNow`), so tests written
// against that shape read the one stored value wherever it is.

import { act } from "@testing-library/react";
import { whatYouOwnStorageKey } from "../storage";

/** The figure from What you own's EPF item: Akaun Persaraan, or Akaun 55 and Akaun Emas together. */
export function epfFigure(): {
	amount: number;
	band: "under-55" | "55-to-59";
	enteredOn: unknown;
} | null {
	const record = JSON.parse(
		localStorage.getItem(whatYouOwnStorageKey) ?? "null",
	) as { items?: Record<string, unknown>[] } | null;
	const item = record?.items?.find((each) => each.kind === "epf");
	if (!item) return null;
	const epf = item.epf as Record<string, number>;
	return "akaun55" in epf
		? {
				amount: epf.akaun55 + epf.emas,
				band: "55-to-59",
				enteredOn: item.enteredOn,
			}
		: { amount: epf.persaraan, band: "under-55", enteredOn: item.enteredOn };
}

/**
 * A Salary record as stored, with Your map's figure as What you own keeps it in place of the field
 * Salary's record had for it, or that field's own figure while no page has read it yet.
 */
export function withEpfFigure(
	record: Record<string, unknown> | null,
): Record<string, unknown> | null {
	return record === null
		? null
		: { ...record, savingsNow: epfFigure() ?? record.savingsNow ?? null };
}

/**
 * What you own's EPF item as another tab saves it: Akaun 55 and Akaun Emas, or the three accounts
 * under 55, entered on the day given. The storage event tells this tab, as the browser would.
 */
export async function ownEpf(
	epf: Record<string, number>,
	more: Record<string, unknown> = {},
) {
	// That tab's build keeps what Salary's record was last given, as this one does (#311, CR311-2).
	const kept = JSON.parse(
		localStorage.getItem(whatYouOwnStorageKey) ?? "null",
	) as { items?: Record<string, unknown>[] } | null;
	const salaryCopy = kept?.items?.find(
		(each) => each.kind === "epf",
	)?.salaryCopy;
	const items = [
		{
			id: 1,
			kind: "epf",
			name: "",
			asAt: "2026-12",
			epf,
			enteredOn: "2026-12-07",
			...(salaryCopy !== undefined && { salaryCopy }),
			...more,
		},
	];
	const value = JSON.stringify({ version: 2, items });
	localStorage.setItem(whatYouOwnStorageKey, value);
	await act(async () => {
		window.dispatchEvent(
			new StorageEvent("storage", {
				key: whatYouOwnStorageKey,
				newValue: value,
			}),
		);
	});
}

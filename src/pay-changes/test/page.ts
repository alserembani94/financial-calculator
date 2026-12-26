import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { saved } from "#/salary/test/salary-screen";
import { visit } from "#/site/test/visit";
import { type Entry, payChangesStorageKey } from "../storage";

const job = { moved: false, keeps: [], extra: null };
export const earlier = (id: number, pay: number, until: number): Entry => ({
	type: "earlier",
	id,
	pay,
	until,
	...job,
});
export const later = (id: number, pay: number, from: number): Entry => ({
	type: "later",
	id,
	pay,
	from,
	...job,
});
export const unpaid = (id: number, from: number, to: number): Entry => ({
	type: "unpaid",
	id,
	from,
	to,
});

/** Tests only: a salary of RM6,000 at 30, single, and the changes kept, before the page opens. */
export async function open(
	changes: readonly Entry[] = [],
	{
		path = "/pay-changes",
		...details
	}: { path?: string } & Record<string, unknown> = {},
) {
	saved({ salary: 600_000, age: 30, ...details });
	if (changes.length > 0) keep(changes);
	await visit(path);
	return userEvent.setup();
}

export const keep = (changes: readonly Entry[]) =>
	localStorage.setItem(
		payChangesStorageKey,
		JSON.stringify({ version: 1, year: 2026, pay: 600_000, changes }),
	);
export const kept = () =>
	JSON.parse(localStorage.getItem(payChangesStorageKey) ?? "null")?.changes;

export const button = (name: string | RegExp) =>
	screen.getByRole("button", { name });
export const dialog = () => within(screen.getByRole("dialog"));
export const closed = () =>
	waitFor(() => {
		if (screen.queryByRole("dialog")) throw new Error("the sheet is open");
	});

/** Picks an option in the list whose label starts `label`. */
export async function choose(
	user: ReturnType<typeof userEvent.setup>,
	label: string,
	option: string | RegExp,
) {
	await user.click(button(new RegExp(label)));
	await user.click(await screen.findByRole("option", { name: option }));
}

export const figure = () =>
	document
		.querySelector("[data-figure=new-take-home]")
		?.getAttribute("data-sen");

/** Reads work and writes are refused, as when storage is full; `vi.unstubAllGlobals` ends it. */
export function refuseWrites() {
	const real = localStorage;
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => real.getItem(key),
		setItem: () => {
			throw new DOMException("Full", "QuotaExceededError");
		},
		removeItem: (key: string) => real.removeItem(key),
	});
}

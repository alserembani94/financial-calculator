// Tests only: Commitments with what's saved in storage, and its lists, sheet and result as a person
// finds them, in English. Only `Date` is faked, so timers and typing run as usual.

import { screen, waitFor, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { norm, read } from "#/design-system/test/text";
import { clear, salaryStorageKey } from "#/salary/storage";
import { visit as openPage } from "#/site/test/visit";
import type { Line } from "../index";
import { clearCommitments, commitmentsStorageKey } from "../storage";

/**
 * Called at the top of each test file: 10 December 2026 before each test, and nothing a test saved
 * after it. A function, as files share a loaded app: importing this only ran it for the first (#641).
 */
export function freshCommitments() {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		clear();
		clearCommitments();
		localStorage.clear();
		sessionStorage.clear();
	});
}

export const visit = (path = "/commitments") => openPage(path);

export const savedLines = (lines: Partial<Line>[]) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				kind: "car",
				amount: 70_670,
				name: "",
				enteredIn: "2026-11",
				...line,
			})),
		}),
	);

export const stored = () =>
	JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
		lines: Line[];
	} | null;

export const sheet = () => screen.getByRole("dialog");

export const addButton = () =>
	screen.getByRole("button", { name: "Add a commitment" });

export const list = (name: string) => screen.getByRole("region", { name });

export const LOANS = "Loans and credit";

export const PAYMENTS = "Other monthly payments";

/** The page's foot line to Tax relief (#333), or null when it isn't shown. */
export const TAX_RELIEF_LINE =
	"Some of these may count for tax relief. See Tax relief.";

export const taxReliefLine = () =>
	screen
		.queryAllByRole("paragraph")
		.find((p) => norm(p.textContent ?? "") === TAX_RELIEF_LINE) ?? null;

/** A row as it reads without its CCRIS tag, which the #226 tests read on their own. */
export const untagged = (row: Element) => {
	const copy = row.cloneNode(true) as Element;
	for (const tag of copy.querySelectorAll("[data-ccris-tag]")) tag.remove();
	return read(copy);
};

/** A list's rows as they read: the name, any kind under it, and the amount. */
export const rows = (name: string) =>
	within(list(name)).queryAllByRole("listitem").map(untagged);

export const total = (name: string) =>
	norm(list(name).querySelector(`[data-figure$="-total"]`)?.textContent ?? "");

/** Opens the picker and the kind's form. */
export async function pick(
	user: ReturnType<typeof userEvent.setup>,
	kind: string,
) {
	await user.click(addButton());
	await user.click(within(sheet()).getByRole("button", { name: kind }));
	return sheet();
}

/** Adds a line through the sheet: the amount, and a name if given. */
export async function add(
	user: ReturnType<typeof userEvent.setup>,
	kind: string,
	amount: string,
	name?: string,
) {
	const form = await pick(user, kind);
	const field = within(form).getAllByRole("textbox")[0];
	await user.type(field, amount);
	if (name)
		await user.type(
			within(form).getByRole("textbox", { name: "Name (optional)" }),
			name,
		);
	await user.click(within(form).getByRole("button", { name: /^Save/ }));
	await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

/** Saved Salary details: RM 5,000.00 at 30, single, gives RM 4,283.20 take-home on 2027 rules. */
export const savedSalary = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
			...record,
		}),
	);

/** The prototype's worked example (#197): RM 1,154.83 of loans and credit, RM 1,000.00 of others. */
export const EXAMPLE: Partial<Line>[] = [
	{ kind: "car", amount: 70_670, name: "Myvi" },
	{ kind: "ptptn", amount: 17_813 },
	{ kind: "card", amount: 300_000 },
	{ kind: "bnpl", amount: 12_000 },
	{ kind: "rent", amount: 90_000, name: "Room in Setapak" },
	{ kind: "insurance", amount: 10_000 },
];

export const HERO = "Left after commitments a month";

export const hero = () => screen.getByRole("region", { name: HERO });

export const figureOf = (name: string) =>
	hero().querySelector(`[data-figure="${name}"]`);

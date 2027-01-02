// Tests only: Commitments on its Malay address, with what's saved in storage. React Aria keeps
// the table it first reads for the page's life, so this gives it the Malay one first, as
// src/main.tsx does on a Malay page.

import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, vi } from "vitest";
import { salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { visit as openPage } from "#/site/test/visit";
import * as siteMs from "#/site/wording.ms";
import { clearCommitments, commitmentsStorageKey } from "../storage";

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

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
		clearCommitments();
		localStorage.clear();
	});
}

export const visit = (path = "/ms/commitments") => openPage(path);

export const sheet = () => screen.getByRole("dialog");

export const LOANS = "Pinjaman dan kredit";

export const PAYMENTS = "Bayaran bulanan lain";

export async function pick(
	user: ReturnType<typeof userEvent.setup>,
	kind: string,
) {
	await user.click(screen.getByRole("button", { name: "Tambah komitmen" }));
	await user.click(within(sheet()).getByRole("button", { name: kind }));
	return sheet();
}

/** Saved Salary details: RM 5,000.00 at 30, single, gives RM 4,283.20 take-home on 2027 rules. */
export const savedSalary = (salary = 500_000) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
		}),
	);

export const savedLines = (
	lines: { kind: string; amount: number; [detail: string]: unknown }[],
) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
		}),
	);

// Tests only: the Salary screen's fields and a saved visit.

import { act, screen } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { clear, salaryStorageKey } from "../storage";

export const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-12-01",
			...more,
		}),
	);

export const salaryBox = () =>
	screen.getByRole("textbox", { name: "Monthly salary" });

export const ageBox = () => screen.getByRole("textbox", { name: "Age" });

export const takeHome = () =>
	screen.queryByRole("heading", { name: "Take-home a month", level: 2 });

/** Called at the top of each test file: nothing a test saved stays after it (#641). */
export function freshSalary() {
	afterEach(() => {
		vi.unstubAllGlobals();
		// The app's own Clear: it also forgets this tab's in-memory copy (#89).
		clear();
		localStorage.clear();
	});
}

export const status = () =>
	screen
		.getByRole("heading", { name: "Take-home a month", level: 2 })
		.closest("[data-slot=result-figure]")
		?.querySelector("[role=status]")?.textContent;

export const wait = (ms: number) =>
	act(() => new Promise((r) => setTimeout(r, ms)));

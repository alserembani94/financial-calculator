// The Simulator (#317) in a real browser: what's saved before a page opens, shared by
// simulator.spec.ts, stress.spec.ts and a11y.spec.ts.

import type { Page } from "@playwright/test";
import { savedRecord } from "./map";
import { SALARY_KEY, WHAT_YOU_OWN_KEY } from "./page";

export const SIMULATOR_KEY = "petawang-simulator";

/** What you own with EPF and a bank account, both projected, and a house, which isn't. */
export const SIMULATOR_ITEMS = [
	{
		id: 1,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
		enteredOn: "2026-12-01",
	},
	{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 800_000 },
	{ id: 3, kind: "property", name: "", asAt: "2026-12", value: 50_000_000 },
];

/**
 * Saves a salary of RM 5,000.00 at 30 (or `age`), What you own's items and, if given, the
 * Simulator's settings, once, before the first page opens: a reload keeps what the page saved since.
 */
export const seedSimulator = (
	page: Page,
	{ age = 30, settings }: { age?: number; settings?: object } = {},
) =>
	page.addInitScript(
		([salaryKey, salary, ownKey, own, simKey, sim]) => {
			if (sessionStorage.getItem("seeded")) return;
			sessionStorage.setItem("seeded", "1");
			localStorage.setItem(salaryKey, salary);
			localStorage.setItem(ownKey, own);
			if (sim) localStorage.setItem(simKey, sim);
		},
		[
			SALARY_KEY,
			savedRecord({ age }),
			WHAT_YOU_OWN_KEY,
			JSON.stringify({ version: 5, items: SIMULATOR_ITEMS }),
			SIMULATOR_KEY,
			settings ? JSON.stringify({ version: 1, ...settings }) : "",
		] as const,
	);

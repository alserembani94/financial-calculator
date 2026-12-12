// The salary limits. Kept apart from index.ts, which imports the rule tables, so the build can
// read them (answer-files.ts, for /llms.txt) without loading them, as it reads years.ts.

import type { Sen } from "./money";

/**
 * Salary limits, in sen: from RM1,700, the national minimum wage (Minimum Wages Order 2024,
 * P.U.(A) 376/2024, in force from 1 February 2025), up to
 * RM100,000. Below the minimum wage EPF is still worked out on RM1,700, so the take-home could go
 * below zero; part-time pay isn't covered (spec #13 §2, decided 2026-12-06).
 */
export const SALARY_MIN: Sen = 170_000;
export const SALARY_MAX: Sen = 10_000_000;

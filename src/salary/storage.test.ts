import { afterEach, describe, expect, it, vi } from "vitest";
import {
	clear,
	heldInTab,
	isStale,
	load,
	salaryStorageKey,
	save,
	today,
} from "./storage";

const put = (value: unknown) =>
	localStorage.setItem(salaryStorageKey, JSON.stringify(value));

afterEach(() => {
	vi.unstubAllGlobals();
	// The app's own Clear: it also forgets this tab's in-memory copy (#89).
	clear();
	localStorage.clear();
});

describe("what's kept on the device (§6)", () => {
	it("is empty on a first visit", () => {
		expect(load()).toEqual({ kind: "empty" });
	});

	it("reads back what was saved", () => {
		const saved = {
			salary: 500000,
			otherPay: [],
			age: 30,
			status: "married-spouse-working" as const,
			children: 2,
			skbbk: false,
			zakat: true,
			wifeDeduction: true,
			savedOn: "2026-06-05",
			savingsNow: {
				amount: 4500000,
				band: "under-55" as const,
				enteredOn: "2026-06-05",
			},
			savingsType: "syariah" as const,
		};
		save(saved);
		expect(load()).toEqual({ kind: "saved", saved });
	});

	it("drops each value that fails its check, keeping the rest", () => {
		put({
			salary: 100, // below the minimum
			age: 30.5,
			status: "__proto__",
			children: Number.NaN,
			skbbk: "yes",
			zakat: true,
			savedOn: "last week",
		});
		const loaded = load();
		expect(loaded.kind).toBe("saved");
		if (loaded.kind !== "saved") return;
		expect(loaded.saved).toMatchObject({
			salary: null,
			age: null,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: true,
			wifeDeduction: false,
			savingsType: "conventional",
		});
		expect(loaded.saved.savedOn).toBe(today());
	});

	it("keeps only a real saved date, no later than today", () => {
		for (const savedOn of ["0000-00-00", "2026-02-30", "2999-01-01"]) {
			put({ salary: 500000, age: 30, savedOn });
			const loaded = load();
			expect(loaded.kind === "saved" && loaded.saved.savedOn).toBe(today());
		}
		put({ salary: 500000, age: 30, savedOn: "2024-02-29" });
		const loaded = load();
		expect(loaded.kind === "saved" && loaded.saved.savedOn).toBe("2024-02-29");
	});

	it("keeps a children count out of range as 0, even for Single", () => {
		put({ salary: 500000, age: 30, status: "single", children: 21 });
		const loaded = load();
		expect(loaded.kind === "saved" && loaded.saved.children).toBe(0);
	});

	it("treats anything that isn't saved Details as empty", () => {
		localStorage.setItem(salaryStorageKey, "{not json");
		expect(load()).toEqual({ kind: "empty" });
		put([1, 2]);
		expect(load()).toEqual({ kind: "empty" });
	});

	it("knows when the browser won't keep anything", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => null,
			setItem: () => {
				throw new Error("blocked");
			},
			removeItem: () => {},
		});
		expect(load()).toEqual({ kind: "blocked", saved: null });
	});

	it("keeps this tab's copy only while storage refuses: after a save that works, it reads storage (CR89-3)", () => {
		const record = {
			salary: 500000,
			otherPay: [],
			age: 30,
			status: "single" as const,
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
			savingsNow: null,
			savingsType: "conventional" as const,
		};
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: (key: string, value: string) => {
				if (key === salaryStorageKey)
					throw new DOMException("Full", "QuotaExceededError");
				real.setItem(key, value);
			},
			removeItem: (key: string) => real.removeItem(key),
		});
		expect(save(record)).toBe(false);
		// This tab's copy shows, reported as full, not as saved (CR218-2).
		expect(load()).toEqual({ kind: "full", saved: record });
		expect(heldInTab()).toBe(true);
		vi.unstubAllGlobals();
		expect(save(record)).toBe(true);
		expect(heldInTab()).toBe(false);
		// Another tab saves something else: it's what's read, not a copy held in memory.
		put({ ...record, age: 31 });
		expect(load()).toMatchObject({ kind: "saved", saved: { age: 31 } });
	});

	it("clears the personal records, Salary's and Commitments': appearance and motion stay", () => {
		localStorage.setItem("petawang-theme", "dark");
		localStorage.setItem("petawang-motion", "reduced");
		localStorage.setItem("petawang-commitments", '{"lines":[]}');
		localStorage.setItem("petawang-what-you-own", '{"version":1,"items":[]}');
		put({ salary: 500000 });
		clear();
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		// Spec #205: Clear saved details clears the commitments list too (PM218-1).
		expect(localStorage.getItem("petawang-commitments")).toBeNull();
		// Spec #306: What you own's list too (#307).
		expect(localStorage.getItem("petawang-what-you-own")).toBeNull();
		expect(localStorage.getItem("petawang-theme")).toBe("dark");
		expect(localStorage.getItem("petawang-motion")).toBe("reduced");
	});

	it("dates over 6 months old are stale", () => {
		const now = new Date(2026, 11, 6);
		expect(isStale("2026-06-06", now)).toBe(false);
		expect(isStale("2026-06-05", now)).toBe(true);
		// Not on the anniversary itself, at any time that day (QA-S3-5).
		expect(isStale("2026-06-06", new Date(2026, 11, 6, 23, 59))).toBe(false);
		expect(today(now)).toBe("2026-12-06");
	});
});

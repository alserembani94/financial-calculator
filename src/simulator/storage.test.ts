// The Simulator's saved settings (#317; spec #306 story 82; ADR-0002): checked on reading, kept with
// fields this build doesn't know, read-only when a newer build saved them, and this tab's copy when
// storage refuses a save.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	clearSimulator,
	loadSimulator,
	SIMULATOR_VERSION,
	saveSimulator,
	simulatorStorageKey,
} from "./storage";

const stored = () =>
	JSON.parse(localStorage.getItem(simulatorStorageKey) ?? "null");
const keep = (value: unknown) =>
	localStorage.setItem(simulatorStorageKey, JSON.stringify(value));

beforeEach(() => {
	localStorage.clear();
	clearSimulator();
});
afterEach(() => {
	vi.unstubAllGlobals();
	clearSimulator();
});

describe("reading", () => {
	it("nothing kept reads as no settings, so the page uses its defaults", () => {
		expect(loadSimulator()).toEqual({
			settings: {},
			blocked: false,
			newer: false,
		});
	});

	it("reads each setting that passes its check, and leaves out each one that doesn't", () => {
		keep({ version: 1, retire: 55, raise: 300, inflation: 200 });
		expect(loadSimulator().settings).toEqual({
			retire: 55,
			raise: 300,
			inflation: 200,
		});
		keep({ version: 1, retire: 101, raise: -1, inflation: 2.5 });
		expect(loadSimulator().settings).toEqual({});
		keep({ retire: "60", raise: 2_000, inflation: 2_001 });
		expect(loadSimulator().settings).toEqual({ raise: 2_000 });
	});

	it("something that isn't a record, or isn't JSON, reads as none", () => {
		localStorage.setItem(simulatorStorageKey, "{nope");
		expect(loadSimulator()).toEqual({
			settings: {},
			blocked: false,
			newer: false,
		});
		keep([1, 2]);
		expect(loadSimulator()).toEqual({
			settings: {},
			blocked: false,
			newer: false,
		});
	});

	it("a newer build's record is read as far as it passes, and is read-only here", () => {
		keep({ version: SIMULATOR_VERSION + 1, retire: 50, compare: 0, more: 1 });
		expect(loadSimulator()).toEqual({
			settings: { retire: 50 },
			blocked: true,
			newer: true,
		});
		keep({ version: "2", retire: 50 });
		expect(loadSimulator()).toMatchObject({ blocked: true, newer: true });
	});
});

describe("the amount to compare with and the include boxes (#318)", () => {
	it("a version 1 record reads as before: no amount, every box on", () => {
		keep({ version: 1, retire: 55 });
		expect(loadSimulator()).toEqual({
			settings: { retire: 55 },
			blocked: false,
			newer: false,
		});
	});

	it("reads an amount above RM 0.00 up to RM 100,000,000.00, whole sen", () => {
		keep({ version: 2, compare: 150_000_000 });
		expect(loadSimulator().settings).toEqual({ compare: 150_000_000 });
		keep({ version: 2, compare: 10_000_000_000 });
		expect(loadSimulator().settings).toEqual({ compare: 10_000_000_000 });
		for (const compare of [0, -1, 10_000_000_001, 1.5, "100", null]) {
			keep({ version: 2, compare });
			expect(loadSimulator().settings, String(compare)).toEqual({});
		}
	});

	it('reads the entries left out: ids from 1 and "epf", each once, at most 51', () => {
		keep({ version: 2, off: ["epf", 3, 12] });
		expect(loadSimulator().settings).toEqual({ off: ["epf", 3, 12] });
		for (const off of [
			[0],
			[3, 3],
			["3"],
			[1.5],
			"epf",
			{ 0: 3 },
			Array.from({ length: 52 }, (_, i) => i + 1),
		]) {
			keep({ version: 2, off });
			expect(loadSimulator().settings, JSON.stringify(off)).toEqual({});
		}
	});

	it("saves them, and takes them off when they're left out", () => {
		saveSimulator({ compare: 50_000_000, off: [2, "epf"] });
		expect(stored()).toEqual({
			version: SIMULATOR_VERSION,
			compare: 50_000_000,
			off: [2, "epf"],
		});
		saveSimulator({ compare: null, off: [2] });
		expect(stored()).toEqual({ version: SIMULATOR_VERSION, off: [2] });
		// Neither kept: back to version 1, which a #317 build reads and writes (CR318-8).
		saveSimulator({ compare: null });
		expect(stored()).toEqual({ version: 1 });
	});

	it("what's read is a copy: changing it changes nothing kept", () => {
		keep({ version: 2, off: [1] });
		const { settings } = loadSimulator();
		(settings.off as number[]).push(2);
		expect(loadSimulator().settings).toEqual({ off: [1] });
	});
});

describe("saving", () => {
	it("writes version 1 while nothing version 2 added is kept, so a #317 build can still write it (CR318-8)", () => {
		expect(saveSimulator({ retire: 58, raise: 250, inflation: 177 })).toBe(
			true,
		);
		expect(stored()).toEqual({
			version: 1,
			retire: 58,
			raise: 250,
			inflation: 177,
		});
		expect(loadSimulator()).toEqual({
			settings: { retire: 58, raise: 250, inflation: 177 },
			blocked: false,
			newer: false,
		});
	});

	it("writes only the settings given: one left alone follows its default (CR317-4)", () => {
		expect(saveSimulator({ retire: 65 })).toBe(true);
		expect(stored()).toEqual({ version: 1, retire: 65 });
		expect(loadSimulator().settings).toEqual({ retire: 65 });
		saveSimulator({ retire: 65, raise: 300 });
		expect(stored()).toEqual({
			version: 1,
			retire: 65,
			raise: 300,
		});
	});

	it("takes off a setting kept before and now left out, so it follows its default again (RE317-4)", () => {
		saveSimulator({ retire: 65, inflation: 200 });
		saveSimulator({ retire: 65 });
		expect(stored()).toEqual({ version: 1, retire: 65 });
	});

	it("keeps every field it doesn't know", () => {
		keep({ version: 1, retire: 60, note: "x" });
		saveSimulator({ retire: 61, raise: 0, inflation: 177 });
		expect(stored()).toEqual({
			version: 1,
			retire: 61,
			raise: 0,
			inflation: 177,
			note: "x",
		});
	});

	it("never writes over a newer build's record: the change stays in this tab until what's kept changes", () => {
		const newer = { version: SIMULATOR_VERSION + 1, retire: 50 };
		keep(newer);
		expect(saveSimulator({ retire: 65, raise: 0, inflation: 177 })).toBe(false);
		expect(stored()).toEqual(newer);
		expect(loadSimulator()).toEqual({
			settings: { retire: 65, raise: 0, inflation: 177 },
			blocked: true,
			newer: true,
		});
		// Another tab, or Clear saved details, changed it: what's kept wins.
		localStorage.removeItem(simulatorStorageKey);
		expect(loadSimulator()).toEqual({
			settings: {},
			blocked: false,
			newer: false,
		});
	});

	it("storage full: this tab's copy, until what's kept changes", () => {
		const real = localStorage;
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => real.getItem(key),
			setItem: () => {
				throw new DOMException("Full", "QuotaExceededError");
			},
			removeItem: (key: string) => real.removeItem(key),
		});
		expect(saveSimulator({ retire: 65, raise: 0, inflation: 177 })).toBe(false);
		expect(loadSimulator()).toEqual({
			settings: { retire: 65, raise: 0, inflation: 177 },
			blocked: true,
			newer: false,
		});
	});

	it("storage blocked: this tab's copy while the page is open", () => {
		const blocked = () => {
			throw new DOMException("Blocked", "SecurityError");
		};
		vi.stubGlobal("localStorage", {
			getItem: blocked,
			setItem: blocked,
			removeItem: blocked,
		});
		expect(loadSimulator()).toEqual({
			settings: {},
			blocked: true,
			newer: false,
		});
		expect(saveSimulator({ retire: 65, raise: 0, inflation: 177 })).toBe(false);
		expect(loadSimulator()).toEqual({
			settings: { retire: 65, raise: 0, inflation: 177 },
			blocked: true,
			newer: false,
		});
	});
});

describe("Clear saved details", () => {
	it("removes the record and this tab's copy", () => {
		saveSimulator({ retire: 65, raise: 0, inflation: 177 });
		clearSimulator();
		expect(localStorage.getItem(simulatorStorageKey)).toBeNull();
		expect(loadSimulator()).toEqual({
			settings: {},
			blocked: false,
			newer: false,
		});
	});
});

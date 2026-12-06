// The json-pick build plugin (json-pick.ts): what it reads and what it writes.

import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { pickModule } from "../json-pick";

const data = resolve(__dirname, "../docs/research/data");
const fail = (message: string): never => {
	throw new Error(message);
};

describe("json-pick", () => {
	it("exports the keys of one part of a data file", () => {
		const code = pickModule(
			join(data, "socso-act4-2026.json"),
			"phases.0",
			data,
			fail,
		);
		expect(code).toMatch(/^export const phase = 1;/m);
		expect(code).toMatch(/^export const bands = \[/m);
		expect(code).not.toMatch(/"phase":2/);
	});

	it("reads nothing outside the research data", () => {
		const outside = mkdtempSync(join(tmpdir(), "pick-"));
		const file = join(outside, "secret.json");
		writeFileSync(file, JSON.stringify({ a: { token: "x" } }));
		expect(() => pickModule(file, "a", data, fail)).toThrow(/only files in/);
		expect(() =>
			pickModule(join(data, "../../../package.json"), "scripts", data, fail),
		).toThrow(/only files in/);
	});

	it("follows only a file's own keys", () => {
		const file = join(data, "socso-act4-2026.json");
		expect(() => pickModule(file, "__proto__", data, fail)).toThrow(/isn't in/);
		expect(() => pickModule(file, "constructor", data, fail)).toThrow(
			/isn't in/,
		);
	});
});

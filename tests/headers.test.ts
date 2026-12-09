import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { articlePages, loadArticles } from "../articles.ts";
import { readHeaders } from "../headers.ts";
import { PAGES } from "../src/seo/pages.ts";

describe("readHeaders", () => {
	let dir: string;
	const read = (text: string) => {
		writeFileSync(join(dir, "_headers"), text);
		return readHeaders(join(dir, "_headers"));
	};
	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "headers-"));
	});
	afterEach(() => rmSync(dir, { recursive: true }));

	it("reads each path's headers, skipping comments and blank lines", () => {
		expect(
			read(
				"# A comment\n/*\n  X-A: 1\n  X-B: a: b\n\n/assets/*\n  Cache-Control: no-cache\n",
			),
		).toEqual([
			{ path: "/*", headers: { "X-A": "1", "X-B": "a: b" }, detach: [] },
			{
				path: "/assets/*",
				headers: { "Cache-Control": "no-cache" },
				detach: [],
			},
		]);
	});

	it("reads `! Name` detach lines, in file order, apart from the headers set", () => {
		expect(
			read(
				"/*\n  X-A: 1\n/og/*\n  ! Cache-Control\n  Cache-Control: public\n  ! Cross-Origin-Resource-Policy\n  Cross-Origin-Resource-Policy: cross-origin\n",
			)[1],
		).toEqual({
			path: "/og/*",
			headers: {
				"Cache-Control": "public",
				"Cross-Origin-Resource-Policy": "cross-origin",
			},
			detach: ["Cache-Control", "Cross-Origin-Resource-Policy"],
		});
	});

	it("fails on a line it can't read, rather than drop a header", () => {
		expect(() => read("  X-A: 1\n")).toThrow(/can't read/);
		expect(() => read("  ! X-A\n")).toThrow(/can't read/);
		expect(() => read("/*\n  X-A 1\n")).toThrow(/can't read/);
		expect(() => read("/*\n  ! X A\n")).toThrow(/can't read/);
	});

	it("reads only `! Name`, with one space, as a detach line, and no header name starting with ! (SEC6-3)", () => {
		for (const line of ["!X-A", "!  X-A", "! X-A: 1", "!X-A: 1", "! : 1"])
			expect(() => read(`/*\n  X-A: 1\n/og/*\n  ${line}\n`), line).toThrow(
				/can't read/,
			);
	});

	it("reads the real public/_headers: /og/* detaches and resets two headers", () => {
		const rules = readHeaders(join(import.meta.dirname, "../public/_headers"));
		expect(rules.find((r) => r.path === "/og/*")).toEqual({
			path: "/og/*",
			headers: {
				"Cache-Control": "public, max-age=31536000, immutable",
				"Cross-Origin-Resource-Policy": "cross-origin",
			},
			detach: ["Cache-Control", "Cross-Origin-Resource-Policy"],
		});
		for (const rule of rules.filter((r) => r.path !== "/og/*"))
			expect(rule.detach, rule.path).toEqual([]);
	});
});

describe("public/_headers and the article pages", () => {
	it("always checks every article page, under /articles/* (#165)", () => {
		const rules = readHeaders(join(import.meta.dirname, "../public/_headers"));
		expect(rules.find((r) => r.path === "/articles/*")?.headers).toEqual({
			"Cache-Control": "no-cache",
		});
		// And the Malay ones under /ms/*, which checks every Malay page (#166).
		expect(rules.find((r) => r.path === "/ms/*")?.headers).toEqual({
			"Cache-Control": "no-cache",
		});
		for (const page of articlePages(loadArticles().articles))
			expect(page.path, page.id).toMatch(/^(?:\/ms)?\/articles\/[^/]+$/);
	});
});

describe("public/_headers and the page registry", () => {
	it("always checks every page with an address, so a new page can't be cached unseen (#39)", () => {
		const rules = readHeaders(join(import.meta.dirname, "../public/_headers"));
		for (const page of PAGES.filter((p) => p.path !== undefined))
			expect(
				rules.find((r) => r.path === page.path)?.headers,
				page.path,
			).toEqual({ "Cache-Control": "no-cache" });
	});
});

// The live-site check's rules (live-check.ts): what an address should answer, and what's reported
// when it answers something else. The requests themselves run only against the real site.

import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readHeaders } from "../headers";
import { filesIn, headersFor, problems } from "../live-check";

const rules = readHeaders(join(import.meta.dirname, "../public/_headers"));

describe("headersFor", () => {
	it("gives a page the site-wide headers and its own Cache-Control", () => {
		const headers = headersFor(rules, "/salary");
		expect(headers["cache-control"]).toBe("no-cache");
		expect(headers["x-frame-options"]).toBe("DENY");
		expect(headers["content-security-policy"]).toContain("default-src 'none'");
	});

	it("replaces a header that a later rule detaches, and joins one it doesn't", () => {
		expect(headersFor(rules, "/og/a.png")["cross-origin-resource-policy"]).toBe(
			"cross-origin",
		);
		const joined = [
			{ path: "/*", headers: { "X-A": "1" }, detach: [] },
			{ path: "/a", headers: { "X-A": "2" }, detach: [] },
		];
		expect(headersFor(joined, "/a")).toEqual({ "x-a": "1, 2" });
		expect(headersFor(joined, "/b")).toEqual({ "x-a": "1" });
	});
});

describe("problems", () => {
	const expected = {
		path: "/salary",
		status: 200,
		type: "text/html",
		headers: { "x-frame-options": "DENY" },
	};
	const good = { "content-type": "text/html", "x-frame-options": "DENY" };

	it("finds nothing in the right answer", () => {
		expect(
			problems(expected, { status: 200, headers: new Headers(good) }),
		).toEqual([]);
	});

	it("names a wrong status, type and header, and a missing one", () => {
		expect(
			problems(expected, {
				status: 500,
				headers: new Headers({ "content-type": "text/plain" }),
			}),
		).toEqual([
			"/salary: status 500, not 200",
			"/salary: type text/plain, not text/html",
			"/salary: x-frame-options is null, not DENY",
		]);
		expect(
			problems(expected, {
				status: 200,
				headers: new Headers({ ...good, "x-frame-options": "DENY, DENY" }),
			}),
		).toEqual(["/salary: x-frame-options is DENY, DENY, not DENY"]);
	});
});

it("filesIn lists each hashed file and share card once", () => {
	const html =
		'<meta content="https://x.test/og/salary.4e.png"><script src="/assets/index-D_7.js"></script><link href="/assets/index-D_7.js"><a href="/map">';
	expect(filesIn(html)).toEqual(["/og/salary.4e.png", "/assets/index-D_7.js"]);
});

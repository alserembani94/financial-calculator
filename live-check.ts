// Checks the live site after a deploy (docs/deploy.md §4). Run by .github/workflows/live-check.yml
// once Cloudflare has deployed a merge, or by hand: `bun live-check.ts`. It only reads: plain GET
// requests, with no figures in any address (ADR-0002). What each address should answer comes from
// public/_headers, so a header changed there is checked here with nothing to update.

import { fileURLToPath } from "node:url";
import { type HeaderRule, readHeaders } from "./headers.ts";

const SITE = "https://finance.alserembani.com";

/** What an address should answer. `headers` holds exact values, by lower-case name. */
export interface Expected {
	path: string;
	status: number;
	/** What Content-Type starts with. */
	type?: string;
	headers: Record<string, string>;
}

/** The headers public/_headers gives a path, by lower-case name, as Cloudflare applies them. */
export function headersFor(
	rules: HeaderRule[],
	path: string,
): Record<string, string> {
	const headers: Record<string, string> = {};
	for (const rule of rules) {
		const matches = rule.path.endsWith("*")
			? path.startsWith(rule.path.slice(0, -1))
			: path === rule.path;
		if (!matches) continue;
		for (const name of rule.detach) delete headers[name.toLowerCase()];
		for (const [name, value] of Object.entries(rule.headers)) {
			const key = name.toLowerCase();
			// Two matching rules' values are joined with a comma (ADR-0006).
			headers[key] = key in headers ? `${headers[key]}, ${value}` : value;
		}
	}
	return headers;
}

/** Everything about an answer that isn't as expected, one line each. */
export function problems(
	expected: Expected,
	answer: { status: number; headers: Headers },
): string[] {
	const found: string[] = [];
	if (answer.status !== expected.status)
		found.push(
			`${expected.path}: status ${answer.status}, not ${expected.status}`,
		);
	const type = answer.headers.get("content-type") ?? "none";
	if (expected.type && !type.startsWith(expected.type))
		found.push(`${expected.path}: type ${type}, not ${expected.type}`);
	for (const [name, value] of Object.entries(expected.headers)) {
		const got = answer.headers.get(name);
		if (got !== value)
			found.push(`${expected.path}: ${name} is ${got}, not ${value}`);
	}
	return found;
}

/** The hashed files and the share card a page's HTML asks for, each once. */
export function filesIn(html: string): string[] {
	return [...new Set(html.match(/\/(?:assets|og)\/[\w.-]+\.\w+/g))];
}

const TYPES: Record<string, string> = {
	js: "text/javascript",
	css: "text/css",
	png: "image/png",
	woff2: "font/woff2",
};

const get = (path: string) =>
	fetch(SITE + path, {
		redirect: "manual",
		signal: AbortSignal.timeout(15_000),
	});

/** One pass over the site: everything wrong with it, or nothing. */
async function check(rules: HeaderRule[]): Promise<string[]> {
	const found: string[] = [];
	const expect = async (expected: Expected) => {
		const answer = await get(expected.path);
		found.push(...problems(expected, answer));
		return answer.text();
	};
	const file = (path: string, type: string, status = 200): Expected => ({
		path,
		status,
		type,
		headers: headersFor(rules, path),
	});

	const files = new Set<string>();
	for (const path of ["/", "/salary", "/ms/salary", "/map", "/about"]) {
		const html = await expect(file(path, "text/html"));
		const asked = filesIn(html);
		// / has a script of its own and no app.
		if (path !== "/" && !asked.some((f) => f.endsWith(".js")))
			found.push(`${path}: its HTML asks for no /assets/ script`);
		for (const f of asked) files.add(f);
	}
	for (const path of files)
		await expect(file(path, TYPES[path.split(".").at(-1) ?? ""] ?? ""));

	await expect(file("/preferences.js", "text/javascript"));
	await expect(file("/rules.json", "application/json"));
	await expect(file("/llms.txt", "text/plain"));
	await expect(file("/sitemap.xml", "application/xml"));
	await expect(file("/manifest.webmanifest", "application/manifest+json"));
	await expect(file("/favicon.ico", "image/"));

	// The not-found page, with every header but a Cache-Control of ours: Cloudflare's own applies.
	await expect(file("/no-such-page", "text/html", 404));

	// The Worker's plain 404s, which nothing may keep.
	for (const path of ["/assets/no-such-file.js", "/og/nope.png"])
		await expect({
			path,
			status: 404,
			type: "text/plain",
			headers: { "cache-control": "no-store" },
		});

	// The prefilled links' redirect, and two addresses that must never lead off the site.
	await expect({
		path: "/go/salary",
		status: 302,
		headers: { location: "/salary", "cache-control": "no-store" },
	});
	for (const path of ["/go//example.com", "/go/%2F%2Fexample.com"]) {
		const answer = await get(path);
		const to = answer.headers.get("location");
		if (to && new URL(to, SITE + path).origin !== SITE)
			found.push(`${path}: sends a person off the site, to ${to}`);
	}

	const plain = await fetch(SITE.replace("https:", "http:"), {
		redirect: "manual",
		signal: AbortSignal.timeout(15_000),
	});
	const secure = plain.headers.get("location");
	// The whole origin, as above: the site's address can also start another one's (#499).
	if (
		plain.status !== 301 ||
		!secure ||
		new URL(secure, plain.url).origin !== SITE
	)
		found.push(`http://: ${plain.status} to ${secure}, not a 301 to https`);
	return found;
}

async function main() {
	const rules = readHeaders(
		fileURLToPath(new URL("public/_headers", import.meta.url)),
	);
	// Three tries, 20 s apart: a new version takes a moment to reach every Cloudflare location.
	for (let tries = 1; ; tries++) {
		const found = await check(rules).catch((error) => [String(error)]);
		if (found.length === 0) {
			console.log(`${SITE} answers as it should.`);
			return;
		}
		console.log(`Try ${tries}:\n${found.map((p) => `- ${p}`).join("\n")}`);
		if (tries === 3) break;
		await new Promise((done) => setTimeout(done, 20_000));
	}
	console.log(
		"The live site isn't as it should be. To go back to the version before, see docs/deploy.md, Rolling back.",
	);
	process.exitCode = 1;
}

if (import.meta.main) await main();

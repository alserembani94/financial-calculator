// The files the Cloudflare Worker serves from dist/ (#18, ADR-0006), through `wrangler dev`: their
// type, their caching and their security headers; a missing file; and /mcp. The pages and the
// redirects are in worker-pages.spec.ts, the policy and dist/ itself in headers.spec.ts.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
	Client,
	StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { SKILL_LAUNCHED } from "../launch-switch";
import { SKILL_ZIP } from "../skill-zip";
import { YEARS } from "../src/breakdown/years";
import { ORIGIN, PAGES } from "../src/seo/pages";
import { BUILT, dist, EXPECTED, ICONS, notFound } from "./built";
import { expect, test } from "./fixtures";
import { navigate, script, security, serveWorker } from "./worker";

// Clear of E2E_PORT and of the ports next to it, which other runs may hold.
const { base, get, raw } = serveWorker(
	Number(process.env.E2E_PORT ?? 4173) + 100,
);

test("a missing file under /assets/ or /og/ is a 404 nothing caches, not 404.html", async () => {
	const image = { "Sec-Fetch-Mode": "no-cors", "Sec-Fetch-Dest": "image" };
	for (const [path, asked] of [
		["/assets/no-such-file.js", script],
		// Never 404.html kept a year with CORP cross-origin (PM6-1).
		["/og/nope.png", image],
	] as const) {
		// A page navigation never runs the script, so typing the address gets 404.html, with
		// the rule's cache (and, under /og/, its CORP): Cloudflare's behaviour, kept here so a
		// change to it is noticed (research E7, ADR-0006).
		const typed = await get(path, navigate);
		expect(typed.status, path).toBe(404);
		expect(await typed.text(), path).toContain(
			`<title>${notFound.title}</title>`,
		);
		expect(typed.headers.get("cache-control"), path).toBe(
			"public, max-age=31536000, immutable",
		);
		expect(security(typed), path).toEqual(
			path.startsWith("/og/")
				? { ...EXPECTED, "Cross-Origin-Resource-Policy": "cross-origin" }
				: EXPECTED,
		);
		for (const headers of [asked, {}]) {
			const res = await get(path, headers);
			expect(res.status, path).toBe(404);
			expect(res.headers.get("cache-control"), path).toBe("no-store");
			expect(res.headers.get("content-type"), path).toMatch(/^text\/plain/);
			expect(res.headers.get("cross-origin-resource-policy"), path).toBeNull();
		}
	}
});

test("the build has no file at /mcp, and the Worker is built outside dist/ (#237)", async () => {
	// /mcp is the calculator tool's address (#238): no static file may answer it first, and the
	// built Worker must never be served as an asset.
	expect(existsSync(join(dist, "mcp"))).toBe(false);
	expect(existsSync(join(dist, "mcp.html"))).toBe(false);
	expect(existsSync(join(dist, "index.js"))).toBe(false);
	expect(existsSync(join(dist, "../dist-worker/index.js"))).toBe(true);
	const res = await get("/mcp", navigate);
	expect(res.status).toBe(404);
	expect(await res.text()).toContain(`<title>${notFound.title}</title>`);
});

test("the Petawang skill's address is not found until it launches (#611)", async () => {
	expect(existsSync(join(dist, SKILL_ZIP))).toBe(SKILL_LAUNCHED);
	const res = await get(`/${SKILL_ZIP}`, navigate);
	expect(res.status).toBe(SKILL_LAUNCHED ? 200 : 404);
	expect(res.headers.get("cache-control")).toBe("no-cache");
	expect(security(res)).toEqual(EXPECTED);
	if (SKILL_LAUNCHED)
		expect(res.headers.get("content-type")).toBe("application/zip");
	else expect(await res.text()).toContain(`<title>${notFound.title}</title>`);
});

test("/mcp answers the calculator tool in workerd, in both protocol eras (#238)", async () => {
	// A browser navigation never runs the Worker: it gets the 404 page (above). An MCP client's
	// POST does.
	for (const pinned of [true, false]) {
		const client = new Client(
			{ name: "e2e", version: "1.0.0" },
			pinned ? { versionNegotiation: { mode: { pin: "2026-07-28" } } } : {},
		);
		await client.connect(
			new StreamableHTTPClientTransport(new URL(`${base}/mcp`)),
		);
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: { gross: 8000, age: 30, status: "single" },
		});
		await client.close();
		expect(result.isError, JSON.stringify(result)).toBeFalsy();
		const out = result.structuredContent as {
			grossSalary: { sen: number };
			takeHome: { sen: number };
		};
		expect(out.grossSalary.sen).toBe(800000);
		expect(out.takeHome.sen).toBeGreaterThan(600000);
	}
	const got = await raw("/mcp");
	expect(got.status()).toBe(405);
	expect(got.headers()["cache-control"]).toBe("no-store");
});

test("a path with no file gets the 404 page with every security header, navigating or not", async () => {
	// Near misses of robots.txt and the sitemap, which only answer at their exact address
	// (#32); and icon addresses the build doesn't write, one of which iOS asks for unasked (#34).
	for (const path of [
		"/no-such-page",
		"/robots.txt/",
		"/sitemap",
		"/favicon.ico/",
		"/apple-touch-icon-precomposed.png",
		"/manifest.json",
	])
		for (const headers of [navigate, {}]) {
			const res = await get(path, headers);
			expect(res.status, path).toBe(404);
			expect(res.headers.get("content-type"), path).toMatch(/^text\/html/);
			const html = await res.text();
			expect(html, path).toContain(`<title>${notFound.title}</title>`);
			expect(html, path).toContain('<div id="app">');
			// Always checked, so a page added at this address later is seen at once.
			expect(res.headers.get("cache-control"), path).toBe(
				"public, max-age=0, must-revalidate",
			);
			expect(security(res), path).toEqual(EXPECTED);
		}
});

test("/404 answers 404.html with a 200 and noindex: Cloudflare's html_handling, kept so a change is noticed", async () => {
	const res = await get("/404", navigate);
	expect(res.status).toBe(200);
	expect(await res.text()).toContain(
		'<meta name="robots" content="noindex" />',
	);
});

test("caching: hashed files for a year; the page, preferences.js, robots.txt and the sitemap always checked", async () => {
	const name = readdirSync(join(dist, "assets")).find((f) => f.endsWith(".js"));
	const asset = await get(`/assets/${name}`, script);
	expect(asset.status).toBe(200);
	expect(asset.headers.get("cache-control")).toBe(
		"public, max-age=31536000, immutable",
	);
	expect(security(asset)).toEqual(EXPECTED);
	for (const path of [
		"/salary",
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/about",
		"/map",
		"/commitments",
		"/tax-relief",
		"/reliefs",
		"/what-you-own",
		"/simulator",
		"/pay-changes",
		"/ccris",
		"/interest",
		"/savings-and-investments",
		"/check-a-firm",
		"/ms/check-a-firm",
		"/articles",
		"/articles/belanjawan-2027",
		"/ms/articles",
		"/ms/articles/belanjawan-2027",
		"/preferences.js",
		"/robots.txt",
		"/sitemap.xml",
	]) {
		const res = await get(path, navigate);
		expect(res.status, path).toBe(200);
		expect(res.headers.get("cache-control"), path).toBe("no-cache");
		expect(security(res), path).toEqual(EXPECTED);
	}
});

test("/robots.txt allows every crawler everything but /go/ and names the sitemap at ORIGIN (#32, #186)", async () => {
	for (const headers of [navigate, {}]) {
		const res = await get("/robots.txt", headers);
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
		expect(await res.text()).toBe(
			`User-agent: *\nAllow: /\nDisallow: /go/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
		);
	}
});

test("the icons and the manifest answer 200 with their type, always checked, each header once (#34)", async () => {
	const image = { "Sec-Fetch-Mode": "no-cors", "Sec-Fetch-Dest": "image" };
	for (const [path, type] of Object.entries(ICONS))
		for (const headers of [navigate, image, {}]) {
			const res = await raw(path, { headers, maxRedirects: 0 });
			expect(res.status(), path).toBe(200);
			const named = (name: string) =>
				res
					.headersArray()
					.filter((h) => h.name.toLowerCase() === name.toLowerCase())
					.map((h) => h.value);
			expect(named("Content-Type"), path).toEqual([type]);
			expect(named("Cache-Control"), path).toEqual(["no-cache"]);
			for (const [name, value] of Object.entries(EXPECTED))
				expect(named(name), `${path} ${name}`).toEqual([value]);
			// The file the build wrote, byte for byte.
			expect(
				(await res.body()).equals(readFileSync(join(dist, path))),
				path,
			).toBe(true);
		}
	// /favicon.ico is an icon, not HTML: the ICO header, then 16, 32 and 48 px images.
	const ico = await (await raw("/favicon.ico")).body();
	expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);
	expect([ico[6], ico[22], ico[38]]).toEqual([16, 32, 48]);
	expect(ico.toString("latin1")).not.toMatch(/<html|<!doctype/i);
});

test("the manifest parses: standalone, starting at /salary, its icons served at their stated sizes (#34)", async () => {
	const res = await raw("/manifest.webmanifest");
	const manifest = JSON.parse(await res.text());
	expect(manifest).toMatchObject({
		name: "Petawang",
		short_name: "Petawang",
		start_url: "/salary",
		display: "standalone",
		background_color: "#f8f6f1",
		theme_color: "#f8f6f1",
	});
	expect(
		manifest.icons.map((i: { src: string; purpose: string }) => [
			i.src,
			i.purpose,
		]),
	).toEqual([
		["/icon-192.png", "any"],
		["/icon-512.png", "any"],
		["/icon-512-maskable.png", "maskable"],
	]);
	for (const icon of manifest.icons) {
		const png = await (await raw(icon.src)).body();
		expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.src).toBe(
			icon.sizes,
		);
	}
	expect((await get(manifest.start_url, navigate)).status).toBe(200);
});

test("/sitemap.xml lists exactly the indexable pages' canonicals, in the 0.9 namespace (#32)", async () => {
	const res = await get("/sitemap.xml");
	expect(res.status).toBe(200);
	expect(res.headers.get("content-type")).toMatch(/^(application|text)\/xml/);
	const xml = await res.text();
	expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n/);
	// Both addresses of each pair, with no hreflang lines: the heads are the one source (#105, #113).
	expect(xml).toContain(
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
	);
	expect(xml).not.toMatch(/xhtml|hreflang/);
	const indexable = BUILT.filter((p) => p.path && !p.robots).map(
		(p) => `${ORIGIN}${p.path}`,
	);
	// Both addresses of every page, as a build with the Malay pages has them (#108).
	const slugs = [
		"salary",
		"pay-changes",
		"commitments",
		"tax-relief",
		"what-you-own",
		"simulator",
		"map",
		"epf",
		"socso",
		"eis",
		"pcb",
		"reliefs",
		"ccris",
		"interest",
		"savings-and-investments",
		"check-a-firm",
		"articles",
		"about",
	];
	expect(indexable).toEqual([
		...slugs.map((p) => `${ORIGIN}/${p}`),
		...slugs.map((p) => `${ORIGIN}/ms/${p}`),
		// Each article in both languages (#165, #166).
		`${ORIGIN}/articles/belanjawan-2027`,
		`${ORIGIN}/ms/articles/belanjawan-2027`,
	]);
	expect([...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])).toEqual(
		indexable,
	);
	// One url per page, each with one loc; / and the not-found page are not pages to index.
	expect(xml.match(/<url>/g)).toHaveLength(indexable.length);
	expect(xml).not.toContain(`<loc>${ORIGIN}/</loc>`);
});

test("a share card answers as a PNG, kept a year and loadable from any site, each header once (#33)", async () => {
	const html = await (await get("/salary", navigate)).text();
	const url = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
	expect(url?.startsWith(`${ORIGIN}/og/`)).toBe(true);
	const res = await raw(new URL(url as string).pathname, {
		headers: { "Sec-Fetch-Mode": "no-cors", "Sec-Fetch-Dest": "image" },
	});
	expect(res.status()).toBe(200);
	const body = await res.body();
	expect(res.headers()["content-type"]).toBe("image/png");
	expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([1200, 630]);
	expect(body.length).toBeLessThan(300 * 1024);
	// Each header once: without the detach lines Cloudflare sends both values.
	const named = (name: string) =>
		res
			.headersArray()
			.filter((h) => h.name.toLowerCase() === name.toLowerCase())
			.map((h) => h.value);
	expect(named("Cache-Control")).toEqual([
		"public, max-age=31536000, immutable",
	]);
	expect(named("Cross-Origin-Resource-Policy")).toEqual(["cross-origin"]);
	// Every other /* header unchanged.
	for (const [name, value] of Object.entries(EXPECTED))
		if (name !== "Cross-Origin-Resource-Policy")
			expect(named(name), name).toEqual([value]);
});

test("/rules.json, /rules.schema.json and /llms.txt answer with their types, always checked, with no CORS (#37)", async () => {
	for (const [path, type] of [
		["/rules.json", /^application\/json/],
		["/rules.schema.json", /^application\/json/],
		["/llms.txt", /^text\/plain/],
	] as const) {
		const res = await get(path);
		expect(res.status, path).toBe(200);
		expect(res.headers.get("content-type"), path).toMatch(type);
		expect(res.headers.get("cache-control"), path).toBe("no-cache");
		expect(res.headers.get("access-control-allow-origin"), path).toBeNull();
		expect(security(res), path).toEqual(EXPECTED);
		expect(await res.text(), path).toBe(readFileSync(join(dist, path), "utf8"));
	}
	const rulesFile = JSON.parse(await (await get("/rules.json")).text());
	expect(Object.keys(rulesFile.years)).toEqual(YEARS.map(String));
	const llms = await (await get("/llms.txt")).text();
	for (const page of PAGES.filter((p) => p.path && !p.robots))
		expect(llms).toContain(`](${ORIGIN}${page.path}): `);
	expect(llms).toContain(`](${ORIGIN}/rules.json): `);
	// Its wording and links are checked in tests/llms-txt.test.ts.
});

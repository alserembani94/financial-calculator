// The production build and its response headers (#18, ADR-0006): what the Cloudflare Worker will
// serve from dist/, checked against the build the rest of the suite runs on, and served by the
// Worker itself through `wrangler dev`, which runs Cloudflare's own asset serving.

import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import {
	Client,
	StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { type APIRequestContext, request } from "@playwright/test";
import { sitePages } from "../articles";
import { readHeaders } from "../headers";
import { withoutEnglishOnlyRules } from "../launch-switch";
import { homePage, homeScript } from "../seo-shells";
import { YEARS } from "../src/breakdown/years";
import { escapeRegExp } from "../src/escape-reg-exp";
import {
	cardFor,
	DEFAULT_CARDS,
	defaultCardId,
	langOf,
	ORIGIN,
	PAGES,
	type PageEntry,
	publisherNode,
} from "../src/seo/pages";
import { expect, test } from "./fixtures";
import { pick, SALARY_KEY } from "./page";
import { salaryLabels, siteWords } from "./words";

const dist = join(import.meta.dirname, "../dist");

/**
 * What every response must carry, written out here rather than read from _headers, so a
 * weakened file fails (SEC5-3). The style hashes are checked against React Aria below.
 */
const EXPECTED_CSP = [
	"default-src 'none'",
	"script-src 'self'",
	"style-src 'self' 'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o=' 'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg='",
	"font-src 'self'",
	"img-src 'self'",
	"connect-src 'self'",
	"manifest-src 'self'",
	"base-uri 'none'",
	"form-action 'none'",
	"frame-ancestors 'none'",
	"object-src 'none'",
	"worker-src 'none'",
];
const EXPECTED: Record<string, string> = {
	"Content-Security-Policy": EXPECTED_CSP.join("; "),
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
	"Permissions-Policy":
		"camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
	"Cross-Origin-Opener-Policy": "same-origin",
	"Cross-Origin-Resource-Policy": "same-origin",
	"X-Frame-Options": "DENY",
	"Strict-Transport-Security": "max-age=31536000",
};
/** The icons and the manifest (#34), each with the type Cloudflare serves it as. */
const ICONS: Record<string, string> = {
	"/favicon.ico": "image/vnd.microsoft.icon",
	"/favicon.svg": "image/svg+xml",
	"/apple-touch-icon.png": "image/png",
	"/icon-192.png": "image/png",
	"/icon-512.png": "image/png",
	"/icon-512-maskable.png": "image/png",
	"/manifest.webmanifest": "application/manifest+json",
};
const rules = readHeaders(join(dist, "_headers"));
/**
 * Every page this build has: the English ones and their Malay twins, as the suite's build has
 * the Malay pages (`MALAY_PAGES=on`, playwright.config.ts; launch-switch.ts).
 */
const BUILT = sitePages(true);
/** Code with its whitespace runs made one space, to compare two transpiles of it. */
const squash = (code: string) => code.replace(/\s+/g, " ");
const notFound = PAGES.find((p) => p.id === "not-found") as PageEntry;
const all = rules.find((r) => r.path === "/*")?.headers ?? {};
const csp = all["Content-Security-Policy"] ?? "";
const directive = (name: string) =>
	csp
		.split(";")
		.map((d) => d.trim().split(/\s+/))
		.find(([n]) => n === name)
		?.slice(1) ?? [];

/** Every text file in dist/, by path. */
const files = (dir: string): Array<[string, string]> =>
	readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
		const path = join(dir, d.name);
		if (d.isDirectory()) return files(path);
		return /\.(js|css|html)$/.test(d.name)
			? [[path, readFileSync(path, "utf8")] as [string, string]]
			: [];
	});

test.describe("dist/", () => {
	test("ships the headers file as written", () => {
		expect(readFileSync(join(dist, "_headers"), "utf8")).toBe(
			readFileSync(join(import.meta.dirname, "../public/_headers"), "utf8"),
		);
	});

	test("ships the redirects file as written, less / to /salary, every target on this site", () => {
		const text = readFileSync(join(dist, "_redirects"), "utf8");
		// A build with the Malay pages has a page at / instead (#109).
		expect(text).toBe(
			withoutEnglishOnlyRules(
				readFileSync(join(import.meta.dirname, "../public/_redirects"), "utf8"),
			),
		);
		const targets = text
			.split("\n")
			.filter((line) => line.trim() && !line.trim().startsWith("#"))
			.map((line) => line.trim().split(/\s+/)[1]);
		expect(targets).toEqual([
			"/salary",
			"/map",
			"/commitments",
			"/what-you-own",
			"/ms/salary",
			"/ms/salary",
			"/ms/salary",
			"/ms/map",
			"/ms/commitments",
			"/ms/what-you-own",
		]);
		// A path on this origin: never // or a scheme, which would send people elsewhere.
		for (const target of targets) expect(target).toMatch(/^\/(?!\/)/);
	});

	test("_headers sets exactly the expected headers for every path, and only caching on top", () => {
		expect(all).toEqual(EXPECTED);
		// One /* rule, first: a second one would join or add headers unseen (SEC5-9).
		expect(rules.filter((r) => r.path === "/*")).toHaveLength(1);
		expect(rules[0].path).toBe("/*");
		// Cloudflare joins a header that two matching rules set, so no later rule may repeat one.
		// The one exception, /og/*, detaches each header before setting it again (#33).
		for (const rule of rules.filter(
			(r) => r.path !== "/*" && r.path !== "/og/*",
		)) {
			expect(Object.keys(rule.headers), rule.path).toEqual(["Cache-Control"]);
			expect(rule.detach, rule.path).toEqual([]);
		}
		// The icons and the manifest have stable names: always checked, never kept a year (#34).
		for (const path of Object.keys(ICONS))
			expect(
				rules.filter((r) => r.path === path),
				path,
			).toEqual([
				{ path, headers: { "Cache-Control": "no-cache" }, detach: [] },
			]);
		// One rule for every Malay page and ms/404.html (#108).
		expect(rules.filter((r) => r.path.startsWith("/ms"))).toEqual([
			{ path: "/ms/*", headers: { "Cache-Control": "no-cache" }, detach: [] },
		]);
		expect(rules.filter((r) => r.path === "/og/*")).toEqual([
			{
				path: "/og/*",
				headers: {
					"Cache-Control": "public, max-age=31536000, immutable",
					"Cross-Origin-Resource-Policy": "cross-origin",
				},
				detach: ["Cache-Control", "Cross-Origin-Resource-Policy"],
			},
		]);
	});

	test("og/ holds one 1200×630 card under 300 KB per page with its own strings, plus the default in each language, each linked from its shell", () => {
		const cards = readdirSync(join(dist, "og")).sort();
		/** A page's card id: its own, or its language's default (`ms-default` in Malay, #113). */
		const cardId = (p: PageEntry) =>
			cardFor(p) === DEFAULT_CARDS[langOf(p)] ? defaultCardId(langOf(p)) : p.id;
		const ids = [...new Set(BUILT.map(cardId))].sort();
		expect(ids).toContain("ms-default");
		expect(cards.map((c) => c.split(".")[0])).toEqual(ids);
		for (const name of cards) {
			expect(name).toMatch(/^[a-z0-9-]+\.[0-9a-f]{8}\.png$/);
			const png = readFileSync(join(dist, "og", name));
			expect([png.readUInt32BE(16), png.readUInt32BE(20)], name).toEqual([
				1200, 630,
			]);
			expect(png.length, name).toBeLessThan(300 * 1024);
		}
		for (const page of BUILT) {
			const id = cardId(page);
			const html = readFileSync(join(dist, page.file), "utf8");
			expect(html, page.file).toContain(
				`<meta property="og:image" content="${ORIGIN}/og/${cards.find((c) => c.startsWith(`${id}.`))}" />`,
			);
		}
	});

	test("no page shell has an inline script or style, so script-src needs no hash", () => {
		// Each page's shell (#30), 404.html included, in both languages.
		for (const page of BUILT) {
			const html = readFileSync(join(dist, page.file), "utf8");
			// The one inline block allowed is JSON-LD: data, never run, so script-src doesn't
			// apply to it. Any other <script>, in any case, needs a src attribute of its own, not
			// "src" inside another attribute's value or a name such as data-src (SEC5-7).
			const inline = [...html.matchAll(/<script\b([^>]*)>/gi)]
				.filter(
					([, attrs]) =>
						!/\ssrc\s*=/i.test(attrs.replace(/"[^"]*"|'[^']*'/g, '""')),
				)
				.map(([tag]) => tag)
				.filter((tag) => tag !== '<script type="application/ld+json">');
			expect(inline, page.file).toEqual([]);
			expect(
				(html.match(/<script type="application\/ld\+json">/g) ?? []).length,
				page.file,
			).toBe(page.jsonLd ? 1 : 0);
			expect(html, page.file).not.toMatch(/<style\b|\sstyle=/);
			expect(html, page.file).toContain(
				'<script src="/preferences.js"></script>',
			);
		}
	});

	test("writes each page's shell with one title, one description and its canonical", () => {
		for (const page of BUILT) {
			const html = readFileSync(join(dist, page.file), "utf8");
			const count = (pattern: RegExp) =>
				(html.match(new RegExp(pattern, "gi")) ?? []).length;
			expect(count(/<title[\s>]/), page.file).toBe(1);
			expect(html, page.file).toContain(`<title>${page.title}</title>`);
			expect(count(/name="description"/), page.file).toBe(1);
			expect(count(/rel="canonical"/), page.file).toBe(page.path ? 1 : 0);
		}
	});

	test("has the page at / as index.html, not the app's shell, and 404.html for any address with no file (#31, #109)", () => {
		const template = readFileSync(join(dist, "salary.html"), "utf8");
		expect(readFileSync(join(dist, "index.html"), "utf8")).toBe(
			homePage(template),
		);
		// The build's own text of homeAddress: the same code as this file's transpile of it, but its
		// indentation can differ. What it does is checked on the served file (language.spec.ts).
		expect(squash(readFileSync(join(dist, "home.js"), "utf8"))).toBe(
			squash(homeScript()),
		);
		expect(readdirSync(dist)).toContain(notFound.file);
	});

	test("has no devtools and no showcase code", () => {
		// Lower case on purpose: minifying keeps module paths and chunk names, and React's own
		// __REACT_DEVTOOLS_GLOBAL_HOOK__ is upper case. Names and contents both (CR5-2).
		const found = files(dist).flatMap(([path, text]) =>
			["devtools", "showcase"]
				// The path inside dist/, so the checkout's own folder names don't count (CR5-8).
				.filter((s) => relative(dist, path).includes(s) || text.includes(s))
				.map((s) => `${path}: ${s}`),
		);
		expect(found).toEqual([]);
	});
});

test.describe("the response", () => {
	test("carries the policy and the security headers, enforced", async ({
		request,
	}) => {
		// `vite preview` serves the page files only; / and unknown paths are Cloudflare's, checked
		// in the wrangler block below.
		for (const path of ["/salary", `/${notFound.file}`]) {
			const res = await request.get(path);
			const headers = res.headers();
			for (const [name, value] of Object.entries(EXPECTED))
				expect(headers[name.toLowerCase()], `${path} ${name}`).toBe(value);
			expect(headers["content-security-policy-report-only"]).toBeUndefined();
		}
	});

	test("the policy allows only this origin, and no inline script or eval", () => {
		expect(directive("default-src")).toEqual(["'none'"]);
		expect(directive("script-src")).toEqual(["'self'"]);
		expect(directive("connect-src")).toEqual(["'self'"]);
		expect(directive("frame-ancestors")).toEqual(["'none'"]);
		expect(csp).not.toMatch(/unsafe-|\*|https?:|data:|blob:/);
	});
});

test("wrangler.jsonc keeps the hosting choices ADR-0006 and ADR-0002 rely on", () => {
	const text = readFileSync(join(dist, "../wrangler.jsonc"), "utf8");
	const config = JSON.parse(text.replace(/^\s*\/\/.*$/gm, ""));
	expect(config.observability).toEqual({ enabled: false });
	expect(config.workers_dev).toBe(false);
	expect(config.preview_urls).toBe(false);
	expect(config.routes).toEqual([
		{ pattern: "finance.alserembani.com", custom_domain: true },
	]);
	expect(config.main).toBe("dist-worker/index.js");
	// Only these keys: no binding to store or log in (KV, D1, R2, Durable Objects, Analytics
	// Engine, rate limits, services, queues, Logpush, tail consumers; ADR-0010), and nothing else
	// added without this test changing.
	expect(Object.keys(config).sort()).toEqual([
		"$schema",
		"assets",
		"compatibility_date",
		"main",
		"name",
		"observability",
		"preview_urls",
		"routes",
		"workers_dev",
	]);
	// No `run_worker_first`: pages and assets never run the Worker (ADR-0006, SEC-1).
	expect(config.assets).toEqual({
		directory: "./dist",
		binding: "ASSETS",
		not_found_handling: "404-page",
	});
	// From 2025-04-01, page navigations get 404.html without running the script.
	expect(config.compatibility_date >= "2025-04-01").toBe(true);
});

test.describe("served by the Worker (wrangler dev)", () => {
	// One server for the block, so its tests share a worker process.
	test.describe.configure({ mode: "serial" });
	// Clear of E2E_PORT and of the ports next to it, which other runs may hold.
	const port = Number(process.env.E2E_PORT ?? 4173) + 100;
	const base = `http://127.0.0.1:${port}`;
	let server: ChildProcess | undefined;
	let api: APIRequestContext;

	test.beforeAll(async () => {
		test.setTimeout(90_000);
		api = await request.newContext();
		server = spawn(
			join(import.meta.dirname, "../node_modules/.bin/wrangler"),
			["dev", "--port", String(port), "--ip", "127.0.0.1"],
			{
				cwd: join(import.meta.dirname, ".."),
				env: {
					...process.env,
					WRANGLER_SEND_METRICS: "false",
					// No lookup at workers.cloudflare.com either (SEC5-17).
					CLOUDFLARE_CF_FETCH_ENABLED: "false",
					CI: "1",
				},
				stdio: ["ignore", "pipe", "pipe"],
			},
		);
		// Ready means this wrangler said so on this port, not just that something answers there.
		let output = "";
		await new Promise<void>((ready, fail) => {
			const timer = setTimeout(
				() =>
					fail(
						new Error(`wrangler dev did not start:\n${output.slice(-2000)}`),
					),
				80_000,
			);
			const read = (chunk: Buffer) => {
				output += chunk;
				if (
					output.includes("Ready on") &&
					output.includes(`127.0.0.1:${port}`)
				) {
					clearTimeout(timer);
					ready();
				}
			};
			server?.stdout?.on("data", read);
			server?.stderr?.on("data", read);
			server?.on("exit", (code) => {
				clearTimeout(timer);
				fail(
					new Error(`wrangler dev exited (${code}):\n${output.slice(-2000)}`),
				);
			});
		});
	});
	test.afterAll(async () => {
		server?.kill();
		await api?.dispose();
	});

	// Playwright's request, not fetch: fetch replaces Sec-Fetch-Mode with "cors", so it can't
	// send a real page navigation.
	const get = async (path: string, headers: Record<string, string> = {}) => {
		const res = await api.get(base + path, { headers, maxRedirects: 0 });
		return {
			status: res.status(),
			headers: new Headers(res.headers()),
			text: () => res.text(),
		};
	};
	const navigate = {
		"Sec-Fetch-Mode": "navigate",
		"Sec-Fetch-Dest": "document",
	};
	const script = { "Sec-Fetch-Mode": "no-cors", "Sec-Fetch-Dest": "script" };
	const security = (res: { headers: Headers }) =>
		Object.fromEntries(
			Object.keys(EXPECTED).map((n) => [n, res.headers.get(n)]),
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
				expect(
					res.headers.get("cross-origin-resource-policy"),
					path,
				).toBeNull();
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
		const get = await api.get(`${base}/mcp`);
		expect(get.status()).toBe(405);
		expect(get.headers()["cache-control"]).toBe("no-store");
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
		const name = readdirSync(join(dist, "assets")).find((f) =>
			f.endsWith(".js"),
		);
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
				const res = await api.get(base + path, { headers, maxRedirects: 0 });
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
		const ico = await (await api.get(`${base}/favicon.ico`)).body();
		expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);
		expect([ico[6], ico[22], ico[38]]).toEqual([16, 32, 48]);
		expect(ico.toString("latin1")).not.toMatch(/<html|<!doctype/i);
	});

	test("the manifest parses: standalone, starting at /salary, its icons served at their stated sizes (#34)", async () => {
		const res = await api.get(`${base}/manifest.webmanifest`);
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
			const png = await (await api.get(base + icon.src)).body();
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
		const res = await api.get(base + new URL(url as string).pathname, {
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
			expect(await res.text(), path).toBe(
				readFileSync(join(dist, path), "utf8"),
			);
		}
		const rulesFile = JSON.parse(await (await get("/rules.json")).text());
		expect(Object.keys(rulesFile.years)).toEqual(YEARS.map(String));
		const llms = await (await get("/llms.txt")).text();
		for (const page of PAGES.filter((p) => p.path && !p.robots))
			expect(llms).toContain(`](${ORIGIN}${page.path}): `);
		expect(llms).toContain(`](${ORIGIN}/rules.json): `);
		// Commitments' part of the prefilled links (#229), then What you own's (#320), last, each with
		// both start addresses.
		expect(llms).toMatch(
			/\n### Commitments\n[\s\S]*\n#### Examples\n[\s\S]*\n### What you own\n[\s\S]*\n#### Examples\n[\s\S]*$/,
		);
		expect(llms).toContain(`- \`${ORIGIN}/go/what-you-own#…\`: `);
		expect(llms).toContain(
			`  \`${ORIGIN}/go/ms/what-you-own#own=bank:5000&own=th:20000\``,
		);
		expect(llms).toContain(
			"Use only figures the person gave. Never suggest an instrument, platform or product.",
		);
		expect(llms).toContain(`- \`${ORIGIN}/go/commitments#…\`: `);
		expect(llms).toContain(
			`  \`${ORIGIN}/go/ms/commitments#loan=house:1819.40&pay=insurance:100\``,
		);
	});

	test("/ answers 200 with the page at / and every security header, navigating or not (#109)", async () => {
		// The build with the Malay pages: no rule sends / elsewhere (a build without them keeps
		// _redirects' 302, tests/seo-shells.build.test.ts).
		for (const headers of [navigate, {}]) {
			const res = await get("/", headers);
			expect(res.status).toBe(200);
			const html = await res.text();
			expect(html).toContain('<script src="/home.js"></script>');
			expect(html).not.toContain('<div id="app">');
			// Always checked, so the page at / and its script change at once.
			expect(res.headers.get("cache-control")).toBe("no-cache");
			expect(security(res)).toEqual(EXPECTED);
		}
		const script = await get("/home.js", {});
		expect(script.status).toBe(200);
		expect(script.headers.get("content-type")).toMatch(/javascript/);
		expect(script.headers.get("cache-control")).toBe("no-cache");
		expect(squash(await script.text())).toBe(squash(homeScript()));
	});

	test("/index.html goes to / rather than serving the page at a second address", async () => {
		for (const headers of [navigate, {}]) {
			const res = await get("/index.html", headers);
			expect(res.status).toBe(307);
			expect(res.headers.get("location")).toBe("/");
		}
	});

	test("/salary answers 200 with the app and every security header, navigating or not", async () => {
		for (const headers of [navigate, {}]) {
			const res = await get("/salary", headers);
			expect(res.status).toBe(200);
			expect(await res.text()).toContain('<div id="app">');
			expect(res.headers.get("cache-control")).toBe("no-cache");
			expect(security(res)).toEqual(EXPECTED);
		}
	});

	test("/salary's raw HTML, with no JavaScript run, holds every head tag (#30)", async () => {
		const salary = BUILT.find((p) => p.id === "salary") as PageEntry;
		const html = await (await get("/salary", navigate)).text();
		const one = (pattern: RegExp) => {
			const found = [...html.matchAll(new RegExp(pattern, "g"))];
			expect(found, String(pattern)).toHaveLength(1);
			return found[0][1];
		};
		const meta = (key: string) =>
			one(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
		expect(html).toContain('<html lang="en-MY">');
		expect(one(/<title>([^<]*)<\/title>/)).toBe(salary.title);
		expect(meta("description")).toBe(salary.description);
		expect(one(/<link rel="canonical" href="([^"]*)"/)).toBe(
			`${ORIGIN}/salary`,
		);
		expect(meta("og:url")).toBe(`${ORIGIN}/salary`);
		expect(meta("og:type")).toBe("website");
		expect(meta("og:title")).toBe(salary.og.title);
		expect(meta("og:description")).toBe(salary.description);
		expect(html).toContain(
			'<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f8f6f1" />',
		);
		expect(html).toContain(
			'<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0e1a20" />',
		);
		expect(meta("og:site_name")).toBe("Petawang");
		expect(meta("twitter:card")).toBe("summary_large_image");
		// The card's tags, its properties directly under og:image, and no second image (#33).
		const image = meta("og:image");
		expect(image).toMatch(
			new RegExp(`^${escapeRegExp(ORIGIN)}/og/salary\\.[0-9a-f]{8}\\.png$`),
		);
		expect(html).toContain(
			[
				`<meta property="og:image" content="${image}" />`,
				'<meta property="og:image:width" content="1200" />',
				'<meta property="og:image:height" content="630" />',
				'<meta property="og:image:type" content="image/png" />',
				`<meta property="og:image:alt" content="${salary.og.alt}" />`,
				'<meta name="twitter:card" content="summary_large_image" />',
				`<meta name="twitter:image:alt" content="${salary.og.alt}" />`,
			].join("\n    "),
		);
		expect(html).not.toContain('twitter:image"');
		expect(html).not.toContain('name="robots"');
		const ld = one(/<script type="application\/ld\+json">(.*?)<\/script>/s);
		expect(JSON.parse(ld)).toEqual(salary.jsonLd);
	});

	for (const id of ["epf", "socso", "eis", "pcb"])
		test(`/${id} answers 200, and its raw HTML, with no JavaScript run, holds its own tags (#38)`, async () => {
			const page = BUILT.find((p) => p.id === id) as PageEntry;
			const res = await get(`/${id}`, navigate);
			expect(res.status).toBe(200);
			expect(res.headers.get("cache-control")).toBe("no-cache");
			expect(security(res)).toEqual(EXPECTED);
			const html = await res.text();
			const one = (pattern: RegExp) => {
				const found = [...html.matchAll(new RegExp(pattern, "g"))];
				expect(found, String(pattern)).toHaveLength(1);
				return found[0][1];
			};
			const meta = (key: string) =>
				one(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
			expect(html).toContain('<html lang="en-MY">');
			expect(html).toContain('<div id="app">');
			expect(one(/<title>([^<]*)<\/title>/)).toBe(page.title);
			expect(meta("description")).toBe(page.description);
			expect(one(/<link rel="canonical" href="([^"]*)"/)).toBe(
				`${ORIGIN}/${id}`,
			);
			expect(meta("og:url")).toBe(`${ORIGIN}/${id}`);
			expect(meta("og:title")).toBe(page.og.title);
			expect(meta("og:image")).toMatch(
				new RegExp(`^${escapeRegExp(ORIGIN)}/og/${id}\\.[0-9a-f]{8}\\.png$`),
			);
			expect(meta("og:image:alt")).toBe(page.og.alt);
			expect(html).not.toContain('name="robots"');
			const ld = JSON.parse(
				one(/<script type="application\/ld\+json">(.*?)<\/script>/s),
			);
			expect(ld).toEqual(page.jsonLd);
			expect(
				ld["@graph"].filter(
					(n: { "@type": string }) => n["@type"] === "Article",
				),
			).toHaveLength(1);
			expect(JSON.stringify(ld)).not.toContain("FAQPage");
		});

	test("/about answers 200, and its raw HTML, with no JavaScript run, holds its own tags and AboutPage JSON-LD (#39)", async () => {
		const page = BUILT.find((p) => p.id === "about") as PageEntry;
		const res = await get("/about", navigate);
		expect(res.status).toBe(200);
		expect(res.headers.get("cache-control")).toBe("no-cache");
		expect(security(res)).toEqual(EXPECTED);
		const html = await res.text();
		const one = (pattern: RegExp) => {
			const found = [...html.matchAll(new RegExp(pattern, "g"))];
			expect(found, String(pattern)).toHaveLength(1);
			return found[0][1];
		};
		const meta = (key: string) =>
			one(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
		expect(html).toContain('<html lang="en-MY">');
		expect(html).toContain('<div id="app">');
		expect(one(/<title>([^<]*)<\/title>/)).toBe(
			"About Petawang and how it works things out · Petawang",
		);
		expect(meta("description")).toBe(page.description);
		expect(one(/<link rel="canonical" href="([^"]*)"/)).toBe(`${ORIGIN}/about`);
		expect(meta("og:url")).toBe(`${ORIGIN}/about`);
		expect(meta("og:title")).toBe(page.og.title);
		expect(meta("og:image")).toMatch(
			new RegExp(`^${escapeRegExp(ORIGIN)}/og/about\\.[0-9a-f]{8}\\.png$`),
		);
		expect(meta("og:image:alt")).toBe(page.og.alt);
		expect(html).not.toContain('name="robots"');
		const ld = JSON.parse(
			one(/<script type="application\/ld\+json">(.*?)<\/script>/s),
		);
		expect(ld).toEqual(page.jsonLd);
		const about = ld["@graph"].find(
			(n: { "@type": string }) => n["@type"] === "AboutPage",
		);
		expect(about.isPartOf).toEqual({ "@id": `${ORIGIN}/#website` });
		// The site's publisher, with only a name and this page (#39).
		expect(
			ld["@graph"].find(
				(n: { "@id"?: string }) => n["@id"] === `${ORIGIN}/about#publisher`,
			),
		).toEqual(publisherNode());
	});

	test("/map answers 200, and its raw HTML, with no JavaScript run, holds its own tags and WebApplication JSON-LD, and nothing personal (#68)", async () => {
		const page = BUILT.find((p) => p.id === "map") as PageEntry;
		const res = await get("/map", navigate);
		expect(res.status).toBe(200);
		expect(res.headers.get("cache-control")).toBe("no-cache");
		expect(security(res)).toEqual(EXPECTED);
		const html = await res.text();
		const one = (pattern: RegExp) => {
			const found = [...html.matchAll(new RegExp(pattern, "g"))];
			expect(found, String(pattern)).toHaveLength(1);
			return found[0][1];
		};
		const meta = (key: string) =>
			one(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
		expect(one(/<title>([^<]*)<\/title>/)).toBe(
			"Your map: your money on one screen · Petawang",
		);
		expect(meta("description")).toBe(page.description);
		expect(one(/<link rel="canonical" href="([^"]*)"/)).toBe(`${ORIGIN}/map`);
		expect(meta("og:image")).toMatch(
			new RegExp(`^${escapeRegExp(ORIGIN)}/og/map\\.[0-9a-f]{8}\\.png$`),
		);
		expect(meta("og:image:alt")).toBe(page.og.alt);
		// Indexed (#68).
		expect(html).not.toContain('name="robots"');
		const ld = JSON.parse(
			one(/<script type="application\/ld\+json">(.*?)<\/script>/s),
		);
		expect(ld).toEqual(page.jsonLd);
		// The shell is the same for everyone: no figure, nothing anyone entered.
		expect(html).not.toMatch(/About RM|Akaun Persaraan/);
		const sitemap = await (await get("/sitemap.xml", {})).text();
		expect(sitemap).toContain(
			`<loc>${ORIGIN}/map</loc>\n    <lastmod>${page.dateModified}</lastmod>`,
		);
		const llms = await (await get("/llms.txt", {})).text();
		expect(llms).toContain(`- [${page.og.title}](${ORIGIN}/map): `);
	});

	test("/salary.html and /salary/ redirect to /salary, so there is one copy", async () => {
		for (const path of ["/salary.html", "/salary/"]) {
			const res = await get(path, navigate);
			expect([301, 307, 308], path).toContain(res.status);
			expect(res.headers.get("location"), path).toBe("/salary");
		}
	});

	test("an unknown address, or /salary in other letter case, gets the not-found shell with a 404", async () => {
		// Only /salary carries the canonical: other spellings are never a second Salary page.
		for (const path of ["/no-such-page", "/Salary", "/SALARY"]) {
			const res = await get(path, navigate);
			expect(res.status, path).toBe(404);
			const html = await res.text();
			expect(html, path).toContain('<meta name="robots" content="noindex" />');
			expect(html, path).not.toContain('rel="canonical"');
			expect(html, path).not.toContain("og:url");
			expect(html, path).not.toContain("application/ld+json");
		}
	});

	// The Malay pages at the host (#108), as a build with them has them (launch-switch.ts).
	test("/ms and /ms/ answer 302 to /ms/salary, navigating or not", async () => {
		for (const path of ["/ms", "/ms/"])
			for (const headers of [navigate, {}]) {
				const res = await get(path, headers);
				expect(res.status, path).toBe(302);
				expect(res.headers.get("location"), path).toBe("/ms/salary");
				expect(security(res), path).toEqual(EXPECTED);
			}
	});

	// The prefilled links' addresses (#186): the browser keeps the link after the # through the
	// redirect, and a query before it stays too.
	test("/go/salary, /go/map, /go/commitments, /go/what-you-own and their /go/ms/ twins answer 302 to their page, never kept (#186, #229, #320)", async () => {
		for (const [path, to] of [
			["/go/salary", "/salary"],
			["/go/map", "/map"],
			["/go/commitments", "/commitments"],
			["/go/ms/salary", "/ms/salary"],
			["/go/ms/map", "/ms/map"],
			["/go/ms/commitments", "/ms/commitments"],
			["/go/what-you-own", "/what-you-own"],
			["/go/ms/what-you-own", "/ms/what-you-own"],
			["/go/map?utm_source=chatgpt.com", "/map?utm_source=chatgpt.com"],
			[
				"/go/commitments?utm_source=chatgpt.com",
				"/commitments?utm_source=chatgpt.com",
			],
		])
			for (const headers of [navigate, {}]) {
				const res = await get(path, headers);
				expect(res.status, path).toBe(302);
				expect(res.headers.get("location"), path).toBe(to);
				expect(res.headers.get("cache-control"), path).toBe("no-store");
				expect(security(res), path).toEqual(EXPECTED);
			}
	});

	test("any other /go/ address goes nowhere off this site", async () => {
		for (const path of [
			"/go/MAP",
			"/go/map/",
			"/go/commitments/",
			"/go/COMMITMENTS",
			"/go/commitment",
			"/go/ms/commitments/",
			"/go/what-you-own/",
			"/go/WHAT-YOU-OWN",
			"/go/what-you-owns",
			"/go/ms/what-you-own/",
			"/go/",
			"/go/salary/x",
			"/go/about",
		])
			for (const headers of [navigate, {}]) {
				const res = await get(path, headers);
				expect(res.status, path).toBe(404);
				expect(res.headers.get("cache-control"), path).toBe("no-store");
			}
		// The host folds a double slash, plain or encoded, to an address on this site, a 404.
		for (const path of [
			"/go//example.com",
			"/go/%2F%2Fexample.com",
			"/go/%5Cexample.com",
		])
			for (const headers of [navigate, {}]) {
				const res = await get(path, headers);
				const location = res.headers.get("location");
				if (location === null) {
					expect(res.status, path).toBe(404);
					continue;
				}
				// Never `//` or `/\`, which a browser reads as another host.
				expect(location, path).toMatch(/^\/(?![/\\])/);
				expect((await get(location, headers)).status, path).toBe(404);
			}
	});

	test("a /go/ link opens its page with the link's values, a query before the # included", async ({
		page,
	}) => {
		await page.goto(
			`${base}/go/salary?utm_source=chatgpt.com#gross=5000&age=30&status=single`,
		);
		await expect(
			page.getByRole("region", { name: "These details came from a link" }),
		).toBeVisible();
		await expect(page).toHaveURL(`${base}/salary?utm_source=chatgpt.com`);
		await expect(page.getByText("RM 4,268.20").first()).toBeVisible();
		await page.goto(`${base}/go/ms/map#gross=5000&age=30&epf=45000`);
		await expect(
			page.getByRole("region", { name: "Butiran ini daripada pautan" }),
		).toBeVisible();
		await expect(page).toHaveURL(`${base}/ms/map`);
		// Commitments' start addresses (#229).
		await page.goto(`${base}/go/commitments#loan=car:706.70&card=3000`);
		await expect(
			page.getByRole("region", { name: "These details came from a link" }),
		).toBeVisible();
		await expect(page).toHaveURL(`${base}/commitments`);
		await expect(page.getByText("RM 706.70").first()).toBeVisible();
		await page.goto(`${base}/go/ms/commitments#bnpl=120`);
		await expect(
			page.getByRole("region", { name: "Butiran ini daripada pautan" }),
		).toBeVisible();
		await expect(page).toHaveURL(`${base}/ms/commitments`);
		await expect(page.getByText("RM 120.00").first()).toBeVisible();
		// What you own's start addresses (#320).
		await page.goto(`${base}/go/what-you-own#own=asnb:12000&own=gold:8500`);
		await expect(
			page.getByRole("region", { name: "These details came from a link" }),
		).toBeVisible();
		await expect(page).toHaveURL(`${base}/what-you-own`);
		await expect(page.getByText("RM 12,000.00").first()).toBeVisible();
		await page.goto(`${base}/go/ms/what-you-own#own=th:100`);
		await expect(
			page.getByRole("region", { name: "Butiran ini daripada pautan" }),
		).toBeVisible();
		await expect(page).toHaveURL(`${base}/ms/what-you-own`);
	});

	test("/ms/<slug> answers 200 with its Malay shell, always checked, for every page", async () => {
		for (const page of BUILT.filter((p) => p.lang === "ms" && p.path)) {
			const path = page.path as string;
			const res = await get(path, navigate);
			expect(res.status, path).toBe(200);
			const html = await res.text();
			expect(html, path).toContain('<html lang="ms-MY">');
			expect(html, path).toContain(
				`<link rel="canonical" href="${ORIGIN}${path}" />`,
			);
			// Its Malay title and the pair's hreflang set, x-default the English page (#113).
			expect(html, path).toContain(`<title>${page.title}</title>`);
			const english = path.replace(/^\/ms/, "");
			expect(
				[
					...html.matchAll(
						/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g,
					),
				].map((m) => `${m[1]} ${m[2]}`),
				path,
			).toEqual([
				`en-MY ${ORIGIN}${english}`,
				`ms-MY ${ORIGIN}${path}`,
				`x-default ${ORIGIN}${english}`,
			]);
			expect(res.headers.get("cache-control"), path).toBe("no-cache");
			expect(security(res), path).toEqual(EXPECTED);
		}
		// Its .html file and a trailing slash go to the one address, as in English.
		for (const path of ["/ms/salary.html", "/ms/salary/"]) {
			const res = await get(path, navigate);
			expect([301, 307, 308], path).toContain(res.status);
			expect(res.headers.get("location"), path).toBe("/ms/salary");
		}
	});

	test("a missing address under /ms gets the Malay not-found shell with a 404; /Ms, /MS and /xx get the English one", async () => {
		for (const path of [
			"/ms/nope",
			"/ms/Salary",
			"/ms/salary/more",
			"/ms/ms/salary",
		]) {
			const res = await get(path, navigate);
			expect(res.status, path).toBe(404);
			const html = await res.text();
			expect(html, path).toContain('<html lang="ms-MY">');
			expect(html, path).toContain('<meta name="robots" content="noindex" />');
			expect(security(res), path).toEqual(EXPECTED);
		}
		for (const path of [
			"/Ms/salary",
			"/MS/salary",
			"/xx/salary",
			"/msx/salary",
			"/Ms",
			"/xx",
		]) {
			const res = await get(path, navigate);
			expect(res.status, path).toBe(404);
			const html = await res.text();
			expect(html, path).toContain('<html lang="en-MY">');
			expect(html, path).toContain('<meta name="robots" content="noindex" />');
		}
	});

	test("in the browser, /ms lands on the Malay Salary page, with React Aria's Malay table and ms-MY", async ({
		page,
	}) => {
		const res = await page.goto(`${base}/ms`);
		expect(res?.status()).toBe(200);
		await expect(page).toHaveURL(`${base}/ms/salary`);
		await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
		await expect(
			page.getByRole("textbox", { name: salaryLabels("/ms").salary }),
		).toBeVisible();
		expect(
			await page.evaluate(
				() =>
					(window as unknown as Record<symbol, unknown>)[
						Symbol.for("react-aria.i18n.locale")
					],
			),
		).toBe("ms-MY");
		// The Malay table's own words (#110).
		expect(
			await page.evaluate(
				() =>
					(
						(window as unknown as Record<symbol, unknown>)[
							Symbol.for("react-aria.i18n.strings")
						] as Record<string, Record<string, unknown>>
					)["@react-aria/overlays"].dismiss,
			),
		).toBe(siteWords("/ms").REACT_ARIA["@react-aria/overlays"].dismiss);
		// Its links stay in Malay: the wordmark and the footer. The language switch goes to the
		// English page by design (#109).
		const hrefs = await page
			.locator("a[href^='/']:not([hreflang])")
			.evaluateAll((links) => links.map((a) => a.getAttribute("href")));
		expect(hrefs.length).toBeGreaterThanOrEqual(6);
		for (const href of hrefs) expect(href).toMatch(/^\/ms(?:\/|$)/);
	});

	test("in the browser, /ms/nope shows the not-found page in the Malay layout", async ({
		page,
	}) => {
		const res = await page.goto(`${base}/ms/nope`);
		expect(res?.status()).toBe(404);
		await expect(page.locator("html")).toHaveAttribute("lang", "ms-MY");
		const { NOT_FOUND } = siteWords("/ms");
		await expect(
			page.getByRole("heading", { level: 1, name: NOT_FOUND.heading }),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: NOT_FOUND.link }),
		).toHaveAttribute("href", "/ms/salary");
	});

	test("in the browser, / lands on the Salary screen under the policy (#29)", async ({
		page,
	}) => {
		const res = await page.goto(`${base}/`);
		expect(res?.status()).toBe(200);
		await expect(page).toHaveURL(`${base}/salary`);
		await expect(
			page.getByRole("textbox", { name: "Monthly salary" }),
		).toBeVisible();
	});

	test("in the browser, /salary loads its icons and manifest under the policy, the SVG icon dark in a dark scheme (#34)", async ({
		page,
	}) => {
		// The fixture fails the test on any securitypolicyviolation, manifest-src and img-src included.
		await page.emulateMedia({ colorScheme: "dark" });
		await page.goto(`${base}/salary`);
		const hrefs = await page.evaluate(() =>
			[
				...document.querySelectorAll<HTMLLinkElement>(
					'link[rel="icon"], link[rel="apple-touch-icon"]',
				),
			].map((l) => l.getAttribute("href")),
		);
		expect(hrefs).toEqual([
			"/favicon.ico",
			"/favicon.svg",
			"/apple-touch-icon.png",
		]);
		// Each icon loads as an image under the page's policy; the SVG's centre pixel is read
		// back, so its prefers-color-scheme rule is seen working.
		const loaded = await page.evaluate(
			(srcs) =>
				Promise.all(
					srcs.map(
						(src) =>
							new Promise<[string, number, number[]]>((done, fail) => {
								const img = new Image();
								img.onload = () => {
									const canvas = document.createElement("canvas");
									canvas.width = canvas.height = 32;
									const context = canvas.getContext("2d");
									context?.drawImage(img, 0, 0, 32, 32);
									done([
										src,
										img.naturalWidth,
										[...(context?.getImageData(2, 16, 1, 1).data ?? [])],
									]);
								};
								img.onerror = () => fail(new Error(`${src} didn't load`));
								img.src = src;
							}),
					),
				),
			hrefs as string[],
		);
		expect(loaded.map(([src, width]) => [src, width > 0])).toEqual(
			hrefs.map((src) => [src, true]),
		);
		// interactive-primary in the dark theme, teal-300, on the square's left edge.
		expect(loaded[1][2]).toEqual([95, 207, 200, 255]);
		// The manifest, fetched and parsed by the browser itself, with no errors.
		const cdp = await page.context().newCDPSession(page);
		const { url, errors, data } = await cdp.send("Page.getAppManifest");
		expect(url).toBe(`${base}/manifest.webmanifest`);
		expect(errors).toEqual([]);
		expect(JSON.parse(data ?? "{}").display).toBe("standalone");
		// Not a PWA: nothing registers a service worker (worker-src 'none').
		expect(
			await page.evaluate(() =>
				navigator.serviceWorker
					? navigator.serviceWorker.getRegistrations().then((r) => r.length)
					: 0,
			),
		).toBe(0);
	});

	for (const path of ["/no-such-page", "/Salary"])
		test(`in the browser, ${path} shows the not-found page under the policy, and its link goes to /salary (#25)`, async ({
			page,
		}) => {
			const res = await page.goto(base + path);
			expect(res?.status()).toBe(404);
			await expect(page).toHaveTitle(notFound.title);
			await expect(
				page.getByRole("heading", { name: "Page not found", level: 1 }),
			).toBeVisible();
			await expect(
				page.getByRole("textbox", { name: "Monthly salary" }),
			).toHaveCount(0);
			await page.getByRole("link", { name: "Go to the Salary page" }).click();
			await expect(page).toHaveURL(`${base}/salary`);
			// A whole page load: the Salary shell's own title, not the not-found page's.
			await expect(page).toHaveTitle(
				(PAGES.find((p) => p.id === "salary") as PageEntry).title,
			);
			await expect(
				page.getByRole("textbox", { name: "Monthly salary" }),
			).toBeVisible();
		});
});

test("preferences.js applies the saved theme and motion before the app's own script", async ({
	page,
}) => {
	await page.addInitScript(() => {
		localStorage.setItem("petawang-theme", "dark");
		localStorage.setItem("petawang-motion", "reduced");
	});
	// Read as soon as the document is parsed: the module script hasn't run yet.
	await page.goto("/salary", { waitUntil: "commit" });
	const at = await page.evaluate(
		() =>
			new Promise<string[]>((done) => {
				const read = () => {
					const root = document.documentElement;
					done([
						root.dataset.theme ?? "",
						root.dataset.motion ?? "",
						document.getElementById("app")?.childElementCount === 0
							? "before the app"
							: "after the app",
					]);
				};
				if (document.readyState === "loading")
					document.addEventListener("DOMContentLoaded", read);
				else read();
			}),
	);
	expect(at).toEqual(["dark", "reduced", "before the app"]);
});

test("with storage blocked, preferences.js throws nothing and the screen still works", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	// Some browsers throw on any use of localStorage when site data is blocked (QA5-1).
	await page.addInitScript(() =>
		Object.defineProperty(window, "localStorage", {
			get: () => {
				throw new DOMException("Blocked", "SecurityError");
			},
		}),
	);
	await page.goto("/salary");
	await page.getByRole("textbox", { name: "Monthly salary" }).fill("5000");
	await page.getByRole("textbox", { name: "Age" }).fill("30");
	await expect(
		page.getByRole("heading", { name: "Take-home a month", level: 2 }),
	).toBeVisible();
	expect(
		errors.filter((e) => /preferences|SecurityError|Blocked/.test(e)),
	).toEqual([]);
});

test("every way of stepping Children works under the policy, on a first visit (QA5-4)", async ({
	page,
}) => {
	// React Aria's stepper clears its screen-reader announcer with innerHTML: a policy that
	// blocks that write takes the whole screen down.
	await page.goto("/salary");
	await page.getByRole("textbox", { name: "Monthly salary" }).fill("5000");
	await page.getByRole("textbox", { name: "Age" }).fill("30");
	// Children shows once the status is married.
	await pick(page, "Married, spouse doesn't work", "radio");
	const children = page.getByRole("textbox", { name: "Children under 18" });
	// The only stepper on the screen.
	const increase = page.getByRole("button", { name: /^Increase/ });
	await increase.click();
	await increase.click();
	await page.getByRole("button", { name: /^Decrease/ }).click();
	await expect(children).toHaveValue("1");
	await children.focus();
	// Each key checked on its own, so a key that stops stepping fails here (CR5-9).
	for (const [key, value] of [
		["ArrowUp", "2"],
		["ArrowDown", "1"],
		["PageUp", /^(?!1$)\d+$/],
		["End", "20"], // CHILDREN_MAX
		["Home", "0"],
	] as const) {
		await page.keyboard.press(key);
		await expect(children).toHaveValue(value);
	}
	await expect(page.getByText("Something went wrong")).toHaveCount(0);
	await expect(
		page.getByRole("heading", { name: "Take-home a month", level: 2 }),
	).toBeVisible();
});

test("React Aria's own words come from the site's table, set by the app's own script under the policy (#107)", async ({
	page,
}) => {
	// The fixture fails the test on any securitypolicyviolation: no inline script sets the table.
	await page.goto("/salary");
	await expect(
		page.getByRole("textbox", { name: "Monthly salary" }),
	).toBeVisible();
	expect(
		await page.evaluate(() => {
			const globals = window as unknown as Record<symbol, unknown>;
			const strings = globals[Symbol.for("react-aria.i18n.strings")] as Record<
				string,
				Record<string, unknown>
			>;
			return [
				globals[Symbol.for("react-aria.i18n.locale")],
				strings["@react-aria/overlays"].dismiss,
				strings["@react-aria/spinbutton"].Empty,
			];
		}),
	).toEqual(["en-MY", "Dismiss", "Empty"]);
	// The Change display panel is a popover: React Aria's hidden Dismiss button closes it.
	await page.getByRole("button", { name: "Change display" }).click();
	await expect(
		page.getByRole("button", { name: "Dismiss", includeHidden: true }),
	).not.toHaveCount(0);
	await page.keyboard.press("Escape");
	// The stepper's names, from the site's wording, and React Aria's name for the field.
	await page.getByRole("textbox", { name: "Monthly salary" }).fill("5000");
	await page.getByRole("textbox", { name: "Age" }).fill("30");
	await pick(page, "Married, spouse doesn't work", "radio");
	await expect(
		page.getByRole("button", { name: "Increase Children under 18" }),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: "Decrease Children under 18" }),
	).toBeVisible();
	await expect(
		page.getByRole("textbox", { name: "Children under 18" }),
	).toHaveAttribute("aria-roledescription", "Number field");
});

test.describe("style-src hashes match what React Aria writes", () => {
	test("on a phone with iOS's platform, opening a term's explanation", async ({
		browser,
	}) => {
		// React Aria adds its scroll-lock <style> only on iOS, under a modal.
		const context = await browser.newContext({
			viewport: { width: 375, height: 740 },
			hasTouch: true,
		});
		const page = await context.newPage();
		// React Aria reads the platform from userAgentData first, then navigator.platform.
		await page.addInitScript(() => {
			Object.defineProperty(navigator, "platform", { get: () => "iPhone" });
			Object.defineProperty(navigator, "userAgentData", {
				get: () => ({ platform: "iPhone", brands: [], mobile: true }),
			});
		});
		await page.addInitScript(
			([key, value]) => localStorage.setItem(key, value),
			[
				SALARY_KEY,
				JSON.stringify({
					salary: 500000,
					age: 30,
					status: "single",
					children: 0,
					skbbk: true,
					zakat: false,
					wifeDeduction: false,
					savedOn: "2026-12-01",
				}),
			],
		);
		await page.goto("/salary");
		await page.getByRole("button", { name: "What is EPF?" }).tap();
		await expect(page.getByRole("dialog")).toBeVisible();
		const styles = await page.evaluate(() =>
			[...document.querySelectorAll("style")].map((s) => s.textContent ?? ""),
		);
		await context.close();
		const hashes = styles.map(
			(s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`,
		);
		// Both blocks are written, and the policy lists exactly their hashes.
		expect(hashes).toHaveLength(2);
		expect(
			directive("style-src")
				.filter((s) => s.startsWith("'sha256-"))
				.sort(),
		).toEqual(hashes.sort());
	});
});

// The production build and its response headers (#18, ADR-0006): what the Cloudflare Worker will
// serve from dist/, checked against the build the rest of the suite runs on, and the screens under
// its Content Security Policy. The Worker itself is in worker.spec.ts and worker-pages.spec.ts.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { withoutEnglishOnlyRules } from "../launch-switch";
import { homePage, homeScript } from "../seo-shells";
import {
	cardFor,
	DEFAULT_CARDS,
	defaultCardId,
	langOf,
	ORIGIN,
	type PageEntry,
} from "../src/seo/pages";
import {
	all,
	BUILT,
	csp,
	directive,
	dist,
	EXPECTED,
	files,
	ICONS,
	notFound,
	rules,
	squash,
} from "./built";
import { expect, test } from "./fixtures";
import { pick, SALARY_KEY } from "./page";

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

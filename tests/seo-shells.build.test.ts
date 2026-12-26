// The build's side of the pages' HTML files: the plugin that writes them, the Malay launch switch
// (#108) and the development server's page.

import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { faviconSvg, ICON_FILES, manifest } from "../icons.ts";
import {
	buildHasMalay,
	ignoredRouteFolders,
	MALAY_BLOCK,
	MALAY_LAUNCHED,
	withoutMalayRules,
} from "../launch-switch.ts";
import {
	checkNoMalay,
	devPage,
	HOST_FILES,
	hasMalayRule,
	homePage,
	homeScript,
	hostRedirects,
	redirectSources,
	robotsTxt,
	rootRules,
	type ShellSources,
	seoShells,
	shell,
	sitemapXml,
	writeCards,
} from "../seo-shells.ts";
import {
	builtPages,
	cardFor,
	DEFAULT_CARD,
	ORIGIN,
	PAGES,
} from "../src/seo/pages.ts";
import { LANGUAGE_KEY } from "../src/site/saved-language.ts";
import { MALAY_PREFIX } from "../src/site/twin-href.ts";
import {
	byId,
	count,
	LISTED,
	PATHS,
	REDIRECTS,
	routeTree,
	TEMPLATE,
} from "./seo-shells-setup.ts";

describe("the plugin", () => {
	type Hook = (options: { dir?: string }, bundle: object) => Promise<void>;
	const built = { "index.html": { type: "asset", source: TEMPLATE } };
	let sources: ShellSources;
	let dir: string;

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "seo-shells-"));
		sources = {
			routeTree: join(dir, "routeTree.gen.ts"),
			redirects: join(dir, "_redirects"),
			publicDir: join(dir, "public"),
			// As the e2e build: the switch's off state has its own tests below.
			malay: true,
		};
		mkdirSync(sources.publicDir);
		writeFileSync(sources.routeTree, routeTree("/", ...PATHS));
		writeFileSync(sources.redirects, REDIRECTS);
		mkdirSync(join(dir, "dist"));
		writeFileSync(join(dir, "dist", "index.html"), TEMPLATE);
		// Vite copies public/ into the output folder before the plugin runs.
		writeFileSync(join(dir, "dist", "_redirects"), REDIRECTS);
	});
	afterEach(() => rmSync(dir, { recursive: true }));

	/** Runs the plugin's hooks in Vite's order, as Vite calls them: generateBundle, then writeBundle. */
	const write = async (bundle: object, pages = PAGES, out?: string) => {
		const plugin = seoShells(sources, pages);
		await (plugin.generateBundle as Hook)({ dir: out }, bundle);
		await (plugin.writeBundle as Hook)({ dir: out }, bundle);
	};
	/** What a build leaves in the output folder, apart from Vite's index.html and public/'s copy. */
	const written = () =>
		readdirSync(out()).filter(
			(file) => file !== "index.html" && file !== "_redirects",
		);
	const out = () => join(dir, "dist");

	it("writes each page's shell with its own card, robots.txt, the sitemap and the page at /", async () => {
		await write(built, PAGES, out());
		// One card per page with its own strings, plus the site default, named by their bytes.
		const cards = readdirSync(join(out(), "og")).sort();
		expect(cards).toEqual(
			[
				"about",
				"ccris",
				"check-a-firm",
				"commitments",
				"default",
				"eis",
				"epf",
				"interest",
				"map",
				"pcb",
				"reliefs",
				"salary",
				"savings-and-investments",
				"simulator",
				"socso",
				"tax-relief",
				"what-you-own",
			].map((id) =>
				expect.stringMatching(new RegExp(`^${id}\\.[0-9a-f]{8}\\.png$`)),
			),
		);
		for (const name of cards) {
			const hash = createHash("sha256")
				.update(readFileSync(join(out(), "og", name)))
				.digest("hex");
			expect(name.split(".")[1]).toBe(hash.slice(0, 8));
		}
		const card = (prefix: string) =>
			`${ORIGIN}/og/${cards.find((c) => c.startsWith(prefix))}`;
		for (const page of PAGES) {
			// The not-found page and the list of articles show the site default (#166; its own card
			// comes with #168). So does Pay changes until it's finished (#586).
			const own = !["not-found", "articles", "pay-changes"].includes(page.id);
			expect(readFileSync(join(out(), page.file), "utf8")).toBe(
				shell(TEMPLATE, page, {
					url: card(own ? `${page.id}.` : "default."),
					alt: cardFor(page).alt,
				}),
			);
		}
		// The 404 page shows the site default (spec #27 §4.3).
		expect(cardFor(byId("not-found"))).toBe(DEFAULT_CARD);
		// The icons and the manifest (#34), as icons.ts draws them.
		expect(readFileSync(join(out(), "favicon.svg"), "utf8")).toBe(faviconSvg());
		expect(readFileSync(join(out(), "manifest.webmanifest"), "utf8")).toBe(
			manifest(),
		);
		for (const file of [
			"favicon.ico",
			"apple-touch-icon.png",
			"icon-192.png",
			"icon-512.png",
			"icon-512-maskable.png",
		])
			expect(existsSync(join(out(), file)), file).toBe(true);
		expect(readFileSync(join(out(), "robots.txt"), "utf8")).toBe(robotsTxt());
		expect(readFileSync(join(out(), "sitemap.xml"), "utf8")).toBe(
			sitemapXml(PAGES),
		);
		// With the Malay pages (as here), the page at / and its script replace Vite's index.html,
		// and no rule sends / elsewhere first (#109).
		expect(readFileSync(join(out(), "index.html"), "utf8")).toBe(
			homePage(TEMPLATE),
		);
		expect(readFileSync(join(out(), "home.js"), "utf8")).toBe(homeScript());
		expect(readFileSync(join(out(), "_redirects"), "utf8")).toBe(
			"# A comment\n\n",
		);
	});

	it("fails the build when _redirects sends / elsewhere outside the English-only block, as the page at / would never show", async () => {
		writeFileSync(sources.redirects, `/ /about 302\n${REDIRECTS}`);
		await expect(write(built, PAGES, out())).rejects.toThrow(
			"seo-shells: _redirects sends / elsewhere, so the page at / would never show",
		);
		expect(written()).toEqual([]);
		// Any status, a 200 rewrite included, and the `/*` splat hide the page at / too.
		for (const rule of [
			"/ /about 200",
			"/ /about 301",
			"/ /about",
			"/* /about 302",
			"/* /index.html 200",
		]) {
			writeFileSync(sources.redirects, `${rule}\n${REDIRECTS}`);
			await expect(write(built, PAGES, out()), rule).rejects.toThrow(
				"seo-shells: _redirects sends / elsewhere, so the page at / would never show",
			);
		}
		// The positive control: the same rule inside the English-only block, which a build with the
		// Malay pages (as here) leaves out, so the page at / is written.
		writeFileSync(sources.redirects, REDIRECTS);
		await write(built, PAGES, out());
		expect(existsSync(join(out(), "index.html"))).toBe(true);
	});

	it("fails the build on a page id that can't name a card file, before writing any (SEC6-4)", async () => {
		const salary = byId("salary");
		for (const id of ["default", "Salary", "../x", "a/b", "a.b", "a b", ""])
			await expect(
				writeCards(out(), [{ ...salary, id }]),
				JSON.stringify(id),
			).rejects.toThrow(`a page id can't name a card: ${id}`);
		expect(existsSync(join(out(), "og"))).toBe(false);
		// Every id in the registry is one.
		expect((await writeCards(out(), PAGES)).map(([page]) => page.id)).toEqual(
			PAGES.map((p) => p.id),
		);
	});

	it("fails the build rather than write nothing, or pages with no 404 page", async () => {
		await expect(write({}, PAGES, out())).rejects.toThrow(/index.html/);
		await expect(write(built, PAGES)).rejects.toThrow(/output folder/);
		await expect(
			write(
				built,
				PAGES.filter((p) => p.id !== "not-found"),
				out(),
			),
		).rejects.toThrow(/not-found/);
	});

	it("fails the build before Vite writes anything when a route has no entry", async () => {
		writeFileSync(sources.routeTree, routeTree("/", ...PATHS, "/help"));
		expect(() => (seoShells(sources).generateBundle as () => void)()).toThrow(
			"seo-shells: the route /help has no registry entry, so a visit to it is a 404",
		);
		await expect(write(built, PAGES, out())).rejects.toThrow(
			"seo-shells: the route /help has no registry entry, so a visit to it is a 404",
		);
		expect(existsSync(join(out(), "salary.html"))).toBe(false);
	});

	it("fails the build before any page is written when the sitemap can't be (QA-2)", async () => {
		const pages = PAGES.map((p) =>
			p.id === "salary" ? { ...p, dateModified: "2026-02-30" } : p,
		);
		expect(() =>
			(seoShells(sources, pages).generateBundle as () => void)(),
		).toThrow(/not a real day/);
		await expect(write(built, pages, out())).rejects.toThrow(/not a real day/);
		// No page, card, icon or manifest (QA7-3).
		expect(written()).toEqual([]);
		for (const file of ["salary.html", "favicon.svg", "manifest.webmanifest"])
			expect(existsSync(join(out(), file)), file).toBe(false);
	});

	it("fails the build before anything is written when public/ holds a file it generates (#34)", async () => {
		expect(ICON_FILES).toHaveLength(7);
		for (const file of ICON_FILES) {
			writeFileSync(join(sources.publicDir, file), "from public/");
			// Vite has copied public/ into the output folder by the time the plugin runs.
			writeFileSync(join(out(), file), "from public/");
			const error = `seo-shells: public/ holds ${file}, which the build generates from the mark (icons.ts); remove it from public/`;
			expect(() =>
				(seoShells(sources).generateBundle as (o: object) => void)({
					dir: out(),
				}),
			).toThrow(error);
			await expect(write(built, PAGES, out())).rejects.toThrow(error);
			// Nothing else written: no page, card or other icon, and the copy is untouched.
			expect(written(), file).toEqual([file]);
			expect(readFileSync(join(out(), file), "utf8")).toBe("from public/");
			rmSync(join(sources.publicDir, file));
			rmSync(join(out(), file));
		}
		// Each clash is named.
		for (const file of ["favicon.ico", "icon-192.png"])
			writeFileSync(join(sources.publicDir, file), "");
		await expect(write(built, PAGES, out())).rejects.toThrow(
			"seo-shells: public/ holds favicon.ico, icon-192.png,",
		);
	});

	it("builds again into an output folder it isn't emptying, replacing its own icons (QA7-1)", async () => {
		await write(built, PAGES, out());
		const first = Object.fromEntries(
			ICON_FILES.map((file) => [file, readFileSync(join(out(), file))]),
		);
		// Vite writes index.html again on every build, and copies public/ again.
		writeFileSync(join(out(), "index.html"), TEMPLATE);
		writeFileSync(join(out(), "_redirects"), REDIRECTS);
		await write(built, PAGES, out());
		for (const file of ICON_FILES)
			expect(readFileSync(join(out(), file)).equals(first[file]), file).toBe(
				true,
			);
	});

	it("fails the build when the route tree or _redirects is missing", async () => {
		rmSync(sources.redirects);
		await expect(write(built, PAGES, out())).rejects.toThrow(/_redirects/);
		writeFileSync(sources.redirects, REDIRECTS);
		rmSync(sources.routeTree);
		await expect(write(built, PAGES, out())).rejects.toThrow(/routeTree/);
	});

	describe("the Malay launch switch (#108)", () => {
		const MALAY_REDIRECTS = `${REDIRECTS}${MALAY_BLOCK.start}\n/ms /ms/salary 302\n/ms/ /ms/salary 302\n${MALAY_BLOCK.end}\n`;
		const HEADERS = `/*\n  X-Frame-Options: DENY\n${MALAY_BLOCK.start}\n# The Malay pages.\n/ms/*\n  Cache-Control: no-cache\n${MALAY_BLOCK.end}\n/salary\n  Cache-Control: no-cache\n`;
		const MALAY_PATHS = PATHS.map((p) => `/ms${p}`);
		/** What Vite has copied from public/ by the time the plugin runs: the host files as written. */
		const copyHostFiles = () => {
			writeFileSync(join(out(), "_redirects"), MALAY_REDIRECTS);
			writeFileSync(join(out(), "_headers"), HEADERS);
		};
		beforeEach(() => {
			writeFileSync(sources.redirects, MALAY_REDIRECTS);
			copyHostFiles();
		});

		// It renders a card for every page in both languages: past the default 5 s on a loaded
		// machine, so it has longer.
		it("on: writes each Malay shell to ms/<slug>.html in ms-MY, ms/404.html, their cards and sitemap lines, and drops only the English-only rules from the host files", async () => {
			writeFileSync(
				sources.routeTree,
				routeTree("/", ...PATHS, "/ms", "/ms/", ...MALAY_PATHS),
			);
			const pages = builtPages(true);
			await write(built, pages, out());
			for (const slug of [
				"salary",
				"commitments",
				"epf",
				"socso",
				"eis",
				"pcb",
				"reliefs",
				"ccris",
				"interest",
				"savings-and-investments",
				"check-a-firm",
				"about",
				"map",
			]) {
				const html = readFileSync(join(out(), "ms", `${slug}.html`), "utf8");
				expect(html, slug).toContain('<html lang="ms-MY">');
				expect(html, slug).toContain(
					`<link rel="canonical" href="${ORIGIN}/ms/${slug}" />`,
				);
				expect(html, slug).toMatch(
					new RegExp(`og/ms-${slug}\\.[0-9a-f]{8}\\.png`),
				);
				expect(
					readFileSync(join(out(), `${slug}.html`), "utf8"),
					slug,
				).toContain('<html lang="en-MY">');
			}
			const notFound = readFileSync(join(out(), "ms", "404.html"), "utf8");
			expect(notFound).toContain('<html lang="ms-MY">');
			expect(notFound).toContain('content="noindex"');
			const sitemap = readFileSync(join(out(), "sitemap.xml"), "utf8");
			for (const path of [...LISTED, ...LISTED.map((p) => `/ms${p}`)])
				expect(sitemap, path).toContain(`<loc>${ORIGIN}${path}</loc>`);
			expect(readFileSync(join(out(), "_redirects"), "utf8")).toBe(
				`# A comment\n\n${MALAY_BLOCK.start}\n/ms /ms/salary 302\n/ms/ /ms/salary 302\n${MALAY_BLOCK.end}\n`,
			);
			expect(readFileSync(join(out(), "_headers"), "utf8")).toBe(HEADERS);
			expect(existsSync(join(out(), "index.html"))).toBe(true);
			expect(existsSync(join(out(), "home.js"))).toBe(true);
			// Every shell, English and Malay, is `shell` given every page the build writes, so each
			// head has its pair's language links (CR113-2). The cards are drawn the same again.
			const cards = mkdtempSync(join(tmpdir(), "seo-shells-cards-"));
			try {
				const images = await writeCards(cards, pages);
				expect(images.map(([page]) => page)).toEqual(pages);
				for (const [page, image] of images)
					expect(readFileSync(join(out(), page.file), "utf8"), page.file).toBe(
						shell(TEMPLATE, page, image, pages),
					);
			} finally {
				rmSync(cards, { recursive: true, force: true });
			}
		}, 10_000);

		it("off: writes no Malay shell, card or sitemap line, and drops the Malay rules from the copied host files", async () => {
			const off = { ...sources, malay: false };
			const plugin = seoShells(off, builtPages(false));
			await (plugin.generateBundle as Hook)({ dir: out() }, built);
			await (plugin.writeBundle as Hook)({ dir: out() }, built);
			expect(existsSync(join(out(), "ms"))).toBe(false);
			expect(
				readdirSync(join(out(), "og")).filter((f) => f.startsWith("ms-")),
			).toEqual([]);
			expect(readFileSync(join(out(), "sitemap.xml"), "utf8")).not.toContain(
				"/ms",
			);
			expect(readFileSync(join(out(), "_redirects"), "utf8")).toBe(REDIRECTS);
			expect(readFileSync(join(out(), "_headers"), "utf8")).toBe(
				"/*\n  X-Frame-Options: DENY\n/salary\n  Cache-Control: no-cache\n",
			);
			expect(readFileSync(join(out(), "salary.html"), "utf8")).toContain(
				'<html lang="en-MY">',
			);
			// No page at /: _redirects sends it to /salary (#109).
			expect(existsSync(join(out(), "index.html"))).toBe(false);
			expect(existsSync(join(out(), "home.js"))).toBe(false);
		});

		it("off: fails the build if its output has anything Malay by another route, such as a rule outside the block", async () => {
			// A /ms rule left outside the markers, as a hand edit might: the strip keeps it.
			writeFileSync(
				join(out(), "_headers"),
				`${HEADERS}/ms/about\n  Cache-Control: no-cache\n`,
			);
			const plugin = seoShells({ ...sources, malay: false }, builtPages(false));
			await (plugin.generateBundle as Hook)({ dir: out() }, built);
			await expect(
				(plugin.writeBundle as Hook)({ dir: out() }, built),
			).rejects.toThrow(
				"the Malay pages are switched off, but the build has a rule for /ms in _headers",
			);
		});

		it("off: fails the build if the registry or the routes still have Malay pages", async () => {
			const off = { ...sources, malay: false };
			expect(() =>
				(seoShells(off, builtPages(true)).generateBundle as () => void)(),
			).toThrow("the Malay pages are switched off, but the registry has them");
			// A route tree that kept the ms/ folder: its routes have no entry.
			writeFileSync(
				sources.routeTree,
				routeTree("/", ...PATHS, "/ms", "/ms/", ...MALAY_PATHS),
			);
			expect(() =>
				(seoShells(off, builtPages(false)).generateBundle as () => void)(),
			).toThrow("the route /ms/salary has no registry entry");
		});

		it("off: fails the build if nothing answers /: no page there, so _redirects must send it on", () => {
			const off = { ...sources, malay: false };
			writeFileSync(
				sources.redirects,
				MALAY_REDIRECTS.replace("/ /salary 302\n", ""),
			);
			expect(() =>
				(seoShells(off, builtPages(false)).generateBundle as () => void)(),
			).toThrow("the route / has no registry entry");
			// The positive control: with the rule, it passes.
			writeFileSync(sources.redirects, MALAY_REDIRECTS);
			expect(() =>
				(seoShells(off, builtPages(false)).generateBundle as () => void)(),
			).not.toThrow();
		});

		it("checkNoMalay names each way Malay could reach a build that's switched off", () => {
			const write = (file: string, text = "") => {
				mkdirSync(join(out(), file, ".."), { recursive: true });
				writeFileSync(join(out(), file), text);
			};
			write("sitemap.xml", `<loc>${ORIGIN}/salary</loc>`);
			write("_redirects", REDIRECTS);
			// An off build removes Vite's index.html.
			rmSync(join(out(), "index.html"));
			write("_headers", "/*\n  X-Frame-Options: DENY\n# no /ms rules here\n");
			// The positive control: a clean output passes.
			expect(() => checkNoMalay(out())).not.toThrow();
			const leaks: Array<[string, () => void, () => void]> = [
				[
					"the ms/ folder",
					() => write("ms/salary.html"),
					() => rmSync(join(out(), "ms"), { recursive: true }),
				],
				[
					"og/ms-salary.abcd1234.png",
					() => write("og/ms-salary.abcd1234.png"),
					() => rmSync(join(out(), "og"), { recursive: true }),
				],
				[
					"a sitemap line under /ms",
					() => write("sitemap.xml", `<loc>${ORIGIN}/ms/salary</loc>`),
					() => write("sitemap.xml", ""),
				],
				[
					"a Malay link in llms.txt",
					() => write("llms.txt", `- \`${ORIGIN}/go/ms/salary#…\`: in Malay.`),
					() => write("llms.txt", `- \`${ORIGIN}/go/salary#…\`: Salary.`),
				],
				[
					"a rule for /ms in _redirects",
					() => write("_redirects", "/ms /ms/salary 302\n"),
					() => write("_redirects", REDIRECTS),
				],
				[
					"a rule for /ms in _headers",
					() => write("_headers", "/ms/*\n  Cache-Control: no-cache\n"),
					() => write("_headers", ""),
				],
				// The page at / and its script, which can send a person to /ms/salary (#109).
				[
					"a page at / (index.html)",
					() => write("index.html", homePage(TEMPLATE)),
					() => rmSync(join(out(), "index.html")),
				],
				[
					"a page at / (home.js)",
					() => write("home.js", homeScript()),
					() => rmSync(join(out(), "home.js")),
				],
				// Under another name: a top-level page or script that reads the saved language or
				// names the Malay Salary page (SEC109-3).
				[
					"a page at / (start.js)",
					() => write("start.js", `localStorage.getItem("${LANGUAGE_KEY}")`),
					() => rmSync(join(out(), "start.js")),
				],
				// A top-level page or script that names the Malay pages, named as such (SEC113-1):
				// an English shell's head with their language links or locale, or a link under /ms.
				[
					"the Malay pages named in welcome.html",
					() => write("welcome.html", '<a href="/ms/salary">BM</a>'),
					() => rmSync(join(out(), "welcome.html")),
				],
				[
					"the Malay pages named in epf.html",
					() =>
						write(
							"epf.html",
							`<head>\n    <link rel="alternate" hreflang="ms-MY" href="${ORIGIN}/ms/epf" />\n</head>`,
						),
					() => write("epf.html", "<head></head>"),
				],
				[
					"the Malay pages named in epf.html",
					() =>
						write(
							"epf.html",
							'<link rel="alternate" hreflang="en-MY" href="/epf" />',
						),
					() => write("epf.html", "<head></head>"),
				],
				[
					"the Malay pages named in salary.html",
					() =>
						write(
							"salary.html",
							'<meta property="og:locale:alternate" content="ms_MY" />',
						),
					() => write("salary.html", "<head></head>"),
				],
				[
					"the Malay pages named in about.html",
					() =>
						write(
							"about.html",
							`<script type="application/ld+json">{"url":"${ORIGIN}/ms/about"}</script>`,
						),
					() => write("about.html", "<head></head>"),
				],
				[
					"the Malay pages named in chunk.js",
					() => write("chunk.js", 'location.assign("/ms/epf")'),
					() => rmSync(join(out(), "chunk.js")),
				],
				// The switch's code, hidden or not: its key, and its twin address (CR109-1).
				[
					"the language switch (assets/index-abc.js)",
					() =>
						write(
							"assets/index-abc.js",
							`localStorage.setItem("${LANGUAGE_KEY}","ms")`,
						),
					() => write("assets/index-abc.js", "console.log(1)"),
				],
				[
					"the language switch (assets/salary-abc.js)",
					() =>
						write("assets/salary-abc.js", `e.replace(${MALAY_PREFIX},\`\`)`),
					() => write("assets/salary-abc.js", "console.log(1)"),
				],
			];
			for (const [name, leak, undo] of leaks) {
				leak();
				expect(() => checkNoMalay(out()), name).toThrow(
					`the Malay pages are switched off, but the build has ${name}`,
				);
				undo();
				expect(() => checkNoMalay(out()), name).not.toThrow();
			}
			expect(HOST_FILES).toEqual(["_redirects", "_headers"]);
		});
	});
});

describe("the launch switch (launch-switch.ts, #108)", () => {
	const root = (path: string) =>
		readFileSync(join(import.meta.dirname, "..", path), "utf8");

	it("is on since launch (#114), so every production build has the Malay pages", () => {
		expect(MALAY_LAUNCHED).toBe(true);
		expect(buildHasMalay({})).toBe(true);
		expect(buildHasMalay({ MALAY_PAGES: "" })).toBe(true);
	});

	it("before launch, left a production build without the Malay pages unless MALAY_PAGES=on", () => {
		expect(buildHasMalay({}, false)).toBe(false);
		expect(buildHasMalay({ MALAY_PAGES: "" }, false)).toBe(false);
		expect(buildHasMalay({ MALAY_PAGES: "on" }, false)).toBe(true);
	});

	// The host files as each build ships them, read as Cloudflare reads them: the first rule that
	// matches wins. The served suite runs the build with the Malay pages, so production's / is
	// checked here (CR109-4).
	it("a build without the Malay pages answers / with a 302 to /salary that nothing keeps; one with them has no rule for /", () => {
		const shipped = (malay: boolean) =>
			hostRedirects(root("public/_redirects"), malay)
				.split("\n")
				.map((line) => line.trim().split(/\s+/))
				.filter(([source]) => source && !source.startsWith("#"));
		const first = shipped(false).find(
			([source]) => source === "/" || source === "/*",
		);
		expect(first).toEqual(["/", "/salary", "302"]);
		expect(rootRules(hostRedirects(root("public/_redirects"), true))).toEqual(
			[],
		);
		// Never kept, so / can become a page with no stale redirect left in caches.
		expect(withoutMalayRules(root("public/_headers"))).toMatch(
			/^\/\n {2}Cache-Control: no-cache$/m,
		);
	});

	it("is on for a build with MALAY_PAGES=on, and for every build once launched", () => {
		expect(buildHasMalay({ MALAY_PAGES: "on" })).toBe(true);
		expect(buildHasMalay({}, true)).toBe(true);
		expect(buildHasMalay({ MALAY_PAGES: "on" }, true)).toBe(true);
	});

	it("throws on any other MALAY_PAGES, rather than guess", () => {
		for (const value of ["off", "ON", "On", "1", "true", "yes", " on", "on "])
			expect(() => buildHasMalay({ MALAY_PAGES: value }), value).toThrow(
				`MALAY_PAGES is "${value}"`,
			);
	});

	it("leaves the ms/ route folder out of a build that's off, and the showcase out of every build", () => {
		const ignored = (malay: boolean, name: string) =>
			new RegExp(ignoredRouteFolders(malay)).test(name);
		expect(ignored(false, "ms")).toBe(true);
		expect(ignored(true, "ms")).toBe(false);
		for (const malay of [true, false]) {
			expect(ignored(malay, "showcase")).toBe(true);
			// Only those folders: not a page's own file, nor a name that starts the same.
			for (const name of [
				"salary.tsx",
				"ms.tsx",
				"msx",
				"mss",
				"xms",
				"showcases",
				"__root.tsx",
			])
				expect(ignored(malay, name), `${malay} ${name}`).toBe(false);
		}
	});

	it("drops exactly the Malay block from a host file, markers included", () => {
		const text = `a\n${MALAY_BLOCK.start}\n/ms /ms/salary 302\n${MALAY_BLOCK.end}\nb\n`;
		expect(withoutMalayRules(text)).toBe("a\nb\n");
		// Indented markers count, as a hand edit might leave them.
		expect(
			withoutMalayRules(
				`a\n  ${MALAY_BLOCK.start}\nx\n${MALAY_BLOCK.end}  \nb`,
			),
		).toBe("a\nb");
	});

	it("throws on a host file without exactly one Malay block in order", () => {
		const { start, end } = MALAY_BLOCK;
		for (const text of [
			"a\nb\n",
			`${start}\nx\n`,
			`x\n${end}\n`,
			`${end}\nx\n${start}\n`,
			`${start}\n${end}\n${start}\n${end}\n`,
			`${start}\n${start}\n${end}\n`,
		])
			expect(() => withoutMalayRules(text), text).toThrow(
				`expected one block, "${start}" then "${end}"`,
			);
	});

	it("finds the Malay rules in the real host files, and nothing Malay outside them", () => {
		for (const file of HOST_FILES) {
			const text = root(`public/${file}`);
			expect(hasMalayRule(text), file).toBe(true);
			const without = withoutMalayRules(text);
			expect(hasMalayRule(without), file).toBe(false);
			// Every other line is kept, in order.
			const kept = text.split("\n");
			const start = kept.findIndex((l) => l.trim() === MALAY_BLOCK.start);
			const end = kept.findIndex((l) => l.trim() === MALAY_BLOCK.end);
			expect(without.split("\n"), file).toEqual([
				...kept.slice(0, start),
				...kept.slice(end + 1),
			]);
		}
		// The rules the ticket asks for: /ms and /ms/ to /ms/salary, one /ms/* headers rule.
		// The prefilled links' /go/ rules too (#186): the Malay pair inside the Malay block.
		expect(redirectSources(root("public/_redirects"))).toEqual([
			"/go/salary",
			"/go/map",
			"/go/commitments",
			"/go/what-you-own",
			"/",
			"/ms",
			"/ms/",
			"/go/ms/salary",
			"/go/ms/map",
			"/go/ms/commitments",
			"/go/ms/what-you-own",
		]);
		expect(root("public/_redirects")).toMatch(/^\/ms \/ms\/salary 302$/m);
		expect(root("public/_redirects")).toMatch(/^\/ms\/ \/ms\/salary 302$/m);
		expect(root("public/_headers").match(/^\/ms\S*$/gm)).toEqual(["/ms/*"]);
	});

	it("reads a rule for /ms as source or destination, and not a comment or a longer name", () => {
		for (const line of [
			"/ms /ms/salary 302",
			"/ms/ /x",
			"/ms/*",
			"/old /ms/salary",
			"  /ms",
			// Every shape a rule can take (#108 QC: CR108-2, SEC108-1): a splat with no slash, an
			// absolute destination, a query, a placeholder, and a header value naming /ms.
			"/ms*",
			"/ms* /x 302",
			"/old https://petawang.my/ms/salary 301",
			"/x https://example.com/ms 301",
			"/old /ms?x 302",
			"/ms:lang /x 302",
			"  Link: </ms/salary>; rel=preload",
			"  Content-Location: /ms/salary",
			"/MS/* /x",
		])
			expect(hasMalayRule(line), line).toBe(true);
		for (const line of [
			"# /ms /ms/salary",
			"/msx /y",
			"/x /msx",
			"/ms-old /x",
			"/x /ms-old",
			"/salary",
			"/x/ms /y",
			"/x https://ms.example.com/salary 301",
			"  # /ms/*",
			"# Link: </ms/salary>",
		])
			expect(hasMalayRule(line), line).toBe(false);
	});

	it("lists every Malay address in the sitemap only when on", () => {
		const on = sitemapXml(builtPages(true));
		const off = sitemapXml(builtPages(false));
		for (const path of LISTED) {
			expect(on).toContain(`<loc>${ORIGIN}/ms${path}</loc>`);
			expect(off).toContain(`<loc>${ORIGIN}${path}</loc>`);
		}
		expect(off).not.toContain("/ms");
		expect(off).toBe(sitemapXml(PAGES));
	});
});

describe("the development server's page (devPage)", () => {
	it("is in ms-MY under /ms and en-MY elsewhere, with the site's name as its title", () => {
		for (const url of ["/ms", "/ms/", "/ms/salary", "/ms/nope", "/ms?x=1"]) {
			const html = devPage(TEMPLATE, url);
			expect(html, url).toContain('<html lang="ms-MY">');
			expect(count(html, /<title>Petawang<\/title>/), url).toBe(1);
		}
		for (const url of [
			"/",
			"/salary",
			"/msx",
			"/Ms/salary",
			"/xx/salary",
			"/about",
		]) {
			const html = devPage(TEMPLATE, url);
			expect(html, url).toContain('<html lang="en-MY">');
			expect(count(html, /<title>Petawang<\/title>/), url).toBe(1);
		}
	});
});

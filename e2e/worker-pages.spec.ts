// The pages as the Cloudflare Worker serves them (#18, ADR-0006), through `wrangler dev`: each
// address's page, status and head tags with no JavaScript run, the redirects, /go/ links, the Malay
// addresses, and the first page a browser lands on. The files are in worker.spec.ts.

import { homeScript } from "../seo-shells";
import { escapeRegExp } from "../src/escape-reg-exp";
import { ORIGIN, PAGES, type PageEntry, publisherNode } from "../src/seo/pages";
import { BUILT, EXPECTED, notFound, squash } from "./built";
import { expect, test } from "./fixtures";
import { salaryLabels, siteWords } from "./words";
import { navigate, security, serveWorker } from "./worker";

// Clear of E2E_PORT, worker.spec.ts (+100), projection-chart.spec.ts (+200) and site-nav.spec.ts (+300).
const { base, get } = serveWorker(Number(process.env.E2E_PORT ?? 4173) + 400);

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
	expect(one(/<link rel="canonical" href="([^"]*)"/)).toBe(`${ORIGIN}/salary`);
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
		expect(one(/<link rel="canonical" href="([^"]*)"/)).toBe(`${ORIGIN}/${id}`);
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
			ld["@graph"].filter((n: { "@type": string }) => n["@type"] === "Article"),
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

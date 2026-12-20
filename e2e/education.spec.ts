// The education pages in a real browser, under the enforced policy (#38): each loads with no CSP
// violation and nothing sent off the machine, the year switch shows that year's table, and the
// link to /salary and the footer's links navigate in the app, the tab's title following.

import {
	guideHeadline,
	headline,
	malayTwins,
	PAGES,
	type PageEntry,
	type SchemeId,
} from "../src/seo/pages";
import { expect, test } from "./fixtures";
import { forbidOffsite, pick } from "./page";

const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;

for (const id of ["epf", "socso", "eis", "pcb"])
	test(`/${id} loads under the policy, and its link goes to the Salary screen with its title`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const res = await page.goto(`/${id}`);
		expect(res?.status()).toBe(200);
		await expect(page).toHaveTitle(entry(id).title);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			headline(id as SchemeId),
		);
		// Marks this document: an in-app navigation keeps it.
		await page.evaluate(() => {
			(window as unknown as { stayed: boolean }).stayed = true;
		});
		await page
			.getByRole("link", { name: "See what it takes from a salary" })
			.click();
		await expect(page).toHaveURL(/\/salary$/);
		await expect(
			page.getByRole("textbox", { name: "Monthly salary" }),
		).toBeVisible();
		await expect(page).toHaveTitle(entry("salary").title);
		expect(
			await page.evaluate(
				() => (window as unknown as { stayed?: boolean }).stayed,
			),
		).toBe(true);
		expect(offsite).toEqual([]);
	});

// The PCB page's Budget 2027 note ends with one link, to the article in the page's language
// (#162, #169). It navigates in the app. Salary, EPF, SOCSO, EIS and Your map link to no article
// from their own content.
for (const [path, label, to, h1] of [
	[
		"/pcb",
		"What Budget 2027 changes",
		"/articles/belanjawan-2027",
		"What Budget 2027 means for your Petawang numbers",
	],
	[
		"/ms/pcb",
		"Apa yang berubah dalam Belanjawan 2027",
		"/ms/articles/belanjawan-2027",
		"Belanjawan 2027: Apa yang berubah dalam kiraan gaji anda",
	],
] as const)
	test(`${path}: the Budget 2027 note ends with its link to the article`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		await page.goto(path);
		const note = page
			.locator("div", { has: page.getByText(/not yet law|belum menjadi/) })
			.filter({ has: page.getByRole("link") })
			.last();
		await expect(note.getByRole("link")).toHaveCount(1);
		const link = note.getByRole("link", { name: label, exact: true });
		await expect(link).toHaveAttribute("href", to);
		await page.evaluate(() => {
			(window as unknown as { stayed: boolean }).stayed = true;
		});
		await link.click();
		await expect(page).toHaveURL(new RegExp(`${to}$`));
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
		expect(
			await page.evaluate(
				() => (window as unknown as { stayed?: boolean }).stayed,
			),
		).toBe(true);
		expect(offsite).toEqual([]);
	});

test("Salary, EPF, SOCSO, EIS and Your map link to no article (#162)", async ({
	page,
}) => {
	for (const path of ["salary", "epf", "socso", "eis", "map"].flatMap((id) => [
		`/${id}`,
		`/ms/${id}`,
	])) {
		await page.goto(path);
		await page.getByRole("heading", { level: 1 }).waitFor();
		await expect(page.locator("main"), path).toHaveCount(1);
		await expect(page.locator('main a[href*="/articles"]'), path).toHaveCount(
			0,
		);
	}
});

test("from the Salary screen's footer to each page and back, the title follows", async ({
	page,
}) => {
	await page.goto("/salary");
	const footer = page.getByRole("navigation", { name: "Guides" });
	for (const [id, name] of [
		["epf", "EPF"],
		["socso", "SOCSO"],
		["eis", "EIS"],
		["pcb", "PCB"],
		// How tax relief works (#334), last on the Deductions line, by its subject.
		["reliefs", "tax relief"],
		// The Loans and credit guides (#224, #225), on the same line's second group.
		["ccris", "What is CCRIS?"],
		["interest", "How loan interest works"],
		// The Savings and investments guide (#308), on its own line.
		["savings-and-investments", "Kinds of savings and investments"],
		// How to check a firm or scheme (#321), after it.
		["check-a-firm", "How to check a firm or scheme"],
	]) {
		await footer.getByRole("link", { name, exact: true }).click();
		await expect(page).toHaveURL(new RegExp(`/${id}$`));
		await expect(page).toHaveTitle(entry(id).title);
		await expect(
			footer.getByRole("link", { name, exact: true }),
		).toHaveAttribute("aria-current", "page");
		// The head is the first page's shell: the client sets the title and nothing else.
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			"href",
			/\/salary$/,
		);
	}
	await page.goBack();
	await expect(page).toHaveTitle(entry("savings-and-investments").title);
});

test("the year switch shows that year's SOCSO table, and only offered years", async ({
	page,
}) => {
	await page.goto("/socso");
	const radios = page.getByRole("radiogroup", { name: "Financial year" });
	await expect(radios.getByRole("radio")).toHaveCount(2);
	const lastRow = page.locator("table tbody tr").last();
	await expect(lastRow).toContainText("74.40");
	await pick(page, "2025", "radio");
	await expect(lastRow).toContainText("29.75");
	await expect(page.locator("table")).not.toContainText("LINDUNG");
});

test("after an in-app navigation, focus is on the new page's h1, and never on the first load (#44)", async ({
	page,
}) => {
	// Every element that takes focus, in order, from before the app loads: no wrong step between
	// the link and the heading can pass (qc-checklist, router state checked at every step).
	await page.addInitScript(() => {
		const log: string[] = [];
		(window as unknown as { focusLog: string[] }).focusLog = log;
		document.addEventListener(
			"focusin",
			(e) => {
				const el = e.target as HTMLElement;
				log.push(`${el.tagName.toLowerCase()} ${el.textContent?.trim()}`);
			},
			true,
		);
	});
	/** The focus moves since the last `clear`. Read without clearing, so a poll can retry. */
	const moves = () =>
		page.evaluate(() =>
			(window as unknown as { focusLog: string[] }).focusLog.slice(),
		);
	const clear = () =>
		page.evaluate(() => {
			(window as unknown as { focusLog: string[] }).focusLog.length = 0;
		});
	/** Waits until the focus moves since the last check are exactly these, then starts afresh. */
	const expectMoves = async (expected: unknown[]) => {
		await expect.poll(moves).toEqual(expected);
		await clear();
	};
	const h1Outline = () =>
		page.evaluate(
			() =>
				getComputedStyle(document.querySelector("h1") as HTMLElement)
					.outlineStyle,
		);
	const footer = page.getByRole("navigation", { name: "Guides" });
	const footerLink = (name: string) =>
		footer.getByRole("link", { name, exact: true });

	await page.goto("/salary");
	await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
	expect(await moves()).toEqual([]);
	expect(
		await page.evaluate(() => document.activeElement === document.body),
	).toBe(true);

	// By keyboard, as a screen reader user would follow it: Enter on a footer link.
	await footerLink("EPF").focus();
	await page.keyboard.press("Enter");
	await expect(page).toHaveTitle(entry("epf").title);
	await expectMoves(["a EPF", `h1 ${headline("epf")}`]);
	expect(await h1Outline()).toBe("none");

	// Tab goes on from the top of the new page, not from the footer.
	await page.keyboard.press("Tab");
	expect(
		await page.evaluate(() => {
			const active = document.activeElement as Node;
			const after =
				(document.querySelector("h1") as Node).compareDocumentPosition(active) &
				Node.DOCUMENT_POSITION_FOLLOWING;
			return after !== 0 && !document.querySelector("footer")?.contains(active);
		}),
	).toBe(true);
	await clear();

	// A link to the page already shown moves nothing.
	await footerLink("EPF").focus();
	await page.keyboard.press("Enter");
	await page.waitForTimeout(300);
	expect(await moves()).toEqual(["a EPF"]);
	await clear();

	// Away from the bottom of the page and Back: focus on the h1, and the page where it was left,
	// not scrolled up to the heading.
	await footerLink("SOCSO").scrollIntoViewIfNeeded();
	const left = await page.evaluate(() => window.scrollY);
	expect(left).toBeGreaterThan(0);
	await page
		.locator("footer")
		.getByRole("link", { name: "About Petawang" })
		.click();
	await expect(page).toHaveURL(/\/about$/);
	await expectMoves([
		expect.stringMatching(/^a About Petawang/),
		expect.stringMatching(/^h1 /),
	]);
	await page.goBack();
	await expect(page).toHaveURL(/\/epf$/);
	await expectMoves([`h1 ${headline("epf")}`]);
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(left);

	await page
		.getByRole("link", { name: "See what it takes from a salary" })
		.click();
	await expect(page).toHaveURL(/\/salary$/);
	await expectMoves([
		"a See what it takes from a salary",
		"h1 Salary breakdown",
	]);
});

// What is CCRIS? (#224), the Guides' first Loans and credit page: it loads under the policy with
// nothing sent off the machine, its shell names its Malay twin, its sources open BNM's pages in a
// new tab in the page's language, and its one link into the app goes to Commitments.
for (const [path, lang, toCommitments, commitmentsH1] of [
	[
		"/ccris",
		"en",
		"See which of your loans are the kind that show in CCRIS",
		"Your commitments",
	],
	[
		"/ms/ccris",
		"ms",
		"Lihat pinjaman anda yang jenisnya tersenarai dalam CCRIS",
		"Komitmen anda",
	],
] as const)
	test(`${path} loads under the policy, links BNM's pages in a new tab, and goes to Commitments in the app`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const res = await page.goto(path);
		expect(res?.status()).toBe(200);
		const own =
			lang === "en"
				? entry("ccris")
				: (malayTwins().find((p) => p.id === "ms-ccris") as PageEntry);
		await expect(page).toHaveTitle(own.title);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			guideHeadline("ccris", lang),
		);
		// The shell's hreflang pair, as every page with a twin has (#113).
		for (const [hreflang, href] of [
			["en-MY", "/ccris"],
			["ms-MY", "/ms/ccris"],
		])
			await expect(
				page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`),
			).toHaveAttribute("href", new RegExp(`${href}$`));
		// Three sources, each BNM's page in the page's language, in a new tab; none is fetched.
		const sources = page
			.getByRole("region", { name: lang === "en" ? "Sources" : "Sumber" })
			.getByRole("link");
		await expect(sources).toHaveCount(3);
		for (const link of await sources.all()) {
			await expect(link).toHaveAttribute("target", "_blank");
			await expect(link).toHaveAttribute(
				"href",
				lang === "en"
					? /^https:\/\/www\.bnm\.gov\.my\/(?!bm\/)/
					: /^https:\/\/www\.bnm\.gov\.my\/bm\//,
			);
		}
		// Nothing to fill in, upload or paste.
		await expect(
			page.locator("main").locator("input, textarea, select"),
		).toHaveCount(0);
		await page.evaluate(() => {
			(window as unknown as { stayed: boolean }).stayed = true;
		});
		await page.getByRole("link", { name: toCommitments }).click();
		await expect(page).toHaveURL(
			new RegExp(`${lang === "en" ? "" : "/ms"}/commitments$`),
		);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			commitmentsH1,
		);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		expect(
			await page.evaluate(
				() => (window as unknown as { stayed?: boolean }).stayed,
			),
		).toBe(true);
		expect(offsite).toEqual([]);
	});

// How loan interest works (#225), the Guides' second Loans and credit page: it loads under the
// policy with nothing sent off the machine, its shell names its Malay twin, its worked example is
// the form's (RM 720.24, about 5.57%), its sources open BNM's documents in a new tab, and its one
// link into the app goes to Commitments.
for (const [path, lang, toCommitments, commitmentsH1, example] of [
	[
		"/interest",
		"en",
		"See a flat rate as a yearly rate on the balance in Commitments",
		"Your commitments",
		"an instalment of RM 720.24. The same instalment on the balance is a yearly rate of about 5.57%.",
	],
	[
		"/ms/interest",
		"ms",
		"Lihat kadar rata sebagai kadar tahunan atas baki dalam Komitmen",
		"Komitmen anda",
		"ansuran RM 720.24. Ansuran yang sama atas baki bersamaan kadar tahunan lebih kurang 5.57%.",
	],
] as const)
	test(`${path} loads under the policy, shows the form's worked example, links BNM's documents in a new tab, and goes to Commitments`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const res = await page.goto(path);
		expect(res?.status()).toBe(200);
		const own =
			lang === "en"
				? entry("interest")
				: (malayTwins().find((p) => p.id === "ms-interest") as PageEntry);
		await expect(page).toHaveTitle(own.title);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			guideHeadline("interest", lang),
		);
		for (const [hreflang, href] of [
			["en-MY", "/interest"],
			["ms-MY", "/ms/interest"],
		])
			await expect(
				page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`),
			).toHaveAttribute("href", new RegExp(`${href}$`));
		await expect(page.locator("main")).toContainText(example);
		// Two sources, each BNM's document, in a new tab; none is fetched.
		const sources = page
			.getByRole("region", { name: lang === "en" ? "Sources" : "Sumber" })
			.getByRole("link");
		await expect(sources).toHaveCount(2);
		for (const link of await sources.all()) {
			await expect(link).toHaveAttribute("target", "_blank");
			await expect(link).toHaveAttribute(
				"href",
				/^https:\/\/www\.bnm\.gov\.my\/media\/.+\.pdf$/,
			);
		}
		await expect(sources.first()).toHaveAttribute(
			"href",
			lang === "en" ? /_en_2026\.pdf$/ : /_bm_2026\.pdf$/,
		);
		await expect(
			page.locator("main").locator("input, textarea, select"),
		).toHaveCount(0);
		await page.evaluate(() => {
			(window as unknown as { stayed: boolean }).stayed = true;
		});
		await page.getByRole("link", { name: toCommitments }).click();
		await expect(page).toHaveURL(
			new RegExp(`${lang === "en" ? "" : "/ms"}/commitments$`),
		);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			commitmentsH1,
		);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		expect(
			await page.evaluate(
				() => (window as unknown as { stayed?: boolean }).stayed,
			),
		).toBe(true);
		expect(offsite).toEqual([]);
	});

// Kinds of savings and investments (#308), the Guides' first Savings and investments page: at a
// phone's width and a laptop's, in English and Malay, it loads under the policy with nothing sent
// off the machine, its shell names its Malay twin, it has "On this page", the four access groups and
// the fourteen kinds, every source and register opens its publisher's page in a new tab, and it has nothing to
// fill in and no link into the app.
for (const [path, lang, groups] of [
	[
		"/savings-and-investments",
		"en",
		[
			"On this page",
			"Available now",
			"Set purposes or later",
			"Locked until 55 or 60",
			"Property and things",
			"Sources",
		],
	],
	[
		"/ms/savings-and-investments",
		"ms",
		[
			"Dalam halaman ini",
			"Boleh guna sekarang",
			"Untuk tujuan tertentu atau kemudian",
			"Terkunci hingga umur 55 atau 60",
			"Hartanah dan barang",
			"Sumber",
		],
	],
] as const)
	for (const width of [375, 1280])
		test(`${path} at ${width}px loads under the policy, groups the fourteen kinds, and links each source in a new tab`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			await page.setViewportSize({ width, height: 900 });
			const res = await page.goto(path);
			expect(res?.status()).toBe(200);
			const own =
				lang === "en"
					? entry("savings-and-investments")
					: (malayTwins().find(
							(p) => p.id === "ms-savings-and-investments",
						) as PageEntry);
			await expect(page).toHaveTitle(own.title);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				guideHeadline("savings-and-investments", lang),
			);
			for (const [hreflang, href] of [
				["en-MY", "/savings-and-investments"],
				["ms-MY", "/ms/savings-and-investments"],
			])
				await expect(
					page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`),
				).toHaveAttribute("href", new RegExp(`${href}$`));
			await expect(page.getByRole("heading", { level: 2 })).toHaveText([
				...groups,
			]);
			await expect(page.getByRole("heading", { level: 3 })).toHaveCount(14);
			await expect(
				page.locator("main [data-fact=emergency-cash]"),
			).toContainText("61%");
			// Every link in main opens a public body's page in a new tab (the licence's too), but
			// "On this page"'s four, which go to the access groups on this page (#308).
			await expect(page.locator("main nav a")).toHaveCount(4);
			for (const link of await page.locator("main nav a").all()) {
				await expect(link).not.toHaveAttribute("target");
				await expect(link).toHaveAttribute("href", /^#group-/);
			}
			// A check line's link to How to check a firm or scheme, and EPF's to Your EPF accounts, are
			// the page's only links on the site (#321).
			const prefix = lang === "en" ? "" : "/ms";
			await expect(page.locator('main a[href^="/"]')).toHaveCount(7);
			const onSite = await page.locator('main a[href^="/"]').all();
			expect(
				new Set(await Promise.all(onSite.map((a) => a.getAttribute("href")))),
			).toEqual(
				new Set([`${prefix}/check-a-firm`, `${prefix}/epf#your-epf-accounts`]),
			);
			for (const link of onSite) {
				// On its own line after "More on each register:" or "More on each account:", the link
				// itself a 44px target (CR321-5).
				const box = await link.boundingBox();
				expect(box?.height).toBeGreaterThanOrEqual(44);
			}
			const links = page.locator('main a:not(nav a):not([href^="/"])');
			expect(await links.count()).toBeGreaterThan(25);
			for (const link of await links.all()) {
				await expect(link).toHaveAttribute("target", "_blank");
				await expect(link).toHaveAttribute("href", /^https:\/\//);
			}
			await expect(
				page.locator("main").locator("input, textarea, select, button"),
			).toHaveCount(0);
			expect(
				await page.evaluate(() => {
					const s = document.scrollingElement as HTMLElement;
					return s.scrollWidth - s.clientWidth;
				}),
			).toBe(0);
			expect(offsite).toEqual([]);
		});

// How to check a firm or scheme (#321), the Guides' second Savings and investments page: at a
// phone's width and a laptop's, in English and Malay, it loads under the policy with nothing sent
// off the machine, its shell names its Malay twin, it has the four bodies' sections, the warning
// signs and its sources, every link in it opens a public body's page in a new tab, and it has
// nothing to fill in.
for (const [path, lang] of [
	["/check-a-firm", "en"],
	["/ms/check-a-firm", "ms"],
] as const)
	for (const width of [375, 1280])
		test(`${path} at ${width}px loads under the policy, and links each register in a new tab`, async ({
			page,
		}) => {
			const offsite = forbidOffsite(page);
			await page.setViewportSize({ width, height: 900 });
			const res = await page.goto(path);
			expect(res?.status()).toBe(200);
			const own =
				lang === "en"
					? entry("check-a-firm")
					: (malayTwins().find((p) => p.id === "ms-check-a-firm") as PageEntry);
			await expect(page).toHaveTitle(own.title);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				guideHeadline("check-a-firm", lang),
			);
			for (const [hreflang, href] of [
				["en-MY", "/check-a-firm"],
				["ms-MY", "/ms/check-a-firm"],
			])
				await expect(
					page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`),
				).toHaveAttribute("href", new RegExp(`${href}$`));
			// The SC, BNM, PIDM and PPA, the warning signs, then Sources.
			await expect(page.getByRole("heading", { level: 2 })).toHaveCount(6);
			await expect(page.getByRole("heading", { level: 3 })).toHaveCount(8);
			// The SC's TIPU lines and characteristics, and BNM's warning signs: only warning signs
			// (CR321-2).
			await expect(page.locator("main blockquote")).toHaveCount(3);
			// On the English page the SC's Malay is marked as Malay: "TIPU" in the lead-in, its four
			// lines and the checker's Malay name (CR321-4). On the Malay page, the lead-in to the
			// SC's English lines says they're in English (PM321-2).
			if (lang === "en")
				await expect(page.locator('main [lang="ms"]')).toHaveText([
					"Semak Sebelum Labur",
					"TIPU",
					"Tidak akan rugi",
					"Indah khabar dari rupa",
					"Peluang hanya sekali",
					"Untung besar",
				]);
			else
				await expect(
					page
						.locator("main blockquote")
						.nth(1)
						.locator("xpath=preceding-sibling::p[1]"),
				).toContainText("(dalam bahasa Inggeris)");
			const links = page.locator("main a");
			expect(await links.count()).toBeGreaterThan(20);
			for (const link of await links.all()) {
				await expect(link).toHaveAttribute("target", "_blank");
				await expect(link).toHaveAttribute("href", /^https:\/\//);
			}
			await expect(
				page.locator("main").locator("input, textarea, select, button"),
			).toHaveCount(0);
			expect(
				await page.evaluate(() => {
					const s = document.scrollingElement as HTMLElement;
					return s.scrollWidth - s.clientWidth;
				}),
			).toBe(0);
			expect(offsite).toEqual([]);
		});

// How tax relief works (#334), the Guides' Deductions guide after PCB: it loads under the policy
// with nothing sent off the machine, its shell names its Malay twin, its sources open LHDN's pages
// in a new tab, its worked example shows the year's figures, and its one link into the app goes to
// Tax relief.
for (const [path, lang, toTool, toolH1, example] of [
	[
		"/reliefs",
		"en",
		"See your reliefs against each limit on Tax relief",
		"Tax relief",
		"has chargeable income of RM\u00a059,000 and tax of RM\u00a02,490 for the year.",
	],
	[
		"/ms/reliefs",
		"ms",
		"Lihat pelepasan anda berbanding setiap had di halaman Pelepasan cukai",
		"Pelepasan cukai",
		"mempunyai pendapatan bercukai RM\u00a059,000 dan cukai RM\u00a02,490 setahun.",
	],
] as const)
	test(`${path} loads under the policy, links LHDN's pages in a new tab, and goes to Tax relief in the app`, async ({
		page,
	}) => {
		const offsite = forbidOffsite(page);
		const res = await page.goto(path);
		expect(res?.status()).toBe(200);
		const own =
			lang === "en"
				? entry("reliefs")
				: (malayTwins().find((p) => p.id === "ms-reliefs") as PageEntry);
		await expect(page).toHaveTitle(own.title);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			guideHeadline("reliefs", lang),
		);
		for (const [hreflang, href] of [
			["en-MY", "/reliefs"],
			["ms-MY", "/ms/reliefs"],
		])
			await expect(
				page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`),
			).toHaveAttribute("href", new RegExp(`${href}$`));
		await expect(page.locator("main")).toContainText(example);
		// Four sources (the refund page joined in #372), each LHDN's, in a new tab; none is fetched.
		const sources = page
			.getByRole("region", { name: lang === "en" ? "Sources" : "Sumber" })
			.getByRole("link");
		await expect(sources).toHaveCount(4);
		for (const link of await sources.all()) {
			await expect(link).toHaveAttribute("target", "_blank");
			await expect(link).toHaveAttribute(
				"href",
				/^https:\/\/www\.hasil\.gov\.my\//,
			);
		}
		await expect(
			page.locator("main").locator("input, textarea, select"),
		).toHaveCount(0);
		await page.evaluate(() => {
			(window as unknown as { stayed: boolean }).stayed = true;
		});
		await page.getByRole("link", { name: toTool }).click();
		await expect(page).toHaveURL(
			new RegExp(`${lang === "en" ? "" : "/ms"}/tax-relief$`),
		);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(toolH1);
		await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
		expect(
			await page.evaluate(
				() => (window as unknown as { stayed?: boolean }).stayed,
			),
		).toBe(true);
		expect(offsite).toEqual([]);
	});

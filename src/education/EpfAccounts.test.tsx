// "Your EPF accounts" (#321, #301's resolution): the EPF page's section on its three accounts, what
// changes at 55 and the voluntary contributions, against the copy
// (docs/research/what-you-own-copy.md §26.3), with its sources, in both languages.

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, text } from "#/design-system/test/text";
import { copyRow, copyRows } from "#/guides/test/copy";
import { TELLS_THE_PERSON } from "#/guides/test/names";
import { namesAFirm, RANKS } from "#/guides/test/savings-guards";
import { guideWarnings, isRealDay } from "#/seo/pages";
import { visit } from "#/site/test/visit";
import * as siteEn from "#/site/wording";
import * as siteMs from "#/site/wording.ms";
import { EPF_ACCOUNTS_SOURCES, EPF_AGES, EPF_SPLIT } from "./epf-accounts";
import { EPF_ACCOUNTS_ID } from "./section-ids";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const LANGS = [
	["en", en, siteEn, "/epf", 0],
	["ms", ms, siteMs, "/ms/epf", 1],
] as const;

describe("Your EPF accounts: the copy (#321, copy §26.3)", () => {
	const rows = copyRows("### 26.3 Your EPF accounts, on /epf", "what-you-own");
	const row = (name: string) => copyRow(rows, name).map(norm);

	it.each(LANGS)(
		"is the copy word for word, in %s",
		(_, words, site, __, i) => {
			const A = words.EPF_ACCOUNTS;
			expect(A.heading).toBe(row("Heading")[i]);
			expect(norm(A.accountsHeading)).toBe(row("Accounts: heading")[i]);
			for (const [n, line] of A.intro.entries())
				expect(norm(line)).toBe(row(`Intro ${n + 1}`)[i]);
			for (const account of A.accounts)
				expect(norm(account.text)).toBe(row(`Account: ${account.name}`)[i]);
			expect(norm(A.allThree)).toBe(row("All three")[i]);
			expect(norm(A.moving)).toBe(row("Moving")[i]);
			expect(A.from55.heading).toBe(row("From 55: heading")[i]);
			expect(norm(A.from55.text)).toBe(row("From 55: text")[i]);
			expect(A.voluntary.heading).toBe(row("Voluntary: heading")[i]);
			expect(norm(A.voluntary.intro)).toBe(row("Voluntary: intro")[i]);
			for (const scheme of A.voluntary.schemes)
				expect(norm(scheme.text)).toBe(
					row(`Voluntary: ${norm(scheme.name)}`)[i],
				);
			expect(norm(A.voluntary.terms)).toBe(row("Voluntary: terms")[i]);
			expect(site.NAV["epf-accounts"]).toBe(row("Guides menus: name")[i]);
			expect(site.NAV.lines["epf-accounts"]).toBe(row("Guides menus: line")[i]);
			// Every row is used: the accounts', the schemes' and the rest.
			expect(rows.size - 1).toBe(
				13 + A.accounts.length + A.voluntary.schemes.length,
			);
		},
	);

	it("takes its figures from KWSP's restructuring FAQ, never typed in the words", () => {
		expect(
			EPF_SPLIT.persaraan + EPF_SPLIT.sejahtera + EPF_SPLIT.fleksibel,
		).toBe(100);
		expect(EPF_SPLIT.source).toBe(EPF_ACCOUNTS_SOURCES[0]);
		expect(EPF_AGES.source).toBe(EPF_ACCOUNTS_SOURCES[0]);
		expect(en.EPF_ACCOUNTS.intro[0]).toContain("11 May 2024");
		expect(ms.EPF_ACCOUNTS.intro[0]).toContain("11 Mei 2024");
		expect(norm(en.EPF_ACCOUNTS.accounts[2].text)).toContain("RM 50.00");
		// No voluntary scheme's line gives an amount, a rate or an age: KWSP's pages weren't opened.
		for (const words of [en, ms])
			for (const scheme of words.EPF_ACCOUNTS.voluntary.schemes)
				expect(scheme.text).not.toMatch(/\d/);
	});
});

describe("Your EPF accounts' sources (#321)", () => {
	it("are KWSP's FAQ, read on a real day, then its voluntary pages, unopened", () => {
		const [faq, ...pages] = EPF_ACCOUNTS_SOURCES;
		expect("unopened" in faq).toBe(false);
		expect(isRealDay(faq.checkedOn)).toBe(true);
		expect(pages).toHaveLength(4);
		for (const source of EPF_ACCOUNTS_SOURCES) {
			// "EPF" on an English page, "KWSP" on a Malay one (PM321-3).
			expect(source.publisher).toBe("KWSP");
			expect(source.publisherEn).toBe("EPF");
			expect(isRealDay(source.checkAgainBy)).toBe(true);
			expect(source.checkAgainBy > source.checkedOn).toBe(true);
		}
		// The owner opened the four pages, and their Malay pages, on 20 Dec 2026.
		for (const page of pages) {
			expect("unopened" in page).toBe(false);
			expect(page.checkedOn).toBe("2026-12-20");
			expect(page.href.en).toMatch(
				/^https:\/\/www\.kwsp\.gov\.my\/en\/member\/savings\//,
			);
			expect(page.href.ms).toMatch(
				/^https:\/\/www\.kwsp\.gov\.my\/ms\/ahli\/simpanan\//,
			);
		}
	});

	it("warn the build once a date has passed", () => {
		const mine = (today: string) =>
			guideWarnings(today).filter((w) => w.includes("your-epf-accounts"));
		const first = EPF_ACCOUNTS_SOURCES.map((s) => s.checkAgainBy).sort()[0];
		expect(mine(first)).toEqual([]);
		expect(mine("2028-01-01")).toHaveLength(EPF_ACCOUNTS_SOURCES.length);
	});
});

describe("the Your EPF accounts section on /epf (#321)", () => {
	it.each(LANGS)(
		"follows the rates, with its own h2, its accounts and voluntary contributions, in %s",
		async (lang, words, site, path) => {
			const { container } = await visit(path);
			const A = words.EPF_ACCOUNTS;
			const region = screen.getByRole("region", { name: A.heading });
			const heading = within(region).getByRole("heading", { level: 2 });
			expect(heading.id).toBe(EPF_ACCOUNTS_ID);
			expect(
				container.querySelectorAll(`[id="${EPF_ACCOUNTS_ID}"]`),
			).toHaveLength(1);
			expect(
				within(region)
					.getAllByRole("heading", { level: 3 })
					.map((h) => h.textContent),
			).toEqual([A.accountsHeading, A.from55.heading, A.voluntary.heading]);
			const all = text(region);
			for (const line of [
				...A.intro,
				A.allThree,
				A.moving,
				A.from55.text,
				A.voluntary.intro,
				A.voluntary.terms,
				...[...A.accounts, ...A.voluntary.schemes].flatMap((item) => [
					item.name,
					item.text,
				]),
			])
				expect(all).toContain(norm(line));
			// The section's last h2 before Sources.
			const h2s = screen
				.getAllByRole("heading", { level: 2 })
				.map((h) => h.textContent);
			expect(h2s.slice(-2)).toEqual([A.heading, site.READING.sources]);
			// Its sources follow the scheme's own: the FAQ with its day, the four pages without one.
			const sources = screen.getByRole("region", {
				name: site.READING.sources,
			});
			const links = within(sources).getAllByRole("link");
			expect(links.slice(1).map((a) => a.getAttribute("href"))).toEqual(
				EPF_ACCOUNTS_SOURCES.map((s) => s.href[lang]),
			);
			const lines = within(sources)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? ""));
			expect(lines).toHaveLength(1 + EPF_ACCOUNTS_SOURCES.length);
			const checked = lang === "en" ? "Checked" : "Disemak";
			expect(lines[1]).toContain(checked);
			// Each named as the scheme's own source note names it: EPF in English, KWSP in Malay.
			const publisher = site.sourcePublisher("epf");
			for (const line of lines.slice(1))
				expect(line).toMatch(
					new RegExp(`^${site.CONTROLS.source}: ${publisher}, `),
				);
			// Every source has been opened, so every line says when, and none points to an English page.
			for (const line of lines.slice(1)) {
				expect(line).toContain(checked);
				expect(line).not.toContain("(dalam bahasa Inggeris)");
			}
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each(LANGS)(
		"is linked from the footer's Savings and investments line, in %s",
		async (lang, _, site, path) => {
			await visit(lang === "en" ? "/ccris" : "/ms/ccris");
			const footer = screen.getByRole("navigation", { name: site.FOOTER.nav });
			const link = within(footer).getByRole("link", {
				name: site.NAV["epf-accounts"],
			});
			expect(link).toHaveAttribute("href", `${path}#${EPF_ACCOUNTS_ID}`);
		},
	);
});

describe("what the Your EPF accounts section never shows (#321, CR321-9)", () => {
	it.each(LANGS)(
		"names no firm, tells no one what to do, ranks nothing and gives no rate but the split, in %s",
		async (_, words, __, path) => {
			const { unmount } = await visit(path);
			const region = screen.getByRole("region", {
				name: words.EPF_ACCOUNTS.heading,
			});
			const all = text(region);
			unmount();
			expect(namesAFirm(all)).toBe(false);
			expect(all).not.toMatch(TELLS_THE_PERSON);
			// "on top" says "as well", not a rank: that phrase, and only it, is taken out, a
			// counted number of times (three times in English, never in Malay: RE321-4).
			expect(all.match(/\bon top\b/g)?.length ?? 0).toBe(
				path.startsWith("/ms") ? 0 : 3,
			);
			expect(all.replace(/\bon top\b/g, "")).not.toMatch(RANKS);
			expect("the top fund").toMatch(RANKS);
			const { persaraan, sejahtera, fleksibel } = EPF_SPLIT;
			expect(all.match(/\d+(?:\.\d+)?%/g)).toEqual(
				[persaraan, sejahtera, fleksibel].map((n) => `${n}%`),
			);
			// The checks still catch what they're for.
			expect(namesAFirm(`${all} Public Mutual`)).toBe(true);
			expect(`${all} you should`).toMatch(TELLS_THE_PERSON);
		},
	);
});

// "Cara faedah pinjaman dikira" on its Malay address (#225): the headings, the worked example in
// Malay, BNM's sources with Malay titles and dates, the header and footer in Malay, and no English
// from the wording modules left on the page. React Aria keeps the table it first reads for the
// page's life, so this file gives it the Malay one first, as src/main.tsx does on a Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
	HP_CONSUMER_GUIDE,
	PERSONAL_FINANCING_PD,
} from "#/commitments/sources";
import { getRouter } from "#/router";
import { malayTwins } from "#/seo/pages";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { NAMED_BUREAUS_AND_LENDERS } from "./test/names";
import { INTEREST } from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const nbsp = /\u00a0/g;
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

/** Every English string of two words or more that differs from its Malay one. */
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words.replace(nbsp, " "))),
);

describe("Cara faedah pinjaman dikira (#225)", () => {
	it("reads in Malay, with no English left on the page", async () => {
		const { container } = await visit("/ms/interest");
		expect(
			screen.getByRole("heading", {
				level: 1,
				name: "Cara faedah pinjaman dikira",
			}),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			"Dua cara mengenakan faedah",
			"Pinjaman yang sama, dua cara",
			"Apa yang berubah",
			"Menjelaskan pinjaman lebih awal",
			"Menyemak cara pinjaman anda dikira",
			"Sumber",
		]);
		const main = text(container.querySelector("main"));
		for (const line of [
			INTEREST.twoWays.onBalance,
			INTEREST.twoWays.flat,
			norm(INTEREST.example.text),
			INTEREST.changed.car,
			INTEREST.changed.personal,
			INTEREST.early.text,
			INTEREST.yours.text,
		])
			expect(main).toContain(line);
		expect(main).toContain(
			"RM 50,000.00 selama 7 tahun pada kadar rata 3.00%: faedah RM 10,500.00 dan ansuran RM 720.24. Ansuran yang sama atas baki bersamaan kadar tahunan lebih kurang 5.57%.",
		);
		expect(main).toContain("Halaman dikemas kini 11 Disember 2026.");
		expect(main).toContain("Teks ini dikongsi di bawah CC BY 4.0");
		// No English from the wording modules is left on the page.
		const page = text(container);
		expect(ENGLISH.length).toBeGreaterThan(400);
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]);
		expect(page).not.toMatch(
			/\b(?:Checked|Source:|Page updated|flat rate|On the balance|Guides|Deductions)\b/,
		);
		expect(page).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("links BNM's sources, with Malay titles and dates", async () => {
		await visit("/ms/interest");
		const sources = screen.getByRole("region", {
			name: siteMs.READING.sources,
		});
		expect(
			within(sources)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? "")),
		).toEqual([
			"Sumber: BNM, Panduan Pengguna tentang Akta Sewa Beli (Pindaan) 2026 (dibuka dalam tab baharu). Disemak 11 Disember 2026.",
			"Sumber: BNM, dokumen dasar Pembiayaan Peribadi, 30 September 2025 (dalam bahasa Inggeris) (dibuka dalam tab baharu). Disemak 11 Disember 2026.",
		]);
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => a.getAttribute("href")),
		).toEqual([HP_CONSUMER_GUIDE.href.ms, PERSONAL_FINANCING_PD.href.ms]);
		// BNM's guide in Malay; the policy document has only its English text.
		expect(HP_CONSUMER_GUIDE.href.ms).toMatch(/_bm_2026\.pdf$/);
		expect(PERSONAL_FINANCING_PD.href.ms).toBe(PERSONAL_FINANCING_PD.href.en);
	});

	it("links to the Malay Commitments page, and sets its Malay title", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ms/interest");
		expect(document.title).toBe("Cara faedah pinjaman dikira · Petawang");
		expect(document.title).toBe(
			malayTwins().find((e) => e.id === "ms-interest")?.title,
		);
		const link = screen.getByRole("link", { name: INTEREST.toCommitments });
		expect(link).toHaveAttribute("href", "/ms/commitments");
		expect(link).toHaveAttribute("id", "interest-to-commitments");
		await user.click(link);
		await screen.findByRole("heading", { level: 1, name: "Komitmen anda" });
		expect(router.state.location.pathname).toBe("/ms/commitments");
	});

	it("lists the Guides in the footer under Panduan, this page marked", async () => {
		await visit("/ms/interest");
		const footer = screen.getByRole("navigation", { name: "Panduan" });
		expect(text(footer)).toBe(
			"Panduan Potongan: KWSP, PERKESO, SIP, PCB dan pelepasan cukai. Pinjaman dan kredit: Apa itu CCRIS? · Cara faedah pinjaman dikira Simpanan dan pelaburan: Jenis simpanan dan pelaburan · Cara menyemak syarikat atau skim · Akaun KWSP anda",
		);
		expect(
			within(footer)
				.getAllByRole("link")
				.map((a) => [a.getAttribute("href"), a.getAttribute("aria-current")]),
		).toEqual([
			["/ms/epf", null],
			["/ms/socso", null],
			["/ms/eis", null],
			["/ms/pcb", null],
			["/ms/reliefs", null],
			["/ms/ccris", null],
			["/ms/interest", "page"],
			["/ms/savings-and-investments", null],
			["/ms/check-a-firm", null],
			["/ms/epf#your-epf-accounts", null],
		]);
	});
});

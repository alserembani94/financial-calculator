// "Memahami pelepasan cukai" on its Malay address (#334): the headings, the worked example in
// Malay with the year's figures, LHDN's sources with Malay titles and dates, the header and footer
// in Malay, and no English from the wording modules left on the page. React Aria keeps the table
// it first reads for the page's life, so this file gives it the Malay one first, as src/main.tsx
// does on a Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { malayTwins } from "#/seo/pages";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import {
	TAX_ACT,
	TAX_PUBLIC_RULING,
	TAX_REFUND_PAGE,
	TAX_RELIEFS_PAGE,
} from "#/tax/sources";
import { PAGE } from "#/tax/wording.ms";
import { RELIEFS } from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const nbsp = / /g;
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

describe("Memahami pelepasan cukai (#334)", () => {
	it("reads in Malay, with the year's figures and no English left on the page", async () => {
		const { container } = await visit("/ms/reliefs");
		expect(
			screen.getByRole("heading", {
				level: 1,
				name: "Memahami pelepasan cukai",
			}),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			"Tiga cara cukai berkurang",
			"Cukai setahun, langkah demi langkah",
			"RM 1,000 yang sama, tiga cara",
			"Apa yang sudah dikira oleh PCB, dan Borang TP1",
			"Bila pelepasan dituntut",
			"Menyimpan resit",
			"Apa yang Petawang lakukan",
			"Sumber",
		]);
		const main = text(container.querySelector("main"));
		for (const line of [
			RELIEFS.ways.relief,
			RELIEFS.ways.rebate,
			RELIEFS.ways.donation,
			RELIEFS.walk.intro,
			RELIEFS.walk.steps[0].sentence,
			RELIEFS.walk.note,
			RELIEFS.walk.petawang,
			"Langkah 1 daripada 12",
			RELIEFS.pcb.counts,
			RELIEFS.pcb.tp1,
			RELIEFS.pcb.same,
			RELIEFS.when.filing,
			RELIEFS.when.dates,
			RELIEFS.when.finalTax,
			RELIEFS.receipts.text,
			PAGE.onlyWorking,
		])
			expect(main).toContain(norm(line));
		expect(
			text(
				screen.getByRole("region", { name: "RM 1,000 yang sama, tiga cara" }),
			),
		).toBe(
			norm(
				"RM 1,000 yang sama, tiga cara Dengan peraturan tahun 2026 dan hanya pelepasan yang sudah dikira oleh PCB, seorang bujang bergaji RM 6,000 sebulan mempunyai pendapatan bercukai RM 59,000 dan cukai RM 2,490 setahun. Pelepasan cukai tambahan RM 1,000 mengurangkan cukai sebanyak RM 110, kerana kadar bagi bahagian teratas pendapatan bercukai itu ialah 11%. Derma RM 1,000 kepada badan yang diluluskan juga mengurangkannya sebanyak RM 110. Zakat RM 1,000 mengurangkannya sebanyak RM 1,000. Berhampiran RM 35,000, kesannya berbeza. Bagi pendapatan bercukai RM 36,000, cukainya RM 660. Pelepasan RM 1,000 menurunkannya kepada RM 35,000, iaitu had rebat RM 400, jadi cukai turun kepada RM 200: kurang RM 460.",
			),
		);
		expect(main).toContain("sebelum 30 April, seperti yang diumumkan LHDN");
		expect(main).toContain("cukai muktamad");
		expect(main).toContain("seksyen 82A(1)");
		expect(main).toContain("Halaman dikemas kini 13 Disember 2026.");
		expect(main).toContain("Teks ini dikongsi di bawah CC BY 4.0");
		// No English from the wording modules is left on the page.
		const page = text(container);
		expect(ENGLISH.length).toBeGreaterThan(400);
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]);
		expect(page).not.toMatch(
			/\b(?:Checked|Source:|Page updated|tax relief|Guides|Deductions)\b/,
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("links LHDN's sources, with Malay titles and dates", async () => {
		await visit("/ms/reliefs");
		const sources = screen.getByRole("region", {
			name: siteMs.READING.sources,
		});
		expect(
			within(sources)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? "")),
		).toEqual([
			"Sumber: LHDN, Akta Cukai Pendapatan 1967, versi dalam talian setakat 1 Januari 2026 (dalam bahasa Inggeris) (dibuka dalam tab baharu). Disemak 12 Disember 2026.",
			"Sumber: LHDN, Ketetapan Umum No. 7/2025 (dalam bahasa Inggeris) (dibuka dalam tab baharu). Disemak 12 Disember 2026.",
			"Sumber: LHDN, halaman Pelepasan Cukai (dibuka dalam tab baharu). Disemak 12 Disember 2026.",
			"Sumber: LHDN, halaman Cukai Terlebih Bayar (dibuka dalam tab baharu). Disemak 13 Disember 2026.",
		]);
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => a.getAttribute("href")),
		).toEqual([
			TAX_ACT.href.ms,
			TAX_PUBLIC_RULING.href.ms,
			TAX_RELIEFS_PAGE.href.ms,
			TAX_REFUND_PAGE.href.ms,
		]);
		// LHDN's reliefs page in Malay; the Act and the ruling as LHDN links them, in English.
		expect(TAX_RELIEFS_PAGE.href.ms).not.toBe(TAX_RELIEFS_PAGE.href.en);
	});

	it("links to the Malay Tax relief page, and sets its Malay title", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ms/reliefs");
		expect(document.title).toBe("Memahami pelepasan cukai · Petawang");
		expect(document.title).toBe(
			malayTwins().find((e) => e.id === "ms-reliefs")?.title,
		);
		const link = screen.getByRole("link", { name: RELIEFS.toTool });
		expect(link).toHaveAttribute("href", "/ms/tax-relief");
		expect(link).toHaveAttribute("id", "reliefs-to-tax-relief");
		await user.click(link);
		await screen.findByRole("heading", { level: 1, name: "Pelepasan cukai" });
		expect(router.state.location.pathname).toBe("/ms/tax-relief");
	});

	it("lists the Guides in the footer under Panduan, this page marked", async () => {
		await visit("/ms/reliefs");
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
			["/ms/reliefs", "page"],
			["/ms/ccris", null],
			["/ms/interest", null],
			["/ms/savings-and-investments", null],
			["/ms/check-a-firm", null],
			["/ms/epf#your-epf-accounts", null],
		]);
	});
});

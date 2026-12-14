// "Apa itu CCRIS?" on its Malay address (#224): the headings, the sources linked to BNM's Malay
// pages with Malay dates, the header and footer in Malay, and no English from the wording modules
// left on the page. React Aria keeps the table it first reads for the page's life, so this file
// gives it the Malay one first, as src/main.tsx does on a Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
	CCRIS_PARTICIPANTS,
	CCRIS_REPORT,
	ECCRIS_FAQ,
} from "#/commitments/sources";
import { getRouter } from "#/router";
import { malayTwins } from "#/seo/pages";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { NAMED_BUREAUS_AND_LENDERS } from "./test/names";
import { CCRIS } from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const nbsp = / /g;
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

describe("Apa itu CCRIS? (#224)", () => {
	it("reads in Malay, with no English left on the page", async () => {
		const { container } = await visit("/ms/ccris");
		expect(
			screen.getByRole("heading", { level: 1, name: "Apa itu CCRIS?" }),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			"Apa itu",
			"Apa yang direkodkan",
			"Apa yang tidak direkodkan",
			"Siapa yang boleh melihatnya",
			"Jika maklumat salah",
			"Sumber",
		]);
		const main = text(container.querySelector("main"));
		for (const line of [
			...CCRIS.whatItIs.text,
			CCRIS.holds.text,
			CCRIS.doesNotHold.text,
			...CCRIS.whoCanSee.items,
			CCRIS.wrong.text,
		])
			expect(main).toContain(line);
		expect(main).toContain("Halaman dikemas kini 11 Disember 2026.");
		expect(main).toContain("Teks ini dikongsi di bawah CC BY 4.0");
		// No English from the wording modules is left on the page.
		const page = text(container);
		expect(ENGLISH.length).toBeGreaterThan(400);
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]);
		expect(page).not.toMatch(
			/\b(?:Checked|Source:|Page updated|What it|Guides|Deductions)\b/,
		);
		expect(page).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		// Nothing to upload or paste, in Malay's words for them.
		expect(main).not.toMatch(/\b(?:muat naik|tampal)\b/i);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("links BNM's Malay pages, with Malay titles and dates", async () => {
		await visit("/ms/ccris");
		const sources = screen.getByRole("region", {
			name: siteMs.READING.sources,
		});
		expect(
			within(sources)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? "")),
		).toEqual([
			"Sumber: BNM, halaman Laporan CCRIS (dibuka dalam tab baharu). Disemak 10 Disember 2026.",
			"Sumber: BNM, Soalan Lazim CCRIS & eCCRIS (dibuka dalam tab baharu). Disemak 10 Disember 2026.",
			"Sumber: BNM, institusi kewangan yang menyertai CCRIS, 27 Oktober 2026 (dibuka dalam tab baharu). Disemak 10 Disember 2026.",
		]);
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => a.getAttribute("href")),
		).toEqual(
			[CCRIS_REPORT, ECCRIS_FAQ, CCRIS_PARTICIPANTS].map((s) => s.href.ms),
		);
		for (const source of [CCRIS_REPORT, ECCRIS_FAQ, CCRIS_PARTICIPANTS])
			expect(source.href.ms).toMatch(/^https:\/\/www\.bnm\.gov\.my\/bm\//);
	});

	it("links to the Malay Commitments page, and sets its Malay title", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ms/ccris");
		expect(document.title).toBe("Apa itu CCRIS? · Petawang");
		expect(document.title).toBe(
			malayTwins().find((e) => e.id === "ms-ccris")?.title,
		);
		const link = screen.getByRole("link", { name: CCRIS.toCommitments });
		expect(link).toHaveAttribute("href", "/ms/commitments");
		expect(link).toHaveAttribute("id", "ccris-to-commitments");
		await user.click(link);
		await screen.findByRole("heading", { level: 1, name: "Komitmen anda" });
		expect(router.state.location.pathname).toBe("/ms/commitments");
	});

	it("lists the Guides in the footer under Panduan, this page marked", async () => {
		await visit("/ms/ccris");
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
			["/ms/ccris", "page"],
			["/ms/interest", null],
			["/ms/savings-and-investments", null],
			["/ms/check-a-firm", null],
			["/ms/epf#your-epf-accounts", null],
		]);
	});
});

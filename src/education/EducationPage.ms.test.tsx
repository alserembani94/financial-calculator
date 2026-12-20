// The education pages on their Malay addresses (#111): headings, key lines, the Act names and the
// source line in Malay, and no English from the wording modules left on the page. React Aria keeps
// the table it first reads for the page's life, so this file gives it the Malay one first, as
// src/main.tsx does on a Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { TERMS } from "#/salary/shared/wording.ms";
import { SCHEMES, type SchemeId } from "#/seo/pages";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { MALAY_HEADINGS } from "../../e2e/words";
import { PAGE_TEXT, WHAT_IT_IS } from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const nbsp = / /g;
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll(
		"p, li, div, h1, h2, h3, th, td, caption, dt, dd",
	))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return view;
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

/** Each page's source line, in Malay: the Malay acronym, the Malay title and a Malay day. */
const SOURCE: Record<SchemeId, RegExp> = {
	// Then "Your EPF accounts" (#321): the restructuring FAQ, and KWSP's i-pages, each with its own Malay
	// page, opened by the owner on 20 Dec 2026.
	epf: /^Sumber: KWSP, Kadar caruman Jadual Ketiga, mulai 1 Oktober 2025 \(dibuka dalam tab baharu\)\. Disemak \d+ \p{L}+ \d{4}\. Sumber: KWSP, Soalan Lazim Penstrukturan Semula Akaun \(dibuka dalam tab baharu\)\. Disemak \d+ \p{L}+ \d{4}\.( Sumber: KWSP, i-(Simpan|Topup|Saraan|Suri) \(dibuka dalam tab baharu\)\. Disemak \d+ \p{L}+ \d{4}\.){4}$/u,
	socso:
		/^Sumber: PERKESO, Jadual caruman PERKESO \(Akta 4\) dan SIP \(Akta 800\) \(dibuka dalam tab baharu\)\. Disemak \d+ \p{L}+ \d{4}\.$/u,
	eis: /^Sumber: PERKESO, Jadual caruman PERKESO \(Akta 4\) dan SIP \(Akta 800\) \(dibuka dalam tab baharu\)\. Disemak \d+ \p{L}+ \d{4}\.$/u,
	pcb: /^Sumber: LHDN, Spesifikasi PCB bagi tahun \d{4} \(dibuka dalam tab baharu\)\. Disemak \d+ \p{L}+ \d{4}\.$/u,
};

describe("the education pages in Malay (#111)", () => {
	it.each(SCHEMES)("/ms/%s reads in Malay", async (scheme) => {
		const { container } = await visit(`/ms/${scheme}`);
		expect(
			screen.getByRole("heading", { level: 1, name: MALAY_HEADINGS[scheme] }),
		).toBeInTheDocument();
		for (const heading of [
			PAGE_TEXT.whatItIs,
			PAGE_TEXT.whoPays,
			siteMs.READING.sources,
		])
			expect(
				screen.getByRole("heading", { level: 2, name: heading }),
			).toBeInTheDocument();
		expect(screen.getByRole("radiogroup", { name: "Tahun" })).toBeVisible();
		const main = text(document.querySelector("main"));
		// "What it is": the Salary screen's Malay term hint, then the Act by its Malay title.
		expect(main).toContain(
			norm([TERMS[scheme].text, ...WHAT_IT_IS[scheme]].join(" ")),
		);
		// The source line (QA note from #110: it said "Sumber: EPF").
		const sources = screen.getByRole("region", { name: "Sumber" });
		expect(text(sources).replace(/^Sumber /, "")).toMatch(SOURCE[scheme]);
		expect(
			screen.getByRole("link", {
				name: "Lihat potongan gaji anda",
			}),
		).toHaveAttribute("href", "/ms/salary");
		expect(main).toMatch(/Halaman dikemas kini \d+ \p{L}+ \d{4}\./u);
		// No English from the wording modules is left on the page.
		const page = text(container);
		expect(ENGLISH.length).toBeGreaterThan(400);
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]);
		expect(page).not.toMatch(/\b(?:Checked|Source:|Page updated|You pay)\b/);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("names the Acts as their publishers write them in Malay", async () => {
		await visit("/ms/epf");
		expect(text(document.querySelector("main"))).toContain(
			"Jadual Ketiga Akta Kumpulan Wang Simpanan Pekerja 1991",
		);
		expect(WHAT_IT_IS.socso.join(" ")).toContain(
			"Akta Keselamatan Sosial Pekerja 1969",
		);
		expect(WHAT_IT_IS.eis.join(" ")).toContain(
			"Akta Sistem Insurans Pekerjaan dan Perkhidmatan Pekerjaan 2017",
		);
	});

	it("shows the EPF table's columns and rows in Malay", async () => {
		const { container } = await visit("/ms/epf");
		const headers = [...container.querySelectorAll("table thead th")].map(
			(th) => text(th),
		);
		expect(headers).toEqual(["Gaji", "Anda", "Majikan anda"]);
		const firstRow = text(container.querySelector("table tbody tr th"));
		expect(firstRow).toMatch(/^RM [\d,.]+ hingga RM [\d,.]+$/);
	});

	it("shows SOCSO's LINDUNG 24 Jam lines and column in Malay", async () => {
		const { container } = await visit("/ms/socso");
		const main = text(document.querySelector("main"));
		expect(main).toContain("bahagian anda termasuk LINDUNG 24 Jam");
		// The opt-out window has closed (PM111-2), and first-time contributors as #110 says it.
		expect(main).toMatch(
			/Tempoh untuk pekerja tempatan menarik diri daripadanya telah tamat pada \d+ \p{L}+ \d{4}\./u,
		);
		expect(main).toContain(
			"pekerja yang mencarum buat kali pertama wajib menyertainya",
		);
		expect(main).toContain(
			"Caruman tidak bertambah bagi gaji melebihi RM 6,000.00.",
		);
		const headers = [...container.querySelectorAll("table thead th")].map(
			(th) => text(th),
		);
		expect(headers).toContain("Daripada bahagian anda, LINDUNG 24 Jam");
		expect(text(container.querySelector("table tbody tr th"))).toMatch(
			/^Melebihi RM [\d,.]+, sehingga RM [\d,.]+$/,
		);
	});

	it("shows PCB's reliefs, rates and the Budget 2027 label in Malay", async () => {
		await visit("/ms/pcb");
		for (const heading of [
			"Pelepasan yang diambil kira oleh PCB, bagi setahun",
			"Kadar cukai bagi setahun",
		])
			expect(
				screen.getByRole("heading", { level: 3, name: heading }),
			).toBeInTheDocument();
		const main = text(document.querySelector("main"));
		expect(main).toContain("Untuk diri sendiri");
		expect(main).toContain("pendapatan bercukai");
		expect(main).toContain(
			"Dicadangkan dalam Belanjawan 2027, belum menjadi undang-\u2060undang",
		);
		expect(main).toContain("Tidak digunakan dalam angka Petawang.");
		// The note ends with its one link, to the Malay article (#169).
		const link = screen.getByRole("link", {
			name: "Apa yang berubah dalam Belanjawan 2027",
		});
		expect(link.getAttribute("href")).toBe("/ms/articles/belanjawan-2027");
	});

	it("says under the reliefs PCB counts where other reliefs are claimed, linking to /ms/tax-relief (#333)", async () => {
		await visit("/ms/pcb");
		const reliefs = screen.getByRole("heading", {
			level: 3,
			name: "Pelepasan yang diambil kira oleh PCB, bagi setahun",
		});
		const line = reliefs.nextElementSibling?.nextElementSibling as HTMLElement;
		expect(reliefs.nextElementSibling?.tagName).toBe("UL");
		expect(text(line)).toBe(
			"Pelepasan lain dituntut semasa mengisi borang cukai, atau melalui Borang TP1. Lihat Pelepasan cukai.",
		);
		const link = within(line).getByRole("link", { name: "Pelepasan cukai" });
		expect(link).toHaveAttribute("href", "/ms/tax-relief");
	});

	it("changes the year's sentences in Malay", async () => {
		const user = userEvent.setup();
		await visit("/ms/epf");
		const group = screen.getByRole("radiogroup", { name: "Tahun" });
		const radios = [...group.querySelectorAll('input[type="radio"]')];
		await user.click(radios[0]);
		const year = (radios[0] as HTMLInputElement).value;
		expect(text(document.querySelector("main"))).toContain(
			`Petawang menggunakan kiraan ini untuk setiap bulan tahun ${year}.`,
		);
	});
});

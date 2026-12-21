// Tax relief on its Malay address (#326): the twin of TaxReliefScreen.test.tsx, with a saved salary
// and without one, every expected word typed from docs/research/tax-relief-copy.md's Malay, and no
// English from the wording modules left on the page. React Aria keeps the table it first reads for
// the page's life, so this file gives it the Malay one first, as src/main.tsx does on a Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { recordState, TELLS_THE_PERSON } from "#/guides/test/names";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	localStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as screen readers read it, each part apart from the next, without word joiners. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"span, p, li, div, h1, h2, h3, label, button, a",
	))
		part.append(" ");
	return norm(copy.textContent ?? "").replaceAll("⁠", "");
};

/** Every English string of two words or more that differs from its Malay one. */
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);
const englishIn = (page: string) => {
	expect(ENGLISH.length).toBeGreaterThan(500);
	return ENGLISH.filter((words) => page.includes(words));
};

async function visit(path = "/ms/tax-relief") {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	await act(async () => {});
	return { router, ...view };
}

const savedSalary = (record: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 600_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
			...record,
		}),
	);

const named = (text: string) => (name: string) => norm(name) === text;
const resultCard = () =>
	screen
		.getByRole("heading", {
			name: "Anggaran bayaran balik semasa mengisi borang cukai",
		})
		.closest("section") as HTMLElement;
const yearGroup = () => screen.getByRole("radiogroup", { name: "Tahun" });

const TOP = [
	"Pelepasan cukai",
	"Pelepasan cukai anda bagi setahun berbanding setiap had, dan anggaran jumlah yang mungkin dipulangkan semasa anda mengisi borang cukai.",
	"Petawang hanya membuat kiraan. Ia bukan e-Filing dan tidak menyimpan resit atau rekod anda untuk LHDN, dan tiada apa-apa di sini dihantar kepada LHDN. Anda mengisi borang cukai sendiri di MyTax, dan menyimpan resit anda sendiri.",
	"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana.",
];
const GOOD_TO_KNOW = [
	"Untuk makluman",
	"Simpan resit selama 7 tahun selepas tamat tahun yang berkenaan. LHDN boleh meminta untuk melihatnya, dan pelepasan tanpa resit boleh tidak dibenarkan.",
	"Derma hanya dikira semasa anda mengisi borang cukai. Ia tidak boleh dimasukkan dalam Borang TP1.",
	"Pelepasan diberi kepada orang yang membayar. Pasangan suami isteri tidak boleh kedua-duanya menuntut pelepasan anak yang sama sepenuhnya.",
	"Petawang mengiranya bagi pemastautin cukai Malaysia. Bukan pemastautin tidak mendapat pelepasan.",
];
const SOURCES: [string, string][] = [
	[
		"LHDN, Akta Cukai Pendapatan 1967, versi dalam talian setakat 1 Januari 2026 (dalam bahasa Inggeris)",
		"https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf",
	],
	[
		"Akta Kewangan 2025 (Akta 874) (dalam bahasa Inggeris)",
		"https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3276537_BI/Act%20874%20-%20FINANCE%20ACT%202025.pdf",
	],
	[
		"LHDN, Nota Penerangan Borang TP1, 2026",
		"https://www.hasil.gov.my/wp-content/uploads/nota-penerangan-tp1-2026.pdf",
	],
	[
		"LHDN, Ketetapan Umum No. 7/2025, Pencukaian Individu Bermastautin Bahagian I, 5 Disember 2025",
		"https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf",
	],
	[
		"LHDN, halaman Pelepasan Cukai",
		"https://www.hasil.gov.my/individu/pelepasan-cukai/",
	],
];

describe("Tax relief in Malay, with a saved salary (#326)", () => {
	it("the page: title, top, the result card, Already counted, Good to know, sources, and Alatan", async () => {
		savedSalary();
		const { container } = await visit();
		const user = userEvent.setup();
		expect(document.title).toBe("Pelepasan cukai · Petawang");
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Pelepasan cukai",
		);
		const page = read(container);
		for (const line of [...TOP, ...GOOD_TO_KNOW]) expect(page).toContain(line);
		expect(read(resultCard())).toBe(
			norm(
				[
					"Anggaran bayaran balik semasa mengisi borang cukai",
					"Lebih kurang RM 38.50",
					"Ini anggaran. LHDN yang menentukan apa yang diterima semasa menilai borang cukai anda.",
					"PCB setahun RM 2,490.00 Daripada Gaji: RM 207.50 sebulan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen",
					"Cukai selepas pelepasan RM 2,451.50 Selepas pelepasan, derma dan rebat anda",
					"Cara ia dikira",
					"PCB dalam slip gaji anda masih boleh berbeza sedikit daripada kiraan Petawang, contohnya dalam cara pelepasan KWSP diagihkan sepanjang tahun.",
					"Cukai tambahan masih boleh dikenakan semasa anda mengisi borang cukai, atas sebab yang Petawang tidak tahu, seperti bonus, elaun, sewa yang diterima, atau PCB yang dipotong terlalu rendah.",
					"Gaji bersih di halaman Gaji tidak berubah. Angka itu ialah purata sebulan: dengan kaedah bulan demi bulan LHDN, PCB dalam slip gaji anda, dan gaji bersihnya, boleh berbeza dari bulan ke bulan.",
					"Menggunakan peraturan tahun 2026, daripada gaji yang anda simpan.",
				].join(" "),
			),
		);
		expect(yearGroup()).toHaveAccessibleDescription(
			"Tahun peraturan KWSP, PERKESO, SIP dan cukai yang digunakan dalam kiraan ini.",
		);
		expect(page).toContain("Dikira bagi pemastautin cukai Malaysia.");
		const counted = screen
			.getByRole("heading", {
				name: named("RM 13,350.00 sudah dikira daripada Gaji"),
			})
			.closest("section") as HTMLElement;
		await user.click(
			within(counted).getByRole("button", { name: "Lihat apa yang termasuk" }),
		);
		expect(read(counted)).toBe(
			norm(
				[
					"RM 13,350.00 sudah dikira daripada Gaji",
					"Lihat apa yang termasuk",
					"Diri sendiri RM 9,000.00",
					"KWSP RM 4,000.00 daripada RM 4,000.00",
					"PERKESO dan SIP RM 350.00 daripada RM 350.00",
					"Caruman PERKESO dan SIP anda bagi setahun, tanpa LINDUNG 24 Jam. Kebanyakan majikan tidak memasukkan pelepasan ini dalam PCB, jadi ia dikira di sini kecuali anda menyerahkan Borang TP1.",
					"Diri sendiri, pasangan, anak dan KWSP sudah diambil kira dalam PCB di halaman Gaji.",
					"Ubah di halaman Gaji",
				].join(" "),
			),
		);
		expect(
			within(counted).getByRole("link", { name: "Ubah di halaman Gaji" }),
		).toHaveAttribute("href", "/ms/salary#edit");
		const sources = screen
			.getByRole("heading", { name: "Sumber" })
			.closest("section") as HTMLElement;
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => [
					norm(a.textContent ?? "").replace(
						/ \(dibuka dalam tab baharu\)$/,
						"",
					),
					a.getAttribute("href"),
				]),
		).toEqual(SOURCES);
		expect(read(sources)).toContain("Disemak 12 Disember 2026.");
		const nav = within(screen.getByRole("banner")).getByRole("navigation", {
			name: "Halaman",
		});
		expect(within(nav).getByRole("button", { name: "Alatan" })).toHaveAttribute(
			"data-current",
			"true",
		);
		const all = read(container);
		expect(englishIn(all)).toEqual([]);
		expect(all).not.toMatch(TELLS_THE_PERSON);
		expect(recordState(all)).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("a spouse at home and two children: their rows in Malay, and Salary's zakat once, not counted until asked (#329)", async () => {
		savedSalary({
			salary: 800_000,
			age: 40,
			status: "married-spouse-not-working",
			children: 2,
			zakat: true,
		});
		await visit();
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Lihat apa yang termasuk" }));
		const text = read(document.body);
		for (const line of [
			"RM 21,350.00 sudah dikira daripada Gaji",
			"Pasangan yang tiada pendapatan RM 4,000.00",
			"2 anak bawah 18 tahun, RM 2,000.00 setiap seorang RM 4,000.00",
		])
			expect(text).toContain(line);
		expect(text).toContain(
			"Bagaimana zakat anda dibayar? Zakat: RM 1,736.04, tidak dikira sehingga anda memilih cara ia dibayar RM 144.67 sebulan × 12 Majikan menolaknya daripada PCB saya (melalui potongan gaji atau Borang TP1) Saya bayar sendiri Zakat ditolak terus daripada cukai, sekali sahaja: daripada Gaji atau Komitmen, bukan kedua-duanya.",
		);
		expect(text).toContain(
			"Disemak 12 Disember 2026. PPZ, Zakat pendapatan dan nisab tahunan (dibuka dalam tab baharu) Disemak 5 November 2026.",
		);
		expect(englishIn(text)).toEqual([]);
	});

	it("no refund: says so in Malay", async () => {
		savedSalary({ salary: 200_000 });
		await visit();
		expect(read(resultCard())).toContain(
			"Tiada bayaran balik daripada apa yang dimasukkan di sini.",
		);
	});

	it("a year chosen is kept for the visit in this tab, on the Malay page too (#449)", async () => {
		savedSalary();
		const { unmount } = await visit();
		await userEvent
			.setup()
			.click(within(yearGroup()).getByRole("radio", { name: "2025" }));
		unmount();
		await visit();
		expect(
			within(yearGroup()).getByRole("radio", { name: "2025" }),
		).toBeChecked();
		expect(read(resultCard())).toContain(
			"Menggunakan peraturan tahun 2025, daripada gaji yang anda simpan.",
		);
	});

	it("PCB's note in Malay: RM 0.00 a month ends there; under RM 10.00 a month it says later months take it (PM443-4)", async () => {
		savedSalary({ salary: 200_000 });
		const first = await visit();
		expect(read(resultCard())).toContain(
			"PCB setahun RM 0.00 Daripada Gaji: RM 0.00 sebulan Cukai selepas pelepasan",
		);
		first.unmount();
		savedSalary({ salary: 350_000 });
		await visit();
		expect(read(resultCard())).toContain(
			"Daripada Gaji: RM 1.70 sebulan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen, dan tiada potongan pada bulan yang PCBnya kurang daripada RM 10.00, jadi cukai itu dipotong pada bulan-bulan berikutnya Cukai selepas pelepasan",
		);
	});

	it("in the filing season: the year before, with the filing line in Malay", async () => {
		vi.setSystemTime(new Date("2026-03-01T09:00:00"));
		savedSalary();
		await visit();
		expect(
			within(yearGroup()).getByRole("radio", { name: "2025" }),
		).toBeChecked();
		expect(read(document.body)).toContain(
			"Kebanyakan orang mengisi borang cukai bagi tahun 2025 sebelum 30 April.",
		);
		expect(read(resultCard())).toContain(
			"Menggunakan peraturan tahun 2025, daripada gaji yang anda simpan.",
		);
	});
});

describe("Tax relief in Malay: the link to its guide (#334, PM334-4)", () => {
	it("the top links to Memahami pelepasan cukai, on the Malay page", async () => {
		savedSalary();
		await visit();
		const link = within(screen.getByRole("main")).getByRole("link", {
			name: "Memahami pelepasan cukai",
		});
		expect(link).toHaveAttribute("href", "/ms/reliefs");
		expect(link).toHaveAttribute("id", "tax-relief-to-guide");
		expect(
			link.compareDocumentPosition(resultCard()) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});
});

describe("Tax relief in Malay, without a saved salary (#295)", () => {
	it("asks for the salary in Malay, links to Salary's form, and shows no row from Salary", async () => {
		const { container } = await visit();
		const card = screen
			.getByRole("heading", { name: "Masukkan gaji untuk melihat cukainya" })
			.closest("section") as HTMLElement;
		expect(read(card)).toBe(
			norm(
				"Masukkan gaji untuk melihat cukainya Pelepasan anda dan hadnya disenaraikan di bawah. Cukai dan anggaran bayaran balik memerlukan gaji anda. Masukkan gaji",
			),
		);
		expect(
			within(card).getByRole("link", { name: "Masukkan gaji" }),
		).toHaveAttribute("href", "/ms/salary#edit");
		const page = read(container);
		for (const line of [...TOP, ...GOOD_TO_KNOW]) expect(page).toContain(line);
		expect(page).not.toContain("sudah dikira daripada Gaji");
		expect(page).not.toMatch(/RM\s?\d/);
		expect(document.querySelector("[data-figure]")).toBeNull();
		expect(englishIn(page)).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});
});

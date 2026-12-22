// Commitments on its Malay address (#218): the page, the picker, the forms, the errors, the lists,
// editing and the inline confirmation in Malay, and no English from the wording modules left on
// the page; and what's left after commitments (#219). Every expected word is typed here from docs/research/commitments-copy.md, as in
// CommitmentsScreen.test.tsx. React Aria keeps the table it first reads for the page's life, so
// this file gives it the Malay one first, as src/main.tsx does on a Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubResizableWidth } from "#/design-system/test/width";
import {
	NAMED_BUREAUS_AND_LENDERS,
	recordState,
	TELLS_THE_PERSON,
} from "#/guides/test/names";
import { getRouter } from "#/router";
import { salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { FSR_2024_H1, PIDM_DSR } from "./sources";
import { clearCommitments, commitmentsStorageKey } from "./storage";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clearCommitments();
	localStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each part apart from the next. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const part of copy.querySelectorAll(
		"span, p, li, div, h1, h2, h3, label, button",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};

/** A row as it reads without its CCRIS tag, which the #226 tests read on their own. */
const untagged = (row: Element) => {
	const copy = row.cloneNode(true) as Element;
	for (const tag of copy.querySelectorAll("[data-ccris-tag]")) tag.remove();
	return read(copy);
};

async function visit(path = "/ms/commitments") {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return view;
}

/**
 * PIDM's English title, which its Malay source note quotes as it is and says so: PIDM has no Malay
 * page (malay-wording.test's ENGLISH_TITLES_IN_MALAY).
 */
const QUOTED_IN_ENGLISH = new Set(["commitments.DSR.sources.pidm"]);

/** Every English string of two words or more that differs from its Malay one. */
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words &&
				!QUOTED_IN_ENGLISH.has(path) &&
				/\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);
const englishIn = (page: string) => {
	expect(ENGLISH.length).toBeGreaterThan(500);
	return ENGLISH.filter((words) => page.includes(words));
};

const sheet = () => screen.getByRole("dialog");
const LOANS = "Pinjaman dan kredit";
const PAYMENTS = "Bayaran bulanan lain";

async function pick(user: ReturnType<typeof userEvent.setup>, kind: string) {
	await user.click(screen.getByRole("button", { name: "Tambah komitmen" }));
	await user.click(within(sheet()).getByRole("button", { name: kind }));
	return sheet();
}

/** Each kind's name example (#437), by the kind's Malay name on the picker. */
const NAME_EXAMPLES: Record<string, string> = {
	"Pinjaman rumah": "Rumah keluarga",
	"Kad kredit": "Kad barang dapur",
	"PTPTN atau pinjaman pendidikan": "Pinjaman ijazah",
	"Beli sekarang, bayar kemudian": "Telefon baharu",
	"Pinjaman lain": "Pinjaman koperasi",
	Sewa: "Bilik dekat tempat kerja",
	"Bayaran tetap lain": "Yuran gim",
};

describe("Commitments in Malay (#218)", () => {
	it("the page: title, h1, intro, privacy line, empty state and the header's Komitmen", async () => {
		const { container } = await visit();
		expect(document.title).toBe(
			"Komitmen anda: pinjaman dan bayaran bulanan · Petawang",
		);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Komitmen anda",
		);
		const page = read(container);
		for (const line of [
			"Pinjaman dan bayaran bulanan lain anda, serta baki gaji bersih selepas semuanya dibayar.",
			"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana.",
			"Belum ada apa-apa. Tambah pinjaman, kad kredit atau bayaran yang anda buat setiap bulan.",
			"Tidak pasti apa yang anda berhutang? Laporan CCRIS daripada Bank Negara Malaysia menyenaraikan pinjaman yang direkodkan oleh bank, dan boleh disemak secara percuma di eCCRIS.",
		])
			expect(page.replaceAll("⁠", "")).toContain(line);
		const nav = within(screen.getByRole("banner")).getByRole("navigation", {
			name: "Halaman",
		});
		expect(
			within(nav)
				.getAllByRole("link")
				.map((a) => [a.textContent, a.getAttribute("href")]),
		).toEqual([
			["Gaji", "/ms/salary"],
			["Peta anda", "/ms/map"],
		]);
		// Komitmen is under Alatan (#324), which is marked, as this page is one of its tools.
		const tools = within(nav).getByRole("button", { name: "Alatan" });
		expect(tools).toHaveAttribute("data-current", "true");
		expect(tools).toHaveAccessibleDescription(
			"Halaman ini ada dalam senarai ini",
		);
		expect(englishIn(page)).toEqual([]);
		// Nothing listed, so no line to Tax relief: there are no commitments for it to be about (#333).
		expect(page).not.toContain("Pelepasan cukai.");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the picker: both groups with their DSR notes and each kind's example", async () => {
		await visit();
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Tambah komitmen" }));
		const dialog = sheet();
		expect(dialog).toHaveAccessibleName("Tambah komitmen");
		const text = read(dialog);
		for (const line of [
			"Apakah jenis komitmen ini?",
			"Pinjaman dan kredit Dikira dalam nisbah khidmat hutang (DSR) anda.",
			"Bayaran bulanan lain Tidak dikira dalam DSR.",
			"Pinjaman rumah Pembiayaan perumahan",
			"Pinjaman kereta atau motosikal Sewa beli",
			"Pinjaman peribadi Pembiayaan peribadi, pinjaman tunai",
			"Kad kredit Termasuk kad caj",
			"Beli sekarang, bayar kemudian Bayar ansuran semasa membeli",
			"PTPTN atau pinjaman pendidikan Pinjaman dan pembiayaan pendidikan",
			"Pinjaman lain Koperasi, keluarga atau pinjaman lain",
			"Sewa Bilik, rumah atau kedai",
			"Insurans atau takaful Hayat, perubatan, kenderaan",
			"Bayaran tetap lain Asuhan anak, sara keluarga, langganan",
			"Batal",
		])
			expect(text).toContain(line);
		expect(
			within(dialog).getByRole("button", { name: "Kad kredit" }),
		).toHaveAccessibleDescription("Termasuk kad caj");
		expect(
			within(dialog).getByRole("button", { name: "Tutup" }),
		).toBeInTheDocument();
		expect(englishIn(text)).toEqual([]);
	});

	it.each([
		["Pinjaman rumah", "Tambah pinjaman rumah", "Ansuran bulanan"],
		[
			"Kad kredit",
			"Tambah kad kredit",
			"Jumlah terhutang dalam penyata terkini",
		],
		[
			"PTPTN atau pinjaman pendidikan",
			"Tambah PTPTN atau pinjaman pendidikan",
			"Ansuran bulanan",
		],
		[
			"Beli sekarang, bayar kemudian",
			"Tambah beli sekarang, bayar kemudian",
			"Jumlah setiap bayaran",
		],
		["Pinjaman lain", "Tambah pinjaman lain", "Jumlah setiap bulan"],
		["Sewa", "Tambah sewa", "Jumlah setiap bulan"],
		["Bayaran tetap lain", "Tambah bayaran tetap lain", "Jumlah"],
	])(
		"%s: the form's title and its required number",
		async (kind, title, label) => {
			await visit();
			const form = await pick(userEvent.setup(), kind);
			expect(form).toHaveAccessibleName(title);
			expect(within(form).getAllByRole("textbox")[0]).toHaveAccessibleName(
				label,
			);
			expect(
				within(form).getByRole("textbox", { name: "Nama (pilihan)" }),
			).toHaveAccessibleDescription(
				`Untuk rujukan anda sahaja, contohnya "${NAME_EXAMPLES[kind]}". Sehingga 40 aksara.`,
			);
			expect(
				within(form).getByRole("button", { name: "Kembali ke jenis komitmen" }),
			).toBeInTheDocument();
			expect(englishIn(read(form))).toEqual([]);
		},
	);

	it("the hints: house, card, PTPTN and other regular payment", async () => {
		await visit();
		const user = userEvent.setup();
		const hints: [string, string][] = [
			[
				"Pinjaman rumah",
				"Jumlah yang anda bayar setiap bulan, seperti dalam penyata.",
			],
			[
				"Kad kredit",
				"Dikira sebagai bayaran minimum: 5% daripada jumlah terhutang atau RM 50.00, mengikut mana yang lebih tinggi. Ini anggaran. Ansuran pelan bayaran mudah ditambah di atasnya.",
			],
			[
				"PTPTN atau pinjaman pendidikan",
				"Bayaran balik bulanan anda, termasuk ujrah 1%. Jika dipotong daripada gaji, masukkan jumlah yang sama.",
			],
			[
				"Bayaran tetap lain",
				"Bayaran tetap yang anda setuju untuk terus dibuat. Perbelanjaan harian seperti makanan dan minyak tidak dikira di sini.",
			],
		];
		for (const [kind, hint] of hints) {
			const form = await pick(user, kind);
			expect(read(form)).toContain(hint);
			// The card's figure shows its source and date (CLAUDE.md), the other kinds none.
			const source = within(form).queryByText(/^Sumber:/);
			if (kind === "Kad kredit")
				expect(norm(source?.textContent ?? "")).toBe(
					"Sumber: BNM, dokumen dasar Kad Kredit dan Kad Kredit-i, 19 Disember 2025. RM 50.00 diambil daripada contoh pengiraannya.",
				);
			else expect(source).toBeNull();
			await user.click(within(form).getByRole("button", { name: "Batal" }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		}
	});

	it.each([
		["", "Sila masukkan jumlahnya"],
		["0", "Sila masukkan jumlah melebihi RM 0.00"],
		["1000000.01", "Sila masukkan jumlah sehingga RM 1,000,000.00"],
	])("%j: the error starts with Sila", async (typed, error) => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Sewa");
		if (typed) await user.type(within(form).getAllByRole("textbox")[0], typed);
		await user.click(
			within(form).getByRole("button", { name: "Simpan komitmen" }),
		);
		expect(norm(within(form).getByText(/^Sila/).textContent ?? "")).toBe(error);
	});

	it("the lists, editing and the inline confirmation", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		let form = await pick(user, "Pinjaman kereta atau motosikal");
		await user.type(within(form).getAllByRole("textbox")[0], "706.70");
		await user.type(
			within(form).getByRole("textbox", { name: "Nama (pilihan)" }),
			"Myvi",
		);
		await user.click(
			within(form).getByRole("button", { name: "Simpan komitmen" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		form = await pick(user, "Sewa");
		await user.type(within(form).getAllByRole("textbox")[0], "900");
		await user.click(
			within(form).getByRole("button", { name: "Simpan komitmen" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		const list = (name: string) => screen.getByRole("region", { name });
		expect(read(list(LOANS))).toBe(
			"Pinjaman dan kredit Myvi Pinjaman kereta atau motosikal Tersenarai dalam CCRIS RM 706.70 Jumlah sebulan RM 706.70 1 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Sewa RM 900.00 Jumlah sebulan RM 900.00",
		);
		expect(read(container)).toContain("Disimpan pada peranti ini.");
		expect(localStorage.getItem(commitmentsStorageKey)).not.toBeNull();
		expect(englishIn(read(container))).toEqual([]);
		// At the page's foot, one line to Tax relief, in Malay, to the Malay page (#333).
		const foot = screen.getByRole("main").lastElementChild as HTMLElement;
		expect(read(foot)).toBe(
			"Sesetengah komitmen ini mungkin dikira untuk pelepasan cukai. Lihat Pelepasan cukai.",
		);
		expect(
			within(foot).getByRole("link", { name: "Pelepasan cukai" }),
		).toHaveAttribute("href", "/ms/tax-relief");

		await user.click(screen.getByRole("button", { name: "Edit sewa" }));
		form = sheet();
		expect(form).toHaveAccessibleName("Edit sewa");
		expect(read(form)).toContain(
			"Untuk menukar jenis, buang yang ini dan tambah yang baharu.",
		);
		expect(
			within(form).getByRole("button", { name: "Simpan perubahan" }),
		).toBeInTheDocument();
		await user.click(
			within(form).getByRole("button", { name: "Buang komitmen ini" }),
		);
		const question = within(form).getByRole("group", { name: "Buang sewa?" });
		expect(
			within(question)
				.getAllByRole("button")
				.map((b) => b.textContent),
		).toEqual(["Buang", "Kekalkan"]);
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		await user.click(within(question).getByRole("button", { name: "Buang" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Jumlah sebulan RM 0.00",
		);
		expect(
			screen.getByRole("button", { name: "Edit Myvi" }),
		).toBeInTheDocument();
	});

	it("a full list: the message in place of Tambah komitmen", async () => {
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: Array.from({ length: 20 }, (_, i) => ({
					id: i + 1,
					kind: "rent",
					amount: 10_000,
					name: "",
					enteredIn: "2026-12",
				})),
			}),
		);
		await visit();
		expect(
			screen.getByText(
				"Anda sudah menambah 20 baris, had maksimum senarai ini. Buang satu untuk menambah yang lain.",
			),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Tambah komitmen" }),
		).toBeNull();
	});
});

/** Saved Salary details: RM 5,000.00 at 30, single, gives RM 4,268.20 take-home on 2026 rules. */
const savedSalary = (salary = 500_000) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
		}),
	);
const savedLines = (
	lines: { kind: string; amount: number; [detail: string]: unknown }[],
) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
		}),
	);
const HERO = "Baki selepas komitmen sebulan";
const hero = () => screen.getByRole("region", { name: HERO });
const bar = (alternative: string) =>
	within(hero()).getByRole("img", {
		name: (name) => norm(name) === alternative,
	});

describe("Commitments in Malay: what's left after them (#219)", () => {
	it("the figure, the line under it, the bar's text, the legend and the rules line", async () => {
		savedSalary();
		savedLines([
			{ kind: "car", amount: 70_670 },
			{ kind: "ptptn", amount: 17_813 },
			{ kind: "card", amount: 300_000 },
			{ kind: "bnpl", amount: 12_000 },
			{ kind: "rent", amount: 90_000 },
			{ kind: "insurance", amount: 10_000 },
		]);
		const { container } = await visit();
		expect(
			screen.getByRole("heading", { level: 2, name: HERO }),
		).toBeInTheDocument();
		expect(hero().querySelector('[data-figure="left-after"]')).toHaveAttribute(
			"data-sen",
			"211337",
		);
		const text = read(hero());
		for (const line of [
			"Daripada gaji bersih RM 4,268.20, selepas komitmen RM 2,154.83",
			"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan.",
		])
			expect(text).toContain(line);
		expect(
			bar(
				"Daripada gaji bersih RM 4,268.20: pinjaman dan kredit RM 1,154.83 (27.06%), bayaran bulanan lain RM 1,000.00 (23.43%), baki RM 2,113.37 (49.51%).",
			),
		).toBeInTheDocument();
		expect(within(hero()).getAllByRole("listitem").map(read)).toEqual([
			"Pinjaman dan kredit RM 1,154.83 · 27.06% 27.06% daripada gaji bersih",
			"Bayaran bulanan lain RM 1,000.00 · 23.43% 23.43% daripada gaji bersih",
			"Baki selepas semua ini RM 2,113.37 · 49.51% 49.51% daripada gaji bersih",
		]);
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("commitments above take-home, stated as an amount", async () => {
		// RM 1,700.00 gives RM 1,489.10 take-home.
		savedSalary(170_000);
		savedLines([
			{ kind: "house", amount: 150_000 },
			{ kind: "rent", amount: 50_000 },
		]);
		const { container } = await visit();
		expect(read(hero())).toContain(
			"Komitmen anda RM 510.90 sebulan lebih daripada gaji bersih.",
		);
		expect(
			bar(
				"Daripada gaji bersih RM 1,489.10: pinjaman dan kredit RM 1,500.00 (100.73%), bayaran bulanan lain RM 500.00 (33.58%), baki -RM 510.90 (-34.31%).",
			),
		).toBeInTheDocument();
		expect(englishIn(read(container))).toEqual([]);
	});

	it("no salary saved: Masukkan gaji untuk membandingkan, linking to Salary's details form", async () => {
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		expect(screen.queryByRole("region", { name: HERO })).toBeNull();
		const card = screen.getByRole("region", {
			name: "Masukkan gaji untuk membandingkan",
		});
		expect(read(card)).toContain(
			"Komitmen anda disenaraikan bersama jumlahnya. Masukkan gaji untuk melihat baki selepas semuanya dibayar.",
		);
		expect(
			within(card).getByRole("link", { name: "Masukkan gaji" }),
		).toHaveAttribute("href", "/ms/salary#edit");
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("Commitments in Malay: DSR and NDI (#220)", () => {
	const DSR = "Nisbah khidmat hutang (DSR)";
	const NDI = "Pendapatan boleh guna bersih (NDI)";
	const card = (name: string) => screen.getByRole("region", { name });

	it("the worked example: the DSR card, its scale's text and its sources; the NDI card", async () => {
		savedSalary();
		savedLines([
			{ kind: "car", amount: 70_670 },
			{ kind: "ptptn", amount: 17_813 },
			{ kind: "card", amount: 300_000 },
			{ kind: "bnpl", amount: 12_000 },
			{ kind: "rent", amount: 90_000 },
			{ kind: "insurance", amount: 10_000 },
		]);
		const { container } = await visit();
		const dsr = card(DSR);
		expect(read(dsr)).toBe(
			[
				DSR,
				"27.06%",
				"27.06% daripada gaji bersih anda digunakan untuk pinjaman dan kredit.",
				"Di bawah garis DSR tinggi 60% BNM",
				"27.06% BNM 60% PIDM 30% hingga 40%",
				'Menurut PIDM, perbadanan insurans deposit Malaysia, DSR antara 30% hingga 40% adalah "wajar" (perkataan PIDM dalam bahasa Inggeris: advisable). Ini bukan had pinjaman: setiap pemberi pinjaman menetapkan hadnya sendiri.',
				"Pemberi pinjaman biasanya mengiranya berdasarkan pinjaman dalam laporan CCRIS anda.",
				"Cara ia dikira",
				"Pinjaman dan kredit sebulan (RM 1,154.83) dibahagi dengan gaji bersih (RM 4,268.20). Gaji bersih ialah gaji selepas KWSP, PERKESO, SIP dan PCB, kerana BNM dan PIDM menggunakan pendapatan bersih. Bayaran bulanan lain tidak dikira.",
				// Each source as Salary's and Your map's (PM220-2): `read` spaces out the link.
				'Sumber: BNM, Tinjauan Kestabilan Kewangan, separuh pertama 2024, rencana "Looking Beyond DSR" (dibuka dalam tab baharu) . Disemak 10 Disember 2026.',
				'Sumber: PIDM, "What is debt service ratio?" (dalam bahasa Inggeris) (dibuka dalam tab baharu) . Disemak 10 Disember 2026.',
			].join(" "),
		);
		expect(
			within(dsr).getByRole("img", {
				name: "27.06% daripada gaji bersih anda digunakan untuk pinjaman dan kredit. BNM 60%. PIDM 30% hingga 40%.",
			}),
		).toBeInTheDocument();
		expect(read(card(NDI))).toBe(
			[
				NDI,
				"RM 3,113.37",
				"RM 3,113.37 sebulan berbaki selepas pinjaman dan kredit.",
				"Di luar kumpulan yang ditandakan oleh analisis BNM",
				"Cara ia dikira",
				'Gaji bersih (RM 4,268.20) tolak pinjaman dan kredit sebulan (RM 1,154.83). Ini ukuran Bank Negara Malaysia, jadi bayaran bulanan lain seperti sewa tidak ditolak. Itu dikira dalam "Baki selepas komitmen".',
				"BNM juga menyatakan bahawa RM 1,000 jauh lebih rendah daripada perbelanjaan yang digariskan oleh Belanjawanku KWSP (2023) bagi seorang bujang di bandar besar: RM 1,840 hingga RM 2,440 sebulan. Jumlah itu untuk seorang sahaja, bukan seisi rumah. Belanjawanku juga mempunyai angka bagi jenis isi rumah yang berbeza.",
				"Pemberi pinjaman menetapkan NDI minimum masing-⁠masing. Itu amalan mereka, bukan penanda aras.",
				"Sumber: BNM, Tinjauan Kestabilan Kewangan, separuh pertama 2024 (dibuka dalam tab baharu) . Disemak 10 Disember 2026.",
			].join(" "),
		);
		// Each links to its source, in a new tab: BNM's box and PIDM's page, which have no Malay text.
		expect(
			[card(DSR), card(NDI)]
				.flatMap((region) => within(region).getAllByRole("link"))
				.map((link) => [
					link.getAttribute("href"),
					link.getAttribute("target"),
				]),
		).toEqual([
			[FSR_2024_H1.href.ms, "_blank"],
			[PIDM_DSR.href.ms, "_blank"],
			[FSR_2024_H1.href.ms, "_blank"],
		]);
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("above 60% with NDI under RM 1,000: both concern sides, with what BNM found", async () => {
		savedSalary(170_000);
		savedLines([
			{ kind: "house", amount: 150_000 },
			{ kind: "rent", amount: 50_000 },
		]);
		const { container } = await visit();
		expect(read(card(DSR))).toContain(
			"Melebihi garis DSR tinggi 60% BNM 100.73% BNM 60% PIDM 30% hingga 40% Ujian tekanan BNM mendapati peminjam dengan DSR melebihi 60% sehingga 5.5 kali lebih berkemungkinan gagal membayar dalam kemelesetan yang teruk.",
		);
		// Below zero, by how much, as the hero says it (PM220-1, draft): never "-RM 10.90 … berbaki".
		expect(read(card(NDI))).not.toContain("berbaki");
		expect(read(card(NDI))).toContain(
			"Pinjaman dan kredit anda RM 10.90 sebulan lebih daripada gaji bersih. Di bawah RM 1,000 dengan DSR melebihi 60%, gandingan yang ditandakan oleh analisis BNM Dalam analisis BNM, pinjaman milik peminjam yang mempunyai kedua-⁠duanya lebih berkemungkinan tertunggak atau memerlukan bantuan bayaran balik dalam tempoh 12 bulan.",
		);
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("NDI under RM 1,000 alone: the neutral line", async () => {
		savedSalary(170_000);
		savedLines([{ kind: "personal", amount: 60_000 }]);
		const { container } = await visit();
		expect(read(card(DSR))).toContain("Di bawah garis DSR tinggi 60% BNM");
		expect(read(card(NDI))).toContain(
			"RM 889.10 sebulan berbaki selepas pinjaman dan kredit. Analisis BNM melihat NDI di bawah RM 1,000 bersama DSR melebihi 60%.",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("no loans and credit: Tambah pinjaman atau kad untuk melihat DSR anda", async () => {
		savedSalary();
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		expect(read(card(DSR))).toBe(
			`${DSR} Tambah pinjaman atau kad untuk melihat DSR anda.`,
		);
		expect(screen.queryByRole("region", { name: NDI })).toBeNull();
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("Commitments in Malay: card, BNPL, insurance, other payments and zakat (#221)", () => {
	const list = (name: string) => screen.getByRole("region", { name });
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: "Simpan komitmen" }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	const noJoiner = (text: string) => text.replaceAll("\u2060", "");

	it("a card: Bulan penyata in Malay months, and its fact", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Kad kredit");
		const month = within(form).getByRole("button", { name: /Bulan penyata$/ });
		expect(month).toHaveTextContent("Disember 2026");
		await user.click(month);
		expect(
			screen.getAllByRole("option").map((o) => norm(o.textContent ?? "")),
		).toEqual([
			"Disember 2026",
			"November 2026",
			"Oktober 2026",
			"September 2026",
			"Ogos 2026",
			"Julai 2026",
			"Jun 2026",
			"Mei 2026",
			"April 2026",
			"Mac 2026",
			"Februari 2026",
			"Januari 2026",
		]);
		await user.click(screen.getByRole("option", { name: "Ogos 2026" }));
		await user.type(within(form).getAllByRole("textbox")[0], "3000");
		expect(englishIn(read(form))).toEqual([]);
		await save(user, form);
		await closed();
		expect(read(list(LOANS))).toBe(
			// An August statement is 4 months old in December: its note, in Malay (#223).
			"Pinjaman dan kredit Kad kredit Minimum: 5% daripada RM 3,000.00 · Penyata Ogos 2026 Tersenarai dalam CCRIS Penyata Ogos 2026. Penyata yang lebih baharu mungkin menunjukkan jumlah berbeza. RM 150.00 Jumlah sebulan RM 150.00 1 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("BNPL: Baki bayaran, Kekerapan, the two-weekly note and its error", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Beli sekarang, bayar kemudian");
		const often = within(form).getByRole("radiogroup", { name: "Kekerapan" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Bulanan", "Setiap dua minggu"]);
		await user.type(within(form).getAllByRole("textbox")[0], "120");
		await user.click(
			within(often).getByRole("radio", { name: "Setiap dua minggu" }),
		);
		expect(read(form)).toContain("Dikira sebagai RM 260.00 sebulan.");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan baki bayaran sebagai nombor bulat, dari 1 hingga 60",
		);
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(form)).toHaveNoViolations();
		await user.type(
			within(form).getByRole("textbox", { name: "Baki bayaran" }),
			"4",
		);
		// 4 payments left are paid in 2 months: RM 480.00 over 2, under the average (#446).
		expect(read(form)).toContain("Dikira sebagai RM 240.00 sebulan.");
		await save(user, form);
		await closed();
		expect(read(list(LOANS))).toBe(
			"Pinjaman dan kredit Beli sekarang, bayar kemudian Tinggal 4 bayaran Mungkin tiada dalam CCRIS RM 240.00 Jumlah sebulan RM 240.00 0 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
	});

	it("insurance yearly, and an other payment with Untuk apa", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		let form = await pick(user, "Insurans atau takaful");
		const often = within(form).getByRole("radiogroup", { name: "Kekerapan" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Setiap bulan", "Setiap tahun"]);
		await user.type(within(form).getAllByRole("textbox")[0], "1200");
		await user.click(
			within(often).getByRole("radio", { name: "Setiap tahun" }),
		);
		expect(read(form)).toContain("Dikira sebagai RM 100.00 sebulan.");
		await save(user, form);
		await closed();

		form = await pick(user, "Bayaran tetap lain");
		await user.click(within(form).getByRole("button", { name: /Untuk apa$/ }));
		expect(
			screen
				.getAllByRole("option")
				.map((o) => noJoiner(norm(o.textContent ?? ""))),
		).toEqual([
			"Zakat yang dibayar sendiri",
			"Asuhan anak atau yuran sekolah",
			"Sara keluarga",
			"Utiliti dan telefon",
			"Langganan",
			"Cukai jalan",
			"Caj hartanah",
			"Lain-lain",
		]);
		await user.click(screen.getByRole("option", { name: "Cukai jalan" }));
		expect(englishIn(read(form))).toEqual([]);
		await user.type(within(form).getAllByRole("textbox")[0], "90");
		await save(user, form);
		await closed();
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Insurans atau takaful RM 1,200.00 setahun, dikira sebagai RM 100.00 sebulan RM 100.00 Bayaran tetap lain RM 90.00 Jumlah sebulan RM 190.00",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("Salary's zakat: one line linking to Gaji, and Zakat yang dibayar sendiri hidden", async () => {
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({
				salary: 500_000,
				age: 30,
				status: "single",
				children: 0,
				skbbk: true,
				zakat: true,
				wifeDeduction: false,
				savedOn: "2026-06-05",
			}),
		);
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Sewa RM 900.00 Zakat, daripada pecahan gaji anda Ubah di halaman Gaji RM 86.25 Jumlah sebulan RM 986.25",
		);
		expect(
			within(list(PAYMENTS)).getByRole("link", {
				name: "Ubah di halaman Gaji",
			}),
		).toHaveAttribute("href", "/ms/salary");
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		const user = userEvent.setup();
		const form = await pick(user, "Bayaran tetap lain");
		await user.click(within(form).getByRole("button", { name: /Untuk apa$/ }));
		expect(
			screen.queryByRole("option", { name: "Zakat yang dibayar sendiri" }),
		).toBeNull();
	});
});

describe("Commitments in Malay: how interest is charged and loan details (#222)", () => {
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: "Simpan komitmen" }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	const noJoiner = (text: string) => text.replaceAll("⁠", "");
	const field = (form: HTMLElement, name: string) =>
		within(form).getByRole("textbox", { name });

	it("a car loan: Bagaimana faedah dikira?, Atas baki first, the hint, Apa bezanya? and a flat rate", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Pinjaman kereta atau motosikal");
		const group = within(form).getByRole("radiogroup", {
			name: "Bagaimana faedah dikira?",
		});
		const [balance, flat] = within(group).getAllByRole("radio");
		const HINT =
			"Pinjaman yang ditandatangani sebelum Jun 2026 biasanya berkadar rata. Perjanjian atau Lembaran Penjelasan Produk anda menyatakannya.";
		expect(balance).toHaveAccessibleName("Atas baki");
		expect(balance).toBeChecked();
		expect(balance).toHaveAccessibleDescription(
			`Faedah dikira atas jumlah yang belum dibayar sahaja, jadi ia berkurang apabila anda membayar. Peraturan bagi pinjaman kereta baharu sejak Jun 2026. ${HINT}`,
		);
		expect(flat).toHaveAccessibleName("Kadar rata");
		await user.click(
			within(form).getByRole("button", { name: "Apa bezanya?" }),
		);
		expect(read(form)).toContain(
			"Bagi RM 50,000.00 selama 7 tahun, kadar rata 3.00% mengenakan faedah RM 10,500.00, iaitu lebih kurang 5.57% setahun atas baki. Jika pinjaman dijelaskan awal, pinjaman kadar rata memberi rebat yang dikira dengan Peraturan 78, jadi jumlah yang dijimatkan lebih kecil berbanding pinjaman atas baki.",
		);
		// The Malay guide (#225), in a new tab.
		const guide = within(form).getByRole("link", {
			name: "Baca cara faedah pinjaman dikira (dibuka dalam tab baharu)",
		});
		expect(guide).toHaveAttribute("href", "/ms/interest");
		expect(guide).toHaveAttribute("target", "_blank");
		await user.click(flat);
		expect(flat).toHaveAccessibleDescription(
			"Faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman. Kebanyakan pinjaman kereta yang ditandatangani sebelum Jun 2026.",
		);
		await user.type(within(form).getAllByRole("textbox")[0], "720.24");
		const rate = field(form, "Kadar rata setahun (pilihan)");
		const months = field(form, "Tempoh perjanjian dalam bulan (pilihan)");
		await user.type(rate, "31");
		await save(user, form);
		expect(read(form)).toContain("Sila masukkan kadar dari 0.01% hingga 30%");
		await user.clear(rate);
		await user.type(rate, "3");
		// A rate without its months (#453).
		expect(read(form)).toContain(
			"Masukkan tempoh perjanjian dalam bulan untuk melihat kadar itu setahun atas baki.",
		);
		await user.type(months, "500");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan tempoh perjanjian sebagai nombor bulat, dari 1 hingga 420 bulan",
		);
		await user.clear(months);
		await user.type(months, "84");
		expect(read(form)).toContain("Itu lebih kurang 5.57% setahun atas baki.");
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		expect(read(screen.getByRole("region", { name: LOANS }))).toBe(
			"Pinjaman dan kredit Pinjaman kereta atau motosikal Kadar rata 3.00% Tersenarai dalam CCRIS RM 720.24 Jumlah sebulan RM 720.24 1 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("a personal loan: its lines, with January 2027 for banks", async () => {
		await visit();
		const form = await pick(userEvent.setup(), "Pinjaman peribadi");
		const [balance, flat] = within(
			within(form).getByRole("radiogroup", {
				name: "Bagaimana faedah dikira?",
			}),
		).getAllByRole("radio");
		expect(balance).toHaveAccessibleDescription(
			"Faedah dikira atas jumlah yang belum dibayar sahaja, jadi ia berkurang apabila anda membayar. Bank tidak boleh menawarkan pinjaman peribadi kadar rata mulai Januari 2027.",
		);
		expect(flat).toHaveAccessibleDescription(
			"Faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman. Biasa bagi pinjaman lama, serta pinjaman koperasi dan pemberi pinjam wang.",
		);
	});

	it("Tambah butiran pinjaman (pilihan): baki bulan, baki terhutang, Islam atau konvensional, and who lends", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Pinjaman lain");
		const toggle = within(form).getByRole("button", {
			name: "Tambah butiran pinjaman (pilihan)",
		});
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		await user.click(toggle);
		expect(read(form)).toContain(
			"Dengan butiran ini, baris ini dikira hingga bulan terakhirnya.",
		);
		const left = field(form, "Baki bulan");
		expect(left).toHaveAccessibleDescription(
			"Ada pada penyata terkini, atau tempoh dalam perjanjian tolak bulan yang sudah dibayar.",
		);
		const contract = within(form).getByRole("radiogroup", {
			name: "Islam atau konvensional? (pilihan)",
		});
		expect(
			within(contract)
				.getAllByRole("radio")
				.map((r) => norm(r.closest("label")?.textContent ?? "")),
		).toEqual(["Islam", "Konvensional", "Tidak pasti"]);
		await user.click(
			within(form).getByRole("button", {
				name: /Pemberi pinjaman \(pilihan\)$/,
			}),
		);
		expect(
			screen
				.getAllByRole("option")
				.map((o) => noJoiner(norm(o.textContent ?? ""))),
		).toEqual([
			"Koperasi",
			"Pemberi pinjam wang berlesen",
			"Keluarga atau kawan",
			"Lain-lain",
		]);
		await user.click(screen.getByRole("option", { name: "Koperasi" }));
		await user.type(within(form).getAllByRole("textbox")[0], "200");
		await user.type(field(form, "Baki yang masih terhutang (pilihan)"), "5000");
		expect(read(form)).toContain(
			"Anda memasukkan jumlah bulanan, jadi jumlah itu yang dikira.",
		);
		await user.type(left, "421");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan baki bulan sebagai nombor bulat, dari 1 hingga 420",
		);
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(form)).toHaveNoViolations();
		await user.clear(left);
		await user.type(left, "24");
		// The amount still owed's own limit (PM222-3, draft).
		const owed = field(form, "Baki yang masih terhutang (pilihan)");
		await user.clear(owed);
		await user.type(owed, "10000000.01");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan baki terhutang sehingga RM 10,000,000.00",
		);
		expect(englishIn(read(form))).toEqual([]);
		await user.clear(owed);
		await user.type(owed, "10000000");
		await save(user, form);
		await closed();
	});
});

// #223 in Malay: the countdown fact, an ended line with Buang and Masih membayar, the reminders,
// Buang semua komitmen and the blocked note, every word from copy §6 and §11 (the note's second
// sentence a draft), and no English.
describe("Commitments in Malay: keeping the list current (#223)", () => {
	const list = (name: string) => screen.getByRole("region", { name });
	const rowsOf = (name: string) =>
		within(list(name)).queryAllByRole("listitem").map(untagged);
	const button = (name: string) => screen.getByRole("button", { name });

	it("the countdown, an ended line, Masih membayar and Buang, in Malay", async () => {
		savedLines([
			{
				kind: "car",
				amount: 70_670,
				name: "Myvi",
				monthsLeft: 3,
				enteredIn: "2026-11",
			},
			{ kind: "ptptn", amount: 17_813, monthsLeft: 2, enteredIn: "2026-07" },
			{
				kind: "bnpl",
				amount: 12_000,
				paymentsLeft: 6,
				often: "fortnightly",
				enteredIn: "2026-11",
			},
		]);
		const { container } = await visit();
		expect(rowsOf(LOANS)).toEqual([
			"Myvi Pinjaman kereta atau motosikal Tamat Januari 2027 RM 706.70",
			"PTPTN atau pinjaman pendidikan Dijadual tamat pada Ogos 2026 Tidak dikira dalam jumlah sejak itu. Buang Masih membayar RM 178.13",
			// 4 payments left this month, paid in 2 months (#446).
			"Beli sekarang, bayar kemudian Tinggal 4 bayaran RM 240.00",
		]);
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		// Both actions are told apart by the line's name, in Malay, never "Edit …" (QA223-3).
		for (const name of ["Buang", "Masih membayar"])
			expect(button(name)).toHaveAccessibleDescription(
				"PTPTN atau pinjaman pendidikan",
			);
		const user = userEvent.setup();
		await user.click(button("Buang"));
		const question = screen.getByRole("group", {
			name: "Buang PTPTN atau pinjaman pendidikan?",
		});
		await waitFor(() =>
			expect(
				within(question).getByRole("button", { name: "Kekalkan" }),
			).toHaveFocus(),
		);
		await user.click(
			within(question).getByRole("button", { name: "Kekalkan" }),
		);
		await user.click(button("Masih membayar"));
		const form = sheet();
		expect(
			within(form).getByRole("textbox", { name: "Baki bulan" }),
		).toHaveValue("");
		// Focus starts at months left (QA223-4).
		await waitFor(() =>
			expect(
				within(form).getByRole("textbox", { name: "Baki bulan" }),
			).toHaveFocus(),
		);
		expect(englishIn(read(form))).toEqual([]);
		await user.type(
			within(form).getByRole("textbox", { name: "Baki bulan" }),
			"6",
		);
		await user.click(
			within(form).getByRole("button", { name: "Simpan perubahan" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rowsOf(LOANS)[1]).toBe(
			"PTPTN atau pinjaman pendidikan Tamat Mei 2027 RM 178.13",
		);
	});

	it("the reminders: a line with no end after 6 months, and a card's statement 2 months old", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000, enteredIn: "2026-06" },
			{ kind: "card", amount: 300_000, statement: "2026-08" },
		]);
		const { container } = await visit();
		expect(rowsOf(PAYMENTS)).toEqual([
			"Sewa Dimasukkan pada Jun 2026. Masih sama? RM 900.00",
		]);
		expect(rowsOf(LOANS)).toEqual([
			"Kad kredit Minimum: 5% daripada RM 3,000.00 · Penyata Ogos 2026 Penyata Ogos 2026. Penyata yang lebih baharu mungkin menunjukkan jumlah berbeza. RM 150.00",
		]);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("Buang semua komitmen asks with the count, and clears the list", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000 },
			{ kind: "car", amount: 70_670 },
		]);
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(button("Buang semua komitmen"));
		const question = screen.getByRole("group", {
			name: "Buang kesemua 2 komitmen? Tindakan ini tidak boleh dibatalkan.",
		});
		const keep = within(question).getByRole("button", { name: "Kekalkan" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		await user.click(within(question).getByRole("button", { name: "Buang" }));
		expect(
			JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null"),
		).toEqual({ lines: [], lastId: 2 });
		await waitFor(() => expect(button("Tambah komitmen")).toHaveFocus());
	});

	it("storage blocked: the note in Malay, with what changing the language does", async () => {
		const blocked = () => {
			throw new Error("blocked");
		};
		vi.stubGlobal("localStorage", {
			getItem: blocked,
			setItem: blocked,
			removeItem: blocked,
			clear: () => {},
		});
		try {
			const { container } = await visit();
			const page = read(container);
			expect(page).toContain(
				"Pelayar ini tidak menyimpan butiran, jadi komitmen anda kekal selagi tab ini dibuka sahaja. Jika anda menukar bahasa, halaman ini dimuatkan semula dan komitmen anda akan hilang.",
			);
			expect(englishIn(page)).toEqual([]);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});

// #226 in Malay: the tags, the phone's summary line and guarantor card, the laptop's card, and the
// "Apa itu CCRIS?" explainer as a sheet and inline, every word from copy §7 and §7.1 (the Ya/Tidak
// answers drafts), and no English.
describe("Commitments in Malay: CCRIS (#226)", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});
	const CARD = "Apa yang pemberi pinjaman boleh lihat dalam CCRIS";
	const QUESTION = "Adakah anda penjamin pinjaman orang lain?";
	const GUARANTEED =
		"Pinjaman yang anda jamin juga tersenarai dalam laporan CCRIS anda, walaupun anda tidak membayarnya. Ia tidak dikira di sini.";
	const EXPLAINER = [
		"CCRIS (Sistem Maklumat Rujukan Kredit Pusat) ialah rekod Bank Negara Malaysia tentang pinjaman dan kredit yang diambil daripada bank dan beberapa pemberi pinjaman lain. Bagi setiap satu, rekod ini menyimpan jumlah pinjaman, baki yang belum dibayar, dan sama ada setiap bayaran bulanan dalam 12 bulan lepas dibuat tepat pada masanya.",
		"Ia hanya rekod, bukan senarai hitam dan bukan skor. CCRIS tidak meluluskan atau menolak sesiapa. Setiap pemberi pinjaman membuat keputusan sendiri.",
		"Pemberi pinjaman menyemaknya apabila seseorang memohon pinjaman atau kad kredit.",
		"Sesiapa sahaja boleh melihat laporan sendiri secara percuma di eCCRIS, laman web Bank Negara Malaysia.",
		"Maklumat yang salah dibetulkan oleh pemberi pinjaman yang melaporkannya.",
		"Petawang tidak pernah melihat laporan anda. Petawang hanya menunjukkan jenis pinjaman yang biasanya tersenarai di situ.",
	];
	const LINES = [
		{ kind: "car", amount: 70_670, name: "Myvi" },
		{ kind: "ptptn", amount: 17_813 },
		{ kind: "card", amount: 300_000 },
		{ kind: "bnpl", amount: 12_000 },
		{ kind: "otherLoan", amount: 20_000, lender: "cooperative" },
		{ kind: "rent", amount: 90_000 },
		{ kind: "insurance", amount: 10_000 },
	];
	const list = (name: string) => screen.getByRole("region", { name });
	const tagsIn = (name: string) =>
		within(list(name))
			.queryAllByRole("listitem")
			.map(
				(row) =>
					row.querySelector("[data-ccris-tag] button")?.textContent ?? null,
			);

	it("phones: the tags with their lines, the summary line, the guarantor card, in Malay", async () => {
		savedSalary();
		savedLines(LINES);
		const { container } = await visit();
		expect(tagsIn(LOANS)).toEqual([
			"Tersenarai dalam CCRIS",
			"Tersenarai dalam CCRIS",
			"Tersenarai dalam CCRIS",
			"Mungkin tiada dalam CCRIS",
			"Bergantung pada pemberi pinjaman",
		]);
		expect(tagsIn(PAYMENTS)).toEqual([null, null]);
		const user = userEvent.setup();
		const tags = within(list(LOANS)).getAllByRole("button", {
			expanded: false,
			name: /CCRIS|pemberi pinjaman/,
		});
		for (const tag of [tags[0], tags[3], tags[4]]) await user.click(tag);
		const opened = (tag: HTMLElement) =>
			read(document.getElementById(tag.getAttribute("aria-controls") ?? ""));
		expect(opened(tags[0])).toBe(
			"Pemberi pinjaman yang menyertai CCRIS melaporkan jenis pinjaman ini, bersama rekod bayaran 12 bulan. Apa itu CCRIS?",
		);
		expect(opened(tags[3])).toBe(
			"Pelan daripada bank dilaporkan. Penyedia lain mungkin melapor kepada biro kredit swasta sahaja. Apa itu CCRIS?",
		);
		expect(opened(tags[4])).toBe(
			"Sesetengah pinjaman koperasi tersenarai dalam CCRIS, bergantung pada siapa yang membiayainya. Pinjaman daripada keluarga tidak tersenarai. Apa itu CCRIS?",
		);
		const summary = document.getElementById(
			"commitment-ccris-summary",
		) as HTMLElement;
		expect(list(LOANS).contains(summary)).toBe(true);
		expect(read(summary)).toBe(
			"3 daripada 5 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(
			within(summary).getByRole("link", { name: /^Semak secara percuma/ }),
		).toHaveAttribute("href", "https://eccris.bnm.gov.my/eccris/");
		const group = screen.getByRole("radiogroup", { name: QUESTION });
		expect(
			within(group)
				.getAllByRole("radio")
				.map((radio) => radio.closest("label")?.textContent),
		).toEqual(["Ya", "Tidak"]);
		await user.click(within(group).getByRole("radio", { name: "Ya" }));
		expect(screen.getByText(GUARANTEED)).toBeInTheDocument();
		expect(screen.queryByRole("region", { name: CARD })).toBeNull();
		const page = read(container);
		expect(englishIn(page)).toEqual([]);
		expect(recordState(page)).toEqual([]);
		expect(page).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("phones: Apa itu CCRIS? as a sheet, focus in it and back on Tutup, and Baca panduan penuh to /ms/ccris", async () => {
		savedLines(LINES);
		await visit();
		const user = userEvent.setup();
		const open = within(
			document.getElementById("commitment-ccris-summary") as HTMLElement,
		).getByRole("button", { name: "Apa itu CCRIS?" });
		await user.click(open);
		const dialog = await screen.findByRole("dialog", {
			name: "Apa itu CCRIS?",
		});
		await waitFor(() =>
			expect(dialog.contains(document.activeElement)).toBe(true),
		);
		expect(within(dialog).getByText(EXPLAINER[0])).toBeInTheDocument();
		expect(
			within(dialog)
				.getAllByRole("listitem")
				.map((item) => item.textContent),
		).toEqual(EXPLAINER.slice(1));
		expect(
			within(dialog).getByRole("link", { name: "Baca panduan penuh" }),
		).toHaveAttribute("href", "/ms/ccris");
		expect(englishIn(read(dialog))).toEqual([]);
		expect(recordState(read(dialog))).toEqual([]);
		expect(await axe(dialog)).toHaveNoViolations();
		const closes = within(dialog).getAllByRole("button", { name: "Tutup" });
		await user.click(closes[closes.length - 1]);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(open));
	});

	it("laptops: Apa yang pemberi pinjaman boleh lihat dalam CCRIS, grouped by kind, with the explainer inline", async () => {
		stubResizableWidth(true);
		savedSalary();
		savedLines(LINES);
		const { container } = await visit();
		const card = list(CARD);
		expect(read(card)).toBe(
			[
				CARD,
				"Mengikut jenis pinjaman. Petawang tidak melihat laporan anda.",
				"Apa itu CCRIS?",
				"Tersenarai dalam CCRIS, bersama rekod bayaran 12 bulan",
				"Pinjaman kereta atau motosikal (Myvi)\u00a0· PTPTN atau pinjaman pendidikan\u00a0· Kad kredit",
				"Mungkin tiada",
				"Beli sekarang, bayar kemudian",
				"Pelan daripada bank dilaporkan. Penyedia lain mungkin melapor kepada biro kredit swasta sahaja.",
				"Bergantung pada pemberi pinjaman",
				"Pinjaman lain",
				"Sesetengah pinjaman koperasi tersenarai dalam CCRIS, bergantung pada siapa yang membiayainya. Pinjaman daripada keluarga tidak tersenarai.",
				"Bukan sebahagian daripada CCRIS",
				"Sewa\u00a0· Insurans atau takaful",
				"Sewa, insurans dan bayaran lain bukan pinjaman.",
				"Semak laporan anda secara percuma di eCCRIS (dibuka dalam tab baharu)",
				QUESTION,
				"Ya Tidak",
			]
				.join(" ")
				.replace(/\s+/g, " "),
		);
		expect(document.getElementById("commitment-ccris-summary")).toBeNull();
		const user = userEvent.setup();
		const open = within(card).getByRole("button", { name: "Apa itu CCRIS?" });
		await user.click(open);
		const inline = within(card).getByRole("region", { name: "Apa itu CCRIS?" });
		await waitFor(() =>
			expect(document.activeElement).toBe(
				within(inline).getByRole("heading", { name: "Apa itu CCRIS?" }),
			),
		);
		expect(
			within(inline).getByRole("link", { name: "Baca panduan penuh" }),
		).toHaveAttribute("href", "/ms/ccris");
		await user.click(within(card).getByRole("radio", { name: "Ya" }));
		expect(within(card).getByText(GUARANTEED)).toBeInTheDocument();
		const page = read(container);
		expect(englishIn(page)).toEqual([]);
		expect(recordState(page)).toEqual([]);
		expect(page).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		expect(await axe(container)).toHaveNoViolations();
		await user.click(within(inline).getByRole("button", { name: "Tutup" }));
		await waitFor(() => expect(document.activeElement).toBe(open));
	});
});

describe("Commitments in Malay: where to learn more (#227)", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});
	const TITLE = "Ketahui lebih lanjut";
	const learnMore = () => screen.getByRole("region", { name: TITLE });
	const NEW_TAB = "(dibuka dalam tab baharu)";
	/**
	 * Each body's Malay page where it has one (AKPK's /ms, PIDM's /my, BNM's /bm); PIDM's lists
	 * English articles, so it says so. eCCRIS and FMOS as BNM links them, in both languages.
	 */
	const LINKS = [
		[
			"AKPK, yang ditubuhkan oleh Bank Negara Malaysia, menyediakan khidmat kaunseling percuma tentang pengurusan wang dan hutang.",
			"https://www.akpk.org.my/ms",
		],
		[
			"eCCRIS, daripada Bank Negara Malaysia, memaparkan laporan CCRIS anda secara percuma.",
			"https://eccris.bnm.gov.my/eccris/",
		],
		[
			"Halaman celik kewangan PIDM (dalam bahasa Inggeris) menerangkan pinjaman, kad kredit dan DSR.",
			"https://www.pidm.gov.my/my/finlit/manage-your-financial-commitments",
		],
		[
			"BNMLINK menerima pertanyaan dan aduan tentang bank dan penyedia perkhidmatan kewangan lain.",
			"https://www.bnm.gov.my/bm/hubungi-kami/pertanyaan-atau-aduan/",
		],
		[
			"Perkhidmatan Ombudsman Pasaran Kewangan (FMOS) menyelesaikan pertikaian dengan bank dan syarikat insurans secara percuma.",
			"https://www.fmos.org.my/",
		],
	];
	const CHECKED = "Pautan disemak 11 Disember 2026.";
	const expectCard = () => {
		const card = learnMore();
		expect(
			within(card).getByRole("heading", { level: 2, name: TITLE }),
		).toBeInTheDocument();
		expect(
			within(card)
				.getAllByRole("link")
				.map((link) => [
					norm(link.textContent ?? ""),
					link.getAttribute("href"),
					link.getAttribute("target"),
					link.getAttribute("rel"),
				]),
		).toEqual(
			LINKS.map(([text, href]) => [
				`${text} ${NEW_TAB}`,
				href,
				"_blank",
				"noreferrer",
			]),
		);
		expect(read(card)).toBe(
			[TITLE, ...LINKS.map(([text]) => `${text} ${NEW_TAB}`), CHECKED].join(
				" ",
			),
		);
		// Never "anda patut", "anda perlu" or the like (brand.md, Malay voice).
		expect(read(card)).not.toMatch(TELLS_THE_PERSON);
		return card;
	};
	const follows = (a: Element, b: Element) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s: last in the results column, after DSR, NDI and (on a laptop) the CCRIS card, with no English left",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			savedSalary();
			savedLines([
				{ kind: "car", amount: 70_670, name: "Myvi" },
				{ kind: "ptptn", amount: 17_813 },
				{ kind: "rent", amount: 90_000 },
			]);
			const { container } = await visit();
			const card = expectCard();
			const column = card.parentElement as HTMLElement;
			// Only the page's foot, the line to Tax relief, comes after it (#333): in a row of its own on
			// a phone, last in the same column from lg (#418).
			const foot = (
				wide
					? column.lastElementChild
					: screen.getByRole("main").lastElementChild
			) as HTMLElement;
			if (wide) expect(foot.previousElementSibling).toBe(card);
			else {
				expect(column.lastElementChild).toBe(card);
				expect(foot.previousElementSibling).toBe(column);
			}
			expect(
				within(foot).getByRole("link", { name: "Pelepasan cukai" }),
			).toHaveAttribute("href", "/ms/tax-relief");
			const ndi = screen.getByRole("region", {
				name: "Pendapatan boleh guna bersih (NDI)",
			});
			expect(ndi.parentElement).toBe(column);
			expect(follows(ndi, card)).toBe(true);
			const ccris = screen.queryByRole("region", {
				name: "Apa yang pemberi pinjaman boleh lihat dalam CCRIS",
			});
			if (wide) expect(follows(ccris as HTMLElement, card)).toBe(true);
			else expect(ccris).toBeNull();
			expect(englishIn(read(container))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each([
		["a phone", false],
		["a laptop", true],
	])("on %s with no salary and no lines: still shown", async (_, wide) => {
		if (wide) stubResizableWidth(true);
		const { container } = await visit();
		const card = expectCard();
		expect(
			follows(
				screen.getByRole("region", {
					name: "Masukkan gaji untuk membandingkan",
				}),
				card,
			),
		).toBe(true);
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		[
			"DSR above 60% and NDI under RM 1,000",
			170_000,
			[{ kind: "house", amount: 150_000 }],
		],
		[
			"NDI under RM 1,000 alone",
			170_000,
			[{ kind: "personal", amount: 60_000 }],
		],
		["no loans", 500_000, [{ kind: "rent", amount: 90_000 }]],
		["lines and no salary", null, [{ kind: "car", amount: 70_670 }]],
	] as const)(
		"is the same card whatever the signals: %s",
		async (_, salary, lines) => {
			if (salary !== null) savedSalary(salary);
			savedLines([...lines]);
			await visit();
			expectCard();
		},
	);

	it("no link carries what the person entered", async () => {
		savedSalary(612_345);
		savedLines([
			{ kind: "car", amount: 70_671, name: "Myvi Kuning" },
			{ kind: "rent", amount: 91_234, name: "Bilik Setapak" },
		]);
		const { container } = await visit();
		for (const link of within(learnMore()).getAllByRole("link")) {
			const href = link.getAttribute("href") ?? "";
			const url = new URL(href);
			expect([url.search, url.hash]).toEqual(["", ""]);
			expect(href).not.toMatch(/Myvi|Kuning|Bilik|Setapak|6123|707|912/i);
		}
		// Every link out of Petawang on the page is as plain.
		const external = container.querySelectorAll("a[href^='http']");
		expect(external.length).toBeGreaterThan(0);
		for (const link of external)
			expect(link.getAttribute("href")).not.toMatch(
				/Myvi|Kuning|Bilik|Setapak|612345/i,
			);
	});
});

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
import { getRouter } from "#/router";
import { salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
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

async function visit(path = "/ms/commitments") {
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
			["Komitmen", "/ms/commitments"],
			["Peta anda", "/ms/map"],
		]);
		expect(englishIn(page)).toEqual([]);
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
	])("%s: the form's title and its required number", async (kind, title, label) => {
		await visit();
		const form = await pick(userEvent.setup(), kind);
		expect(form).toHaveAccessibleName(title);
		expect(within(form).getAllByRole("textbox")[0]).toHaveAccessibleName(label);
		expect(
			within(form).getByRole("textbox", { name: "Nama (pilihan)" }),
		).toHaveAccessibleDescription(
			'Untuk rujukan anda sahaja, contohnya "Myvi".',
		);
		expect(
			within(form).getByRole("button", { name: "Kembali ke jenis komitmen" }),
		).toBeInTheDocument();
		expect(englishIn(read(form))).toEqual([]);
	});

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
			"Pinjaman dan kredit Myvi Pinjaman kereta atau motosikal RM 706.70 Jumlah sebulan RM 706.70",
		);
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Sewa RM 900.00 Jumlah sebulan RM 900.00",
		);
		expect(read(container)).toContain("Disimpan pada peranti ini.");
		expect(localStorage.getItem(commitmentsStorageKey)).not.toBeNull();
		expect(englishIn(read(container))).toEqual([]);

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
		).toEqual(["Buang", "Simpan"]);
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
const savedLines = (lines: { kind: string; amount: number }[]) =>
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

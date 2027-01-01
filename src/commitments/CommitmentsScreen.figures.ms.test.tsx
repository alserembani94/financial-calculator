// Commitments' results in Malay: what's left of take-home (#219), DSR and NDI (#220).

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read, text } from "#/design-system/test/text";
import { englishIn } from "#/site/test/english-in";
import { FSR_2024_H1, PIDM_DSR } from "./sources";
import {
	freshCommitments,
	savedLines,
	savedSalary,
	visit,
} from "./test/commitments-screen.ms";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

const HERO = "Baki selepas komitmen sebulan";

const hero = () => screen.getByRole("region", { name: HERO });

const bar = (alternative: string) =>
	within(hero()).getByRole("img", {
		name: (name) => norm(name) === alternative,
	});

describe("Commitments in Malay: what's left after them (#219)", () => {
	// #639. "Now" is 10 December 2026.
	it("says what's due this month, for one payment and for several", async () => {
		const door = {
			kind: "otherPayment",
			purpose: "property",
			amount: 30_000,
			often: "halfYearly",
			nextDue: "2026-12",
		} as const;
		savedSalary();
		savedLines([door]);
		const { unmount } = await visit();
		expect(read(hero())).toContain(
			"Perlu dibayar bulan ini: Caj hartanah, RM 300.00. Dalam kiraan di atas, RM 50.00 sebulan.",
		);
		unmount();
		savedLines([door, { ...door, often: "yearly", amount: 120_000 }]);
		await visit();
		expect(read(hero())).toContain(
			"Perlu dibayar bulan ini: 2 bayaran, berjumlah RM 1,500.00. Dalam kiraan di atas, RM 150.00 sebulan.",
		);
		expect(englishIn(read(hero()))).toEqual([]);
	});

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
		const words = read(hero());
		for (const line of [
			"Daripada gaji bersih RM 4,268.20, selepas komitmen RM 2,154.83",
			"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan.",
		])
			expect(words).toContain(line);
		expect(
			bar(
				"Daripada gaji bersih RM 4,268.20: pinjaman dan kredit RM 1,154.83 (27.06%), bayaran bulanan lain RM 1,000.00 (23.43%), baki RM 2,113.37 (49.51%).",
			),
		).toBeInTheDocument();
		expect(within(hero()).getAllByRole("listitem").map(text)).toEqual([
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
		// The scale's drawn words and the folded working too, which aren't read out.
		expect(text(dsr)).toBe(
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
				// Each source as Salary's and Your map's.
				'Sumber: BNM, Tinjauan Kestabilan Kewangan, separuh pertama 2024, rencana "Looking Beyond DSR" (dibuka dalam tab baharu). Disemak 10 Disember 2026.',
				'Sumber: PIDM, "What is debt service ratio?" (dalam bahasa Inggeris) (dibuka dalam tab baharu). Disemak 10 Disember 2026.',
			].join(" "),
		);
		expect(
			within(dsr).getByRole("img", {
				name: "27.06% daripada gaji bersih anda digunakan untuk pinjaman dan kredit. BNM 60%. PIDM 30% hingga 40%.",
			}),
		).toBeInTheDocument();
		expect(text(card(NDI))).toBe(
			[
				NDI,
				"RM 3,113.37",
				"RM 3,113.37 sebulan berbaki selepas pinjaman dan kredit.",
				"Di luar kumpulan yang ditandakan oleh analisis BNM",
				"Cara ia dikira",
				'Gaji bersih (RM 4,268.20) tolak pinjaman dan kredit sebulan (RM 1,154.83). Ini ukuran Bank Negara Malaysia, jadi bayaran bulanan lain seperti sewa tidak ditolak. Itu dikira dalam "Baki selepas komitmen".',
				"BNM juga menyatakan bahawa RM 1,000 jauh lebih rendah daripada perbelanjaan yang digariskan oleh Belanjawanku KWSP (2023) bagi seorang bujang di bandar besar: RM 1,840 hingga RM 2,440 sebulan. Jumlah itu untuk seorang sahaja, bukan seisi rumah. Belanjawanku juga mempunyai angka bagi jenis isi rumah yang berbeza.",
				"Pemberi pinjaman menetapkan NDI minimum masing-masing. Itu amalan mereka, bukan penanda aras.",
				"Sumber: BNM, Tinjauan Kestabilan Kewangan, separuh pertama 2024 (dibuka dalam tab baharu). Disemak 10 Disember 2026.",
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
			"Pinjaman dan kredit anda RM 10.90 sebulan lebih daripada gaji bersih. Di bawah RM 1,000 dengan DSR melebihi 60%, gandingan yang ditandakan oleh analisis BNM Dalam analisis BNM, pinjaman milik peminjam yang mempunyai kedua-duanya lebih berkemungkinan tertunggak atau memerlukan bantuan bayaran balik dalam tempoh 12 bulan.",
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

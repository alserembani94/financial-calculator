// Malay words for Your map's overview (#419). Written from the meaning with CONTEXT.md's Malay
// terms (the tile titles, gaji bersih, komitmen, pelepasan cukai) and docs/brand.md's Malay voice
// (anda, no English words in a Malay sentence), for the Malay specialist's review. Each export is
// typed as its English one (`Words`), so a missing string fails `tsc`.

import { formatRinggit } from "#/design-system";
import type { Words } from "#/site/language";
import type * as en from "./wording";

export const TITLE: Words<typeof en.TITLE> = {
	left: "Baki selepas komitmen",
	takehome: "Gaji bersih",
	buffer: "Simpanan kecemasan",
	retire: "Simpanan persaraan KWSP",
	owe: "Jumlah yang anda berhutang",
	networth: "Nilai bersih",
	tax: "Pelepasan cukai tahun ini",
};

export const OVERVIEW: Words<typeof en.OVERVIEW> = "Gambaran keseluruhan";

export const ABOUT: Words<typeof en.ABOUT> = {
	line: ({ age, status, children, year }) =>
		`Tentang anda: umur ${age} · ${status} · ${
			children === 0 ? "tiada anak" : `${children} anak`
		} · peraturan tahun ${year}`,
};

export const WELCOME: Words<typeof en.WELCOME> = {
	title: "Peta anda masih kosong",
	body: "Peta anda menghimpunkan apa yang anda masukkan di setiap halaman. Mulakan dengan Gaji.",
	list: "Yang akan dipaparkan di sini",
	link: "Masukkan gaji anda",
};

export const A_MONTH: Words<typeof en.A_MONTH> = "sebulan";

export const SEE: Words<typeof en.SEE> = {
	commitments: "Lihat Komitmen",
	salary: "Lihat Gaji",
	whatYouOwn: "Lihat Harta anda",
	taxRelief: "Lihat Pelepasan cukai",
};

export const LEFT: Words<typeof en.LEFT> = {
	noSalary: "Masukkan gaji anda untuk melihat baki selepas komitmen.",
	beforeCommitments: "Gaji bersih, sebelum komitmen",
	addCommitments: "Tambah komitmen untuk melihat bakinya.",
	split: { commitments: "Komitmen", left: "Baki" },
	sources: "Sumber: BNM, PIDM",
	ndi: (sen) =>
		`Pendapatan boleh guna bersih (NDI) mengikut ukuran BNM, pinjaman dan kredit sahaja: ${formatRinggit(sen)} sebulan`,
};

export const TAKE_HOME: Words<typeof en.TAKE_HOME> = {
	noSalary: "Masukkan gaji anda untuk melihat gaji bersih.",
	from: (gross) => `Daripada gaji kasar ${formatRinggit(gross)}`,
	strip: (gross, parts) =>
		`Daripada gaji kasar ${formatRinggit(gross)}: ${parts
			.map(({ label, amount }) => `${label} ${formatRinggit(amount)}`)
			.join(", ")}.`,
};

export const PROMPT: Words<typeof en.PROMPT> = {
	buffer:
		"Masukkan harta anda untuk melihat berapa bulan komitmen yang boleh ditampungnya.",
	retire: "Masukkan simpanan KWSP anda di Harta anda untuk melihat angka ini.",
	owe: "Masukkan pinjaman anda di Komitmen untuk melihat angka ini.",
	networth: "Masukkan harta anda untuk melihat angka ini.",
	tax: "Masukkan pelepasan cukai anda untuk melihat angka ini.",
};

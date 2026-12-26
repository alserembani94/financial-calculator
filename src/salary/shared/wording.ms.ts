// Malay for the Salary words other pages read too (../wording.ms.ts, #110), typed as the English
// ones with every string widened.

import type { Words } from "#/site/language";
import type * as en from "./wording";

export const TERMS: Words<typeof en.TERMS> = {
	epf: {
		label: "Apakah KWSP?",
		title: "Kumpulan Wang Simpanan Pekerja (KWSP)",
		text: "Simpanan persaraan anda dengan KWSP. Anda dan majikan anda sama-\u2060sama mencarum setiap bulan, dan kebanyakannya boleh dikeluarkan mulai umur 55.",
	},
	socso: {
		label: "Apakah PERKESO?",
		title: "Keselamatan Sosial (PERKESO)",
		text: "Insurans PERKESO yang memberi bayaran jika anda cedera semasa bekerja atau dalam perjalanan, atau hilang upaya untuk bekerja. Ia bukan simpanan.",
	},
	lindung: {
		label: "Apakah LINDUNG 24 Jam?",
		// The scheme's own name and acronym, as PERKESO writes them (allowed in the identical-string test).
		title: "LINDUNG 24 Jam (SKBBK)",
		text: "Sebahagian daripada PERKESO sejak Jun 2026, yang turut melindungi kemalangan di luar waktu kerja, seperti di rumah atau di jalan raya.",
	},
	eis: {
		label: "Apakah SIP?",
		title: "Sistem Insurans Pekerjaan (SIP)",
		text: "Insurans PERKESO yang menggantikan sebahagian gaji anda selama beberapa bulan jika anda kehilangan pekerjaan bukan atas kehendak sendiri.",
	},
	pcb: {
		label: "Apakah PCB?",
		title: "Cukai pendapatan (PCB)",
		text: "Cukai pendapatan yang dipotong daripada gaji setiap bulan, dan dibayar oleh majikan anda kepada LHDN. Ia dikira sebagai bayaran cukai anda bagi tahun itu.",
	},
	zakat: {
		label: "Apakah zakat?",
		title: "Zakat pendapatan",
		text: "Bayaran wajib bagi orang Islam ke atas pendapatan. Zakat yang dibayar atas gaji anda boleh mengurangkan cukai pendapatan anda, ringgit demi ringgit.",
	},
};

export const ASSUMPTIONS: Words<typeof en.ASSUMPTIONS> = {
	sameSalary: "Gaji yang sama setiap bulan, Januari hingga Disember.",
	noExtras:
		"Elaun, bayaran kerja lebih masa dan komisen dikira hanya jika anda menambahnya. Bonus tidak dikira.",
	oneEmployer: "Pekerjaan sektor swasta dengan seorang majikan.",
};

export const DEVICE: Words<typeof en.DEVICE> = {
	clear: "Kosongkan butiran yang disimpan",
	cleared: "Dikosongkan daripada peranti ini",
	returnVisit: "Menggunakan butiran yang disimpan pada peranti ini.",
	clearConfirm:
		"Ini mengosongkan semua yang Petawang simpan tentang anda pada peranti ini: gaji, perubahan gaji, simpanan, komitmen, pelepasan cukai, senarai Harta anda, susunan petak di Peta anda dan tetapan Simulator. Tetapan bahasa dan paparan kekal.",
	keep: "Kekalkan",
};

/** Each begins with the brand's Malay privacy line, word for word (docs/brand.md, "Baris privasi"). */
export const PRIVACY: Words<typeof en.PRIVACY> = {
	saved:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-\u2060mana. Ia disimpan dalam pelayar ini sehingga anda mengosongkannya.",
	blocked:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-\u2060mana. Pelayar ini tidak membenarkan Petawang menyimpannya, jadi ia akan hilang apabila anda menutupnya.",
};

// Malay words for the Guides pages (#224, #225): the approved Malay copy,
// docs/research/commitments-copy.md §14, §7.1 and §15, word for word, but for the ones marked
// "draft", written from the meaning (brand.md, Malay voice) and listed in the copy file as drafts
// for Atif's review. Each export is typed as its English one with every string widened (`Words`),
// so a missing string fails `tsc`.

import { flatExample } from "#/commitments";
import { formatRinggit, formatBasisPoints as percent } from "#/design-system";
import type { Words } from "#/site/language";
import type * as en from "./wording";

export const GUIDE_TEXT: Words<typeof en.GUIDE_TEXT> = {
	// Draft (#224), as the education pages' line without "and the rules".
	licence: ["Teks ini dikongsi di bawah ", "CC BY 4.0", "."],
	// As the PIDM source on /ms/commitments (#225).
	englishOnly: (title) => `${title} (dalam bahasa Inggeris)`,
};

export const CCRIS: Words<typeof en.CCRIS> = {
	title: "Apa itu CCRIS?",
	whatItIs: {
		heading: "Apa itu",
		text: [
			"CCRIS (Sistem Maklumat Rujukan Kredit Pusat) ialah rekod Bank Negara Malaysia tentang pinjaman dan kredit yang diambil daripada bank dan beberapa pemberi pinjaman lain. Bagi setiap satu, rekod ini menyimpan jumlah pinjaman, baki yang belum dibayar, dan sama ada setiap bayaran bulanan dalam 12 bulan lepas dibuat tepat pada masanya.",
			"Ia hanya rekod, bukan senarai hitam dan bukan skor. CCRIS tidak meluluskan atau menolak sesiapa. Setiap pemberi pinjaman membuat keputusan sendiri.",
		],
	},
	holds: {
		heading: "Apa yang direkodkan",
		text: "Setiap pinjaman dan kemudahan kredit daripada pemberi pinjaman yang menyertainya: jumlah, baki, dan bayaran 12 bulan lepas. Pinjaman yang anda jamin untuk orang lain juga tersenarai. Tunggakan yang dijelaskan dikemas kini mulai bulan ia dijelaskan, tetapi bayaran yang terlepas sebelum itu kekal kelihatan selama 12 bulan.",
	},
	doesNotHold: {
		// Draft (#224), beside "Apa yang direkodkan".
		heading: "Apa yang tidak direkodkan",
		text: "Bukan semua pemberi pinjaman menyertainya. Sesetengah penyedia beli sekarang bayar kemudian, kebanyakan koperasi dan pemberi pinjam wang berlesen, serta pinjaman keluarga tidak tersenarai. CCRIS tidak mempunyai skor: skor kredit datang daripada agensi pelaporan kredit swasta yang diluluskan BNM, yang mungkin mengenakan bayaran.",
	},
	whoCanSee: {
		heading: "Siapa yang boleh melihatnya",
		items: [
			"Anda sendiri, secara percuma di eCCRIS atau di kiosk AKPK.",
			"Pemberi pinjaman yang menyertainya, apabila anda memohon.",
			"Agensi pelaporan kredit yang diluluskan, hanya dengan izin anda.",
		],
	},
	wrong: {
		heading: "Jika maklumat salah",
		text: "Hanya pemberi pinjaman yang melaporkannya boleh membetulkannya. Hubungi unit aduannya. Perubahan dipaparkan dalam CCRIS pada 10 haribulan berikutnya.",
	},
	toCommitments: "Lihat pinjaman anda yang jenisnya tersenarai dalam CCRIS",
};

export const INTEREST: Words<typeof en.INTEREST> = {
	title: "Cara faedah pinjaman dikira",
	twoWays: {
		heading: "Dua cara mengenakan faedah",
		onBalance:
			"Atas baki: faedah dikira setiap bulan atas jumlah yang masih terhutang. Apabila anda membayar, bahagian faedah dalam setiap ansuran berkurang. Pinjaman rumah menggunakan cara ini, begitu juga pinjaman peribadi baharu daripada bank mulai Januari 2027.",
		flat: "Kadar rata: faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman, dan dibahagi sama rata dalam setiap ansuran. Kadar rata kelihatan lebih rendah berbanding kadar tahunan atas baki bagi pinjaman yang sama.",
	},
	example: {
		heading: "Pinjaman yang sama, dua cara",
		// Every figure from `flatExample`, as the English.
		text: (() => {
			const { principal, years, flatRate, interest, instalment, onBalance } =
				flatExample();
			return `${formatRinggit(principal)} selama ${years} tahun pada kadar rata ${percent(flatRate)}: faedah ${formatRinggit(interest)} dan ansuran ${formatRinggit(instalment)}. Ansuran yang sama atas baki bersamaan kadar tahunan lebih kurang ${percent(onBalance)}.`;
		})(),
	},
	changed: {
		heading: "Apa yang berubah",
		car: "Pinjaman kereta dan motosikal (sewa beli): Akta Sewa Beli (Pindaan) 2026 berkuat kuasa pada 1 Jun 2026. Pinjaman baharu mengenakan faedah atas baki. Pemberi pinjaman diberi tempoh hingga 31 Mac 2027 untuk beralih. Pinjaman yang ditandatangani di bawah peraturan lama kekal dengan terma asalnya.",
		personal:
			"Pinjaman peribadi: mulai 1 Januari 2027, bank dan pemberi pinjaman lain yang dikawal selia oleh Bank Negara Malaysia tidak boleh menawarkan pembiayaan peribadi berkadar rata atau dengan Peraturan 78. Koperasi dan pemberi pinjam wang tidak tertakluk kepada peraturan ini.",
	},
	early: {
		heading: "Menjelaskan pinjaman lebih awal",
		text: "Bagi pinjaman atas baki, menjelaskan pinjaman awal menghentikan faedah mulai hari itu. Bagi kadar rata, pemberi pinjaman memulangkan sebahagian faedah sebagai rebat, yang dikira dengan Peraturan 78, dan jumlahnya kurang daripada yang disangka berdasarkan baki bulan. Pembiayaan Islam memberi rebat yang dipanggil ibra'.",
	},
	yours: {
		// Draft (#225), written from the meaning: where to check which method a loan uses.
		heading: "Menyemak cara pinjaman anda dikira",
		text: "Perjanjian atau Lembaran Penjelasan Produk anda menyatakan cara yang digunakan bagi pinjaman anda.",
	},
	// Draft (#225), as the English.
	toCommitments:
		"Lihat kadar rata sebagai kadar tahunan atas baki dalam Komitmen",
};

// Malay words for the Guides pages (#224, #225, #334): the approved Malay copy,
// docs/research/commitments-copy.md §14, §7.1 and §15, and tax-relief-copy.md §15, word for word, but for the ones marked
// "draft", written from the meaning (brand.md, Malay voice) and listed in the copy file as drafts
// for Atif's review. Each export is typed as its English one with every string widened (`Words`),
// so a missing string fails `tsc`.

import { LATEST_YEAR } from "#/breakdown/years";
import { flatExample } from "#/commitments";
import { formatRinggit, formatBasisPoints as percent } from "#/design-system";
import type { Words } from "#/site/language";
import { PAGE as TAX_PAGE } from "#/tax/wording.ms";
import {
	guideRate,
	reliefsGuideFigures,
	guideMoney as rm,
} from "./relief-example";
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

// "Memahami pelepasan cukai" (#334, tax-relief-copy.md §15): every figure from the same working as
// the English, `reliefsGuideFigures`, never typed in. "Pendapatan agregat" is LHDN's term for the
// income donations are measured against (allowed in the Malay wording check, with its reason).
export const RELIEFS: Words<typeof en.RELIEFS> = (() => {
	const f = reliefsGuideFigures(LATEST_YEAR);
	return {
		title: "Memahami pelepasan cukai",
		ways: {
			heading: "Tiga cara cukai berkurang",
			relief: `Pelepasan cukai ditolak sebelum cukai dikira, jadi pendapatan bercukai anda lebih rendah. Setiap jenis mempunyai hadnya sendiri, contohnya ${rm(f.lifeInsuranceCap)} untuk insurans hayat.`,
			rebate: `Rebat ditolak terus daripada cukai, ringgit demi ringgit. Yang biasa ialah ${rm(f.rebate)} jika pendapatan bercukai ${rm(f.rebateUpTo)} atau kurang, dan zakat. Rebat boleh mengurangkan cukai hingga sifar, tetapi tidak kurang daripada itu: bakinya tidak dipulangkan.`,
			donation: `Derma kepada badan yang diluluskan LHDN ditolak lebih awal lagi, sebelum pelepasan, sehingga ${guideRate(f.donationShareBp)} daripada pendapatan agregat anda. Derma kepada kerajaan tiada had. Derma hanya dikira semasa anda mengisi borang cukai.`,
		},
		example: {
			heading: `${rm(f.amount)} yang sama, tiga cara`,
			base: `Dengan peraturan tahun ${f.year} dan hanya pelepasan yang sudah dikira oleh PCB, seorang bujang bergaji ${rm(f.salary)} sebulan mempunyai pendapatan bercukai ${rm(f.chargeable)} dan cukai ${rm(f.tax)} setahun.`,
			relief: `Pelepasan cukai tambahan ${rm(f.amount)} mengurangkan cukai sebanyak ${rm(f.lessByRelief)}, kerana kadar bagi bahagian teratas pendapatan bercukai itu ialah ${guideRate(f.rateBp)}.`,
			donation: `Derma ${rm(f.amount)} kepada badan yang diluluskan juga mengurangkannya sebanyak ${rm(f.lessByDonation)}.`,
			rebate: `Zakat ${rm(f.amount)} mengurangkannya sebanyak ${rm(f.lessByZakat)}.`,
			edge: `Berhampiran ${rm(f.rebateUpTo)}, kesannya berbeza. Bagi pendapatan bercukai ${rm(f.edge.from)}, cukainya ${rm(f.edge.taxFrom)}. Pelepasan ${rm(f.amount)} menurunkannya kepada ${rm(f.edge.to)}, iaitu had rebat ${rm(f.rebate)}, jadi cukai turun kepada ${rm(f.edge.taxTo)}: kurang ${rm(f.edge.less)}.`,
		},
		order: {
			heading: "Urutan pengiraannya",
			steps: [
				"Pendapatan agregat bagi tahun itu: gaji, bonus, elaun dan lain-\u2060lain.",
				`Tolak derma: kepada badan yang diluluskan, sehingga ${guideRate(f.donationShareBp)} daripada pendapatan agregat, dan kepada kerajaan.`,
				"Tolak pelepasan cukai, setiap satu hingga hadnya. Bakinya ialah pendapatan bercukai.",
				"Cukai dikira mengikut kadar tahun itu.",
				`Tolak rebat, seperti ${rm(f.rebate)} dan zakat.`,
				"Dibandingkan dengan PCB yang dipotong sepanjang tahun: perbezaannya dipulangkan, atau dibayar sebagai baki cukai.",
			],
			petawang:
				"Halaman Pelepasan cukai Petawang bermula daripada gaji anda sahaja, tanpa bonus, elaun atau wang lain yang diterima.",
		},
		pcb: {
			heading: "Apa yang sudah dikira oleh PCB, dan Borang TP1",
			counts: `PCB bulanan sudah mengambil kira pelepasan untuk diri sendiri, pasangan yang tiada pendapatan, setiap anak, dan KWSP sehingga ${rm(f.epfCap)}.`,
			tp1: "Kebanyakan pelepasan lain, serta zakat yang dibayar di luar potongan gaji, boleh dimaklumkan kepada majikan melalui Borang TP1. PCB kemudian mengambil kiranya setiap bulan, jadi cukai yang dipotong sepanjang tahun lebih rendah, dan bukannya dipulangkan selepas tahun berakhir.",
			same: "Borang TP1 ialah pilihan. Cukai bagi setahun tetap sama. Derma tidak boleh dimasukkan dalamnya.",
		},
		when: {
			heading: "Bila pelepasan dituntut",
			filing:
				"Pelepasan yang tidak dimaklumkan melalui Borang TP1 dituntut semasa anda menghantar borang nyata cukai pendapatan bagi tahun itu: Borang BE bagi kebanyakan pekerja, di portal MyTax LHDN.",
			dates:
				"LHDN membuka e-Filing bagi borang nyata setiap tahun pada awal tahun berikutnya, biasanya sekitar Mac, dan mengumumkan tarikhnya. Bagi pekerja, borang nyata biasanya perlu dihantar sebelum 30 April, seperti yang diumumkan LHDN setiap tahun.",
			finalTax:
				"Jika anda hanya menerima gaji daripada seorang majikan, dengan PCB dipotong setiap bulan, anda boleh memilih untuk tidak mengisi borang cukai. PCB kemudiannya menjadi cukai muktamad, dan pelepasan yang tiada dalam Borang TP1, derma serta apa-\u2060apa bayaran balik tidak dikira.",
		},
		receipts: {
			heading: "Menyimpan resit",
			text: "Simpan resit dan bukti lain selama 7 tahun selepas tamat tahun yang berkenaan. LHDN boleh meminta untuk melihatnya, dan pelepasan tanpa bukti boleh tidak dibenarkan (Akta Cukai Pendapatan 1967, seksyen 82A(1)).",
		},
		petawang: {
			heading: "Apa yang Petawang lakukan",
			text: TAX_PAGE.onlyWorking,
		},
		toTool:
			"Lihat pelepasan anda berbanding setiap had di halaman Pelepasan cukai",
	};
})();

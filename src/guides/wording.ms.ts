// Malay words for the Guides pages (#224, #225): the approved Malay copy,
// docs/research/commitments-copy.md §14, §7.1 and §15, word for word, but for the ones marked
// "draft", written from the meaning (brand.md, Malay voice) and listed in the copy file as drafts
// for Atif's review. Each export is typed as its English one with every string widened (`Words`),
// so a missing string fails `tsc`.

import { flatExample } from "#/commitments";
import { formatRinggit, formatBasisPoints as percent } from "#/design-system";
import type { Words } from "#/site/language";
import {
	ASNB_FIXED_PRICE,
	EMERGENCY_CASH,
	PIDM_LIMIT,
} from "./savings-sources";
import type * as en from "./wording";

export const GUIDE_TEXT: Words<typeof en.GUIDE_TEXT> = {
	// Draft (#224), as the education pages' line without "and the rules".
	licence: ["Teks ini dikongsi di bawah ", "CC BY 4.0", "."],
	// As the PIDM source on /ms/commitments (#225).
	englishOnly: (title) => `${title} (dalam bahasa Inggeris)`,
	// A Malay page names a Malay-only source as it is (#308).
	malayOnly: (title) => title,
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

// "Jenis simpanan dan pelaburan" (#308): drafts written from the meaning (brand.md, Malay voice),
// listed in copy §16 for Atif's review, but for the kinds' names and lines, the access groups and
// their notes and the "check" lines, which are copy §9 and §4 word for word. No rate, no "terbaik",
// no platform, app or firm named. ASNB's word for its funds' status, "harus", is ASNB's own.

const NO_RELIEF = "Tidak dikira untuk pelepasan cukai.";
const BANK_CHECK = {
	text: "Adakah bank ini berlesen?",
	link: "Senarai Bank Negara Malaysia",
};
const FIRM_CHECK = {
	text: "Semak syarikat:",
	link: "Investment Checker Suruhanjaya Sekuriti",
};
const pidmLimit = formatRinggit(PIDM_LIMIT.amount);

export const SAVINGS: Words<typeof en.SAVINGS> = {
	title: "Jenis simpanan dan pelaburan",
	intro: [
		"Empat belas jenis simpanan, pelaburan dan barang yang dimiliki seseorang, dikumpulkan mengikut bila wangnya boleh digunakan. Bagi setiap satu: apakah ia, apa yang mengubah nilainya, siapa yang mengawal selia atau melindunginya, bila wang boleh dikeluarkan, sama ada ia dikira untuk pelepasan cukai, dan di mana rekodnya diterbitkan.",
		"Petawang tidak membandingkan jenis ini, tidak memaparkan kadarnya dan tidak mengajak sesiapa memilihnya. Setiap daftar dan rekod dipautkan ke laman penerbitnya sendiri.",
	],
	labels: {
		whatItIs: "Apakah ia",
		value: "Apa yang mengubah nilainya",
		oversight: "Siapa yang mengawal selia atau melindunginya",
		takingOut: "Mengeluarkan wang",
		shariah: "Status Syariah",
		taxRelief: "Pelepasan cukai",
		record: "Di mana rekodnya diterbitkan",
		check: "Tempat menyemak",
	},
	groups: {
		now: {
			heading: "Boleh guna sekarang",
			note: "Wang yang boleh dikeluarkan atau dijual dalam beberapa hari.",
		},
		set: {
			heading: "Untuk tujuan tertentu atau kemudian",
			note: "Boleh digunakan untuk tujuan tertentu seperti perumahan atau pendidikan, atau selepas tempoh tertentu.",
		},
		locked: {
			heading: "Terkunci hingga umur 55 atau 60",
			note: "Tidak boleh dikeluarkan sehingga umur 55 atau 60, kecuali dalam keadaan yang ditetapkan skim.",
		},
		things: {
			heading: "Hartanah dan barang",
			note: "Bernilai harga jualannya, mengikut anggaran anda sendiri.",
		},
	},
	// Every figure from `EMERGENCY_CASH`, as the English; BNM's own Malay title for its survey.
	emergencyCash: (() => {
		const { amount, share, earlierYear, earlierShare, source } = EMERGENCY_CASH;
		return `Dalam ${source.title.ms} oleh Bank Negara Malaysia, ${share}% rakyat Malaysia melaporkan kesukaran untuk mendapatkan ${formatRinggit(amount)} wang tunai kecemasan (${earlierYear}: ${earlierShare}%). Ini angka nasional, bukan ukuran simpanan sesiapa.`;
	})(),
	kinds: {
		bank: {
			name: "Akaun bank",
			line: "Akaun simpanan atau semasa",
			whatItIs: "Wang dalam akaun simpanan atau semasa di bank.",
			value:
				"Faedah atau keuntungan yang dibayar bank, pada kadar yang ditetapkan dan boleh diubah oleh bank itu.",
			oversight: `Bank dilesenkan oleh Bank Negara Malaysia (BNM). PIDM melindungi deposit sehingga ${pidmLimit} bagi setiap pendeposit di setiap bank ahli, dan deposit Islam serta konvensional dilindungi secara berasingan.`,
			takingOut: "Boleh dikeluarkan bila-\u2060bila masa.",
			taxRelief: NO_RELIEF,
			record:
				"BNM menerbitkan purata kadar deposit simpanan bank setiap bulan dalam Sorotan & Perangkaan Bulanan. Setiap bank menyatakan kadarnya sendiri.",
			check: BANK_CHECK,
		},
		asnb: {
			name: "Unit amanah ASNB",
			line: "ASB, ASM dan dana ASNB lain",
			whatItIs: `Unit dalam dana Amanah Saham Nasional Berhad (ASNB). Dana harga tetap kekal ${formatRinggit(ASNB_FIXED_PRICE.amount)} seunit dan membayar agihan tahunan. Dana harga berubah pula dinilai pada nilai aset bersihnya, yang naik turun mengikut aset dana.`,
			value:
				"Bagi dana harga tetap, agihan yang diisytiharkan ASNB setahun sekali, dikreditkan ke akaun sebagai unit baharu. Bagi dana harga berubah, harga unitnya.",
			oversight:
				"Suruhanjaya Sekuriti Malaysia (SC) mengawal selia unit amanah. PIDM tidak melindungi unit amanah.",
			takingOut:
				"Unit dana harga tetap dibeli balik serta-merta, tanpa caj. Bagi dana yang menerima Skim Pelaburan Ahli KWSP, unit yang dibeli melaluinya dibayar balik kepada KWSP.",
			shariah: {
				text: "Menurut ASNB, majlis fatwa kebangsaan dan negeri telah memutuskan bahawa dana unit amanahnya, serta dividen dan bonusnya, adalah harus:",
				link: "Hukum pelaburan ASB/ASN",
			},
			taxRelief: NO_RELIEF,
			record:
				"Halaman setiap dana di laman ASNB menyenaraikan agihan terkininya.",
		},
		th: {
			name: "Tabung Haji",
			line: "Simpanan dengan Lembaga Tabung Haji",
			whatItIs:
				"Simpanan orang Islam dengan Lembaga Tabung Haji (TH), terutamanya untuk menunaikan haji.",
			value:
				"Agihan keuntungan yang diisytiharkan TH setahun sekali, selepas akaunnya diaudit dan zakat dibayar bagi pihak pendeposit.",
			oversight:
				"Seksyen 24 Akta Tabung Haji 1995 memberikan jaminan Kerajaan ke atas pembayaran: pengeluaran yang tidak dapat ditampung oleh dana dibayar daripada Kumpulan Wang Disatukan.",
			takingOut:
				"Simpanan boleh dikeluarkan. Untuk kekal dalam giliran haji, pendeposit mengekalkan baki yang ditetapkan TH.",
			taxRelief: NO_RELIEF,
			record:
				"Di bawah seksyen 22 Akta Tabung Haji 1995, TH boleh mengisytiharkan agihan keuntungan bagi sesuatu tahun selepas tahun itu berakhir, dengan kelulusan Menteri.",
		},
		unittrust: {
			name: "Unit amanah",
			line: "Dana unit amanah lain",
			whatItIs:
				"Unit dalam dana yang menghimpunkan wang ramai orang untuk membeli saham, bon, sukuk atau instrumen pasaran wang.",
			value:
				"Harga seunit dana, iaitu nilai aset bersihnya, yang naik turun mengikut aset dana.",
			oversight:
				"SC mengawal selia dana unit amanah dan syarikat yang menawarkannya. PIDM tidak melindungi unit amanah.",
			takingOut: "Unit dijual balik kepada dana pada harga seunitnya.",
			shariah: {
				text: "Petawang tidak melabel dana. Sekuriti patuh Syariah disenaraikan oleh Majlis Penasihat Syariah SC:",
				link: "Senarai Sekuriti Patuh Syariah",
			},
			taxRelief: NO_RELIEF,
			record: "Setiap dana menerbitkan harga seunit dan laporannya sendiri.",
			check: FIRM_CHECK,
		},
		shares: {
			name: "Saham, ETF atau REIT",
			line: "Di Bursa Malaysia atau luar negara",
			whatItIs:
				"Sebahagian syarikat, dana atau amanah hartanah, yang dibeli dan dijual di bursa saham.",
			value:
				"Harganya, yang berubah setiap hari dagangan, serta dividen atau agihan yang dibayar.",
			oversight:
				"SC mengawal selia pasaran modal dan menyelia bursanya. Saham Malaysia disenaraikan di Bursa Malaysia. PIDM tidak melindungi saham.",
			takingOut: "Dijual di bursa, pada hari dagangan.",
			shariah: {
				text: "Majlis Penasihat Syariah SC menyenaraikan sekuriti patuh Syariah di Bursa Malaysia:",
				link: "Senarai Sekuriti Patuh Syariah",
			},
			taxRelief: NO_RELIEF,
			record: "Bursa menerbitkan harga setiap hari dagangan.",
			check: FIRM_CHECK,
		},
		gold: {
			name: "Emas",
			line: "Jongkong, syiling atau akaun emas",
			whatItIs:
				"Emas dalam simpanan anda, atau emas yang disimpan untuk anda dalam akaun.",
			value: "Harga emas, bagi jumlah gram yang dimiliki.",
			oversight: "PIDM tidak melindungi pelaburan atau akaun berkaitan emas.",
			takingOut: "Dijual pada harga yang ditawarkan pembeli.",
			taxRelief: NO_RELIEF,
			record:
				"Tiada badan awam yang menerbitkan nilai emas milik anda: harganya ialah harga pembeli atau akaun itu sendiri.",
		},
		fd: {
			name: "Deposit tetap",
			line: "Wang disimpan untuk tempoh tetap",
			whatItIs: "Wang disimpan di bank untuk tempoh dan kadar yang tetap.",
			value:
				"Faedah atau keuntungan yang dipersetujui semasa wang disimpan, dibayar ketika matang atau secara berkala.",
			oversight: `Sama seperti akaun bank: bank dilesenkan oleh BNM, dan PIDM melindungi deposit sehingga ${pidmLimit} bagi setiap pendeposit di setiap bank ahli, termasuk faedah atau keuntungan.`,
			takingOut:
				"Ketika matang. Mengeluarkannya lebih awal boleh mengurangkan faedah atau keuntungan.",
			taxRelief: NO_RELIEF,
			record:
				"BNM menerbitkan purata kadar deposit tetap bank bagi setiap tempoh setiap bulan dalam Sorotan & Perangkaan Bulanan.",
			check: BANK_CHECK,
		},
		sspn: {
			name: "SSPN",
			line: "Simpanan pendidikan dengan PTPTN",
			whatItIs:
				"Simpanan untuk pengajian tinggi anak, dikendalikan oleh PTPTN.",
			value: "Dividen yang diisytiharkan PTPTN setahun sekali.",
			oversight:
				"PTPTN (Perbadanan Tabung Pendidikan Tinggi Nasional) mengendalikannya.",
			takingOut:
				"Simpanan boleh dikeluarkan. Jumlah yang dikeluarkan dalam setahun mengurangkan jumlah yang dikira untuk pelepasan cukai tahun itu.",
			taxRelief:
				"Simpanan, tolak pengeluaran dalam tahun itu, dikira untuk pelepasan cukai, sehingga had yang ditetapkan LHDN.",
			record:
				"PTPTN mengumumkan dividen setiap tahun, biasanya pada separuh pertama tahun berikutnya.",
		},
		epf: {
			name: "KWSP",
			line: "Persaraan, Sejahtera dan Fleksibel",
			whatItIs:
				"Simpanan persaraan dengan Kumpulan Wang Simpanan Pekerja (KWSP), daripada caruman pekerja dan majikan serta caruman sukarela. Sebelum umur 55, simpanan ini dibahagikan kepada tiga akaun: Akaun Persaraan, Akaun Sejahtera dan Akaun Fleksibel.",
			value:
				"Caruman, dan dividen yang diisytiharkan KWSP setahun sekali, pada kadar yang sama bagi setiap akaun.",
			oversight:
				"KWSP mengendalikannya di bawah Akta Kumpulan Wang Simpanan Pekerja 1991.",
			takingOut:
				"Akaun Fleksibel: bila-\u2060bila masa. Akaun Sejahtera: untuk tujuan tertentu seperti perumahan, pendidikan, kesihatan dan haji, serta sekali antara umur 50 dan 54. Akaun Persaraan: mulai umur 55, atau lebih awal hanya dalam keadaan yang ditetapkan KWSP, seperti hilang upaya atau meninggalkan negara. Pada umur 55, akaun ini digabungkan menjadi Akaun 55, yang boleh dikeluarkan bila-\u2060bila masa; caruman baharu masuk ke Akaun Emas, yang boleh dikeluarkan mulai umur 60.",
			shariah:
				"Simpanan disimpan sebagai Simpanan Konvensional atau Simpanan Shariah, mengikut pilihan ahli, dan KWSP mengisytiharkan dividen bagi setiap satu.",
			taxRelief:
				"Caruman pekerja dikira untuk pelepasan cukai, sehingga had yang ditetapkan LHDN.",
			record: "KWSP menerbitkan dividen setiap tahun di lamannya.",
		},
		prs: {
			name: "PRS",
			line: "Skim Persaraan Swasta",
			whatItIs:
				"Dana persaraan sukarela, terbuka kepada sesiapa yang berumur 18 tahun dan ke atas.",
			value:
				"Harga dana yang dipilih. Dana PRS tiada jaminan dan tiada dividen minimum.",
			oversight:
				"SC mengawal selia PRS. Pentadbir Pencen Swasta (PPA) menyimpan rekod pusat setiap ahli.",
			takingOut:
				"70% daripada setiap caruman disimpan hingga umur 55. Baki 30% boleh dikeluarkan setahun sekali, mulai setahun selepas menyertai, dengan penalti cukai 8%, atau tanpa penalti untuk perumahan atau kesihatan.",
			shariah:
				"Dana ditawarkan sebagai konvensional atau berasaskan Syariah, mengikut pilihan ahli.",
			taxRelief:
				"Caruman dikira untuk pelepasan cukai, sehingga had yang ditetapkan LHDN.",
			record:
				"Harga setiap dana diterbitkan oleh penyedianya, dan PPA menghantar penyata tahunan kepada setiap ahli.",
			check: {
				text: "Penyedia PRS:",
				link: "senarai Pentadbir Pencen Swasta",
			},
		},
		property: {
			name: "Hartanah",
			line: "Rumah, pangsapuri atau tanah",
			whatItIs:
				"Rumah atau tanah milik anda, mengikut anggaran anda sendiri harga jualannya hari ini.",
			value:
				"Harga yang sanggup dibayar pembeli. Tiada badan awam yang menilai sesebuah hartanah.",
			oversight:
				"Pemilikan didaftarkan pada hak milik di pejabat tanah. Tiada skim yang melindungi nilainya.",
			takingOut:
				"Dengan menjualnya, yang biasanya mengambil masa berbulan dan melibatkan kos seperti fi guaman dan duti setem.",
			taxRelief:
				"Nilainya tidak dikira untuk pelepasan cukai. Faedah pinjaman bagi rumah pertama yang perjanjian jual belinya dimeterai antara 2025 dan 2027 boleh dikira, bagi rumah dalam had harga LHDN dan sehingga jumlah yang ditetapkan LHDN. Keuntungan daripada menjualnya boleh dikenakan cukai keuntungan harta tanah (CKHT).",
			record: "Hak miliknya, di pejabat tanah.",
		},
		vehicle: {
			name: "Kenderaan",
			line: "Kereta atau motosikal",
			whatItIs:
				"Kereta atau motosikal milik anda, mengikut anggaran anda sendiri harga jualannya hari ini.",
			value:
				"Usia, keadaan dan pasaran kenderaan terpakai. Nilainya biasanya menurun dari semasa ke semasa.",
			oversight:
				"Tiada badan awam yang menerbitkan atau melindungi nilai kenderaan.",
			takingOut: "Dengan menjualnya, tolak baki pinjaman ke atasnya, jika ada.",
			taxRelief: NO_RELIEF,
			record:
				"Bagi kereta persendirian, nilai pasaran pada notis pembaharuan insurans atau takafulnya: BNM mewajibkan penanggung insurans dan pengendali takaful memaklumkan nilai ini sejak 2011.",
		},
		otherinvest: {
			name: "Pelaburan lain",
			line: "Apa-\u2060apa yang tiada di atas",
			whatItIs:
				"Pelaburan yang tiada dalam senarai ini, seperti kripto atau saham syarikat persendirian.",
			value:
				"Apa sahaja yang ditetapkan oleh pasarannya sendiri atau pembeli, mengikut anggaran anda sendiri.",
			oversight:
				"Bergantung pada jenisnya. SC mengawal selia bursa aset digital dan menyenaraikan bursa yang berdaftar dengannya. Kripto bukan tender sah, dan tiada perlindungan deposit untuknya.",
			takingOut:
				"Bergantung pada jenisnya: ada yang boleh dijual dalam beberapa hari, ada yang mengambil masa bertahun.",
			taxRelief:
				"Bergantung pada jenisnya: senarai pelepasan LHDN menamakan setiap jenis yang layak.",
			record: {
				text: "Bursa aset digital yang berdaftar disenaraikan oleh SC:",
				link: "Senarai Bursa Aset Digital Berdaftar",
			},
			check: {
				text: "Sebelum membuat bayaran:",
				link: "Senarai Amaran Pelabur Suruhanjaya Sekuriti",
			},
		},
		other: {
			name: "Barang lain milik anda",
			line: "Barang kemas, wang dipinjamkan dan lain-\u2060lain",
			whatItIs:
				"Barang lain yang boleh dijual, atau wang yang orang lain berhutang kepada anda.",
			value:
				"Harga jualannya, atau baki yang masih terhutang kepada anda, mengikut anggaran anda sendiri.",
			oversight:
				"Tiada skim yang melindunginya, dan wang yang dipinjamkan mungkin tidak dibayar balik.",
			takingOut: "Dengan menjualnya, atau apabila wang itu dibayar balik.",
			taxRelief: NO_RELIEF,
			record: "Tiada, selain anggaran anda sendiri.",
		},
	},
};

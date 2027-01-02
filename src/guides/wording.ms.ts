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
import {
	ASNB_FIXED_PRICE,
	EMERGENCY_CASH,
	PIDM_LIMIT,
} from "./savings-sources";
import {
	less,
	TAX_WALKTHROUGH_EXAMPLE,
	type WalkStep,
	type WalkthroughFigures,
	walkthroughFigures,
} from "./tax-walkthrough";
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

const NO_RELIEF = "Tidak layak untuk pelepasan cukai.";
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
		"Halaman ini menerangkan empat belas jenis simpanan, pelaburan dan barang milik seseorang, yang disusun mengikut bila wangnya boleh digunakan. Bagi setiap jenis, anda boleh lihat apakah ia, apa yang mempengaruhi nilainya, siapa yang mengawal selia atau melindunginya, bila wang boleh dikeluarkan, sama ada ia layak untuk pelepasan cukai, dan di mana rekodnya diterbitkan.",
		"Petawang tidak membandingkan jenis ini antara satu sama lain, tidak memaparkan kadarnya dan tidak mengajak sesiapa memilih salah satu daripadanya. Setiap daftar dan rekod dipautkan terus ke laman web badan yang menerbitkannya.",
	],
	contents: "Dalam halaman ini",
	// Draft (#321, copy §26), written from the meaning.
	checkGuide: "Penerangan lanjut tentang setiap daftar:",
	accountsGuide: "Penerangan lanjut tentang setiap akaun:",
	labels: {
		whatItIs: "Apa itu",
		value: "Apa yang mempengaruhi nilainya",
		oversight: "Siapa yang mengawal selia atau melindunginya",
		takingOut: "Pengeluaran wang",
		shariah: "Status Syariah",
		taxRelief: "Pelepasan cukai",
		record: "Di mana rekodnya diterbitkan",
		check: "Untuk semakan",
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
		return `Dalam ${source.title.ms} terbitan Bank Negara Malaysia, ${share}% rakyat Malaysia melaporkan bahawa mereka sukar mendapatkan ${formatRinggit(amount)} sebagai wang tunai kecemasan (${earlierYear}: ${earlierShare}%). Ini angka peringkat nasional, bukan ukuran simpanan seseorang.`;
	})(),
	kinds: {
		bank: {
			name: "Akaun bank",
			line: "Akaun simpanan atau semasa",
			whatItIs:
				"Wang yang disimpan dalam akaun simpanan atau akaun semasa di bank.",
			value:
				"Faedah atau keuntungan yang dibayar oleh bank. Kadarnya ditetapkan oleh bank, dan bank boleh mengubahnya.",
			oversight: `Bank dilesenkan oleh Bank Negara Malaysia (BNM). PIDM melindungi deposit sehingga ${pidmLimit} bagi setiap pendeposit di setiap bank ahli. Deposit Islam dan deposit konvensional mendapat had perlindungan yang berasingan.`,
			takingOut: "Boleh dikeluarkan bila-\u2060bila masa.",
			taxRelief: NO_RELIEF,
			record:
				"Setiap bulan, BNM menerbitkan purata kadar deposit simpanan bank dalam Sorotan & Perangkaan Bulanan. Setiap bank menyatakan kadarnya sendiri.",
			check: BANK_CHECK,
		},
		asnb: {
			name: "Unit amanah ASNB",
			line: "ASB, ASM dan dana ASNB lain",
			whatItIs: `Unit dalam dana yang diuruskan oleh Amanah Saham Nasional Berhad (ASNB). Dana harga tetap kekal pada harga ${formatRinggit(ASNB_FIXED_PRICE.amount)} seunit dan membayar agihan setiap tahun. Bagi dana harga berubah, harga unitnya ialah nilai aset bersih dana, yang naik turun mengikut nilai pelaburan dana itu.`,
			value:
				"Bagi dana harga tetap, agihan yang diisytiharkan ASNB setahun sekali dan dimasukkan ke akaun sebagai unit tambahan. Bagi dana harga berubah, harga unitnya.",
			oversight:
				"Unit amanah dikawal selia oleh Suruhanjaya Sekuriti Malaysia (SC) dan tidak dilindungi oleh PIDM.",
			takingOut:
				"Unit dana harga tetap dibeli balik serta-merta, tanpa sebarang caj. Bagi dana yang menerima pelaburan melalui Skim Pelaburan Ahli KWSP, nilai unit yang dibeli melalui skim itu dibayar balik kepada KWSP.",
			shariah: {
				text: "Menurut ASNB, majlis fatwa kebangsaan dan negeri telah memutuskan bahawa dana unit amanahnya, serta dividen dan bonusnya, adalah harus:",
				link: "Hukum pelaburan ASB/ASN",
			},
			taxRelief: NO_RELIEF,
			record:
				"Agihan terkini setiap dana disenaraikan di halaman dana itu dalam laman web ASNB.",
		},
		th: {
			name: "Tabung Haji",
			line: "Simpanan dengan Lembaga Tabung Haji",
			whatItIs:
				"Simpanan orang Islam di Lembaga Tabung Haji (TH), terutamanya sebagai persediaan untuk menunaikan haji.",
			value:
				"Agihan keuntungan yang diisytiharkan TH setahun sekali, selepas akaunnya diaudit dan zakat dibayar bagi pihak pendeposit.",
			oversight:
				"Seksyen 24 Akta Tabung Haji 1995 memperuntukkan jaminan Kerajaan bagi pembayaran: jika dana tidak dapat menampung pengeluaran, bayarannya dibuat daripada Kumpulan Wang Disatukan.",
			takingOut:
				"Simpanan boleh dikeluarkan, tetapi giliran haji hanya kekal jika pendeposit mengekalkan baki yang ditetapkan TH.",
			taxRelief: NO_RELIEF,
			record:
				"Seksyen 22 Akta Tabung Haji 1995 membenarkan TH mengisytiharkan agihan keuntungan bagi sesuatu tahun selepas tahun itu berakhir, dengan kelulusan Menteri.",
		},
		unittrust: {
			name: "Unit amanah",
			line: "Dana unit amanah lain",
			whatItIs:
				"Unit dalam dana yang mengumpulkan wang ramai pelabur untuk dilaburkan dalam saham, bon, sukuk atau instrumen pasaran wang.",
			value:
				"Harga seunit dana, iaitu nilai aset bersihnya, yang naik turun mengikut nilai pelaburan dana itu.",
			oversight:
				"Dana unit amanah dan syarikat yang menawarkannya dikawal selia oleh SC. Unit amanah tidak dilindungi oleh PIDM.",
			takingOut: "Unit dijual balik kepada dana pada harga seunitnya.",
			shariah: {
				text: "Petawang tidak menyatakan status Syariah sesuatu dana. Sekuriti patuh Syariah disenaraikan oleh Majlis Penasihat Syariah SC:",
				link: "Senarai Sekuriti Patuh Syariah",
			},
			taxRelief: NO_RELIEF,
			record:
				"Harga seunit dan laporan setiap dana diterbitkan oleh dana itu sendiri.",
			check: FIRM_CHECK,
		},
		shares: {
			name: "Saham, ETF atau REIT",
			line: "Di Bursa Malaysia atau luar negara",
			whatItIs:
				"Bahagian pemilikan dalam syarikat, dana atau amanah pelaburan hartanah, yang dibeli dan dijual di bursa saham.",
			value:
				"Harga pasarannya, yang berubah setiap hari dagangan, serta sebarang dividen atau agihan yang dibayar.",
			oversight:
				"SC mengawal selia pasaran modal, termasuk menyelia bursanya. Saham Malaysia disenaraikan di Bursa Malaysia. Saham tidak dilindungi oleh PIDM.",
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
			value: "Harga emas, mengikut jumlah gram yang dimiliki.",
			oversight:
				"Pelaburan dan akaun berkaitan emas tidak dilindungi oleh PIDM.",
			takingOut: "Dengan menjualnya pada harga yang ditawarkan oleh pembeli.",
			taxRelief: NO_RELIEF,
			record:
				"Tiada badan awam yang menerbitkan nilai emas milik anda. Harganya ialah harga yang ditawarkan pembeli atau harga yang ditetapkan oleh akaun itu sendiri.",
		},
		fd: {
			name: "Deposit tetap",
			line: "Wang disimpan untuk tempoh tetap",
			whatItIs: "Wang disimpan di bank untuk tempoh dan kadar yang tetap.",
			value:
				"Faedah atau keuntungan yang dipersetujui semasa wang didepositkan, dibayar apabila deposit matang atau secara berkala sepanjang tempohnya.",
			oversight: `Sama seperti akaun bank: bank dilesenkan oleh BNM, dan PIDM melindungi deposit sehingga ${pidmLimit} bagi setiap pendeposit di setiap bank ahli. Had ini termasuk faedah atau keuntungan.`,
			takingOut:
				"Apabila deposit matang. Pengeluaran awal boleh mengurangkan faedah atau keuntungan.",
			taxRelief: NO_RELIEF,
			record:
				"Setiap bulan, BNM menerbitkan purata kadar deposit tetap bank mengikut tempoh dalam Sorotan & Perangkaan Bulanan.",
			check: BANK_CHECK,
		},
		sspn: {
			name: "SSPN",
			line: "Simpanan pendidikan dengan PTPTN",
			whatItIs:
				"Simpanan untuk pengajian tinggi anak, dikendalikan oleh PTPTN.",
			value: "Dividen yang diisytiharkan PTPTN setahun sekali.",
			oversight:
				"Dikendalikan oleh Perbadanan Tabung Pendidikan Tinggi Nasional (PTPTN).",
			takingOut:
				"Simpanan boleh dikeluarkan. Jumlah yang dikeluarkan dalam sesuatu tahun mengurangkan jumlah yang layak untuk pelepasan cukai bagi tahun itu.",
			taxRelief:
				"Simpanan bersih, iaitu jumlah yang disimpan dalam tahun itu tolak jumlah yang dikeluarkan, layak untuk pelepasan cukai sehingga had yang ditetapkan LHDN.",
			record:
				"PTPTN mengumumkan dividen bagi sesuatu tahun, biasanya dalam separuh pertama tahun berikutnya.",
		},
		epf: {
			name: "KWSP",
			line: "Persaraan, Sejahtera dan Fleksibel",
			whatItIs:
				"Simpanan persaraan di Kumpulan Wang Simpanan Pekerja (KWSP), daripada caruman pekerja dan majikan serta caruman sukarela, jika ada. Bagi ahli di bawah umur 55 tahun, simpanan ini dibahagikan kepada tiga akaun: Akaun Persaraan, Akaun Sejahtera dan Akaun Fleksibel.",
			value:
				"Caruman yang masuk, dan dividen yang diisytiharkan KWSP setahun sekali pada kadar yang sama bagi semua akaun.",
			oversight:
				"Dikendalikan oleh KWSP di bawah Akta Kumpulan Wang Simpanan Pekerja 1991.",
			takingOut:
				"Akaun Fleksibel: bila-\u2060bila masa, mengikut syarat KWSP. Akaun Sejahtera: untuk tujuan tertentu seperti perumahan, pendidikan, kesihatan, perlindungan insurans dan haji, serta apabila mencapai umur 50 tahun. Akaun Persaraan: mulai umur 55 tahun. Sebelum umur 55 tahun, simpanan dalam ketiga-\u2060tiga akaun juga boleh dikeluarkan dalam keadaan yang ditetapkan KWSP, seperti hilang upaya, kematian atau meninggalkan negara. Pada umur 55 tahun, simpanan dalam ketiga-\u2060tiga akaun dipindahkan ke Akaun 55, yang boleh dikeluarkan mulai ketika itu; caruman baharu pula dikreditkan ke Akaun Emas, yang boleh dikeluarkan mulai umur 60 tahun.",
			shariah:
				"Ahli boleh memilih untuk menyimpan dalam Simpanan Konvensional atau Simpanan Shariah, dan KWSP mengisytiharkan dividen yang berasingan bagi setiap satu.",
			taxRelief:
				"Caruman pekerja layak untuk pelepasan cukai, sehingga had yang ditetapkan LHDN.",
			record: "KWSP menerbitkan dividen bagi setiap tahun di laman webnya.",
		},
		prs: {
			name: "PRS",
			line: "Skim Persaraan Swasta",
			whatItIs:
				"Dana persaraan sukarela yang terbuka kepada sesiapa yang berumur 18 tahun ke atas.",
			value:
				"Harga dana yang dipilih. Dana PRS tidak mempunyai jaminan atau dividen minimum.",
			oversight:
				"PRS dikawal selia oleh SC. Rekod pusat setiap ahli disimpan oleh Pentadbir Pencen Swasta (PPA).",
			takingOut:
				"70% daripada setiap caruman disimpan hingga umur 55. Baki 30% boleh dikeluarkan setahun sekali, mulai setahun selepas menjadi ahli, dengan penalti cukai 8%, atau tanpa penalti jika untuk perumahan atau penjagaan kesihatan.",
			shariah:
				"Ahli boleh memilih dana konvensional atau dana berasaskan Syariah.",
			taxRelief:
				"Caruman layak untuk pelepasan cukai, sehingga had yang ditetapkan LHDN.",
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
				"Rumah atau tanah milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri.",
			value:
				"Harga yang sanggup dibayar pembeli. Tiada badan awam yang menilai sesebuah hartanah.",
			oversight:
				"Pemilikan didaftarkan pada hak milik di pejabat tanah. Tiada skim yang melindungi nilainya.",
			takingOut:
				"Dengan menjualnya. Proses ini biasanya mengambil masa beberapa bulan dan melibatkan kos seperti fi guaman dan duti setem.",
			taxRelief:
				"Nilainya tidak layak untuk pelepasan cukai. Bagi rumah pertama yang perjanjian jual belinya ditandatangani dari tahun 2025 hingga 2027, faedah pinjamannya boleh layak untuk pelepasan cukai jika harga rumah itu dalam had harga LHDN, sehingga jumlah yang ditetapkan LHDN. Keuntungan daripada penjualan hartanah boleh dikenakan cukai keuntungan harta tanah (CKHT).",
			record: "Rekod hak miliknya di pejabat tanah.",
		},
		vehicle: {
			name: "Kenderaan",
			line: "Kereta atau motosikal",
			whatItIs:
				"Kereta atau motosikal milik anda, dinilai pada harga jualannya hari ini, mengikut anggaran anda sendiri.",
			value:
				"Usia dan keadaan kenderaan itu, serta pasaran kenderaan terpakai. Nilainya biasanya susut dari semasa ke semasa.",
			oversight:
				"Tiada badan awam yang menerbitkan atau melindungi nilai kenderaan.",
			takingOut:
				"Dengan menjualnya. Jika masih ada pinjaman, bakinya ditolak daripada hasil jualan.",
			taxRelief: NO_RELIEF,
			record:
				"Bagi kereta persendirian, nilai pasaran yang dinyatakan dalam notis pembaharuan insurans atau takaful. Sejak 2011, BNM mewajibkan penanggung insurans dan pengendali takaful memberikan maklumat ini.",
		},
		otherinvest: {
			name: "Pelaburan lain",
			line: "Apa-\u2060apa yang tiada di atas",
			whatItIs:
				"Pelaburan yang tiada dalam senarai ini, seperti kripto atau saham syarikat persendirian.",
			value:
				"Harga yang ditentukan oleh pasarannya sendiri atau oleh pembeli, mengikut anggaran anda sendiri.",
			oversight:
				"Bergantung pada jenis pelaburan. SC mengawal selia bursa aset digital dan menyenaraikan bursa yang berdaftar dengannya. Kripto bukan tender sah, dan tidak dilindungi oleh insurans deposit.",
			takingOut:
				"Bergantung pada jenis pelaburan: ada yang boleh dijual dalam beberapa hari, ada yang mengambil masa bertahun-\u2060tahun.",
			taxRelief:
				"Bergantung pada jenis pelaburan: senarai pelepasan cukai LHDN menyatakan setiap jenis yang layak.",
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
				"Barang lain yang boleh dijual, atau wang yang terhutang kepada anda.",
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

// "Memahami pelepasan cukai" (#334, tax-relief-copy.md §15): every figure from the same working as
// the English, `reliefsGuideFigures`, never typed in. "Pendapatan agregat" is LHDN's term for the
// income donations are measured against (allowed in the Malay wording check, with its reason).
/**
 * "Cukai setahun, langkah demi langkah" (spec #370, #371; copy §15 `guide.walk.*`), written from
 * the meaning (brand.md, Malay voice). "Pendapatan agregat" is LHDN's term the guide already uses,
 * since "pendapatan" alone is avoided (#334).
 */
function walkWords(f: WalkthroughFigures): Words<typeof en.RELIEFS.walk> {
	const rate = guideRate;
	const last = f.slices.length - 1;
	const slices: WalkStep[] = f.slices.map((s, k) => ({
		id: `slice-${k + 1}`,
		heading: `Bahagian ${rate(s.rateBp)}`,
		sentence:
			k === 0 && s.tax === 0
				? `${rm(s.width)} pertama dikenakan ${rate(s.rateBp)}, jadi tiada cukai bagi bahagian ini.`
				: k === last && k > 0
					? `${rm(s.width)} terakhir sahaja yang dikenakan ${rate(s.rateBp)}: ${rate(s.rateBp)} daripada ${rm(s.width)} ialah ${rm(s.tax)}.`
					: `${rm(s.width)} ${k === 0 ? "pertama" : "berikutnya"} dikenakan ${rate(s.rateBp)}: ${rate(s.rateBp)} daripada ${rm(s.width)} ialah ${rm(s.tax)}.`,
		sums: [
			{ label: "Bahagian ini", value: rm(s.width) },
			{ label: "Kadar", value: rate(s.rateBp) },
			{ label: "Cukai bagi bahagian ini", value: rm(s.tax) },
			{ label: "Cukai setakat ini", value: rm(s.taxSoFar), total: true },
		],
	}));
	const steps: WalkStep[] = [
		{
			id: "income",
			heading: "Pendapatan agregat",
			sentence:
				"Gaji 12 bulan ditambah bonus ialah pendapatan agregat bagi tahun itu.",
			sums: [
				{ label: `Gaji, 12 × ${rm(f.salary)}`, value: rm(f.salaryYear) },
				{ label: "Bonus", value: rm(f.bonus) },
				{ label: "Pendapatan agregat", value: rm(f.income), total: true },
			],
		},
		{
			id: "donations",
			heading: "Tolak derma",
			sentence: `Derma kepada badan yang diluluskan LHDN ditolak dahulu, sebelum sebarang pelepasan, sehingga ${rate(f.donationShareBp)} daripada pendapatan agregat.`,
			sums: [
				{ label: "Pendapatan agregat", value: rm(f.income) },
				{
					label: "Derma kepada badan yang diluluskan",
					value: less(rm(f.donation)),
				},
				{ label: "Selepas derma", value: rm(f.afterDonations), total: true },
			],
		},
		{
			id: "reliefs",
			heading: "Tolak pelepasan cukai",
			sentence:
				"Setiap pelepasan ditolak, hingga hadnya sendiri. Yang tinggal ialah pendapatan bercukai, iaitu jumlah yang dikenakan kadar cukai.",
			sums: [
				{ label: "Selepas derma", value: rm(f.afterDonations) },
				{ label: "Diri sendiri", value: less(rm(f.reliefs.self)) },
				{
					label: `KWSP, had ${rm(f.reliefs.epfCap)}`,
					value: less(rm(f.reliefs.epf)),
				},
				{
					label: `PERKESO dan SIP, had ${rm(f.reliefs.socsoEisCap)}`,
					value: less(rm(f.reliefs.socsoEis)),
				},
				...(f.reliefs.lindung > 0
					? [
							{
								label: `LINDUNG 24 Jam, had ${rm(f.reliefs.lindungCap)}`,
								value: less(rm(f.reliefs.lindung)),
							},
						]
					: []),
				{
					label: `Insurans hayat, had ${rm(f.reliefs.lifeInsuranceCap)}`,
					value: less(rm(f.reliefs.lifeInsurance)),
				},
				{ label: "Pendapatan bercukai", value: rm(f.chargeable), total: true },
			],
		},
		{
			id: "bands",
			heading: "Dibahagi mengikut banjaran",
			sentence:
				"Pendapatan bercukai dibahagi kepada beberapa bahagian, satu bagi setiap banjaran kadar tahun itu. Setiap kadar hanya dikenakan pada bahagian dalam banjarannya, bukan pada keseluruhan jumlah.",
			sums: f.slices.map((s, k) => ({
				label: `${rm(s.width)} ${k === 0 ? "pertama" : k === last ? "terakhir" : "berikutnya"}`,
				value: rate(s.rateBp),
			})),
		},
		...slices,
		{
			id: "added",
			heading: "Semua bahagian dicampurkan",
			sentence:
				"Cukai bagi setiap bahagian, apabila dicampurkan, ialah cukai mengikut kadar. Belum ada rebat yang ditolak.",
			sums: [
				...f.slices.map((s) => ({
					label: `${rate(s.rateBp)} × ${rm(s.width)}`,
					value: rm(s.tax),
				})),
				{ label: "Cukai mengikut kadar", value: rm(f.taxAtRates), total: true },
			],
		},
		{
			id: "rebates",
			heading: "Tolak rebat",
			sentence: `Rebat ditolak terus daripada cukai, ringgit demi ringgit, dan zakat ialah salah satunya. Rebat ${rm(f.rebate.amount)} tidak terpakai di sini, kerana ia hanya untuk pendapatan bercukai ${rm(f.rebate.upTo)} atau kurang.`,
			sums: [
				{ label: "Cukai mengikut kadar", value: rm(f.taxAtRates) },
				{ label: "Zakat", value: less(rm(f.zakat)) },
				{ label: "Cukai setahun", value: rm(f.taxForYear), total: true },
			],
		},
		{
			id: "pcb",
			heading: "Dibandingkan dengan PCB",
			sentence:
				"Tanpa Borang TP1, PCB yang dipotong setiap bulan hanya mengambil kira pelepasan diri sendiri dan KWSP. Derma, insurans hayat, PERKESO dan SIP, serta zakat tidak dikira, jadi potongannya lebih banyak daripada cukai setahun. Bezanya ialah bayaran balik, yang dibayar selepas borang nyata difailkan. Jika PCB kurang daripada cukai setahun, bezanya ialah baki cukai, yang dibayar semasa borang nyata difailkan.",
			sums: [
				{
					label: `PCB atas gaji, 12 bulan, lebih kurang ${rm(f.pcbMonth)} sebulan`,
					value: rm(f.pcbOnSalary),
				},
				{ label: "PCB atas bonus", value: rm(f.pcbOnBonus) },
				{ label: "PCB dipotong dalam setahun", value: rm(f.pcbForYear) },
				{ label: "Cukai setahun", value: less(rm(f.taxForYear)) },
				{ label: "Bayaran balik", value: rm(f.refund), total: true },
			],
			small:
				"Piagam Pelanggan LHDN menetapkan 30 hari bekerja untuk bayaran balik selepas borang nyata dihantar melalui e-Filing, dan 90 hari bekerja bagi borang kertas, jika dihantar dalam tempoh. (Sumber: LHDN, Cukai terlebih bayar, disemak 13 Disember 2026.)",
		},
	];
	return {
		heading: "Cukai setahun, langkah demi langkah",
		intro: `Ikuti cara cukai setahun dikira. Contohnya seorang bujang berumur ${TAX_WALKTHROUGH_EXAMPLE.age} tahun yang bergaji ${rm(f.salary)} sebulan dan menerima bonus ${rm(f.bonus)}, mengikut peraturan tahun ${f.year}.`,
		counter: (n: number, total: number) => `Langkah ${n} daripada ${total}`,
		back: "Kembali",
		next: "Seterusnya",
		again: "Mula semula",
		announce: (n: number, total: number, heading: string) =>
			`Langkah ${n} daripada ${total}, ${heading}.`,
		textVersion: "Lihat setiap langkah sebagai teks",
		size: {
			zoomed: "Saiz dibesarkan",
			actual: "Saiz sebenar",
			toActual: "Tukar kepada saiz sebenar.",
			toZoomed: "Tukar kepada saiz dibesarkan.",
		},
		note: `Angka contoh mengikut peraturan tahun ${f.year}. PCB atas bonus ditunjukkan sebagai cukai tambahan setahun yang dibawa oleh bonus itu, iaitu cara kaedah LHDN mengiranya bagi gaji ini. PCB atas gaji ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen; PCB dalam slip gaji anda masih mungkin sedikit berbeza.`,
		petawang:
			"Halaman Pelepasan cukai Petawang bermula daripada gaji, elaun dan bayaran tambahan yang anda masukkan di halaman Gaji, tanpa bonus atau wang lain yang diterima.",
		steps,
		/** The drawing's labels (#372): visual only, every figure is in the sums too. */
		drawing: {
			key: "Dalam rajah",
			income: "Gaji dan bonus",
			afterDonations: "Selepas derma",
			chargeable: "Pendapatan bercukai",
			donation: "Derma",
			reliefs: "Pelepasan",
			zakat: "Zakat",
			taxSoFar: "Cukai setakat ini",
			atRates: "Cukai mengikut kadar",
			year: "Cukai setahun",
			notYet: "belum dikira",
			pcb: "PCB dipotong dalam setahun",
			refund: "Bayaran balik",
			share: (pct: string, income: string) => `${pct} daripada ${income}`,
			shareBefore: (pct: string, income: string) =>
				`${pct} daripada ${income}, sebelum rebat`,
		},
	};
}

// "Cara menyemak syarikat atau skim" (#321): drafts written from the meaning (copy §26), reworded
// in the Malay specialist's pass (13 Dec). The quoted warning signs are not here: they're the SC's and BNM's own
// words (`check-a-firm.ts`), in BNM's own Malay where it has a Malay page.
export const CHECK_FIRM: Words<typeof en.CHECK_FIRM> = {
	title: "Cara menyemak syarikat atau skim",
	intro: [
		"Pengawal selia dan badan awam lain di Malaysia menyimpan daftar syarikat yang mereka lesenkan atau lindungi, serta senarai syarikat dan skim yang didapati beroperasi tanpa lesen. Halaman ini menerangkan apa yang boleh anda ketahui daripada setiap daftar dan senarai itu, dengan pautan terus ke laman web penerbitnya.",
		"Petawang tidak menyemak syarikat, tidak menyimpan senarai sendiri dan tidak menamakan mana-⁠mana syarikat. Maklumat dalam sesuatu daftar ialah apa yang diketahui oleh penerbitnya pada hari anda menyemaknya.",
	],
	sections: {
		sc: {
			heading: "Pelaburan: Suruhanjaya Sekuriti",
			note: "Suruhanjaya Sekuriti Malaysia (SC) mengawal selia pasaran modal, termasuk unit amanah, skim persaraan swasta dan saham, serta syarikat dan individu yang berurus niaga dalam produk tersebut.",
			registers: {
				checker: {
					// The SC's own Malay name for it, on its page: "Portal Semak Sebelum Labur SC".
					name: "Semak Sebelum Labur",
					text: "Menunjukkan sama ada seseorang individu atau syarikat dilesenkan atau didaftarkan oleh SC untuk menawarkan, mempromosikan atau menjual produk dan perkhidmatan pasaran modal di Malaysia. Hasil carian juga memaparkan nama yang ada dalam Senarai Amaran Pelabur SC.",
					// The SC's own Malay name for the portal (owner question 6, settled).
					link: "Portal Semak Sebelum Labur SC",
				},
				licensed: {
					name: "Pihak berlesen dan berdaftar",
					text: "Daftar awam SC bagi syarikat dan individu yang dilesenkan atau didaftarkan olehnya, termasuk yang pernah dilesenkan atau didaftarkan. Dengan daftar ini, orang ramai boleh memastikan sama ada pihak yang berurusan dengan mereka berlesen atau berdaftar.",
					link: "Daftar pihak berlesen dan berdaftar SC",
				},
				alerts: {
					name: "Senarai Amaran Pelabur",
					text: "Syarikat, individu dan laman web yang didapati oleh SC beroperasi tanpa kebenaran, termasuk pihak yang disyaki menyamar sebagai syarikat yang sah. Menurut SC, senarai ini tidak lengkap, dan pelaburan melalui syarikat atau individu tanpa kebenaran tidak dilindungi di bawah undang-⁠undang sekuriti Malaysia.",
					link: "Senarai Amaran Pelabur SC",
				},
				shariah: {
					name: "Senarai Sekuriti Patuh Syariah",
					text: "Saham dan pelaburan lain yang disenaraikan di Bursa Malaysia dan diklasifikasikan sebagai patuh Syariah oleh Majlis Penasihat Syariah SC. Majlis itu meluluskan senarai ini secara berkala.",
					link: "Senarai Sekuriti Patuh Syariah SC",
				},
			},
		},
		bnm: {
			heading: "Bank, insurans dan takaful: Bank Negara Malaysia",
			note: "Bank Negara Malaysia (BNM) melesenkan bank, syarikat insurans dan pengendali takaful, pengurup wang dan penyedia perkhidmatan kiriman wang. Menurut BNM, hanya pihak yang dilesenkannya boleh menawarkan perkhidmatan kewangan ini di Malaysia. Pelaburan dalam pasaran modal dikawal selia oleh SC.",
			registers: {
				directories: {
					name: "Direktori penyedia perkhidmatan kewangan",
					text: "Semua penyedia perkhidmatan kewangan yang dilesenkan, diluluskan atau didaftarkan oleh BNM: bank, syarikat insurans dan pengendali takaful, institusi kewangan pembangunan, penyedia perkhidmatan pembayaran, perniagaan perkhidmatan wang dan lain-⁠lain.",
					link: "Direktori BNM",
				},
				alerts: {
					name: "Senarai Amaran Pengguna Kewangan",
					text: "Syarikat dan skim yang mungkin membuat dakwaan palsu bahawa mereka dilesenkan, diberi kuasa atau dikawal selia oleh BNM. Senarai ini disusun berdasarkan laporan orang ramai dan semakan BNM terhadap laporan tersebut. Menurut BNM, syarikat atau skim yang tidak tersenarai, atau yang telah digugurkan daripada senarai, belum tentu dilesenkan atau dikawal selia oleh BNM.",
					link: "Senarai Amaran Pengguna Kewangan BNM",
				},
			},
		},
		pidm: {
			heading: "Perlindungan deposit: PIDM",
			note: `Perbadanan Insurans Deposit Malaysia (PIDM) melindungi deposit sehingga ${pidmLimit} bagi setiap pendeposit di setiap bank ahli. PIDM tidak melindungi pelaburan seperti unit amanah atau saham.`,
			registers: {
				members: {
					name: "Bank ahli",
					text: "Setiap bank perdagangan dan bank Islam berlesen di Malaysia wajib menjadi ahli PIDM menurut undang-⁠undang. Bank ahli mempamerkan tanda keahlian PIDM di pintu masuk cawangannya.",
					link: "Senarai bank ahli PIDM",
				},
			},
		},
		ppa: {
			heading: "Skim Persaraan Swasta: PPA",
			note: "SC mengawal selia Skim Persaraan Swasta (PRS). Pentadbir Pencen Swasta (PPA) menyimpan rekod berpusat bagi setiap ahli.",
			registers: {
				providers: {
					name: "Penyedia PRS",
					text: "Senarai PPA bagi syarikat yang menawarkan dana PRS, berserta maklumat untuk menghubungi setiap syarikat.",
					link: "Senarai penyedia PRS PPA",
				},
			},
		},
	},
	licence: [
		"Teks ini dikongsi di bawah ",
		"CC BY 4.0",
		", kecuali tanda amaran yang dipetik daripada SC dan BNM, yang hak ciptanya milik mereka.",
	],
	signs: {
		heading: "Tanda amaran, menurut pengawal selia",
		intro:
			"SC dan BNM menerangkan ciri-⁠ciri biasa penipuan dan skim haram. Penerangan mereka dipetik di bawah sebagaimana yang mereka tulis. Petawang tidak menambah senarai tanda amarannya sendiri.",
		tipu: "SC menyenaraikan janji berikut, yang huruf awalnya membentuk perkataan TIPU:",
		// The SC's lines are in English only, and the lead-in says so (PM321-2).
		scList:
			"Ciri-⁠ciri penipuan pelaburan semasa seperti yang disenaraikan oleh SC (dalam bahasa Inggeris), tidak termasuk satu ciri yang menyebut nama platform media sosial:",
		scLink: "Halaman amaran penipuan SC",
		bnmList: "Penerangan BNM tentang penipuan dan skim pelaburan haram:",
		bnmLink: "Tindakan jika anda telah ditipu, menurut BNM",
	},
};

export const RELIEFS: Words<typeof en.RELIEFS> = (() => {
	const f = reliefsGuideFigures(LATEST_YEAR);
	return {
		title: "Memahami pelepasan cukai",
		ways: {
			heading: "Tiga cara cukai berkurang",
			relief: `Pelepasan cukai ditolak sebelum cukai dikira, jadi pendapatan bercukai anda lebih rendah. Setiap jenis mempunyai hadnya sendiri, contohnya ${rm(f.lifeInsuranceCap)} untuk insurans hayat.`,
			rebate: `Rebat ditolak terus daripada cukai, ringgit demi ringgit. Yang biasa ialah ${rm(f.rebate)} jika pendapatan bercukai ${rm(f.rebateUpTo)} atau kurang, dan zakat. Rebat boleh mengurangkan cukai hingga sifar, tetapi tidak kurang daripada itu: bakinya tidak dipulangkan. Semua jenis zakat yang anda bayar dalam tahun itu dikira bersama, termasuk fitrah, jika anda mempunyai resitnya.`,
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
		walk: walkWords(walkthroughFigures(LATEST_YEAR)),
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

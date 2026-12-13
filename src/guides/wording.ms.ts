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

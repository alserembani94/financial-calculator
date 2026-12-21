// Simulator (#317) dalam bahasa Melayu: setiap perkataan yang dijangka ditaip daripada
// docs/research/what-you-own-copy.md (§11, §12 dan draf §27). Kesnya dalam ./test/page-cases.tsx;
// kembarnya dalam bahasa Inggeris ialah SimulatorScreen.test.tsx. Tiada bahasa Inggeris daripada
// modul kata-kata yang tinggal di halaman. React Aria keeps the table it first reads for the page's
// life, so this file gives it the Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { GOAL_SEEKING_MS } from "./test/guards";
import { pageCases } from "./test/page-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("\u2060", "").trim();
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);

pageCases({
	path: "/ms/simulator",
	heading: "Simulator",
	intro:
		"Berdasarkan apa yang telah anda tambah di Harta anda, cuba umur persaraan dan kenaikan gaji yang berbeza, serta jumlah untuk dibandingkan. Semua angka dalam nilai wang hari ini. Peta anda tetap menggunakan andaian KWSP sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana.",
	settings: "Tetapan anda",
	retire: "Umur persaraan",
	retireHelp: (age) => `Melebihi umur anda (${age}), sehingga 100.`,
	retireError: "Sila masukkan umur sebagai nombor bulat, dari 1 hingga 100.",
	raise: "Kenaikan gaji setahun",
	raiseHelp:
		"Sebagai rujukan, gaji bulanan median warganegara Malaysia pada tahun 2025 ialah RM 2,940.00 (DOSM). Ini bukan ramalan.",
	raiseNote:
		"Jika kenaikan gaji lebih rendah daripada inflasi, setiap tahun gaji anda membeli semakin sedikit apabila harga naik. Sebab itu KWSP di sini boleh lebih rendah daripada di Harta anda, yang menganggap kuasa beli gaji anda kekal seperti hari ini.",
	inflation: "Inflasi setahun",
	inflationHelp:
		"Digunakan untuk memaparkan semua angka dalam nilai wang hari ini. Kadar asalnya 1.77%, iaitu purata kadar inflasi tahunan DOSM dari 2016 hingga 2025.",
	rules:
		"Peraturan KWSP hari ini dianggap kekal setiap tahun, dan tiada pengeluaran dibuat sebelum umur persaraan.",
	at: (age) => `Pada umur ${age}, dalam nilai wang hari ini`,
	range: (low, high) => `Antara ${low} dan ${high}`,
	nominal: (amount, year) =>
		`Dalam ringgit tahun ${year}, sebelum mengambil kira inflasi: kira-kira ${amount}`,
	moreThan: "Lebih daripada",
	nominalBeyond: (year) =>
		`Dalam ringgit tahun ${year}, sebelum mengambil kira inflasi: lebih daripada RM 1,000,000,000,000`,
	chartBeyond: "Lebih daripada RM 1,000,000,000,000",
	lessThan: "Kurang daripada",
	nominalLess: (year) =>
		`Dalam ringgit tahun ${year}, sebelum mengambil kira inflasi: kurang daripada RM 1,000`,
	beyond:
		"Sesetengah angka di sini berhenti pada RM 1,000,000,000,000, iaitu had kiraan halaman ini.",
	count: (n, fromSalary) =>
		n === 0
			? "Jumlah ini hanya merangkumi KWSP daripada gaji anda."
			: `Jumlah ini merangkumi ${n} item daripada Harta anda${fromSalary ? " serta KWSP daripada gaji anda" : ""}.`,
	skipped:
		"Hartanah, kenderaan dan seumpamanya, serta item yang tiada kadar, tidak dimasukkan dalam unjuran.",
	fromZero:
		"Belum ada simpanan KWSP di Harta anda, jadi KWSP di sini bermula daripada RM 0.00 dan hanya mengira caruman daripada gaji anda.",
	fromZeroLink: "Masukkan simpanan KWSP di Harta anda",
	chart: (age) => `Unjuran hingga umur ${age}`,
	end: (age) => `Bersara pada umur ${age}`,
	key: "Garis penuh: anggaran pertengahan bagi semua yang dikira. Kawasan berlorek: julat rendah hingga tinggi.",
	keyAlso:
		"Garis bertitik: anggaran pertengahan bagi KWSP sahaja, semua akaun.",
	key55:
		"Garis pada umur 55: simpanan KWSP mula boleh dikeluarkan pada umur ini.",
	keyTiers:
		"Tanda pendek pada umur 60: penanda aras KWSP (KWSP, angka 2026) diukur dengan simpanan persaraan KWSP seperti di Peta anda (Akaun Persaraan), bukan dengan semua akaun atau jumlah keseluruhan.",
	also: "KWSP sahaja",
	benchmarkSource: "Penanda aras KWSP pada umur 60 (KWSP, angka 2026)",
	benchmarks: ["Simpanan Asas", "Simpanan Mencukupi", "Simpanan Dipertingkat"],
	epfAlone: (low, high) =>
		`KWSP sahaja (semua akaun) pada umur 60: antara ${low} dan ${high}.`,
	yourMap: (low, high) =>
		`Penanda aras KWSP dibandingkan dengan simpanan persaraan KWSP seperti di Peta anda, iaitu Akaun Persaraan sahaja, berdasarkan andaian KWSP sendiri. Pada umur 60, simpanan itu antara ${low} dan ${high}.`,
	yourMapNone:
		"Penanda aras KWSP dibandingkan dengan simpanan persaraan KWSP seperti di Peta anda, iaitu Akaun Persaraan sahaja, bukan dengan jumlah ini.",
	notAbove:
		"Umur persaraan mesti lebih tinggi daripada umur anda. Ubah umur persaraan untuk melihat unjuran.",
	before55: (at55, at60) =>
		`KWSP terus bertambah melalui dividen sahaja: kira-kira ${at55} pada umur 55 dan ${at60} pada umur 60, apabila simpanan itu boleh dikeluarkan.`,
	benchmarkOnly60:
		"Penanda aras KWSP ditetapkan untuk umur 60, jadi ia hanya dipaparkan apabila umur persaraan 60.",
	above75:
		"Caruman KWSP berhenti pada umur 75; selepas itu simpanan hanya bertambah melalui dividen.",
	tableCaption: "Mengikut umur, dalam nilai wang hari ini",
	columns: ["Umur", "Rendah", "Pertengahan", "Tinggi"],
	estimate:
		"Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.",
	noSalary: {
		title: "Masukkan gaji untuk mengira KWSP",
		line: "Caruman KWSP hanya dikira jika gaji dimasukkan. Item yang tidak bergantung pada gaji tetap dipaparkan.",
		noAge: "Masukkan gaji dan umur untuk melihat unjuran di sini.",
		button: "Masukkan gaji",
	},
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi perubahan anda di sini kekal selagi tab ini dibuka sahaja.",
	newer:
		"Pilihan anda di halaman ini disimpan oleh versi Petawang yang lebih baharu, jadi perubahan anda kekal selagi tab ini dibuka sahaja.",
	// #318: salinan §11, §12 dan §13, serta draf §28.
	compare: "Jumlah untuk dibandingkan (pilihan)",
	compareHelp:
		"Apa-apa jumlah yang anda fikirkan, dalam nilai wang hari ini, contohnya jumlah yang ingin anda miliki menjelang umur persaraan. Carta akan menandakan jumlah itu dan menunjukkan pada umur berapa ia dicapai. Petawang tidak menilai sama ada ia mencukupi.",
	compareError:
		"Sila masukkan jumlah lebih daripada RM 0.00 dan tidak melebihi RM 100,000,000.00.",
	compareRemove: "Buang jumlah ini",
	compareLine: (amount) => `Jumlah untuk dibandingkan: ${amount}`,
	reached: (age) => `Dicapai pada umur ${age} dalam senario pertengahan.`,
	notReached: (age) =>
		`Belum dicapai pada umur ${age} dalam senario pertengahan.`,
	reachedNow: (age) =>
		`Sudah dicapai sekarang, dan kekal begitu hingga umur ${age} dalam senario pertengahan.`,
	yourAmount: "Jumlah anda",
	yourAmountAbove: "Jumlah anda, di atas carta",
	keyCompare: "Garis putus-putus melintang: jumlah anda untuk dibandingkan.",
	keyCompareAbove:
		"Jumlah anda untuk dibandingkan jauh lebih tinggi daripada angka lain dalam carta, jadi ia hanya dicatatkan di bahagian atasnya, tanpa garis.",
	reset: "Kembali kepada angka Harta anda",
	allOff:
		"Tiada apa-apa untuk dijumlahkan kerana tiada kotak yang ditanda di bawah Kandungannya.",
	parts: {
		heading: "Kandungannya",
		include: (name) => `Sertakan ${name}`,
		now: (value) => `Kini ${value}`,
		monthly: (amount) => `, ditambah ${amount} sebulan`,
		extra: (amount) => `, serta tambahan ${amount} sebulan sebagai andaian`,
		at: (age, amount) =>
			`Anggaran pertengahan pada umur ${age}: kira-kira ${amount}`,
		atLess: (age) =>
			`Anggaran pertengahan pada umur ${age}: kurang daripada RM 1,000`,
		atBeyond: (age) =>
			`Anggaran pertengahan pada umur ${age}: lebih daripada RM 1,000,000,000,000`,
		epfInvest: "Unit i\u2060-\u2060Invest tidak termasuk dalam unjuran ini.",
		out: "Tidak disertakan dalam jumlah.",
		epfBasis: "Berdasarkan dividen KWSP dari 2016 hingga 2025",
		bankBasis:
			"Berdasarkan kadar simpanan purata bank perdagangan konvensional (BNM) dari 2016 hingga 2025",
		whatIf: (rate) => `Pada kadar andaian ${rate} setahun`,
		noRecord: "Tiada rekod awam: masukkan kadar di sini atau di Harta anda",
		thing: "Tidak diunjurkan: barang milik anda",
		sspn: "Simpanan SSPN biasanya dikeluarkan untuk pendidikan anak.",
		edit: "Ubah di Harta anda",
		editLabel: (name) => `Ubah di Harta anda: ${name}`,
		tryOther: "Cuba angka lain di sini",
		tryOtherLabel: (name) => `Cuba angka lain di sini: ${name}`,
		extraLabel: "Tambahan sebulan",
		rateLabel: "Kadar setahun",
		note: "Angka ini hanya untuk dicuba di sini. Angka di Harta anda tidak berubah.",
		extraError: (most) =>
			`Sila masukkan jumlah dari RM 0.00 hingga ${most} sebulan.`,
		rateError: (min, max) =>
			`Sila masukkan kadar dari ${min} hingga ${max} setahun.`,
		epfMinimum:
			"Simpanan KWSP Konvensional mempunyai dividen minimum 2.50% setahun mengikut undang-undang.",
		yearLimit: (yearly) =>
			`Ini bersamaan ${yearly} setahun. Had KWSP bagi caruman sukarela seperti i-Simpan ialah RM 100,000.00 setahun.`,
		epfYearCap:
			"Dalam unjuran ini, caruman sukarela dikira hanya sehingga had tahunan KWSP, iaitu RM 100,000.00.",
		names: {
			epf: "KWSP",
			bank: "Akaun bank",
			house: "Hartanah",
			unitTrust: "Unit amanah",
		},
	},
	// Perkataan yang digunakan untuk mencari matlamat atau memberi isyarat: tiada di halaman (ADR-0011).
	forbidden: GOAL_SEEKING_MS,
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		// A source's own English title, marked as in English, as the guides cite them (CR317-6).
		const own = text.replaceAll(
			'"Salaries and Wages Survey Report, 2025" (dalam bahasa Inggeris)',
			"",
		);
		return ENGLISH.filter((words) => own.includes(words));
	},
});

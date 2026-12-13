// Simulator (#317) dalam bahasa Melayu: setiap perkataan yang dijangka ditaip daripada
// docs/research/what-you-own-copy.md (§11, §12 dan draf §27). Kesnya dalam ./test/page-cases.tsx;
// kembarnya dalam bahasa Inggeris ialah SimulatorScreen.test.tsx. Tiada bahasa Inggeris daripada
// modul kata-kata yang tinggal di halaman. React Aria keeps the table it first reads for the page's
// life, so this file gives it the Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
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
		"Cuba umur persaraan dan kenaikan gaji, menggunakan apa yang anda tambah di Harta anda. Semuanya dalam nilai wang hari ini. Peta anda kekal dengan andaian KWSP sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana.",
	settings: "Tetapan anda",
	retire: "Umur persaraan",
	retireHelp: (age) => `Melebihi umur anda (${age}), sehingga 100.`,
	retireError: "Masukkan umur dalam tahun penuh, sehingga 100.",
	raise: "Kenaikan gaji setahun",
	raiseHelp:
		"Sebagai rujukan: gaji bulanan median warganegara Malaysia ialah RM 2,940.00 pada 2025 (DOSM). Bukan ramalan.",
	raiseNote:
		"Pada 0.00% setahun, gaji anda kekal pada angka ringgit hari ini, jadi nilainya membeli lebih sedikit setiap tahun apabila harga naik. Sebab itu KWSP di sini boleh lebih rendah daripada di Harta anda, yang mengekalkan kuasa beli gaji anda seperti hari ini.",
	inflation: "Inflasi setahun",
	inflationHelp:
		"Digunakan untuk menunjukkan semuanya dalam nilai wang hari ini. Bermula pada 1.77%: purata kadar inflasi tahunan DOSM dari 2016 hingga 2025.",
	rules:
		"Menganggap peraturan KWSP hari ini untuk setiap tahun. Tiada pengeluaran sebelum umur persaraan.",
	at: (age) => `Pada umur ${age}, dalam nilai wang hari ini`,
	range: (low, high) => `Antara ${low} dan ${high}`,
	nominal: (amount, year) =>
		`Dalam ringgit tahun ${year}, sebelum inflasi ditolak: kira-kira ${amount}`,
	count: (n, fromSalary) =>
		n === 0
			? "Jumlah ini merangkumi KWSP daripada gaji anda sahaja."
			: `Jumlah ini merangkumi ${n} item daripada Harta anda${fromSalary ? ", dan KWSP daripada gaji anda" : ""}.`,
	skipped:
		"Barang seperti hartanah dan kenderaan, serta item tanpa kadar, tidak diunjurkan.",
	fromZero:
		"Harta anda belum ada simpanan KWSP, jadi KWSP di sini bermula daripada RM 0.00 dan hanya menambah caruman daripada gaji anda.",
	fromZeroLink: "Masukkan simpanan KWSP anda di Harta anda",
	chart: (age) => `Unjuran hingga umur ${age}`,
	end: (age) => `Bersara pada umur ${age}`,
	key: "Garis penuh: anggaran pertengahan bagi semua yang dimasukkan. Kawasan berlorek: rendah hingga tinggi.",
	keyAlso: "Garis bertitik: KWSP sahaja, semua akaun, anggaran pertengahan.",
	key55: "Garis pada umur 55: apabila simpanan KWSP mula boleh dikeluarkan.",
	keyTiers:
		"Tanda pendek pada umur 60: penanda aras KWSP (KWSP, angka 2026), untuk simpanan persaraan KWSP, bukan jumlah keseluruhan.",
	also: "KWSP sahaja",
	benchmarkSource: "Penanda aras KWSP pada umur 60 (KWSP, angka 2026)",
	benchmarks: ["Simpanan Asas", "Simpanan Mencukupi", "Simpanan Dipertingkat"],
	epfAlone: (low, high) =>
		`KWSP sahaja pada umur 60, semua akaun: antara ${low} dan ${high}.`,
	yourMap: (low, high) =>
		`Penanda aras KWSP dibandingkan dengan simpanan persaraan KWSP, seperti di Peta anda: Akaun Persaraan sahaja, dengan andaian KWSP sendiri. Pada umur 60, ia antara ${low} dan ${high}.`,
	yourMapNone:
		"Penanda aras KWSP dibandingkan dengan simpanan persaraan KWSP, seperti di Peta anda: Akaun Persaraan sahaja, bukan jumlah ini.",
	notAbove:
		"Umur persaraan anda mesti melebihi umur anda. Ubahnya untuk melihat unjuran.",
	before55: (at55, at60) =>
		`KWSP terus bertambah dengan dividen sahaja: kira-kira ${at55} pada umur 55 dan ${at60} pada umur 60, apabila boleh dikeluarkan.`,
	benchmarkOnly60:
		"Penanda aras KWSP adalah untuk umur 60, jadi ia hanya dipaparkan apabila umur persaraan ialah 60.",
	above75:
		"Caruman KWSP berhenti pada umur 75; selepas itu ia bertambah dengan dividen sahaja.",
	tableCaption: "Mengikut umur, dalam nilai wang hari ini",
	columns: ["Umur", "Rendah", "Pertengahan", "Tinggi"],
	estimate:
		"Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.",
	noSalary: {
		title: "Masukkan gaji untuk mengira KWSP",
		line: "Masukkan gaji untuk mengira caruman KWSP. Item yang tidak bergantung pada gaji masih dipaparkan.",
		noAge: "Masukkan gaji dan umur anda untuk melihat unjuran di sini.",
		button: "Masukkan gaji",
	},
	blocked:
		"Pelayar ini tidak menyimpan butiran, jadi apa yang anda ubah di sini kekal hanya selagi tab ini dibuka.",
	newer:
		"Umur persaraan, kenaikan gaji dan inflasi di sini disimpan oleh versi Petawang yang lebih baharu, jadi apa yang anda ubah kekal hanya selagi tab ini dibuka.",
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

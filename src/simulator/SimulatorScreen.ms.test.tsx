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
		"Cuba umur persaraan dan kenaikan gaji yang berbeza, berdasarkan apa yang telah anda tambah di Harta anda. Semua angka dalam nilai wang hari ini. Peta anda tetap menggunakan andaian KWSP sendiri.",
	privacy:
		"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana.",
	settings: "Tetapan anda",
	retire: "Umur persaraan",
	retireHelp: (age) => `Melebihi umur anda (${age}), sehingga 100.`,
	retireError: "Sila masukkan umur sebagai nombor bulat, sehingga 100.",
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
		"Umur persaraan, kenaikan gaji dan inflasi ini disimpan oleh versi Petawang yang lebih baharu, jadi perubahan anda kekal selagi tab ini dibuka sahaja.",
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

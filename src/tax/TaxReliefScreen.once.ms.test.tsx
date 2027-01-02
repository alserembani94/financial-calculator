// Zakat paid once on Tax relief (#656), in Malay. The cases are ./test/once-cases.tsx.

import { vi } from "vitest";
import { englishIn } from "#/site/test/english-in";
import { onceCases } from "./test/once-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

onceCases({
	path: "/ms/tax-relief",
	add: "Tambah pelepasan",
	save: "Simpan",
	saveChanges: "Simpan perubahan",
	amount: (year) => `Dibayar pada tahun ${year}`,
	errorKind: "Sila pilih jenisnya",
	errorEmpty: "Sila masukkan jumlahnya",
	zakat: "Zakat",
	zakatQuestion: "Bagaimana zakat ini dibayar?",
	zakatPayroll: "Melalui majikan (potongan gaji atau Borang TP1)",
	tile: "Zakat yang dibayar sekali",
	hint: "Seperti zakat fitrah, wang simpanan atau pengeluaran KWSP",
	regular:
		"Bayar zakat ini setiap bulan atau setiap tahun? Tambah di halaman Komitmen.",
	which: "Zakat jenis apa?",
	kinds: [
		"Zakat fitrah",
		"Zakat wang simpanan",
		"Zakat emas",
		"Zakat saham dan pelaburan",
		"Zakat aset digital",
		"Zakat perniagaan",
		"Zakat pengeluaran KWSP",
		"Qadha zakat",
		"Zakat ASNB Kelas B",
		"Zakat lain",
	],
	asnbHint:
		"Ikut tahun pada resit. Zakat ASB bagi tahun 2026 ditolak pada 1 Januari 2027, jadi ia dikira pada tahun 2027.",
	kwsp: "KWSP memberikan resit bagi zakat yang ditolak daripada dividen Simpanan Shariah anda, tetapi kami tidak menemui kenyataan rasmi bahawa ia mengurangkan cukai, jadi ia tidak dikira di sini.",
	tabungHaji:
		"Tabung Haji membayar zakat sebelum mengagihkan keuntungan. Kami tidak menemui kenyataan rasmi bahawa anda boleh menuntutnya, jadi ia tidak dikira di sini.",
	cardRow:
		'Zakat pengeluaran KWSP Melalui majikan (potongan gaji atau Borang TP1) Ditambah di bawah "Dibayar pada tahun 2026" RM 600.00',
	otherHint:
		"Seperti zakat perak, tanaman atau ternakan. Sedekah, wakaf, fidyah dan kaffarah bukan zakat, jadi tidak dimasukkan di sini.",
	englishIn,
});

// Malay for the calculator tool's own words (#239), written from the meaning (docs/brand.md, Malay
// voice), typed as the English with every string widened. A draft for Atif's review.

import { formatRinggit } from "#/design-system/lib/money";
import type { Words } from "#/site/language";
import type * as en from "./wording";

export const YEAR_NOTE: Words<typeof en.YEAR_NOTE> = {
	earlier: (asked, used) =>
		`Peraturan tahun ${asked} tiada dalam Petawang, jadi pecahan ini menggunakan peraturan tahun ${used}.`,
};

export const SALARY_ONLY: Words<typeof en.SALARY_ONLY> =
	"Tanpa elaun, bayaran kerja lebih masa, komisen atau bonus.";

export const WARNINGS: Words<typeof en.WARNINGS> = {
	belowMinimumWage: (minimumWage) =>
		`Gaji ini di bawah gaji minimum kebangsaan bagi kerja sepenuh masa, iaitu ${formatRinggit(minimumWage, { whole: true })} sebulan (Perintah Gaji Minimum 2024). Potongan di sini dikira atas jumlah gaji yang dinyatakan.`,
	noPageLink: (upTo) =>
		`Halaman Gaji Petawang menerima gaji sehingga ${formatRinggit(upTo, { whole: true })}, jadi tiada pautan ke pecahan ini.`,
	linkSalaryOnly: (upTo) =>
		`Pautan ini membuka halaman Gaji dengan gaji ini sahaja, tanpa elaun dan bayaran tambahan, jadi angkanya berbeza daripada angka di sini. Elaun dan bayaran tambahan boleh ditambah di halaman itu, sehingga ${formatRinggit(upTo, { whole: true })} setiap satu.`,
	spouseIgnored:
		"Sama ada pasangan bekerja hanya diambil kira bagi orang yang berkahwin, jadi butiran itu tidak digunakan.",
};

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
	"Tiada elaun atau kerja lebih masa, dan tiada bonus.";

export const WARNINGS: Words<typeof en.WARNINGS> = {
	belowMinimumWage: (minimumWage, epfOn) =>
		`Gaji ini di bawah gaji minimum kebangsaan bagi kerja sepenuh masa, iaitu ${formatRinggit(minimumWage, { whole: true })} sebulan (Perintah Gaji Minimum 2024).${epfOn === null ? "" : ` KWSP tetap dikira atas ${formatRinggit(epfOn, { whole: true })}.`} Petawang tidak meliputi gaji kerja separuh masa, jadi angka ini mungkin berbeza daripada slip gaji anda.`,
	takeHomeBelowZero:
		"Jumlah potongan melebihi gaji, jadi gaji bersih di bawah sifar.",
	noPageLink: {
		from: (from) =>
			`Halaman Gaji Petawang menerima gaji mulai ${formatRinggit(from, { whole: true })}, jadi tiada pautan ke pecahan ini.`,
		upTo: (upTo) =>
			`Halaman Gaji Petawang menerima gaji sehingga ${formatRinggit(upTo, { whole: true })}, jadi tiada pautan ke pecahan ini.`,
	},
	spouseIgnored:
		"Sama ada pasangan bekerja hanya diambil kira bagi orang yang berkahwin, jadi butiran itu tidak digunakan.",
};

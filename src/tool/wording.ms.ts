// Malay for the calculator tool's own words (#239), written from the meaning (docs/brand.md, Malay
// voice), typed as the English with every string widened. A draft for Atif's review.

import {
	CARD_MINIMUM_FLOOR,
	fortnightMonths,
	monthsApart,
} from "#/commitments";
import { FORM, LISTS } from "#/commitments/wording.ms";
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

export const COMMITMENTS: Words<typeof en.COMMITMENTS> = {
	noSalary:
		"Tiada gaji dinyatakan, jadi hanya jumlah komitmen ditunjukkan. Baki selepas komitmen, DSR dan NDI dikira daripada gaji bersih.",
	takeHomeAsGiven:
		"Kiraan ini menggunakan gaji bersih yang dinyatakan, bukan yang dikira daripada gaji. Pautan ini membuka komitmen ini tanpa gaji bersih itu, jadi sebarang gaji bersih, DSR dan NDI di situ dikira daripada gaji di halaman itu.",
	warnings: {
		...WARNINGS,
		belowMinimumWage: (minimumWage) =>
			`Gaji ini di bawah gaji minimum kebangsaan bagi kerja sepenuh masa, iaitu ${formatRinggit(minimumWage, { whole: true })} sebulan (Perintah Gaji Minimum 2024). Gaji bersih di sini dikira atas jumlah gaji yang dinyatakan.`,
		noPageLink: (upTo) =>
			`Halaman Petawang menerima gaji sehingga ${formatRinggit(upTo, { whole: true })}, jadi tiada pautan ke angka ini.`,
		linkSalaryOnly: () =>
			"Pautan ini membuka komitmen ini dengan gaji sahaja, tanpa elaun dan bayaran tambahan, jadi gaji bersih, baki, DSR dan NDI di situ berbeza daripada angka di sini.",
	},
	onlyListed:
		"Hanya bayaran yang dinyatakan dikira. Perbelanjaan harian seperti makanan dan minyak tidak dikira.",
	basis: ({ kind, amount, often, paymentsLeft }, monthly) => {
		if (kind === "card" && amount < CARD_MINIMUM_FLOOR)
			return `Kesemua ${formatRinggit(amount)} yang terhutang, kerana jumlahnya kurang daripada bayaran minimum ${formatRinggit(CARD_MINIMUM_FLOOR)}. ${FORM.cardSource}`;
		if (kind === "card") return `${FORM.hint.card} ${FORM.cardSource}`;
		const apart = monthsApart(often);
		if (apart === 1) return undefined;
		if (apart === 12) return `${LISTS.facts.yearly(amount, monthly)}.`;
		if (apart !== null)
			return `${LISTS.facts.everyMonths(amount, apart, monthly)}.`;
		return paymentsLeft === undefined
			? `${formatRinggit(amount)} setiap dua minggu, dikira sebagai ${formatRinggit(monthly)} sebulan: 26 bayaran setahun, dibahagikan kepada 12 bulan.`
			: `${formatRinggit(amount)} setiap dua minggu, tinggal ${paymentsLeft} bayaran, dikira sebagai ${formatRinggit(monthly)} sebulan selama ${fortnightMonths(paymentsLeft)} bulan.`;
	},
};

export const WHAT_YOU_OWN: Words<typeof en.WHAT_YOU_OWN> = {
	warnings: {
		owedNotGiven:
			"Baki pinjaman atau kad tidak dinyatakan, jadi nilai bersih di sini ialah jumlah harta sahaja.",
		linkWithoutOwed:
			"Pautan ini hanya membuka harta yang disenaraikan, tanpa baki pinjaman dan kad, jadi nilai bersih di situ berbeza. Di Petawang, baki itu diambil daripada halaman Komitmen.",
		linkWithoutEpf:
			"Pautan ini tidak termasuk KWSP, jadi angka di situ berbeza. Baki setiap akaun boleh dimasukkan di halaman itu.",
		noLinkEpf:
			"Pautan tidak dapat menyertakan simpanan KWSP bagi umur 55 ke atas, jadi tiada pautan untuk angka ini. Baki setiap akaun boleh dimasukkan di halaman Harta anda di Petawang.",
	},
	valuesGiven:
		"Setiap nilai ialah nilai yang dinyatakan. Petawang tidak mencari harga atau menyemak nilai.",
};

// Unjuran di Harta anda (#316) dalam bahasa Melayu: setiap perkataan yang dijangka ditaip daripada
// docs/research/what-you-own-copy.md (§5, §10 dan draf §25). Kesnya dalam
// ./test/projection-cases.tsx; kembarnya dalam bahasa Inggeris ialah
// WhatYouOwnScreen.projection.test.tsx.

import { vi } from "vitest";
import { projectionCases } from "./test/projection-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

projectionCases({
	path: "/ms/what-you-own",
	listHeading: "Harta anda",
	save: "Simpan",
	edit: (name, value) => `Ubah ${name}, ${value}`,
	names: {
		asnb: "Unit amanah ASNB",
		th: "Tabung Haji",
		prs: "PRS",
		epf: "KWSP",
		fd: "Deposit tetap",
	},
	atRange: (age, low, high, basis) =>
		`Pada umur ${age}: kira-kira ${low} hingga ${high} dalam nilai wang hari ini, berdasarkan ${basis}`,
	atOwn: (age, amount, rate) =>
		`Pada umur ${age}: kira-kira ${amount} dalam nilai wang hari ini, pada kadar anda ${rate} setahun`,
	atDeposit: (age, amount, rate) =>
		`Pada umur ${age}: kira-kira ${amount} dalam nilai wang hari ini, pada kadar deposit ${rate} setahun, diperbaharui pada kadar itu`,
	nominalRange: (year, low, high) =>
		`Dalam ringgit tahun ${year}: kira-kira ${low} hingga ${high}`,
	nominal: (year, amount) => `Dalam ringgit tahun ${year}: kira-kira ${amount}`,
	basis: {
		asnb: "rekod ASB sendiri, 2016 hingga 2025",
		asnbClassB: "rekod ASB sendiri selepas zakat (Kelas B), 2016 hingga 2025",
		th: "rekod Tabung Haji sendiri, 2019 hingga 2025",
		sspn: "rekod SSPN sendiri, 2016 hingga 2025",
		bank: "purata kadar simpanan Bank Negara Malaysia, 2016 hingga 2025",
		epf: "dividen KWSP, 2016 hingga 2025",
	},
	needsRate: (age) => `Masukkan kadar anda untuk melihatnya pada umur ${age}`,
	needsDepositRate: (age) =>
		`Masukkan kadar deposit untuk melihatnya pada umur ${age}`,
	latest: {
		asnb: "ASB membayar 5.75 sen seunit bagi 2025 (PNB, 19 Disember 2025)",
		th: "Tabung Haji membayar 3.50% bagi 2025 (Tabung Haji, 18 Mac 2026)",
		sspn: "SSPN membayar 4.10% bagi 2025 (PTPTN, 6 Mei 2026)",
	},
	below: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana ${rate} lebih rendah daripada inflasi yang digunakan (${inflation}).`,
	belowRecord: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana kadar tertinggi dalam rekod, ${rate}, pun lebih rendah daripada inflasi yang digunakan (${inflation}).`,
	epfMinimum:
		"Simpanan KWSP Konvensional mempunyai dividen minimum 2.50% setahun mengikut undang-undang.",
	uses: (age) => `Unjuran menggunakan umur persaraan ${age}.`,
	noAge: "Unjuran memerlukan umur yang disimpan bersama gaji anda.",
	noAgeLink: "Masukkan gaji",
	ageReached: (age, retire) =>
		`Umur anda yang disimpan di Gaji (${age}) telah mencapai umur persaraan yang digunakan (${retire}), jadi tiada unjuran.`,
	ownRate: "Kadar anda setahun (pilihan)",
	ownRateHelp:
		"Petawang tidak mencadangkan kadar. Tanpanya, item ini tidak diunjurkan.",
	ownRateHelpRecord: (basis) => `Biarkan kosong untuk menggunakan ${basis}.`,
	backToRecord: "Guna rekod yang diterbitkan",
	classB: "Kelas B, dibayar selepas zakat?",
	classBHelp: "Sesetengah akaun ASNB menerima agihan selepas zakat ditolak.",
	yes: "Ya",
	no: "Tidak",
	rateMarket: "Sila masukkan kadar antara −50.00% hingga 50.00% setahun.",
	rateScheme: "Sila masukkan kadar antara 0.00% hingga 50.00% setahun.",
});

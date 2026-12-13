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
	basis: {
		asnb: "rekod ASB sendiri, 2016 hingga 2025",
		asnbClassB:
			"rekod ASB sendiri ditolak zakat 2.57% (Kelas B), 2016 hingga 2025",
		th: "rekod Tabung Haji sendiri, 2019 hingga 2025",
		sspn: "rekod SSPN sendiri, 2016 hingga 2025",
		bank: "purata kadar simpanan konvensional bank perdagangan (BNM), 2016 hingga 2025",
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
	latestClassB:
		"ASB membayar 5.75 sen seunit bagi 2025 sebelum zakat (PNB, 19 Disember 2025)",
	below: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana ${rate} lebih rendah daripada inflasi yang digunakan (${inflation}).`,
	belowRecord: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana kadar tertinggi dalam rekod, ${rate}, pun lebih rendah daripada inflasi yang digunakan (${inflation}).`,
	epfMinimum:
		"Simpanan KWSP Konvensional mempunyai dividen minimum 2.50% setahun mengikut undang-undang.",
	uses: (age) => `Unjuran menggunakan umur persaraan ${age}.`,
	todaysMoney:
		"Jumlah dalam nilai wang hari ini menunjukkan apa yang boleh dibeli dengannya sekarang, dengan harga naik 1.8% setahun.",
	noAge: "Unjuran memerlukan umur yang disimpan bersama gaji anda.",
	noAgeLink: "Masukkan gaji",
	ageReached: (age, retire) =>
		`Umur anda yang disimpan di Gaji (${age}) telah mencapai atau melepasi umur persaraan yang digunakan (${retire}), jadi tiada unjuran.`,
	ageReachedEpf: (age, retire) =>
		`Umur yang dimasukkan dalam borang KWSP (${age}) telah mencapai atau melepasi umur persaraan yang digunakan (${retire}), jadi tiada unjuran.`,
	epfNoSalary:
		"Tanpa gaji yang disimpan, unjuran ini tidak termasuk caruman KWSP daripada gaji anda.",
	beyond: (age) =>
		`Pada umur ${age}: melebihi RM 1,000,000,000,000.00 dalam nilai wang hari ini, melepasi had kiraan halaman ini`,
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

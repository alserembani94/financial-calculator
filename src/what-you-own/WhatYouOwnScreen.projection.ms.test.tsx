// Unjuran di Harta anda (#316) dalam bahasa Melayu: setiap perkataan yang dijangka ditaip daripada
// docs/research/what-you-own-copy.md (§5, §10 dan draf §25). Kesnya dalam
// ./test/projection-cases.tsx; kembarnya dalam bahasa Inggeris ialah
// WhatYouOwnScreen.projection.test.tsx.

import { vi } from "vitest";
import { projectionCases } from "./test/projection-cases";
import type { ProjectionWords } from "./test/projection-setup";
import { rateCases } from "./test/rate-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const W: ProjectionWords = {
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
	atRange: (low, high, basis) => [
		`Kira-kira ${low} hingga ${high}`,
		`Diunjurkan berdasarkan ${basis}`,
	],
	atOwn: (amount, rate) => [
		`Kira-kira ${amount}`,
		`Diunjurkan pada kadar anda ${rate} setahun`,
	],
	atDeposit: (amount, rate) => [
		`Kira-kira ${amount}`,
		`Diunjurkan pada kadar deposit ${rate} setahun, dengan andaian deposit itu diperbaharui pada kadar yang sama`,
	],
	basis: {
		asnb: "rekod agihan dan bonus ASB dari 2017 hingga 2026",
		asnbClassB:
			"rekod agihan dan bonus ASB dari 2017 hingga 2026, selepas potongan zakat 2.57% (Kelas B)",
		th: "rekod agihan keuntungan Tabung Haji dari 2019 hingga 2025",
		sspn: "rekod dividen SSPN dari 2016 hingga 2025",
		bank: "kadar simpanan purata bank perdagangan konvensional (BNM) dari 2016 hingga 2025",
		epf: "dividen KWSP dari 2016 hingga 2025",
	},
	needsRate: (age) => `Masukkan kadar anda untuk melihatnya pada umur ${age}`,
	needsDepositRate: (age) =>
		`Masukkan kadar deposit untuk melihatnya pada umur ${age}`,
	latest: {
		asnb: "ASB membayar agihan dan bonus 6.00 sen seunit bagi tahun 2026 (PNB, 17 Disember 2026)",
		th: "Tabung Haji membayar agihan keuntungan 3.50% bagi tahun 2025 (Tabung Haji, 18 Mac 2026)",
		sspn: "SSPN membayar dividen 4.10% bagi tahun 2025 (PTPTN, 6 Mei 2026)",
	},
	latestClassB:
		"ASB membayar agihan dan bonus 6.00 sen seunit bagi tahun 2026, sebelum potongan zakat (PNB, 17 Disember 2026)",
	below: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana kadar ${rate} lebih rendah daripada kadar inflasi yang digunakan (${inflation}).`,
	belowRecord: (rate, inflation) =>
		`Dalam nilai wang hari ini, jumlah ini menurun kerana kadar tertinggi dalam rekod itu (${rate}) masih lebih rendah daripada kadar inflasi yang digunakan (${inflation}).`,
	epfYearCap:
		"Dalam unjuran ini, caruman sukarela dikira hanya sehingga had tahunan KWSP, iaitu RM 100,000.00.",
	epfMinimum:
		"Simpanan KWSP Konvensional mempunyai dividen minimum 2.50% setahun mengikut undang-undang.",
	uses: (age) => `Unjuran menggunakan umur persaraan ${age}.`,
	changeAge: "Ubah umur persaraan di Simulator",
	todaysMoney:
		"Nilai wang hari ini menunjukkan apa yang boleh dibeli dengan jumlah itu sekarang, selepas mengambil kira kenaikan harga 1.8% setahun.",
	noAge: "Unjuran memerlukan umur yang disimpan bersama gaji anda.",
	noAgeLink: "Masukkan gaji",
	ageReached: (age, retire) =>
		`Umur anda yang disimpan di halaman Gaji (${age}) sudah mencapai atau melebihi umur persaraan yang digunakan (${retire}), jadi tiada unjuran ditunjukkan.`,
	ageReachedEpf: (age, retire) =>
		`Umur yang dimasukkan dalam borang KWSP (${age}) sudah mencapai atau melebihi umur persaraan yang digunakan (${retire}), jadi tiada unjuran ditunjukkan.`,
	epfNoSalary:
		"Tiada gaji yang disimpan, jadi unjuran ini tidak mengambil kira caruman KWSP daripada gaji.",
	epfInvest: "Unit i\u2060-\u2060Invest tidak termasuk dalam unjuran ini.",
	atOne: (amount, basis) => [
		`Kira-kira ${amount}`,
		`Diunjurkan berdasarkan ${basis}`,
	],
	atLess: (basis) => [
		"Kurang daripada RM 1,000",
		`Diunjurkan berdasarkan ${basis}`,
	],
	atLessOwn: (rate) => [
		"Kurang daripada RM 1,000",
		`Diunjurkan pada kadar anda ${rate} setahun`,
	],
	beyond: "Lebih daripada RM 1,000,000,000,000",
	beyondNote: "Unjuran ini melebihi had kiraan halaman ini.",
	needsAge: "Perlu umur anda",
	reached: "Umur persaraan sudah dicapai",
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
	rateScheme: "Sila masukkan kadar antara 0.00% hingga 15.00% setahun.",
};

projectionCases(W);
rateCases(W);

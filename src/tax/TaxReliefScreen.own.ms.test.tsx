// Tax relief with What you own's amounts (#439), the whole page on its Malay address: the twin of
// TaxReliefScreen.own.test.tsx. React Aria keeps the table it first reads for the page's life, so
// this file gives it the Malay one first, as src/main.tsx does.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import * as siteMs from "#/site/wording.ms";
import { ownCases } from "./test/own-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

ownCases({
	path: "/ms/tax-relief",
	ownPath: "/ms/what-you-own",
	heading: "Daripada Harta anda",
	names: { sspn: "SSPN", prs: "PRS", epfVoluntary: "Caruman sukarela KWSP" },
	yearFigure: (amount, year) => `${amount} pada tahun ${year}`,
	sspnNet: (paidIn, takenOut) =>
		`${paidIn} dibayar, tolak ${takenOut} yang dikeluarkan`,
	ownChild: "Untuk anak anda sendiri?",
	yes: "Ya",
	no: "Tidak",
	unanswered: "Tidak dikira sehingga anda memilih.",
	notOwnChild:
		"Tidak dikira: pelepasan SSPN hanya untuk simpanan bagi anak anda sendiri.",
	change: "Ubah di halaman Harta anda",
	setAside:
		"Disimpan, tetapi tidak dikira: angka dalam Harta anda dikira bagi pelepasan ini.",
	limitsOwn: (name, amount) => `Daripada Harta anda: ${name}, ${amount}`,
	zakatCoversTax:
		"Zakat anda sudah menjadikan cukai RM 0, jadi pelepasan tambahan tidak mengubah angka ini.",
	year: "Tahun",
	spilled: (amount) =>
		`Daripada caruman sukarela KWSP, melebihi had pelepasan KWSP: ${amount}`,
	save: "Simpan sebagai butiran saya",
	discard: "Buang",
	saved: "Disimpan sebagai butiran anda pada peranti ini",
	discarded: "Butiran daripada pautan dibuang.",
});

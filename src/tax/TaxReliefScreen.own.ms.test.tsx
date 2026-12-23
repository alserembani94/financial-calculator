// Tax relief with What you own's amounts (#439), the whole page on its Malay address: the twin of
// TaxReliefScreen.own.test.tsx. React Aria keeps the table it first reads for the page's life, so
// this file gives it the Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { ownCases } from "./test/own-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);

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
	withdrawnToZero:
		"Tidak dikira: pengeluaran menjadikannya RM\u00a00. Pengeluaran untuk pengajian tinggi anak tidak mengurangkan pelepasan, jadi amaun SSPN yang anda isi di halaman ini dikira.",
	change: (name) => `Ubah ${name} di halaman Harta anda`,
	changeShown: "Ubah di halaman Harta anda",
	setAside:
		"Disimpan, tetapi tidak dikira: angka dalam Harta anda dikira bagi pelepasan ini.",
	add: "Tambah pelepasan",
	sheetOwn:
		"Angka dalam Harta anda sudah dikira bagi pelepasan ini. Entri di sini disimpan, tetapi tidak dikira.",
	limitsOwn: (name, amount) => `Daripada Harta anda: ${name}, ${amount}`,
	zakatCoversTax:
		"Zakat anda sudah mengurangkan cukai kepada RM\u00a00, jadi pelepasan tambahan tidak mengubah cukai selepas pelepasan.",
	year: "Tahun",
	spilled: (amount) =>
		`Daripada caruman sukarela KWSP, melebihi had pelepasan KWSP: ${amount}`,
	save: "Simpan sebagai butiran saya",
	discard: "Buang",
	saved: "Disimpan sebagai butiran anda pada peranti ini",
	discarded: "Butiran daripada pautan dibuang.",
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});

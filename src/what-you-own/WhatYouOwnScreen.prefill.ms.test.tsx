// What you own from a prefilled link (#320), in Malay: the twin of
// WhatYouOwnScreen.prefill.test.tsx, every word typed from the band's Malay (#180) and
// docs/research/what-you-own-copy.md §30's Malay drafts, and no English from the wording modules
// left on the page. React Aria keeps the table it first reads, so it gets the Malay one first.

import { vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { prefillCases } from "./test/prefill-cases";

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

prefillCases({
	path: "/ms/what-you-own",
	heading: "Harta anda",
	title: "Butiran ini daripada pautan",
	lineOwn:
		"Pautan ini mengandungi senarai harta anda. Senarai ini belum disimpan.",
	lineNew:
		"Butiran ini belum disimpan. Jika anda menyimpannya, ia kekal pada peranti ini. Tahun tidak disimpan.",
	replaceOwn: "Menyimpan akan menggantikan seluruh senarai di Harta anda.",
	replaceOwnButEpf:
		"Menyimpan akan menggantikan semua item di Harta anda kecuali KWSP.",
	replaceEpf:
		"Menyimpan akan menggantikan akaun KWSP yang disimpan sebelum ini dengan akaun daripada pautan ini.",
	unusable: "Sebahagian nilai dalam pautan tidak dapat digunakan.",
	save: "Simpan sebagai butiran saya",
	replace: "Gantikan butiran saya",
	discard: "Buang",
	saved: "Disimpan sebagai butiran anda pada peranti ini",
	discarded: "Butiran daripada pautan dibuang.",
	showingSaved: "Butiran yang disimpan dipaparkan.",
	hero: "Nilai bersih",
	bank: "Akaun bank",
	asnb: "Unit amanah ASNB",
	gold: "Emas",
	editLabel: (name, value) => `Ubah ${name}, ${value}`,
	removeLabel: (name, value) => `Buang ${name}, ${value}`,
	remove: "Buang",
	value: "Nilai",
	formSave: "Simpan",
	persaraan: "Akaun Persaraan",
	seeOwn: "Lihat senarai daripada pautan ini di halaman Harta anda.",
	salaryPath: "/ms/salary",
	mapPath: "/ms/map",
	simulatorPath: "/ms/simulator",
	simulatorLine:
		"Halaman ini menggunakan senarai harta anda daripada pautan. Senarai ini belum disimpan.",
	simulatorLink: "Simpan atau buang senarai ini di halaman Harta anda",
	english: ENGLISH,
});

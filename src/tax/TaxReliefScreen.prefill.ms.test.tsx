// Tax relief from a prefilled link (#332), the whole page on its Malay address: the twin of
// TaxReliefScreen.prefill.test.tsx, every expected word typed from the band's Malay (#180) and
// docs/research/tax-relief-copy.md's Malay, and no English from the wording modules left on the
// page. React Aria keeps the table it first reads for the page's life, so this file gives it the
// Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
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
	path: "/ms/tax-relief",
	commitmentsPath: "/ms/commitments",
	bandTitle: "Butiran ini daripada pautan",
	lineNew:
		"Butiran ini belum disimpan. Jika anda menyimpannya, ia kekal pada peranti ini. Tahun tidak disimpan.",
	lineReplace:
		"Butiran ini belum disimpan. Jika anda menggantikan butiran yang disimpan, apa-apa yang tiada dalam pautan ini turut dikosongkan. Tahun tidak disimpan.",
	lineCommitments:
		"Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan.",
	replaceCommitments:
		"Menyimpan akan menggantikan seluruh senarai komitmen anda.",
	seeCommitments: "Lihat komitmen ini di halaman Komitmen.",
	save: "Simpan sebagai butiran saya",
	replace: "Gantikan butiran saya",
	discard: "Buang",
	saved: "Disimpan sebagai butiran anda pada peranti ini",
	discarded: "Butiran daripada pautan dibuang.",
	showingSaved: "Butiran yang disimpan dipaparkan.",
	heading: "Daripada Komitmen",
	countsAs: "Dikira sebagai",
	lifeAnswer: "Insurans hayat atau takaful keluarga",
	medicalAnswer: "Insurans perubatan atau pendidikan",
	toCheck: (n) => `${n} baris untuk disemak`,
	tp1Yes: "Ya",
	zakatQuestion: "Bagaimana zakat anda dibayar?",
	rules: (year) =>
		`Menggunakan peraturan tahun ${year}, daripada gaji yang anda simpan.`,
	rulesFromLink: (year) =>
		`Menggunakan peraturan tahun ${year}, daripada gaji dalam pautan.`,
	pcbFromLink: "Daripada gaji dalam pautan:",
	answersFromLink:
		"Jawapan di sini kekal bersama butiran pautan sehingga anda menyimpannya.",
	englishIn: (text) => {
		expect(ENGLISH.length).toBeGreaterThan(500);
		return ENGLISH.filter((words) => text.includes(words));
	},
});

// Your map's tiles from a prefilled link (#423) on its Malay address: the twin of
// MapScreen.prefill-tiles.test.tsx, every expected word typed from the band's Malay copy, and no
// English from the wording modules left on the page. React Aria keeps the table it first reads for
// the page's life, so this file gives it the Malay one first, as src/main.tsx does.

import { expect, vi } from "vitest";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { mapPrefillTileCases } from "./test/prefill-tile-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** English strings of two words or more that have Malay of their own. */
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);

mapPrefillTileCases({
	prefix: "/ms",
	band: "Butiran ini daripada pautan",
	save: "Simpan sebagai butiran saya",
	replace: "Gantikan butiran saya",
	discard: "Buang",
	discarded: [
		"Butiran daripada pautan dibuang.",
		"Butiran yang disimpan dipaparkan.",
	],
	oneLanguage: (page) =>
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]),
	noPersaraan:
		"Masukkan baki Akaun Persaraan di Harta anda untuk melihat angka ini.",
});

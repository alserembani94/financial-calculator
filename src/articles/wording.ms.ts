// The articles' own words, in Malay (#160, approved by Atif on 2026-12-09): an article page's and
// the list page's.

import type { Words } from "../site/language";
import type { Child } from "./element";
import type * as en from "./wording";

function names(list: readonly Child[], and: string): Child[] {
	return list.flatMap((name, i) =>
		i === 0 ? [name] : [i === list.length - 1 ? ` ${and} ` : ", ", name],
	);
}

export const ARTICLE: Words<typeof en.ARTICLE> = {
	byline: (people, coauthors) => [
		"Oleh ",
		...names(people, "dan"),
		...(coauthors.length > 0
			? [", ditulis bersama ", ...names(coauthors, "dan")]
			: []),
	],
	ai: (name) => `${name} (AI)`,
	published: (date) => `Diterbitkan ${date}`,
	updated: (date) => `Dikemas kini ${date}`,
	sources: "Sumber",
	source: (publisher, title, checked) => [
		`${publisher}, `,
		title,
		`, disemak ${checked}.`,
	],
	table: "Jadual",
	inShort: "Ringkasnya",
	contents: "Kandungan",
	related: "Halaman berkaitan dalam Petawang",
};

export const LIST: Words<typeof en.LIST> = {
	heading: "Artikel",
	intro:
		"Tulisan ringkas tentang wang di Malaysia, dan maksudnya bagi angka anda dalam Petawang.",
	latest: "Terbaru",
	read: "Baca artikel",
};

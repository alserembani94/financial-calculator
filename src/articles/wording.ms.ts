// An article page's own words, in Malay (#160, approved by Atif on 2026-12-09). No Malay article
// ships yet: the first Malay twin comes with #166.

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
};

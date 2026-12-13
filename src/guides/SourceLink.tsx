// A link to a public body's page, in the page's language, in a new tab, as the guides give their
// registers and records (#308), and What you own's picker notes give a kind's register (#309).

import { Link } from "#/design-system";
import type { GuideSource } from "#/seo/pages";
import { useLang, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { GUIDE_WORDS } from "./words";

/**
 * A source's words, as a page in `GUIDE_TEXT`'s language names it: a source with no Malay version
 * (its English address given twice) says so on the Malay page, and one with only a Malay page
 * (`onlyIn: "ms"`, #308) says so on the English one. Its title in the Sources, and a link to it in
 * a guide's text (#308, PM308-7), both read this way.
 */
export function languageNoted(
	source: GuideSource,
	words: string,
	text: {
		englishOnly: (title: string) => string;
		malayOnly: (title: string) => string;
	},
): string {
	if (source.href.ms !== source.href.en) return words;
	return source.onlyIn === "ms"
		? text.malayOnly(words)
		: text.englishOnly(words);
}

/**
 * A register or record, linked on its publisher's site in the page's language, in a new tab. A page
 * only in the other language says so in the link, as the Sources do (PM308-7).
 */
export function SourceLink({
	source,
	children,
	className,
}: {
	source: GuideSource;
	children: string;
	/** For a link on a line of its own: "min-h-11 items-center", a 44px target (#321). */
	className?: string;
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const { GUIDE_TEXT } = useWords(GUIDE_WORDS);
	const lang = useLang();
	return (
		<Link
			href={source.href[lang]}
			target="_blank"
			className={className}
			newTabLabel={CONTROLS.newTab}
		>
			{languageNoted(source, children, GUIDE_TEXT)}
		</Link>
	);
}

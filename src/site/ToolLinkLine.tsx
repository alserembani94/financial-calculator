// One line on another page that points to a tool (#333, copy §14): a fact, then the tool's page as
// the link, so the page it sits on never changes its figures. Its sentence is one whole string in
// three parts, as the language writes it, the link text in the middle (the rules file line's way).

import { Link } from "#/design-system";
import { usePageHref } from "./page-language";
import { sitePath, type ToolPage } from "./site-pages";

/** A sentence with a link inside it: the words before, the link's own words, and the words after. */
export type LinkSentence = readonly [
	before: string,
	link: string,
	after: string,
];

/** The line, linking the tool's page in the page's language (`/tax-relief`, `/ms/tax-relief`). */
export function ToolLinkLine({
	page,
	sentence,
	className = "text-body text-content-secondary",
}: {
	page: ToolPage;
	sentence: LinkSentence;
	className?: string;
}) {
	const href = usePageHref();
	const [before, link, after] = sentence;
	return (
		<p className={className}>
			{before}
			<Link href={href(sitePath(page))}>{link}</Link>
			{after}
		</p>
	);
}

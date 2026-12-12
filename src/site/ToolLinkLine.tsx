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
	className,
}: {
	page: ToolPage;
	sentence: LinkSentence;
	/** Classes added to the line's own (layout, such as a grid row). */
	className?: string;
}) {
	const href = usePageHref();
	const [before, link, after] = sentence;
	return (
		<p
			className={`text-body text-content-secondary${className ? ` ${className}` : ""}`}
		>
			{before}
			{/* Link and what follows kept together: `Link` is inline-flex, so a full stop could
			    otherwise wrap onto a line of its own (QC333-1, Malay at 320px, 200% text). */}
			<span className="whitespace-nowrap">
				<Link href={href(sitePath(page))}>{link}</Link>
				{after}
			</span>
		</p>
	);
}

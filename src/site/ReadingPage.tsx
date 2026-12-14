// The parts every reading page shares (the education pages and the Guides, #224 CR224-3): a headed
// section, and the page's end, its licence line and the day it was last updated. One home, so a
// new guide (#225) reuses them rather than copying them again.

import type { ReactNode } from "react";
import { Link } from "#/design-system";
import { LICENSE } from "#/seo/pages";
import { useWords } from "./page-language";
import { SITE_WORDS } from "./words";

const quiet = "text-small text-content-secondary";

/**
 * A headed section: its h2 names it for screen readers. A link to the h2 on the same page (a
 * guide's "On this page", #308) scrolls it to just under the top, as an article's headings do.
 */
export function Section({
	id,
	title,
	children,
}: {
	id: string;
	title: string;
	children: ReactNode;
}) {
	return (
		<section aria-labelledby={id} className="flex flex-col gap-3">
			<h2 id={id} className="scroll-mt-4 text-title-sm">
				{title}
			</h2>
			{children}
		</section>
	);
}

/**
 * The page's end: its licence line, the licence's name linked in a new tab, and the day the page
 * was last updated, when it has one. Each page passes its own licence line, as words around the
 * link: what it shares differs (an education page's rules, a guide's text only).
 */
export function PageEnd({
	licence,
	updated,
}: {
	licence: readonly [string, string, string];
	updated: string | undefined;
}) {
	const { CONTROLS, READING } = useWords(SITE_WORDS);
	const [before, name, after] = licence;
	return (
		<div className="flex flex-col gap-1">
			<p className={quiet}>
				{before}
				<Link href={LICENSE} target="_blank" newTabLabel={CONTROLS.newTab}>
					{name}
				</Link>
				{after}
			</p>
			{updated ? <p className={quiet}>{READING.updated(updated)}</p> : null}
		</div>
	);
}

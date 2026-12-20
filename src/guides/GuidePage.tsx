import type { ReactNode } from "react";
import { Link, ownLineLink, SourceNote, Wordmark } from "#/design-system";
import {
	GUIDE_SOURCES,
	type GuideId,
	type GuideSource,
	PAGES,
} from "#/seo/pages";
import { formatDate } from "#/site/language";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { PageEnd, Section } from "#/site/ReadingPage";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import type { PagePath } from "#/site/site-pages";
import { SITE_WORDS } from "#/site/words";
import { languageNoted } from "./SourceLink";
import { publisherIn } from "./savings-sources";
import { GUIDE_WORDS } from "./words";

/** A guide's paragraphs: its body text. */
export const sentence = "text-body";

/**
 * A source, titled and linked in the page's language, opening in a new tab, with the day it was
 * checked: none for a page no one could open (`unopened`, #308). A source with its own date (BNM's
 * participants list, a policy document's issue date) gives it after its title. The EPF page's
 * "Your EPF accounts" sources are shown this way too (#321).
 */
export function GuideSourceNote({ source }: { source: GuideSource }) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const { GUIDE_TEXT } = useWords(GUIDE_WORDS);
	const lang = useLang();
	const dated = source.dated
		? `${source.title[lang]}, ${formatDate(source.dated, lang)}`
		: source.title[lang];
	return (
		<SourceNote
			publisher={publisherIn(source, lang)}
			title={languageNoted(source, dated, GUIDE_TEXT)}
			checkedOn={source.unopened ? undefined : source.checkedOn}
			href={source.href[lang]}
			sourceLabel={CONTROLS.source}
			checkedLabel={CONTROLS.checked}
			newTabLabel={CONTROLS.newTab}
		/>
	);
}

/**
 * A guide's one link into the app (spec #205 "Guides pages"): to Commitments from the Loans and
 * credit guides, to Tax relief from "How tax relief works" (#334), with a fixed id so a test or a
 * reader's bookmark can find it.
 */
export function ToTool({
	id,
	to,
	children,
}: {
	id: string;
	to: PagePath;
	children: string;
}) {
	const href = usePageHref();
	return (
		<p>
			<Link id={id} href={href(to)} className={ownLineLink}>
				{children}
			</Link>
		</p>
	);
}

/**
 * A guide (#224, #225, #308, #334; spec #205 "Guides pages"), shaped like the education pages:
 * the site's header, the h1, the guide's own headed sections (`children`), then its sources from
 * `GUIDE_SOURCES` (the same list its `Article`'s citations come from), the licence line and the day
 * it was updated, and the site's footer. No calculator: a guide explains. A guide with a tool links
 * to it (`ToTool`): the Loans and credit guides to Commitments, How tax relief works to Tax relief.
 */
export function GuidePage({
	guide,
	title,
	licence,
	children,
}: {
	guide: GuideId;
	title: string;
	/**
	 * The page's own licence line, for a guide that quotes others' words (#321, CR321-7): it says
	 * the quotes aren't Petawang's to license. Else `GUIDE_TEXT.licence`.
	 */
	licence?: readonly [string, string, string];
	children: ReactNode;
}) {
	const { GUIDE_TEXT } = useWords(GUIDE_WORDS);
	const { READING } = useWords(SITE_WORDS);
	const href = usePageHref();
	const updated = PAGES.find((p) => p.id === guide)?.dateModified;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader current={guide} wordmark={<Wordmark href={href("/")} />} />
			<main className="mx-auto w-full max-w-2xl px-(--gutter-page) py-6 lg:max-w-6xl">
				<article
					aria-labelledby="page-heading"
					className="flex max-w-2xl flex-col gap-8"
				>
					<h1
						id="page-heading"
						// A long word at 200% text breaks rather than push the page sideways.
						className="hyphens-auto font-display text-title-lg wrap-break-word"
					>
						{title}
					</h1>

					{children}

					<Section id="sources" title={READING.sources}>
						{GUIDE_SOURCES[guide].map((source) => (
							<GuideSourceNote key={source.href.en} source={source} />
						))}
					</Section>

					<PageEnd licence={licence ?? GUIDE_TEXT.licence} updated={updated} />
				</article>
			</main>
			<SiteFooter current={guide} />
		</div>
	);
}

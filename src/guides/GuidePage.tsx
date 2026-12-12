import type { ReactNode } from "react";
import type { CommitmentsSource } from "#/commitments/sources";
import { Link, SourceNote, Wordmark } from "#/design-system";
import { GUIDE_SOURCES, type GuideId, PAGES } from "#/seo/pages";
import { formatDate } from "#/site/language";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { PageEnd, Section } from "#/site/ReadingPage";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { GUIDE_WORDS } from "./words";

/** A guide's paragraphs: its body text. */
export const sentence = "text-body";

/**
 * A source, titled and linked in the page's language, opening in a new tab, with the day it was
 * checked. A source with its own date (BNM's participants list, a policy document's issue date)
 * gives it after its title. A source with no Malay version (its English address given twice) says
 * so on the Malay page.
 */
function Source({
	source,
}: {
	source: CommitmentsSource & { dated?: string };
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const { GUIDE_TEXT } = useWords(GUIDE_WORDS);
	const lang = useLang();
	const dated = source.dated
		? `${source.title[lang]}, ${formatDate(source.dated, lang)}`
		: source.title[lang];
	const title =
		source.href.ms === source.href.en ? GUIDE_TEXT.englishOnly(dated) : dated;
	return (
		<SourceNote
			publisher={source.publisher}
			title={title}
			checkedOn={source.checkedOn}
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
	to: "/commitments" | "/tax-relief";
	children: string;
}) {
	const href = usePageHref();
	return (
		<p>
			<Link id={id} href={href(to)} className="min-h-11 items-center">
				{children}
			</Link>
		</p>
	);
}

/** A Loans and credit guide's link to Commitments (`ToTool`). */
export function ToCommitments({
	id,
	children,
}: {
	id: string;
	children: string;
}) {
	return (
		<ToTool id={id} to="/commitments">
			{children}
		</ToTool>
	);
}

/**
 * A guide (#224, #225, #334; spec #205 "Guides pages"), shaped like the education pages:
 * the site's header, the h1, the guide's own headed sections (`children`), then its sources from
 * `GUIDE_SOURCES` (the same list its `Article`'s citations come from), the licence line and the day
 * it was updated, and the site's footer. No calculator: a guide explains, and links to its tool.
 */
export function GuidePage({
	guide,
	title,
	children,
}: {
	guide: GuideId;
	title: string;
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
							<Source key={source.href.en} source={source} />
						))}
					</Section>

					<PageEnd licence={GUIDE_TEXT.licence} updated={updated} />
				</article>
			</main>
			<SiteFooter current={guide} />
		</div>
	);
}

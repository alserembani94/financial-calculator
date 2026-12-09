import { useEffect } from "react";
import { Wordmark } from "#/design-system";
import { SITE_NAME } from "#/seo/titles";
import { usePageHref } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { ArticleElements } from "./ArticleElements";
import type { LocalArticle } from "./article";
import { articleTree, MAIN_CLASS, PAGE_CLASS } from "./tree";

/**
 * One article's page (#165, #167): the site's header, the article's text and the
 * footer. The text is the same tree the build writes into the page's shell (ADR-0009), in its
 * final layout (#167): see `articleTree`.
 */
export function ArticlePage({ article }: { article: LocalArticle }) {
	const href = usePageHref();
	const title = `${article.text.title} · ${SITE_NAME}`;
	// The root route leaves the title to a page with a parameter (titles.ts): after an in-app
	// navigation, the tab shows this article's title, as its shell does.
	useEffect(() => {
		document.title = title;
	}, [title]);
	return (
		<div className={PAGE_CLASS}>
			{/* Articles is marked in the header and the drawer as this page's section, not as this
			    page: its link leads to the list (#167, PM166-1). */}
			<SiteHeader section="articles" wordmark={<Wordmark href={href("/")} />} />
			<main className={MAIN_CLASS}>
				<ArticleElements tree={articleTree(article)} />
			</main>
			<SiteFooter />
		</div>
	);
}

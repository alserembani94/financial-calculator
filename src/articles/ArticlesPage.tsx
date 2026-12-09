import { LIST as ARTICLES } from "virtual:article-list";
import { Link, Wordmark } from "#/design-system";
import { formatDate } from "#/site/language";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { articlePath } from "./article";
import { TAGS } from "./tags";
import { MAIN_CLASS, PAGE_CLASS, TAG_CLASS } from "./tree";
import { ARTICLE_WORDS } from "./words";

/**
 * The list pages, `/articles` and `/ms/articles` (#166): the heading, the intro, then every
 * article, newest first, each with its title linking to it, its date and tags in the page's
 * language, and its description. A plain layout: the featured latest card comes with #167. A page
 * of the app like any other, with an empty shell; only an article's own page has its text in the
 * HTML (ADR-0009).
 */
export function ArticlesPage() {
	const { LIST } = useWords(ARTICLE_WORDS);
	const lang = useLang();
	const href = usePageHref();
	return (
		<div className={PAGE_CLASS}>
			<SiteHeader current="articles" wordmark={<Wordmark href={href("/")} />} />
			<main className={MAIN_CLASS}>
				<div className="flex flex-col gap-6">
					<div className="flex flex-col gap-2">
						<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
							{LIST.heading}
						</h1>
						<p className="text-body text-content-secondary">{LIST.intro}</p>
					</div>
					<ul className="flex flex-col divide-y divide-line-neutral">
						{ARTICLES.map((article) => {
							const text = article.text[lang];
							return (
								<li
									key={article.slug}
									className="flex flex-col gap-2 py-4 first:pt-0"
								>
									<h2 className="text-title-sm wrap-break-word">
										<Link href={href(articlePath(article.slug))}>
											{text.title}
										</Link>
									</h2>
									{/* The day it was published, as the article's own page dates it. */}
									<time
										dateTime={article.published}
										className="text-small text-content-secondary"
									>
										{formatDate(article.published, lang)}
									</time>
									<ul className="flex flex-wrap gap-2">
										{article.tags.map((tag) => (
											<li key={tag} className={TAG_CLASS}>
												{TAGS[tag][lang]}
											</li>
										))}
									</ul>
									<p className="text-body">{text.description}</p>
								</li>
							);
						})}
					</ul>
				</div>
			</main>
			<SiteFooter />
		</div>
	);
}

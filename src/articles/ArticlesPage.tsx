import { LIST as ARTICLES } from "virtual:article-list";
import { Card, ContourLines, Link, Wordmark } from "#/design-system";
import { formatDate } from "#/site/language";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { type ArticleSummary, articlePath } from "./article";
import { TAGS } from "./tags";
import { H1_CLASS, MAIN_CLASS, PAGE_CLASS, TAG_CLASS } from "./tree";
import { ARTICLE_WORDS } from "./words";

/**
 * One article in the list: its title, date, tags and description, then "Read the article", which a
 * screen reader hears with the title (`aria-describedby`), so each of these links says where it
 * goes. The title isn't a second link to the same page.
 */
function Entry({
	article,
	featured,
}: {
	article: ArticleSummary;
	featured: boolean;
}) {
	const { LIST } = useWords(ARTICLE_WORDS);
	const lang = useLang();
	const href = usePageHref();
	const text = article.text[lang];
	const titleId = `article-${article.slug}`;
	return (
		<div className="flex flex-col items-start gap-3">
			{featured ? (
				<p className="text-small font-semibold text-content-secondary">
					{LIST.latest}
				</p>
			) : null}
			<h2
				id={titleId}
				className={
					featured
						? "hyphens-auto font-display text-title-md wrap-break-word"
						: "hyphens-auto text-title-sm wrap-break-word"
				}
			>
				{text.title}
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
			<Link href={href(articlePath(article.slug))} aria-describedby={titleId}>
				{LIST.read}
			</Link>
		</div>
	);
}

/**
 * The list's articles (#167, prototype #142 list B): the newest as a featured card labelled
 * "Latest", over the contour lines, then every older one, newest first, as cards in one column,
 * or two from `lg`. Takes the list newest first, as `virtual:article-list` gives it; none shows
 * nothing.
 */
export function ArticleCards({
	articles,
}: {
	articles: readonly ArticleSummary[];
}) {
	const [latest, ...older] = articles;
	if (!latest) return null;
	return (
		<>
			<Card className="relative isolate overflow-hidden">
				<ContourLines className="absolute inset-0 -z-10 size-full opacity-60" />
				<div className="max-w-2xl">
					<Entry article={latest} featured />
				</div>
			</Card>
			{older.length > 0 ? (
				<ul className="grid gap-4 lg:grid-cols-2">
					{older.map((article) => (
						<li key={article.slug} className="flex">
							<Card className="flex-1">
								<Entry article={article} featured={false} />
							</Card>
						</li>
					))}
				</ul>
			) : null}
		</>
	);
}

/**
 * The list pages, `/articles` and `/ms/articles` (#166, #167): the heading, the intro, then the
 * articles (`ArticleCards`). A page of the app like any other, with an empty shell; only an
 * article's own page has its text in the HTML (ADR-0009).
 */
export function ArticlesPage() {
	const { LIST } = useWords(ARTICLE_WORDS);
	const href = usePageHref();
	return (
		<div className={PAGE_CLASS}>
			<SiteHeader current="articles" wordmark={<Wordmark href={href("/")} />} />
			<main className={MAIN_CLASS}>
				<div className="flex flex-col gap-6">
					<div className="flex max-w-2xl flex-col gap-2">
						<h1 className={H1_CLASS}>{LIST.heading}</h1>
						<p className="text-body text-content-secondary">{LIST.intro}</p>
					</div>
					<ArticleCards articles={ARTICLES} />
				</div>
			</main>
			<SiteFooter />
		</div>
	);
}

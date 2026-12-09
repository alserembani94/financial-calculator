// The articles module the build's `articles` plugin writes (articles.ts).
declare module "virtual:articles" {
	import type { LocalArticle } from "#/articles/article";
	import type { Lang } from "#/site/language";

	/** Each article's slug, and the module of each of its languages. */
	export const ARTICLES: Record<
		string,
		Partial<Record<Lang, () => Promise<{ default: LocalArticle }>>>
	>;
}

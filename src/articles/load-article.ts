import { ARTICLES } from "virtual:articles";
import { notFound } from "@tanstack/react-router";
import type { Lang } from "#/site/language";
import type { LocalArticle } from "./article";

/**
 * An article in a language, for its route's loader: only that article's own module is loaded.
 * An unknown slug, or one with no part in the language, is the not-found page, as the host
 * answers an address with no file (#31).
 */
export async function loadArticle(
	slug: string,
	lang: Lang,
): Promise<LocalArticle> {
	const load = Object.hasOwn(ARTICLES, slug) ? ARTICLES[slug][lang] : undefined;
	if (!load) throw notFound();
	return (await load()).default;
}

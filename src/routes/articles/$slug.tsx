import { createFileRoute } from "@tanstack/react-router";
import { ArticlePage } from "#/articles/ArticlePage";
import { loadArticle } from "#/articles/load-article";

export const Route = createFileRoute("/articles/$slug")({
	loader: ({ params }) => loadArticle(params.slug, "en"),
	component: ArticleRoute,
});

function ArticleRoute() {
	return <ArticlePage article={Route.useLoaderData()} />;
}

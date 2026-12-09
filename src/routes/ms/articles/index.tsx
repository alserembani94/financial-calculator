import { createFileRoute } from "@tanstack/react-router";
import { ArticlesPage } from "#/articles/ArticlesPage";

export const Route = createFileRoute("/ms/articles/")({
	component: ArticlesPage,
});

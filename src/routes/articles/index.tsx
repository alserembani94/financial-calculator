import { createFileRoute } from "@tanstack/react-router";
import { ArticlesPage } from "#/articles/ArticlesPage";

export const Route = createFileRoute("/articles/")({ component: ArticlesPage });

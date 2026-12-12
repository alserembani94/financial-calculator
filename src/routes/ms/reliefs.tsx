import { createFileRoute } from "@tanstack/react-router";
import { ReliefsPage } from "#/guides/ReliefsPage";

export const Route = createFileRoute("/ms/reliefs")({
	component: ReliefsPage,
});

import { createFileRoute } from "@tanstack/react-router";
import { CcrisPage } from "#/guides/CcrisPage";

export const Route = createFileRoute("/ccris")({
	component: CcrisPage,
});

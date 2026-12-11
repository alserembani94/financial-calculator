import { createFileRoute } from "@tanstack/react-router";
import { InterestPage } from "#/guides/InterestPage";

export const Route = createFileRoute("/interest")({
	component: InterestPage,
});

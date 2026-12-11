import { createFileRoute } from "@tanstack/react-router";
import { CommitmentsScreen } from "#/commitments/CommitmentsScreen";

export const Route = createFileRoute("/commitments")({
	component: CommitmentsScreen,
});

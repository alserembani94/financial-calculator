import { createFileRoute } from "@tanstack/react-router";
import { CommitmentsScreen } from "#/commitments/CommitmentsScreen";

export const Route = createFileRoute("/ms/commitments")({
	component: CommitmentsScreen,
});

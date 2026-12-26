import { createFileRoute } from "@tanstack/react-router";
import { PayChangesScreen } from "#/pay-changes/PayChangesScreen";

export const Route = createFileRoute("/pay-changes")({
	component: PayChangesScreen,
});

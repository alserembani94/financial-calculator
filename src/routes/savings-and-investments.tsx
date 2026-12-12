import { createFileRoute } from "@tanstack/react-router";
import { SavingsPage } from "#/guides/SavingsPage";

export const Route = createFileRoute("/savings-and-investments")({
	component: SavingsPage,
});

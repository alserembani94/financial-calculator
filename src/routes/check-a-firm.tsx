import { createFileRoute } from "@tanstack/react-router";
import { CheckFirmPage } from "#/guides/CheckFirmPage";

export const Route = createFileRoute("/check-a-firm")({
	component: CheckFirmPage,
});

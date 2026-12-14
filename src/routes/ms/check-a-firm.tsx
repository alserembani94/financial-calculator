import { createFileRoute } from "@tanstack/react-router";
import { CheckFirmPage } from "#/guides/CheckFirmPage";

export const Route = createFileRoute("/ms/check-a-firm")({
	component: CheckFirmPage,
});

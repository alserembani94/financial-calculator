import { createFileRoute } from "@tanstack/react-router";
import { TaxReliefScreen } from "#/tax/TaxReliefScreen";

export const Route = createFileRoute("/tax-relief")({
	component: TaxReliefScreen,
});

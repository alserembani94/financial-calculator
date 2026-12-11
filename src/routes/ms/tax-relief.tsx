// PROTOTYPE route, throwaway (branch prototype/tax-relief only).
import { createFileRoute } from "@tanstack/react-router";
import { TaxReliefPrototype } from "#/tax/prototype/TaxReliefPrototype";

export const Route = createFileRoute("/ms/tax-relief")({
	component: TaxReliefPrototype,
});

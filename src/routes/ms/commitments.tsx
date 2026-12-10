import { createFileRoute } from "@tanstack/react-router";
// PROTOTYPE (#197): throwaway Commitments page. Not for main.
import { CommitmentsPrototype } from "#/commitments/prototype-197/CommitmentsPrototype";

export const Route = createFileRoute("/ms/commitments")({
	component: CommitmentsPrototype,
});

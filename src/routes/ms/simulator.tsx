// PROTOTYPE route, throwaway (branch prototype/284-what-you-own only).
import { createFileRoute } from "@tanstack/react-router";
import { SimulatorPrototype } from "#/what-you-own/prototype/SimulatorPrototype";

export const Route = createFileRoute("/ms/simulator")({
	component: SimulatorPrototype,
});

import { createFileRoute } from "@tanstack/react-router";
import { SimulatorScreen } from "#/simulator/SimulatorScreen";

export const Route = createFileRoute("/simulator")({
	component: SimulatorScreen,
});

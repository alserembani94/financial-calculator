import { createFileRoute } from "@tanstack/react-router";
// PROTOTYPE (#63): throwaway layouts for Your map. Not for main.
import { MapPrototype } from "#/map/prototype-63/MapPrototype";

export const Route = createFileRoute("/map")({ component: MapPrototype });

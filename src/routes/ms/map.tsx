import { createFileRoute } from "@tanstack/react-router";
import { MapScreen } from "#/map/MapScreen";

export const Route = createFileRoute("/ms/map")({ component: MapScreen });

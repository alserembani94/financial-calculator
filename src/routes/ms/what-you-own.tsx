// PROTOTYPE route, throwaway (branch prototype/284-what-you-own only).
import { createFileRoute } from "@tanstack/react-router";
import { WhatYouOwnPrototype } from "#/what-you-own/prototype/WhatYouOwnPrototype";

export const Route = createFileRoute("/ms/what-you-own")({
	component: WhatYouOwnPrototype,
});

import { createFileRoute } from "@tanstack/react-router";
import { WhatYouOwnScreen } from "#/what-you-own/WhatYouOwnScreen";

export const Route = createFileRoute("/what-you-own")({
	component: WhatYouOwnScreen,
});

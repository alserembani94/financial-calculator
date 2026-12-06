import {
	createRouter as createTanStackRouter,
	type RouterHistory,
} from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

/** The app's router. Tests pass a memory history; the app uses the browser's. */
export function getRouter(history?: RouterHistory) {
	const router = createTanStackRouter({
		routeTree,
		history,
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
	});

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}

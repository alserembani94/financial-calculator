import {
	createRouter as createTanStackRouter,
	type RouterHistory,
} from "@tanstack/react-router";
import { ErrorScreen } from "./error/ErrorScreen";
import { routeTree } from "./routeTree.gen";

/** The app's router. Tests pass a memory history; the app uses the browser's. */
export function getRouter(history?: RouterHistory) {
	const router = createTanStackRouter({
		routeTree,
		history,
		// Addresses are case-sensitive, like the host's files: /Salary is a 404 there, so it shows
		// the not-found page here too, not the Salary screen (#31).
		caseSensitive: true,
		scrollRestoration: true,
		// A page that fails, in either language (#496), in place of the router's bare English one.
		defaultErrorComponent: ErrorScreen,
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

/** React Aria links pass `routerOptions` to TanStack Router's `navigate` (src/routes/__root.tsx). */
declare module "react-aria-components" {
	interface RouterConfig {
		routerOptions: { reloadDocument?: boolean; replace?: boolean };
	}
}

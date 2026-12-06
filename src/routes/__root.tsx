import { createRootRoute, Outlet, useRouter } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { I18nProvider, RouterProvider } from "react-aria-components";
import { NotFoundScreen } from "#/not-found/NotFoundScreen";

import "../fonts";
import "../styles.css";

/** Only in development: the import is dropped from production builds (#18). */
const Devtools = import.meta.env.DEV ? lazy(() => import("../devtools")) : null;

export const Route = createRootRoute({
	component: RootComponent,
	// Any address with no page (#25); the host serves it with a 404 (#31).
	notFoundComponent: NotFoundScreen,
});

function RootComponent() {
	const router = useRouter();
	return (
		<>
			{/* React Aria links navigate through TanStack Router, without a page reload unless a
			    link asks for one with `routerOptions={{ reloadDocument: true }}`. */}
			<RouterProvider
				navigate={(href, options) => router.navigate({ href, ...options })}
			>
				<I18nProvider locale="en-MY">
					<Outlet />
				</I18nProvider>
			</RouterProvider>
			{Devtools ? (
				<Suspense>
					<Devtools />
				</Suspense>
			) : null}
		</>
	);
}

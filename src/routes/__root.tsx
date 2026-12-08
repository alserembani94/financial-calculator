import {
	createRootRoute,
	Outlet,
	useRouter,
	useRouterState,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect } from "react";
import { RouterProvider } from "react-aria-components";
import { NotFoundScreen } from "#/not-found/NotFoundScreen";
import { titleFor } from "#/seo/titles";
import { PageLanguage } from "#/site/page-language";
import { PrototypeSwitcher } from "#/site/prototype-119/PrototypeSwitcher";
import { useHeadingFocus } from "#/site/useHeadingFocus";

import "../fonts";
import "../styles.css";

/** Only in development: the import is dropped from production builds (#18). */
const Devtools = import.meta.env.DEV ? lazy(() => import("../devtools")) : null;

export const Route = createRootRoute({
	component: RootComponent,
	// Any address with no page (#25), in English: an address under /ms gets the /ms layout's (#108).
	// The host serves it with a 404 (#31).
	notFoundComponent: EnglishNotFound,
});

/**
 * The root's not-found page. An unmatched address renders it inside `RootComponent`'s `Outlet`,
 * already in its English language. Only a `notFound()` thrown from a loader renders it in place
 * of the whole tree, `RootComponent` and its language included, so it gives its own language for
 * that case.
 */
function EnglishNotFound() {
	return (
		<PageLanguage lang="en">
			<NotFoundScreen />
		</PageLanguage>
	);
}

function RootComponent() {
	const router = useRouter();
	// The registry's title for the page now shown, so an in-app navigation changes the tab's title
	// as a page load would (spec #27 §6.2). Nothing else in the head is set by the client.
	// While a navigation is pending, the router has already set the new location but still holds
	// the old page's matches (router-core's load-client.js sets status "pending" with the location,
	// and "idle" only after the new matches are committed). Comparing the two then would give the
	// not-found title for a moment, so the title waits until the router is idle (QA11-1).
	const title = useRouterState({
		select: (s) =>
			s.status === "pending"
				? undefined
				: titleFor(
						s.location.pathname,
						s.matches[s.matches.length - 1]?.routeId,
					),
	});
	useEffect(() => {
		if (title !== undefined) document.title = title;
	}, [title]);
	useHeadingFocus(
		useRouterState({
			select: (s) => (s.status === "pending" ? undefined : s.location.pathname),
		}),
	);
	return (
		<>
			{/* React Aria links navigate through TanStack Router, without a page reload unless a
			    link asks for one with `routerOptions={{ reloadDocument: true }}`. */}
			<RouterProvider
				navigate={(href, options) => router.navigate({ href, ...options })}
			>
				{/* Every page is English unless a layout under it gives another language: the /ms
				    layout (routes/ms/route.tsx) gives Malay to every page under it. */}
				<PageLanguage lang="en">
					<Outlet />
				</PageLanguage>
			</RouterProvider>
			{/* PROTOTYPE #119: the header variant switcher, development only. */}
			{import.meta.env.DEV ? <PrototypeSwitcher /> : null}
			{Devtools ? (
				<Suspense>
					<Devtools />
				</Suspense>
			) : null}
		</>
	);
}

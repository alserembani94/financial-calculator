import { createFileRoute, Outlet } from "@tanstack/react-router";
import { NotFoundScreen } from "#/not-found/NotFoundScreen";
import { PageLanguage } from "#/site/page-language";

// The Malay pages' layout (#105, #108, ADR-0008): every page under /ms is the English page's
// screen, in Malay. One thin route file per page sits beside this one, with the English page's
// slug; `src/routes/ms.test.tsx` fails if an English page has no twin here. The whole folder is
// in every production build since Malay launched (#114); with the launch switch off, a build leaves
// it out (launch-switch.ts).
export const Route = createFileRoute("/ms")({
	component: MalayLayout,
	// Any address under /ms with no page, in Malay. The host serves ms/404.html with a 404 (#31).
	notFoundComponent: MalayNotFound,
});

function MalayLayout() {
	return (
		<PageLanguage lang="ms">
			<Outlet />
		</PageLanguage>
	);
}

function MalayNotFound() {
	return (
		<PageLanguage lang="ms">
			<NotFoundScreen />
		</PageLanguage>
	);
}

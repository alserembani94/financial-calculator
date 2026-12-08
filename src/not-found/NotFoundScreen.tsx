import { Link, Wordmark } from "#/design-system";
import { PrototypeHeaderEnd as HeaderSettings } from "#/site/prototype-119/HeaderMenu";
import { usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";

/**
 * What any address with no page shows (#25): the root route's `notFoundComponent`, and the /ms layout's in Malay. From #31 the
 * host serves it from `404.html` with a 404, so it's also what a direct visit gets.
 */
export function NotFoundScreen() {
	const { NOT_FOUND } = useWords(SITE_WORDS);
	const href = usePageHref();
	return (
		<div className="flex min-h-full flex-col">
			<header className="border-b border-line-neutral bg-surface-screen">
				<div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-(--gutter-page) py-3 lg:max-w-6xl">
					{/* A whole page load, for the same reason as the link below. */}
					<Wordmark href={href("/")} routerOptions={{ reloadDocument: true }} />
					<HeaderSettings />
				</div>
			</header>
			<main className="mx-auto flex w-full max-w-2xl flex-col items-start gap-3 px-(--gutter-page) py-12 lg:max-w-6xl">
				<h1 className="font-display text-title-lg">{NOT_FOUND.heading}</h1>
				<p className="text-body text-content-secondary">{NOT_FOUND.message}</p>
				{/* A whole page load, so the Salary page arrives with its own shell: its title and
				    canonical, not this page's (the app sets only the title, #27 §6.2). */}
				<Link href={href("/salary")} routerOptions={{ reloadDocument: true }}>
					{NOT_FOUND.link}
				</Link>
			</main>
		</div>
	);
}

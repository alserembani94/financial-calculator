import { useEffect, useRef } from "react";

/**
 * After an in-app navigation to another page, moves focus to the new page's h1, so a screen
 * reader reads where it landed instead of nothing (#44). Never on the first load, where the
 * browser's own page load is announced, and never for a change within the page (a hash or a
 * query). The heading takes `tabindex="-1"` so it can hold focus without joining the tab order,
 * and the page doesn't scroll to it: scroll restoration has already put it where it belongs.
 *
 * Each page must render its one h1 with the page, not later inside Suspense, or this finds no
 * heading (or the old one). `page` is the address of the page now shown, or undefined while a
 * navigation is pending; it's compared as written, so /epf/ after /epf counts as another page.
 *
 * Not when the new page has put focus in its own content already: Salary, reached by another
 * page's Edit details (`/salary#edit`, #121), focuses its first field, and the person asked for
 * that. Focus can't be in the new page's `<main>` otherwise: the old page's went with it.
 */
export function useHeadingFocus(page: string | undefined) {
	const shown = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (page === undefined) return;
		const previous = shown.current;
		shown.current = page;
		if (previous === undefined || previous === page) return;
		if (document.activeElement?.closest("main")) return;
		const heading = document.querySelector("h1");
		if (!heading) return;
		heading.tabIndex = -1;
		heading.focus({ preventScroll: true });
	}, [page]);
}

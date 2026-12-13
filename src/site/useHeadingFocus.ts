import { useEffect, useRef } from "react";

/**
 * After an in-app navigation to another page, moves focus to the new page's h1, so a screen
 * reader reads where it landed instead of nothing (#44). Never on the first load, where the
 * browser's own page load is announced, and never for a change of query. The heading takes
 * `tabindex="-1"` so it can hold focus without joining the tab order, and the page doesn't scroll
 * to it: scroll restoration has already put it where it belongs.
 *
 * An address with a fragment that names an element on the page (`/epf#your-epf-accounts`, from
 * the Guides menus, #321) focuses that element instead, the section's h2, where the page has
 * scrolled to: so a screen reader reads the section the link named, and the next Tab starts there
 * (QA321-1, CR321-14). It does so for a fragment on the same page too, as the menus link the EPF
 * page's section from the EPF page itself; a fragment that names nothing changes nothing there.
 *
 * Each page must render its one h1 with the page, not later inside Suspense, or this finds no
 * heading (or the old one). `page` is the address of the page now shown, its path and any
 * fragment (`/epf#your-epf-accounts`), or undefined while a navigation is pending; it's compared
 * as written, so /epf/ after /epf counts as another page.
 *
 * Not when focus is already in the page's content: Salary, reached by another page's Edit details
 * (`/salary#edit`, #121), focuses its first field, and the person asked for that; and a link
 * inside the page to a part of it ("On this page") leaves focus where the browser puts it. Focus
 * can't be in a new page's `<main>` otherwise: the old page's went with it.
 */
export function useHeadingFocus(page: string | undefined) {
	const shown = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (page === undefined) return;
		const previous = shown.current;
		shown.current = page;
		if (previous === undefined || previous === page) return;
		if (document.activeElement?.closest("main")) return;
		const [path, fragment = ""] = page.split("#");
		// The router has already decoded the fragment: decoding it again would throw on a stray
		// "%" (`/epf#50%zz`) and blank the app (RE321-2). Only a heading or section is focused,
		// so a control the fragment names keeps its place in the tab order (RE321-3).
		const target = fragment ? document.getElementById(fragment) : null;
		const named = target?.matches("h1, h2, h3, h4, h5, h6, section")
			? target
			: null;
		if (!named && previous.split("#")[0] === path) return;
		const heading = named ?? document.querySelector("h1");
		if (!heading) return;
		heading.tabIndex = -1;
		heading.focus({ preventScroll: true });
	}, [page]);
}

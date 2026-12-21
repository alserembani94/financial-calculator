import { useEffect, useLayoutEffect, useRef } from "react";

/** One way to find a focused control again: its key, and the page's controls with that key then. */
interface Match {
	key: string;
	/** The page's controls with that key as it was focused, in document order, itself among them. */
	alike: Element[];
}

/** What's needed to find a focused control again once its block has been drawn anew. */
interface Focused {
	element: Element;
	/** Its `id`: found again by it when the new one has the same (a fixed id, not `useId`'s). */
	id: string;
	/** By its name and every labelled block it's in, then by the innermost alone (`keysOf`). */
	by: [Match, Match];
}

/** Every element that can take focus, as far as a page here goes. */
const FOCUSABLE =
	"a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex='-1'])";

/** Text with its runs of space made one, so a re-render's whitespace doesn't count. */
function squeeze(text: string | null | undefined) {
	return (text ?? "").replace(/\s+/g, " ").trim();
}

/** A label given by `aria-label` or `aria-labelledby`, read from the page as it is now. */
function ariaLabelOf(element: Element) {
	const labelledBy = element.getAttribute("aria-labelledby");
	return squeeze(
		element.getAttribute("aria-label") ??
			labelledBy
				?.split(/\s+/)
				.map((id) => document.getElementById(id)?.textContent)
				.join(" "),
	);
}

/**
 * A control's two keys: its tag, type, target and name, with the names of the labelled blocks
 * it's in (its radio group's question, its section's heading), first all of them, then the
 * innermost alone. They tell apart two alike controls in different places ("Add your salary" in
 * the list and in Against your commitments), whichever comes first in the page; the second finds
 * a control whose block now sits in a labelled card (Commitments' guarantor question). Never its
 * generated `id` or radio `name` (`useId`'s, new on every mount): the same control drawn anew must
 * have the same keys.
 */
function keysOf(element: Element): [string, string] {
	const input = element instanceof HTMLInputElement ? element : null;
	const choice = input?.type === "radio" || input?.type === "checkbox";
	const name =
		ariaLabelOf(element) ||
		squeeze(
			input?.labels
				? [...input.labels].map((label) => label.textContent).join(" ")
				: element.textContent,
		);
	const places: string[] = [];
	for (let at = element.parentElement; at; at = at.parentElement) {
		const place = ariaLabelOf(at);
		if (place) places.push(place);
	}
	const own = [
		element.tagName,
		input?.type ?? "",
		element.getAttribute("href") ?? "",
		choice ? input.value : "",
		name,
	].join("\u0000");
	return [
		`${own}\u0000${places.join("\u0001")}`,
		`${own}\u0000${places[0] ?? ""}`,
	];
}

const focusables = () => [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];

function focusedOf(element: Element): Focused {
	const keys = keysOf(element);
	const now = focusables();
	const all = now.map(keysOf);
	const match = (k: 0 | 1): Match => ({
		key: keys[k],
		alike: now.filter((_, i) => all[i][k] === keys[k]),
	});
	const by: [Match, Match] = [match(0), match(1)];
	return { element, id: element.id, by };
}

/**
 * The control drawn anew in its block's new place. Alike controls that stayed put aren't it; among
 * the ones drawn anew, it's the one in its place in the moved block (repeated rows keep their order).
 */
function findAgain({ element, id, by }: Focused): HTMLElement | null {
	const byId = id ? document.getElementById(id) : null;
	if (byId) return byId;
	const now = focusables();
	const all = now.map(keysOf);
	for (const [k, { key, alike }] of by.entries()) {
		const nth = alike.filter((each) => !each.isConnected).indexOf(element);
		const drawnAnew = now.filter(
			(each, i) => all[i][k] === key && !alike.includes(each),
		);
		const found = drawnAnew[nth] ?? drawnAnew[0];
		if (found) return found;
	}
	return null;
}

/**
 * Keeps the keyboard focus where it was when a page's layout changes and a block it was in is
 * drawn in another place (a two-column page crossing `lg` as the window is resized or the text
 * zoomed: its result moves between the columns). React draws the moved block anew, so the focused
 * control is gone and focus would fall to the page's body; this focuses the same control in the
 * block's new place, before the frame is drawn. "The same" is the same fixed `id`, or else the
 * same kind of control with the same name and target, in blocks of the same names (`keysOf`).
 *
 * Pass the value the layout follows (`wide`). Focus that stays put (a control whose place in the
 * tree doesn't change with the layout) is left alone. What a moved block has open is the page's
 * to keep: hold a moved `Disclosure`'s `isExpanded` in the page's state.
 *
 * **Good:** `const wide = useMediaQuery(LG_QUERY); useKeepFocusAcrossLayout(wide);`
 */
export function useKeepFocusAcrossLayout(layout: unknown) {
	const focused = useRef<Focused | null>(null);
	useEffect(() => {
		const remember = (event: FocusEvent) => {
			if (event.target instanceof Element)
				focused.current = focusedOf(event.target);
		};
		// Focus let go of (a click on the page's background) isn't taken back at the next change.
		// A control the page removes loses focus too, in Chromium with an event: it's forgotten only
		// if it's still there once the change is drawn.
		const forget = (event: FocusEvent) => {
			const was = focused.current;
			if (event.relatedTarget || !was) return;
			queueMicrotask(() => {
				if (focused.current === was && was.element.isConnected)
					focused.current = null;
			});
		};
		document.addEventListener("focusin", remember);
		document.addEventListener("focusout", forget);
		return () => {
			document.removeEventListener("focusin", remember);
			document.removeEventListener("focusout", forget);
		};
	}, []);
	const drawn = useRef(layout);
	// A control gone in a change that isn't the layout's (its row removed) isn't looked for later.
	useLayoutEffect(() => {
		if (
			Object.is(drawn.current, layout) &&
			!focused.current?.element.isConnected
		)
			focused.current = null;
	});
	useLayoutEffect(() => {
		if (Object.is(drawn.current, layout)) return;
		drawn.current = layout;
		const was = focused.current;
		if (!was || was.element.isConnected) return;
		const now = document.activeElement;
		if (now && now !== document.body) return;
		findAgain(was)?.focus();
	}, [layout]);
}

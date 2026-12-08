// PROTOTYPE (#119), throwaway: which header variant is shown. Read from `?variant=`; kept in this
// tab's session storage so an in-app link (which drops the search) keeps the variant.
import { useSyncExternalStore } from "react";

export const VARIANTS = ["A", "B", "C", "D", "E", "F"] as const;
export type Variant = (typeof VARIANTS)[number];

export const VARIANT_NAMES: Record<Variant, string> = {
	A: "Menu dropdown",
	B: "Side drawer",
	C: "Inline links + settings / phone sheet",
	D: "Language visible + tile menu",
	E: "Desktop nav / phone side drawer",
	F: "Desktop nav / phone bottom drawer",
};

const KEY = "prototype-119-variant";
const EVENT = "prototype-119-variant";

function read(): Variant {
	const fromUrl = new URLSearchParams(window.location.search).get("variant");
	if (fromUrl && (VARIANTS as readonly string[]).includes(fromUrl)) {
		sessionStorage.setItem(KEY, fromUrl);
		return fromUrl as Variant;
	}
	const kept = sessionStorage.getItem(KEY);
	return kept && (VARIANTS as readonly string[]).includes(kept)
		? (kept as Variant)
		: "A";
}

function subscribe(onChange: () => void) {
	window.addEventListener(EVENT, onChange);
	window.addEventListener("popstate", onChange);
	return () => {
		window.removeEventListener(EVENT, onChange);
		window.removeEventListener("popstate", onChange);
	};
}

export function useVariant(): Variant {
	return useSyncExternalStore(subscribe, read, () => "A");
}

export function setVariant(v: Variant) {
	const url = new URL(window.location.href);
	url.searchParams.set("variant", v);
	window.history.replaceState(window.history.state, "", url);
	sessionStorage.setItem(KEY, v);
	window.dispatchEvent(new Event(EVENT));
}

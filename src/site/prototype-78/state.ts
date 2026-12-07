// PROTOTYPE (#78), throwaway: where the language switch goes. ?variant=A|B|C|D picks the design;
// ?lang=ms pretends the page is the Malay one (no Malay pages exist yet, so a switch only flips this).
import { useSyncExternalStore } from "react";

export const VARIANTS = [
	{ key: "A", name: "Header toggle BM | EN" },
	{ key: "B", name: "Inside Change display" },
	{ key: "C", name: "Header link naming the other language" },
	{ key: "D", name: "Strip above the header" },
] as const;

const EVENT = "prototype-78";
const read = (k: string, d: string) =>
	typeof window === "undefined"
		? d
		: (new URLSearchParams(window.location.search).get(k) ?? d);

export function set(k: string, v: string) {
	const u = new URL(window.location.href);
	u.searchParams.set(k, v);
	window.history.replaceState(window.history.state, "", u);
	window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
	window.addEventListener(EVENT, cb);
	window.addEventListener("popstate", cb);
	return () => {
		window.removeEventListener(EVENT, cb);
		window.removeEventListener("popstate", cb);
	};
}

export function useProto() {
	const variant = useSyncExternalStore(
		subscribe,
		() => read("variant", "A"),
		() => "A",
	);
	const lang = useSyncExternalStore(
		subscribe,
		() => read("lang", "en"),
		() => "en",
	);
	return { variant, lang: lang === "ms" ? "ms" : "en" } as const;
}

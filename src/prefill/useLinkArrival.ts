import { useRouter } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import { shownDetails } from "#/salary/shown";
import { type Arrival, arrive } from "./unsaved";

/** Nothing to subscribe to without a router. */
const noRouter = () => () => {};

interface Arrived {
	/** The hash read last. A hash is read once; it's cleared, and "" is read as no link. */
	hash: string;
	/** What that hash read as: only a link is cleared from the address (CR183-2). */
	read: Arrival;
	/** What the last link read on this page did: what the page shows. */
	shown: Arrival;
	/** Counts the links read on this page, so the page starts over for each one. */
	count: number;
}

const NONE: Arrival = { kind: "none" };

/**
 * Reads a prefilled link in the page's address (spec #181): on arrival, and again if another link
 * opens in the same tab without a reload (pasted over this page's address). Its values become this
 * tab's unsaved details before the page reads what to show, so the first paint already shows them.
 * Then the hash is cleared with a replace that keeps the path and query, as `#edit` is: Back,
 * Forward and reload never bring the values back into the address (#133).
 *
 * A hash that isn't a link (`#edit`, an anchor) is left as it is, before or after a link.
 * `warn: false` and the window's address are only for unit tests that render a screen with no
 * router.
 */
export function useLinkArrival(): { arrival: Arrival; count: number } {
	const router = useRouter({ warn: false });
	const hash = useSyncExternalStore(
		router ? (onChange) => router.history.subscribe(onChange) : noRouter,
		() => (router ? router.history.location : window.location).hash,
	);
	const [arrived, setArrived] = useState<Arrived>({
		hash: "",
		read: NONE,
		shown: NONE,
		count: 0,
	});
	if (hash !== arrived.hash) {
		// Reading a link writes, here in render, so the first paint already shows what it brought:
		// this tab's unsaved details (sessionStorage), and with What you own's part, Your map's figure
		// an older build saved, carried into What you own's EPF (`syncWithSalary`, #311; localStorage).
		// Both are safe to repeat, so a render React throws away, or runs twice, changes nothing: the
		// same hash and the same storage always write the same unsaved details, and the sync writes
		// only while the two records differ, so once it has run it writes nothing. Nothing else in
		// storage is written on arrival (CR320-8): the Simulator's include boxes for a link's entries
		// live with the unsaved details, not in its saved settings.
		const read = hash === "" ? NONE : arrive(hash, shownDetails().saved);
		const link = read.kind !== "none";
		setArrived({
			hash,
			read,
			shown: link ? read : arrived.shown,
			count: link ? arrived.count + 1 : arrived.count,
		});
	}

	const clearIt = arrived.read.kind !== "none";
	useEffect(() => {
		if (!clearIt) return;
		if (router) {
			const { pathname, search } = router.history.location;
			void router.navigate({
				href: `${pathname}${search}`,
				replace: true,
				resetScroll: false,
			});
		} else
			window.history.replaceState(
				window.history.state,
				"",
				`${window.location.pathname}${window.location.search}`,
			);
	}, [clearIt, router]);

	return { arrival: arrived.shown, count: arrived.count };
}

import { useEffect, useState } from "react";

function readSaved<T extends string>(
	storageKey: string,
	allowed: readonly T[],
	fallback: T,
): T {
	try {
		const saved = localStorage.getItem(storageKey);
		return allowed.includes(saved as T) ? (saved as T) : fallback;
	} catch {
		// Storage can be blocked (private windows); fall back to the default.
		return fallback;
	}
}

/**
 * A per-browser display preference (appearance, motion) kept in localStorage
 * and mirrored as a `data-*` attribute on `<html>`. The fallback value removes
 * the attribute and the saved entry, so the device's own setting applies.
 * `public/preferences.js` applies the saved value before the first paint.
 */
export function usePersistedPreference<T extends string>({
	storageKey,
	attribute,
	allowed,
	fallback,
}: {
	storageKey: string;
	attribute: `data-${string}`;
	allowed: readonly T[];
	fallback: T;
}): [T, (value: T) => void] {
	const [value, setValue] = useState<T>(() =>
		readSaved(storageKey, allowed, fallback),
	);

	useEffect(() => {
		const root = document.documentElement;
		if (value === fallback) root.removeAttribute(attribute);
		else root.setAttribute(attribute, value);
		try {
			if (value === fallback) localStorage.removeItem(storageKey);
			else localStorage.setItem(storageKey, value);
		} catch {
			// Storage can be blocked; the choice still applies for this visit.
		}
	}, [value, fallback, attribute, storageKey]);

	return [value, setValue];
}

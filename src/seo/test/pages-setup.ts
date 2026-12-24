// Tests only: a page's entry by its id, and every string it shows.

import { PAGES, type PageEntry } from "../pages";

/** Every string a page shows people or machines: its fields, its card and its JSON-LD. */
export function strings(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (value === null || typeof value !== "object") return [];
	return Object.values(value).flatMap(strings);
}

export const byId = (id: string) => PAGES.find((e) => e.id === id) as PageEntry;

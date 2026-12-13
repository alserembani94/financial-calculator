// Tests only (#334): docs/research/tax-relief-copy.md read as tables, so "How tax relief works"'
// tests hold its wording modules equal to the copy file, as ./copy.ts does for the Loans and credit
// guides. A copy edit without a code edit fails, and so does the other way round.

import { readFileSync } from "node:fs";
import { join } from "node:path";

const COPY = readFileSync(
	join(import.meta.dirname, "../../../docs/research/tax-relief-copy.md"),
	"utf8",
);

/**
 * The rows of a section's `| id | English | Malay |` tables, by their id (the first cell, up to
 * any note in brackets): "guide.title" → ["How tax relief works", "Memahami pelepasan cukai"].
 */
export function taxCopyRows(heading: string): Map<string, [string, string]> {
	const from = COPY.indexOf(heading);
	if (from < 0) throw new Error(`no copy section ${heading}`);
	const section = COPY.slice(from, COPY.indexOf("\n## ", from + 1));
	return new Map(
		section
			.split("\n")
			.filter((line) => line.startsWith("| ") && line.endsWith(" |"))
			.map((line) => line.slice(2, -2).split(" | "))
			.filter((cells) => cells.length === 3 && /^[a-z]/.test(cells[0]))
			.map(([id, en, ms]) => [id.replace(/\s*\(.*$/, "").trim(), [en, ms]]),
	);
}

/** One row of `taxCopyRows`, or an error naming it. */
export function taxCopyRow(
	rows: Map<string, [string, string]>,
	id: string,
): [string, string] {
	const found = rows.get(id);
	if (!found) throw new Error(`no copy row ${id}`);
	return found;
}

/**
 * A string as the copy file writes it: money with no space after "RM" (the app puts a no-break
 * one, copy file's header), and a doubled word with a plain hyphen (the app adds a word joiner).
 */
export const asInCopy = (text: string): string =>
	text.replace(/RM /g, "RM").replace(/⁠/g, "");

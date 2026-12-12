// Tests only (#224, #225): the approved copy, docs/research/commitments-copy.md, read as tables, so
// each guide's test holds its wording modules equal to the copy file. A copy edit without a code
// edit fails, and so does the other way round.

import { readFileSync } from "node:fs";
import { join } from "node:path";

const COPY = readFileSync(
	join(import.meta.dirname, "../../../docs/research/commitments-copy.md"),
	"utf8",
);

/** A section of the copy file, from its heading up to the next heading. */
export function copySection(heading: string): string {
	const from = COPY.indexOf(heading);
	if (from < 0) throw new Error(`no copy section ${heading}`);
	return COPY.slice(from, COPY.indexOf("\n#", from + 1));
}

/** A three-column table's rows by their first cell: [English, Malay]. */
export function copyRows(heading: string): Map<string, [string, string]> {
	return new Map(
		[...copySection(heading).matchAll(/^\| (.+?) \| (.+?) \| (.+?) \|$/gm)]
			.filter(([, first]) => !/^-+$/.test(first) && first !== "Section")
			.map(([, first, english, malay]) => [first, [english, malay]]),
	);
}

/** One row of `copyRows`, or an error naming it. */
export function copyRow(
	rows: Map<string, [string, string]>,
	name: string,
): [string, string] {
	const found = rows.get(name);
	if (!found) throw new Error(`no copy row ${name}`);
	return found;
}

/** A two-column table's rows, in order: [English, Malay]. */
export function copyPairs(heading: string): [string, string][] {
	return [...copySection(heading).matchAll(/^\| ([^|]+?) \| ([^|]+?) \|$/gm)]
		.filter(([, first]) => !/^-+$/.test(first) && first !== "English")
		.map(([, english, malay]) => [english, malay]);
}

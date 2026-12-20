// Tests only (#224, #225, #308): the approved copy, docs/research/commitments-copy.md and
// docs/research/what-you-own-copy.md, read as tables, so each guide's test holds its wording
// modules equal to the copy file. A copy edit without a code edit fails, and so does the other way
// round.

import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The copy files: the loans guides' (#224, #225) and What you own's, with its guide (#308). */
export type CopyFile = "commitments" | "what-you-own";

const read = (name: string) =>
	readFileSync(
		join(import.meta.dirname, `../../../docs/research/${name}-copy.md`),
		"utf8",
	);
const COPY: Record<CopyFile, string> = {
	commitments: read("commitments"),
	"what-you-own": read("what-you-own"),
};

/** A section of a copy file, from its heading up to the next heading or the file's end. */
export function copySection(
	heading: string,
	file: CopyFile = "commitments",
): string {
	const text = COPY[file];
	const from = text.indexOf(heading);
	if (from < 0) throw new Error(`no copy section ${heading}`);
	const next = text.indexOf("\n#", from + 1);
	return text.slice(from, next < 0 ? undefined : next);
}

/** A three-column table's rows by their first cell: [English, Malay]. */
export function copyRows(
	heading: string,
	file: CopyFile = "commitments",
): Map<string, [string, string]> {
	return new Map(
		[
			...copySection(heading, file).matchAll(
				/^\| (.+?) \| (.+?) \| (.+?) \|$/gm,
			),
		]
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
export function copyPairs(
	heading: string,
	file: CopyFile = "commitments",
): [string, string][] {
	return [
		...copySection(heading, file).matchAll(/^\| ([^|]+?) \| ([^|]+?) \|$/gm),
	]
		.filter(([, first]) => !/^-+$/.test(first) && first !== "English")
		.map(([, english, malay]) => [english, malay]);
}

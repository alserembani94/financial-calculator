// Screens read their words only through `useWords`, and link pages only through the link helper
// (#108). Read from the source: a screen that imports a value from a wording module picks one
// language by hand, and a page address written as it is would send a Malay page to English.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(import.meta.dirname, "..");

/**
 * Every source file in src/ (`.tsx` and `.ts`, so a hook or helper is read too), by its path from
 * src/. Left out, as they must read the wording modules directly or aren't shipped screens:
 * - the wording modules themselves (`wording.ts`, `wording.ms.ts`) and each feature's `words.ts`,
 *   which puts the languages side by side for `useWords`;
 * - tests, and the test helpers in `test/` folders (the test setup gives React Aria its English
 *   strings, as jsdom has no page language);
 * - `routes/` and `showcase/`: a page route reads no words (it renders a screen, which does), and
 *   the showcase (`showcase/`, `routes/showcase/`) is never built for production (#18) and shows
 *   the English words as they are;
 * - the modules that write the files that stay English (`ENGLISH_FILE_MODULES`): /rules.json gives
 *   the footer's English disclaimer as its `notAdvice` (#110).
 */
const ENGLISH_FILE_MODULES = ["seo/rules-file.ts"];

function screenFiles(): Record<string, string> {
	return Object.fromEntries(
		readdirSync(SRC, { recursive: true, encoding: "utf8" })
			.filter(
				(file) =>
					/\.tsx?$/.test(file) &&
					!/\.test\.tsx?$/.test(file) &&
					!/(?:^|\/)(?:wording(?:\.ms)?|words)\.ts$/.test(file) &&
					!/^(?:routes|showcase)\//.test(file) &&
					!ENGLISH_FILE_MODULES.includes(file) &&
					!file.includes("/test/"),
			)
			.map((file) => [file, readFileSync(join(SRC, file), "utf8")]),
	);
}

/** Addresses that are files, not pages: they stay English (#105). */
const FILES = ["/rules.json", "/llms.txt"];

/**
 * What's wrong in the given files: an import of a value (not only types) from a wording module,
 * or a link to a page written as an address rather than through the link helper. `files` maps a
 * path to its source; the default is every component in src/.
 */
function wordingProblems(
	files: Record<string, string> = screenFiles(),
): string[] {
	return Object.entries(files).flatMap(([file, text]) => [
		...[
			...text.matchAll(
				/^import\s+(?!type\s)([^;]*?)\s+from\s+"([^"]*\/wording(?:\.ms)?)"/gms,
			),
		]
			.filter(
				([, names]) =>
					!/^\{\s*type\s+\w+\s*(?:,\s*type\s+\w+\s*)*,?\s*\}$/.test(
						names.trim(),
					),
			)
			.map(([, , from]) => `${file} imports words from ${from}`),
		...text
			.split("\n")
			// Not in comments: the design system's JSDoc shows example addresses.
			.filter((line) => !/^\s*(?:\*|\/\/|\/\*)/.test(line))
			.flatMap((line) => [...line.matchAll(/href=(?:"|\{["`])(\/[^"`]*)/g)])
			.filter(([, path]) => !FILES.includes(path))
			.map(([, path]) => `${file} links ${path} without the link helper`),
	]);
}

describe("words and links in screens (#108)", () => {
	it("come through useWords and the link helper in every screen", () => {
		const files = screenFiles();
		// The scan reaches the screens.
		for (const screen of [
			"salary/SalaryScreen.tsx",
			"salary/BreakdownView.tsx",
			"education/EducationPage.tsx",
			"map/MapScreen.tsx",
			"about/AboutPage.tsx",
			"not-found/NotFoundScreen.tsx",
			"site/SiteFooter.tsx",
			// A .ts file is read too (#108 QC, CR108-3).
			"site/page-language.tsx",
			"site/language.ts",
			"site/react-aria-strings.ts",
		])
			expect(Object.keys(files)).toContain(screen);
		// The wording modules and the words maps are the ones left out.
		for (const file of [
			"site/wording.ts",
			"site/wording.ms.ts",
			"site/words.ts",
			"seo/rules-file.ts",
		])
			expect(Object.keys(files)).not.toContain(file);
		expect(wordingProblems(files)).toEqual([]);
	});

	it("finds a value imported from a wording module, in each spelling", () => {
		for (const line of [
			'import { FOOTER } from "./wording";',
			'import { FOOTER } from "#/site/wording";',
			'import { FOOTER } from "#/site/wording.ms";',
			'import * as en from "./wording";',
			'import { type Note, notes } from "./wording";',
			'import {\n\tBREAKDOWN,\n\tTERMS,\n} from "./wording";',
		])
			for (const file of ["x.tsx", "x.ts"])
				expect(wordingProblems({ [file]: line }), line).toEqual([
					`${file} imports words from ${line.match(/"([^"]+)"/)?.[1]}`,
				]);
		// Types only, and other modules, are fine.
		for (const line of [
			'import type * as en from "./wording";',
			'import type { Note } from "./wording";',
			'import { type Note } from "./wording";',
			'import { SALARY_WORDS } from "./words";',
			'import { useWords } from "#/site/page-language";',
		])
			expect(wordingProblems({ "x.tsx": line }), line).toEqual([]);
	});

	it("finds a page address written as it is, but not a file or a helper's", () => {
		for (const [line, path] of [
			['<Link href="/salary">', "/salary"],
			['<Wordmark href="/" />', "/"],
			// A template literal, as the footer's links were written: `/${scheme}`.
			["<Link href={`/epf`}>", "/epf"],
			['<Link href={"/about"}>', "/about"],
		])
			expect(wordingProblems({ "x.tsx": line }), line).toEqual([
				`x.tsx links ${path} without the link helper`,
			]);
		for (const line of [
			'<Link href="/rules.json">',
			'<Link href="/llms.txt">',
			'<Link href={href("/salary")}>',
			"<Link href={source.href}>",
			' * <Link href="/map">See your map</Link>',
			'<Link href="https://www.kwsp.gov.my">',
		])
			expect(wordingProblems({ "x.tsx": line }), line).toEqual([]);
	});
});

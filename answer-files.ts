import { readFileSync } from "node:fs";
import { basename, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { type Plugin, runnerImport } from "vite";
import { fromJSONSchema } from "zod";
import { jsonPick } from "./json-pick.ts";
import { LATEST_YEAR } from "./src/breakdown/years.ts";
import { ONE_LINE } from "./src/seo/brand.ts";
import {
	ATTRIBUTION,
	absolute,
	canonical,
	LICENSE,
	PAGES,
	type PageEntry,
	SITE_NAME,
} from "./src/seo/pages.ts";
import type * as RulesModule from "./src/seo/rules-file.ts";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
export const RULES_MODULE = fileURLToPath(
	new URL("src/seo/rules-file.ts", import.meta.url),
);
const DATA_DIR = join(ROOT, "docs/research/data") + sep;

type Rules = Pick<typeof RulesModule, "rulesFile" | "RULES_SCHEMA">;

/**
 * Why a research data file isn't law, or null if nothing says so: its own `status` or
 * `taxStatus` marks it as a proposal or a template, its `$comment` starts "TEMPLATE" or says it
 * "is not law" (a mention of a template elsewhere, as in eis-2025.json, doesn't count), or its year (`specYear`,
 * `yearOfAssessment`, or a year in its name) is after the latest year the calculator offers.
 */
export function notLaw(
	file: string,
	data: unknown,
	latestYear: number = LATEST_YEAR,
): string | null {
	const fields = (data ?? {}) as Record<string, unknown>;
	const says = (key: string, pattern: RegExp) =>
		typeof fields[key] === "string" && pattern.test(fields[key] as string);
	if (says("status", /template|unconfirmed|propos/i))
		return `its status is "${fields.status}"`;
	if (says("taxStatus", /propos/i))
		return `its taxStatus is "${fields.taxStatus}"`;
	if (says("$comment", /^\s*template\b|\bis not (?:yet )?law\b/i))
		return "its $comment says it isn't law";
	const years = [
		fields.specYear,
		fields.yearOfAssessment,
		...(basename(file).match(/\b20\d\d\b/g) ?? []).map(Number),
	].filter((year): year is number => typeof year === "number");
	const later = years.find((year) => year > latestYear);
	return later === undefined ? null : `it is for ${later}, after ${latestYear}`;
}

/**
 * `llms.txt` (spec #27 §7, #37), in the llms.txt format: the name, the brand's one line, what
 * Petawang does and doesn't do, then links. Every indexable page in the registry, with its title
 * (without the site name) and description, then the rules file and its schema.
 */
export function llmsTxt(pages: readonly PageEntry[]): string {
	const indexable = pages.flatMap((page) => {
		const url = canonical(page);
		return url && page.robots !== "noindex"
			? [`- [${page.og.title}](${url}): ${page.description}`]
			: [];
	});
	if (indexable.length === 0)
		throw new Error("answer-files: no page for llms.txt");
	return [
		`# ${SITE_NAME}`,
		"",
		`> ${ONE_LINE}`,
		"",
		"Petawang explains and compares. It doesn't give advice, and it never names or ranks a financial product. Each figure comes with the public rule behind it, who published it and when it was checked.",
		"",
		"What someone enters stays on their device. Petawang works out every figure in the browser and sends nothing anywhere, so there is no calculation endpoint to call. The rules it uses are in the data files below.",
		"",
		"## Pages",
		"",
		...indexable,
		"",
		"## Data",
		"",
		`- [Statutory rules](${absolute("/rules.json")}): The statutory rules Petawang uses to work out a salary breakdown in Malaysia, for each year it offers: EPF, SOCSO, EIS and PCB, each with its publisher, source and the day it was checked. Law only. Money in whole sen. Licensed under CC BY 4.0 (${LICENSE}), with the attribution "${ATTRIBUTION}".`,
		`- [Statutory rules schema](${absolute("/rules.schema.json")}): The JSON Schema for the rules file.`,
		"",
	].join("\n");
}

/**
 * Loads the rules module through Vite with `json-pick`, as the app's build does, and checks that
 * it read no research data file that isn't law (`notLaw`). Returns the module and every file it
 * read. `module` is for the tests' fixtures.
 */
export async function loadRules(module: string = RULES_MODULE): Promise<{
	module: Rules;
	files: string[];
}> {
	const { module: loaded, dependencies } = await runnerImport<Rules>(module, {
		root: ROOT,
		logLevel: "error",
		plugins: [jsonPick(ROOT)],
	});
	// `dependencies` are plain file paths (Vite's `m.file`), so a `?pick=` import of a data file
	// shows up as the whole file and is checked whole.
	const proposals = dependencies.flatMap((file) => {
		if (!file.startsWith(DATA_DIR)) return [];
		const why = notLaw(file, JSON.parse(readFileSync(file, "utf8")));
		return why ? [`${file} (${why})`] : [];
	});
	if (proposals.length > 0)
		throw new Error(
			`answer-files: /rules.json would read a proposal, not law: ${proposals.join(", ")}`,
		);
	return { module: loaded, files: dependencies };
}

/**
 * The three files, by name, from the rules module. Throws if `/rules.json` doesn't validate
 * against its own schema (which includes a real day for each `checkedOn`), so a bad file fails
 * the build, the only check Workers Builds runs.
 */
export function answerFileContents(
	pages: readonly PageEntry[],
	{ rulesFile, RULES_SCHEMA }: Rules,
): Record<string, string> {
	const llms = llmsTxt(pages);
	const rules = rulesFile();
	const result = fromJSONSchema(
		RULES_SCHEMA as Parameters<typeof fromJSONSchema>[0],
	).safeParse(rules);
	if (!result.success)
		throw new Error(
			`answer-files: /rules.json doesn't match its schema: ${result.error.issues
				.slice(0, 5)
				.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
				.join("; ")}`,
		);
	return {
		"rules.json": `${JSON.stringify(rules)}\n`,
		"rules.schema.json": `${JSON.stringify(RULES_SCHEMA, null, 2)}\n`,
		"llms.txt": llms,
	};
}

/**
 * The research data files among a bundle's modules that aren't law (`notLaw`), each with the
 * reason. A module id may carry a query (`?pick=`, Vite's own); the file is checked whole, as
 * `loadRules` does. `dataDir` is a parameter for the tests' fixtures.
 */
export function proposalsAmong(
	moduleIds: Iterable<string>,
	dataDir: string = DATA_DIR,
): string[] {
	const files = new Set<string>();
	for (const id of moduleIds) {
		const file = id.replace(/^\0/, "").split("?")[0];
		if (file.startsWith(dataDir) && file.endsWith(".json")) files.add(file);
	}
	return [...files].sort().flatMap((file) => {
		const why = notLaw(file, JSON.parse(readFileSync(file, "utf8")));
		return why ? [`${file} (${why})`] : [];
	});
}

/**
 * Fails the build if any script the browser gets holds a research data file that isn't law
 * (CLAUDE.md: nothing that isn't law in a figure; QA11-2). It reads every module of every chunk
 * in the client bundle, so a proposal imported by any page, not only by the rules module, is
 * caught. The showcase isn't in a production build (vite.config.ts), so it isn't checked.
 */
export function lawOnlyBundle(dataDir: string = DATA_DIR): Plugin {
	return {
		name: "law-only-bundle",
		apply: "build",
		generateBundle(_, bundle) {
			const ids = Object.values(bundle).flatMap((output) =>
				output.type === "chunk" ? output.moduleIds : [],
			);
			const proposals = proposalsAmong(ids, dataDir);
			if (proposals.length > 0)
				this.error(
					`law-only-bundle: the app's scripts would hold a proposal, not law: ${proposals.join(", ")}`,
				);
		},
	};
}

/**
 * Writes `/rules.json`, `/rules.schema.json` and `/llms.txt` into the build (spec #27 §7, #37).
 * In `generateBundle`: a failed check throws there and fails the build before Vite writes the
 * bundle (scripts, styles, pages and these files). By then Vite has already emptied dist/ and
 * copied public/ into it (vite:prepare-out-dir, at renderStart), so a failed build leaves those.
 */
export function answerFiles(pages: readonly PageEntry[] = PAGES): Plugin {
	return {
		name: "answer-files",
		apply: "build",
		async generateBundle() {
			const { module } = await loadRules();
			for (const [fileName, source] of Object.entries(
				answerFileContents(pages, module),
			))
				this.emitFile({ type: "asset", fileName, source });
		},
	};
}

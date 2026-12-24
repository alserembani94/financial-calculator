// Tests only: the answer files as the build writes them. Importing this runs the plugin once before
// the file's tests.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, expect } from "vitest";
import { answerFiles } from "../answer-files.ts";
import { PAGES, type PageEntry } from "../src/seo/pages.ts";
import type { RulesFile } from "../src/seo/rules-file.ts";

export const repo = join(import.meta.dirname, "..");

/** Runs the plugin's hook and returns what it would write, by file name. */
export async function emitted(
	pages: readonly PageEntry[] = PAGES,
	malay = true,
) {
	const files: Record<string, string> = {};
	const hook = answerFiles(malay, pages).generateBundle as unknown as (
		this: unknown,
	) => Promise<void>;
	await hook.call({
		emitFile: ({ fileName, source }: { fileName: string; source: string }) => {
			files[fileName] = source;
		},
	});
	return files;
}

export let files: Record<string, string>;

export let rules: RulesFile;

export let schema: Record<string, unknown>;

beforeAll(async () => {
	files = await emitted();
	rules = JSON.parse(files["rules.json"]);
	schema = JSON.parse(files["rules.schema.json"]);
}, 30_000);

/** A quoted passage of docs/brand.md: the blockquote after the line that starts with `label`. */
export function brandQuote(label: string): string {
	const lines = readFileSync(join(repo, "docs/brand.md"), "utf8").split("\n");
	const at = lines.findIndex((line) => line.startsWith(label));
	expect(at, label).toBeGreaterThan(-1);
	return lines[at + 1].replace(/^> /, "");
}

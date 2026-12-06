import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import type { Plugin } from "vite";

const PICK = /^(.*\.json)\?pick=([\w.]+)$/;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/** The only folder it reads from: the research data the calculator is built on. */
const DATA_DIR = "docs/research/data";

/**
 * Imports one part of a JSON file, so only that part is bundled:
 * `import { bands } from "./socso.json?pick=phases.0"` exports the keys of `phases[0]`.
 * Vite's own JSON import can only pick top-level keys, and a whole array ships even when one
 * element is used. Shared by the app build and both test projects.
 *
 * It reads files itself, so Vite's dev-server file guard doesn't apply: it reads only from
 * `docs/research/data`, follows only a file's own keys, and exports only keys that are plain
 * identifiers.
 */
export function jsonPick(
	/** The repository root, when the config's own root is somewhere else (the tests). */
	repoRoot?: string,
): Plugin {
	let allowed = resolve(repoRoot ?? ".", DATA_DIR);
	return {
		name: "json-pick",
		enforce: "pre",
		configResolved(config) {
			allowed = resolve(repoRoot ?? config.root, DATA_DIR);
		},
		async resolveId(source, importer) {
			const [file, query] = source.split("?");
			if (!query?.startsWith("pick=")) return null;
			const resolved = await this.resolve(file, importer, { skipSelf: true });
			return resolved ? `${resolved.id}?${query}` : null;
		},
		load(id) {
			const match = PICK.exec(id);
			if (!match) return null;
			const [, file, path] = match;
			return pickModule(file, path, allowed, (message) => this.error(message));
		},
	};
}

/** The module for one part of a JSON file. Exported for its tests. */
export function pickModule(
	file: string,
	path: string,
	allowed: string,
	fail: (message: string) => never,
): string {
	const full = resolve(file);
	if (!full.startsWith(allowed + sep))
		fail(`json-pick: only files in ${DATA_DIR} can be picked from`);
	let part: unknown = JSON.parse(readFileSync(full, "utf8"));
	for (const key of path.split(".")) {
		if (part === null || typeof part !== "object" || !Object.hasOwn(part, key))
			fail(`json-pick: ${path} isn't in ${file}`);
		part = (part as Record<string, unknown>)[key];
	}
	if (part === null || typeof part !== "object" || Array.isArray(part))
		fail(`json-pick: ${path} in ${file} isn't an object`);
	return Object.entries(part as Record<string, unknown>)
		.map(([key, value]) => {
			if (!IDENTIFIER.test(key))
				fail(`json-pick: the key ${JSON.stringify(key)} can't be exported`);
			return `export const ${key} = ${JSON.stringify(value)};`;
		})
		.join("\n");
}

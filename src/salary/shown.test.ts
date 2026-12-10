// Pages read the Details they show through `shownDetails`, never storage's `load` (#182): unsaved
// details from a prefilled link (#181) go first in that one place, so a page that loaded saved
// Details itself would show something else. Read from the source, as words-only.test.ts does.
// Dynamic `import()` isn't looked for: nothing in src/ imports storage that way.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { arrive, dropUnsaved } from "#/prefill/unsaved";
import { shownDetails, shownInput } from "./shown";
import { load, salaryStorageKey, today } from "./storage";

const SRC = join(import.meta.dirname, "..");

/**
 * The one file that may import `load`. storage.ts calls it in its own save functions and never
 * imports it. Exempts imports only: a re-export of `load` is flagged anywhere, this file included.
 */
const MAY_LOAD = ["salary/shown.ts"];

/** An import or export statement, from the start of a line, naming the storage module (any extension). */
const FROM_STORAGE =
	/^(?:import|export)\b[^;]*?\bfrom\s*"[^"]*\/storage(?:\.[jt]sx?)?"/gm;

/** Whether a statement from storage names `load`, or takes the whole module (`* as`, `export *`). */
const namesLoad = (statement: string) =>
	/\{[^}]*\bload\b[^}]*\}/.test(statement) ||
	/\b(?:import|export)\s*\*/.test(statement);

/**
 * Source files, by their path from src/, that can reach storage's `load` other than as allowed: an
 * import of it (named, aliased, or the whole module) outside `MAY_LOAD`, or a re-export of it from
 * any file, so it can't be passed on under another name.
 */
function filesThatLoad(
	files: Record<string, string> = sourceFiles(),
): string[] {
	return Object.entries(files)
		.filter(
			([file, text]) =>
				// A file allowed to import `load` mustn't pass it on, by name or by value.
				(MAY_LOAD.includes(file) &&
					/^export\b[^;]*\bload\b(?!\s*\()/m.test(text)) ||
				(text.match(FROM_STORAGE) ?? []).some(
					(statement) =>
						namesLoad(statement) &&
						(statement.trimStart().startsWith("export") ||
							!MAY_LOAD.includes(file)),
				),
		)
		.map(([file]) => file)
		.sort();
}

function sourceFiles(): Record<string, string> {
	return Object.fromEntries(
		readdirSync(SRC, { recursive: true, encoding: "utf8" })
			.filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
			.map((file) => [file, readFileSync(join(SRC, file), "utf8")]),
	);
}

describe("shownDetails (#182)", () => {
	it("is what's saved, until unsaved details exist", () => {
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({
				salary: 800000,
				age: 30,
				status: "single",
				children: 0,
				savedOn: today(),
			}),
		);
		expect(shownDetails()).toEqual({ saved: load(), unsaved: null });
		arrive("#gross=9000&age=41", load());
		const { saved, unsaved } = shownDetails();
		expect(saved).toEqual(load());
		expect(unsaved?.values).toMatchObject({ salary: 900000, age: 41 });
		expect(shownInput(shownDetails())).toMatchObject({
			salary: 900000,
			age: 41,
		});
		dropUnsaved();
		localStorage.clear();
		expect(shownDetails()).toEqual({ saved: { kind: "empty" }, unsaved: null });
	});

	it("is the only way pages read saved Details", () => {
		expect(filesThatLoad()).toEqual([]);
	});

	it("catches every way a page could load storage itself (positive controls)", () => {
		expect(
			filesThatLoad({
				"a.tsx":
					'import {\n\tload,\n\ttoday,\n} from "#/salary/storage";\nconst [x] = useState(load);',
				"b.tsx": 'import { load as l } from "../salary/storage";',
				"c.tsx": 'import * as storage from "#/salary/storage";',
				"d.tsx": 'import { load } from "#/salary/storage.ts";',
				"e.ts": 'export { load as readSaved } from "./storage";',
				"f.tsx":
					'import { type Loaded, saveMapParts } from "#/salary/storage";\nimport { shownDetails } from "#/salary/shown";',
				"g.tsx": 'import { loadArticle } from "#/articles/storage";',
				"h.ts": 'export * from "./storage";',
				"i.tsx": 'import { load } from "#/salary/storage.js";',
				"salary/shown.ts":
					'import { type Loaded, load } from "./storage";\nexport { load as readSaved } from "./storage";',
			}),
		).toEqual([
			"a.tsx",
			"b.tsx",
			"c.tsx",
			"d.tsx",
			"e.ts",
			"h.ts",
			"i.tsx",
			"salary/shown.ts",
		]);
	});

	it("catches the shown source passing load on (positive controls)", () => {
		const shown = (rest: string) =>
			filesThatLoad({
				"salary/shown.ts": `import { type Loaded, load } from "./storage";\n${rest}`,
			});
		expect(shown("export { load as readSaved };")).toEqual(["salary/shown.ts"]);
		expect(shown("export const readSaved = load;")).toEqual([
			"salary/shown.ts",
		]);
		expect(
			shown(
				'// For the header to import under its own name.\nexport { load as readSaved } from "./storage";',
			),
		).toEqual(["salary/shown.ts"]);
		expect(
			shown("export function shownDetails(): Loaded {\n\treturn load();\n}"),
		).toEqual([]);
	});

	it("lets the one shown source import load", () => {
		expect(
			filesThatLoad({
				"salary/shown.ts": 'import { type Loaded, load } from "./storage";',
			}),
		).toEqual([]);
	});
});

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { strToU8, zipSync } from "fflate";
import type { Plugin } from "vite";

/** The Petawang skill's name, which is also its folder's (#609). */
export const SKILL_NAME = "petawang-malaysia-money";

/** The skill's one source file: the ZIP is made from it, never edited. */
export const SKILL_FILE = fileURLToPath(
	new URL(`skills/${SKILL_NAME}/SKILL.md`, import.meta.url),
);

/** Its address on the site. No version in it: the version is in the file. */
export const SKILL_ZIP = `${SKILL_NAME}.zip`;

/**
 * The skill as Claude takes an upload: a ZIP with the skill's folder at the top. The same text gives
 * the same bytes on any day and in any time zone, so the date inside is fixed. The ZIP format keeps
 * the local date, so it's given as one.
 */
export const skillZip = (skill: string): Uint8Array =>
	zipSync(
		{ [`${SKILL_NAME}/SKILL.md`]: strToU8(skill) },
		{ mtime: new Date(1980, 0, 1) },
	);

/** Writes the skill's ZIP into the build when `on` (`buildHasSkill`), and nothing otherwise (#611). */
export function skillFile(on: boolean): Plugin {
	return {
		name: "skill-zip",
		apply: "build",
		generateBundle() {
			if (!on) return;
			this.emitFile({
				type: "asset",
				fileName: SKILL_ZIP,
				source: skillZip(readFileSync(SKILL_FILE, "utf8")),
			});
		},
	};
}

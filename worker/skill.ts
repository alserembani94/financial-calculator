// The Petawang skill (#609, #612), served with the calculator tool through MCP's Skills extension
// (SEP-2640), from the same file as the ZIP. It's fixed text: nothing a person sends reaches it.
//
// The SDK marks its extensions experimental, and how a server takes one may change in a minor
// release. So `@modelcontextprotocol/server` is pinned to an exact version in package.json.

import {
	memorySkillFiles,
	SkillCatalog,
	type SkillsExtension,
} from "@modelcontextprotocol/server/ext/skills";
import skill from "../skills/petawang-malaysia-money/SKILL.md?raw";

let loaded: SkillsExtension | undefined;

/**
 * The skill, ready to serve. Built on the first request, because it takes a digest, and kept for the
 * next ones. Only the finished catalog is kept, never a promise: a Worker's request can't wait on
 * another request's work.
 *
 * A problem in the skill's text leaves the skill out and prints nothing (ADR-0010), so the tools go on
 * working. tests/served-skill.test.ts fails first.
 */
export async function servedSkill(): Promise<SkillsExtension> {
	loaded ??= await SkillCatalog.load(
		memorySkillFiles({ "petawang-malaysia-money/SKILL.md": skill }),
		{ onWarning: () => {} },
	);
	return loaded;
}

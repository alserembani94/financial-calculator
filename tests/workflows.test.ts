// Every GitHub workflow parses as YAML, so a file GitHub would reject fails here first.

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const workflows = join(import.meta.dirname, "../.github/workflows");
const workflowFiles = readdirSync(workflows).filter((f) => /\.ya?ml$/.test(f));

/**
 * Parses YAML with Bun's own parser (CI installs Bun; the repository has no YAML package), so a
 * workflow GitHub would reject fails here. Throws on a parse error.
 */
function parseYaml(text: string): unknown {
	const run = spawnSync(
		"bun",
		[
			"-e",
			"process.stdout.write(JSON.stringify(Bun.YAML.parse(await Bun.stdin.text())))",
		],
		{ input: text, encoding: "utf8" },
	);
	if (run.error) throw run.error;
	if (run.status !== 0) throw new Error(run.stderr);
	return JSON.parse(run.stdout);
}

describe("the workflow files", () => {
	it("are found", () => {
		expect(workflowFiles).toContain("checks.yml");
	});

	it.each(workflowFiles)("%s parses as YAML", (file) => {
		expect(() =>
			parseYaml(readFileSync(join(workflows, file), "utf8")),
		).not.toThrow();
	});

	it("a step name with ': ' in it doesn't parse (the parse is real)", () => {
		expect(() =>
			parseYaml(
				"steps:\n  - name: Audit: only when packages change\n    run: x\n",
			),
		).toThrow();
		expect(
			parseYaml("steps:\n  - name: Audit (only when packages change)\n"),
		).toEqual({ steps: [{ name: "Audit (only when packages change)" }] });
	});
});

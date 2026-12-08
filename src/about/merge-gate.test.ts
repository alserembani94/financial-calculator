// The merge gate for #39: fails until the owner has written "Who's behind it" (./who.ts), in
// English and in Malay (#111).
//
// It runs in CI's own step, "Merge gate (the owner's words on /about)", after every other check
// and whatever they did (.github/workflows/checks.yml), so it blocks the merge without stopping
// or hiding them. In the main `vitest run` it's skipped, so a red unit-test step always means a
// real failure. Run it alone with `MERGE_GATE=1 bunx vitest run --project ui src/about/merge-gate`.

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isWritten, WHO } from "./who";

const GATE = process.env.MERGE_GATE === "1";

/** The page languages the owner writes "Who's behind it" in (#111). */
const LANGS = ["en", "ms"] as const;

describe.runIf(GATE)("merge gate (#39, #111)", () => {
	it("the owner has supplied 'Who's behind it'", () => {
		expect(
			WHO,
			"src/about/who.ts: the owner's words for /about's \"Who's behind it\" and a contact route",
		).not.toBeNull();
		if (!WHO) return;
		// A contact route that isn't a form: an address to write to, or a page to read.
		expect(WHO.contact.href).toMatch(
			/^(mailto:[^\s@]+@[^\s@]+|https:\/\/[^\s/]+\.[^\s/]+)/,
		);
		expect(WHO.contact.text).toSatisfy(isWritten);
		if (WHO.profile)
			expect(WHO.profile.href).toMatch(/^https:\/\/[^\s/]+\.[^\s/]+/);
		if (WHO.publisher) expect(WHO.publisher.name.trim()).toSatisfy(isWritten);
	});

	it.each(LANGS)("the owner has written 'Who's behind it' in %s", (lang) => {
		if (!WHO) return expect.fail("src/about/who.ts: WHO is null");
		const paragraphs = WHO.paragraphs[lang];
		expect(
			paragraphs.length,
			`src/about/who.ts: the owner's paragraphs in "${lang}"`,
		).toBeGreaterThan(0);
		for (const p of paragraphs) expect(p).toSatisfy(isWritten);
		if (WHO.profile)
			expect(
				WHO.profile.text[lang],
				`src/about/who.ts: the profile link's words in "${lang}"`,
			).toSatisfy(isWritten);
		// The publisher names only what the page says, in each language.
		if (WHO.publisher)
			expect(paragraphs.join(" ")).toContain(WHO.publisher.name.trim());
	});
});

const workflows = join(import.meta.dirname, "../../.github/workflows");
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
				"steps:\n  - name: Merge gate: the owner's words on /about\n    run: x\n",
			),
		).toThrow();
		expect(
			parseYaml("steps:\n  - name: Merge gate (the owner's words)\n"),
		).toEqual({ steps: [{ name: "Merge gate (the owner's words)" }] });
	});
});

describe("the merge gate's place in CI", () => {
	const workflow = readFileSync(join(workflows, "checks.yml"), "utf8");
	type Step = Record<string, unknown>;

	it("is its own step in the checks job, run whatever the steps before it did", () => {
		const parsed = parseYaml(workflow) as {
			jobs: Record<string, { steps: Step[] }>;
		};
		const step = workflow.slice(
			workflow.indexOf("- name: Merge gate (the owner's words on /about)"),
		);
		expect(step).toMatch(
			/^- name: Merge gate \(the owner's words on \/about\)\n\s+if: \$\{\{ !cancelled\(\) \}\}\n\s+run: bunx vitest run --project ui src\/about\/merge-gate\.test\.ts\n\s+env:\n\s+MERGE_GATE: "1"\n/,
		);
		// The last step of the checks job, so it never stops another check from running.
		expect(parsed.jobs.checks.steps.at(-1)).toEqual({
			name: "Merge gate (the owner's words on /about)",
			// biome-ignore lint/suspicious/noTemplateCurlyInString: a GitHub Actions expression, not a template.
			if: "${{ !cancelled() }}",
			run: "bunx vitest run --project ui src/about/merge-gate.test.ts",
			env: { MERGE_GATE: "1" },
		});
	});

	it("is the only place MERGE_GATE is set, so the main unit run skips the gate", () => {
		for (const file of workflowFiles)
			expect(
				readFileSync(join(workflows, file), "utf8").match(/MERGE_GATE/g) ?? [],
				file,
			).toHaveLength(file === "checks.yml" ? 1 : 0);
	});
});

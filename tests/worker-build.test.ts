// The Worker's Vite build (vite.worker.config.ts, #237): it bundles the calculator's core, `?pick=`
// rules data included, into one file that runs without a browser, and the real entry keeps the
// not-found behaviour (ADR-0006).

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build, type Rollup } from "vite";
import { afterAll, describe, expect, it } from "vitest";
import { breakdown, DEFAULT_OPTIONS } from "../src/breakdown";

const root = resolve(__dirname, "..");

const folders: string[] = [];
afterAll(() => {
	for (const folder of folders)
		rmSync(folder, { recursive: true, force: true });
});

/** Builds `entry` with the Worker's config into a new folder: the built file and its modules. */
async function buildWorker(
	entry: string,
): Promise<{ file: string; modules: string[] }> {
	const outDir = mkdtempSync(join(tmpdir(), "worker-build-"));
	folders.push(outDir);
	const output = (await build({
		root,
		configFile: join(root, "vite.worker.config.ts"),
		logLevel: "silent",
		build: { ssr: entry, outDir },
	})) as Rollup.RollupOutput;
	const modules = output.output.flatMap((chunk) =>
		chunk.type === "chunk" ? chunk.moduleIds : [],
	);
	return { file: join(outDir, "index.js"), modules };
}

/** The real entry, built once for the tests that read it. */
let entryBuild: ReturnType<typeof buildWorker> | undefined;
const builtEntry = () => {
	entryBuild ??= buildWorker(join(root, "worker/index.ts"));
	return entryBuild;
};

/** Page code the Worker must never carry: UI libraries, and components. */
const PAGE_PACKAGE =
	/\/node_modules\/(react|react-dom|lucide-react|react-aria[^/]*|@react-aria|gsap)\//;
/**
 * The only modules from the Salary screen the Worker may carry: its words (#239), shared ones too,
 * and the plain facts they read, which say how other pay is taxed (#566).
 */
const SALARY_WORDING = /\/src\/salary\/((shared\/)?wording(\.ms)?|facts)\.ts$/;

describe("the Worker build", () => {
	it("bundles the calculator's core, data included, into one file with no browser code", async () => {
		const { file, modules } = await buildWorker(
			join(root, "tests/fixtures/worker-core.ts"),
		);
		const text = readFileSync(file, "utf8");
		// Nothing from the pages' storage, which uses the browser's (#237).
		expect(modules.filter((id) => id.includes("/src/salary/"))).toEqual([]);
		// Everything bundled: no import left for the runtime to resolve.
		expect(text).not.toMatch(/^\s*import\s/m);
		expect(text).not.toMatch(/localStorage|sessionStorage|document\./);
		const core = await import(pathToFileURL(file).href);
		expect(core.takeHome("gross=8000&age=30")).toBe(
			breakdown(
				{
					salary: 800000,
					otherPay: [],
					age: 30,
					status: "single",
					children: 0,
				},
				DEFAULT_OPTIONS,
			).takeHome,
		);
		expect(core.savingsMax).toBe(500_000_000);
		expect(core.isGross(800000)).toBe(true);
	}, 60_000);

	it("carries no React, UI library, component or Salary screen code but its words", async () => {
		const { modules } = await builtEntry();
		// A barrel import (such as `#/design-system` for `formatRinggit`) would pull these in.
		expect(modules.filter((id) => PAGE_PACKAGE.test(id))).toEqual([]);
		expect(modules.filter((id) => /\.tsx($|\?)/.test(id))).toEqual([]);
		expect(
			modules.filter(
				(id) => id.includes("/src/salary/") && !SALARY_WORDING.test(id),
			),
		).toEqual([]);
		// Nor the pages' storage, which uses the browser's: each tool keeps nothing (ADR-0010).
		expect(
			modules.filter((id) => /\/src\/.*(storage|-store|held)\.ts$/.test(id)),
		).toEqual([]);
		// The ids are full paths, so the patterns above can match them.
		expect(modules).toContain(join(root, "worker/index.ts"));
	}, 60_000);

	it("carries the Petawang skill only when a build turns it on (#612)", async () => {
		const off = await builtEntry();
		process.env.PETAWANG_SKILL = "on";
		const on = await buildWorker(join(root, "worker/index.ts")).finally(() => {
			delete process.env.PETAWANG_SKILL;
		});
		const words = "Looks up Malaysian personal money figures in Petawang";
		expect(readFileSync(on.file, "utf8")).toContain(words);
		const text = readFileSync(off.file, "utf8");
		expect(text).not.toContain(words);
		expect(text).not.toContain("skills/list");
	}, 60_000);

	it("keeps the entry's not-found behaviour", async () => {
		const { file } = await builtEntry();
		const worker = (await import(pathToFileURL(file).href)).default;
		const handed: string[] = [];
		const env = {
			ASSETS: {
				fetch: async (request: Request) => {
					handed.push(new URL(request.url).pathname);
					return new Response("404 page", { status: 404 });
				},
			},
		};
		const missing = await worker.fetch(
			new Request("https://example.test/assets/gone.js"),
			env,
		);
		expect(missing.status).toBe(404);
		expect(missing.headers.get("Cache-Control")).toBe("no-store");
		expect(await missing.text()).toBe("Not found\n");
		await worker.fetch(new Request("https://example.test/og/gone.png"), env);
		expect(handed).toEqual([]);
		const other = await worker.fetch(
			new Request("https://example.test/nope"),
			env,
		);
		expect(await other.text()).toBe("404 page");
		expect(handed).toEqual(["/nope"]);
	}, 60_000);

	it("fails when the Worker would hold a proposal, not law (law-only check)", async () => {
		await expect(
			buildWorker(join(root, "tests/fixtures/bundle/imports-proposal.ts")),
		).rejects.toThrow(/law-only-bundle/);
	}, 60_000);
});

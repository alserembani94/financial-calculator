// The Worker's Vite build (vite.worker.config.ts, #237): it bundles the calculator's core, `?pick=`
// rules data included, into one file that runs without a browser, and the real entry keeps the
// not-found behaviour (ADR-0006).

import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vitest";
import { breakdown, DEFAULT_OPTIONS } from "../src/breakdown";

const root = resolve(__dirname, "..");

/** Builds `entry` with the Worker's config into a new folder; returns the built file. */
async function buildWorker(entry: string): Promise<string> {
	const outDir = mkdtempSync(join(tmpdir(), "worker-build-"));
	await build({
		root,
		configFile: join(root, "vite.worker.config.ts"),
		logLevel: "silent",
		build: { ssr: entry, outDir },
	});
	return join(outDir, "index.js");
}

describe("the Worker build", () => {
	it("bundles the calculator's core, data included, into one file with no browser code", async () => {
		const file = await buildWorker(join(root, "tests/fixtures/worker-core.ts"));
		const text = readFileSync(file, "utf8");
		// Everything bundled: no import left for the runtime to resolve.
		expect(text).not.toMatch(/^\s*import\s/m);
		expect(text).not.toMatch(/localStorage|sessionStorage|document\./);
		const core = await import(pathToFileURL(file).href);
		expect(core.takeHome("gross=8000&age=30")).toBe(
			breakdown(
				{ salary: 800000, age: 30, status: "single", children: 0 },
				DEFAULT_OPTIONS,
			).takeHome,
		);
		expect(core.savingsMax).toBe(500_000_000);
	}, 60_000);

	it("keeps the entry's not-found behaviour", async () => {
		const file = await buildWorker(join(root, "worker/index.ts"));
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
});

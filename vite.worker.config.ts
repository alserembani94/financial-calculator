// Builds the Worker's entry (ADR-0006, ADR-0010, #237): worker/index.ts into dist-worker/index.js,
// one file with everything bundled, for the web-worker runtime. Vite, not Wrangler's bundler,
// because the calculator's data comes through `?pick=` JSON imports, which only `jsonPick()`
// reads, and because the same law-only check must hold for the Worker as for the pages.
// Wrangler uploads the built file (wrangler.jsonc `main`). It is outside dist/, so it is never
// served as a static asset.

import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { lawOnlyBundle } from "./answer-files.ts";
import { jsonPick } from "./json-pick.ts";
import { buildHasSkill, skillDefine } from "./launch-switch.ts";

export default defineConfig({
	// The Petawang skill, once it launches (#612).
	define: skillDefine(buildHasSkill()),
	resolve: { tsconfigPaths: true },
	plugins: [jsonPick(), lawOnlyBundle()],
	// The pages' public/ files belong to dist/ only.
	publicDir: false,
	ssr: { target: "webworker", noExternal: true },
	build: {
		ssr: fileURLToPath(new URL("worker/index.ts", import.meta.url)),
		outDir: "dist-worker",
		target: "es2022",
		// Smaller to upload and to start: the MCP SDK and zod are most of it.
		minify: true,
		rollupOptions: { output: { entryFileNames: "index.js" } },
	},
});

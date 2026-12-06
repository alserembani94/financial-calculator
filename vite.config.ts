import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackRouter } from "@tanstack/router-plugin/vite";

import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { answerFiles, lawOnlyBundle } from "./answer-files.ts";
import { goldenDefine } from "./golden-count.ts";
import { readHeaders } from "./headers.ts";
import { jsonPick } from "./json-pick.ts";
import { reactCompiler } from "./react-compiler.ts";
import { devTitle, seoShells } from "./seo-shells.ts";

/**
 * A production build's route tree, without the showcase (#18). It's written to
 * .tanstack/ (ignored by git), so building never changes src/routeTree.gen.ts.
 */
const productionRouteTree = fileURLToPath(
	new URL(".tanstack/routeTree.production.gen.ts", import.meta.url),
);

const config = defineConfig(({ command }) => {
	const build = command === "build";
	return {
		// The golden-case count for /about, from the fixture (#39).
		define: goldenDefine(),
		resolve: {
			tsconfigPaths: true,
			alias: build
				? [{ find: /^\.\/routeTree\.gen$/, replacement: productionRouteTree }]
				: [],
		},
		plugins: [
			devtools(),
			jsonPick(),
			tailwindcss(),
			tanstackRouter({
				target: "react",
				autoCodeSplitting: true,
				// The showcase is a development tool: its files stay out of dist/.
				...(build && {
					routeFileIgnorePattern: "^showcase$",
					generatedRouteTree: productionRouteTree,
				}),
			}),
			viteReact({ compiler: reactCompiler }),
			// One HTML shell per page, with its head tags (spec #27 §6.2).
			seoShells({
				routeTree: productionRouteTree,
				redirects: fileURLToPath(new URL("public/_redirects", import.meta.url)),
				publicDir: fileURLToPath(new URL("public", import.meta.url)),
			}),
			devTitle(),
			// /rules.json, its schema and /llms.txt (spec #27 §7).
			answerFiles(),
			// No research data file that isn't law in any script the browser gets.
			lawOnlyBundle(),
		],
		// The host's headers for every path, so a preview runs under the real policy.
		preview: {
			headers: readHeaders(
				fileURLToPath(new URL("public/_headers", import.meta.url)),
			).find((r) => r.path === "/*")?.headers,
		},
	};
});

export default config;

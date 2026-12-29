import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackRouter } from "@tanstack/router-plugin/vite";

import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { answerFiles, lawOnlyBundle } from "./answer-files.ts";
import { articles, guideChecks, sitePages } from "./articles.ts";
import { goldenDefine } from "./golden-count.ts";
import { readHeaders } from "./headers.ts";
import { jsonPick } from "./json-pick.ts";
import {
	buildHasMalay,
	buildHasSkill,
	ignoredRouteFolders,
	malayDefine,
} from "./launch-switch.ts";
import { reactCompiler } from "./react-compiler.ts";
import { devTitle, previewNotFound, seoShells } from "./seo-shells.ts";
import { skillFile } from "./skill-zip.ts";

/**
 * A production build's route tree, without the showcase (#18). It's written to
 * .tanstack/ (ignored by git), so building never changes src/routeTree.gen.ts.
 */
const productionRouteTree = fileURLToPath(
	new URL(".tanstack/routeTree.production.gen.ts", import.meta.url),
);

const config = defineConfig(({ command, isPreview }) => {
	const build = command === "build";
	// Read only for a build: the development server always has the Malay pages.
	const malay = build && buildHasMalay();
	return {
		// A preview serves dist/ as the host does: each page's own file, and a 404 page for any
		// address with no file (`previewNotFound`), never the page at / as a fallback (#109).
		appType: isPreview ? "mpa" : "spa",
		// The golden-case count for /about, from the fixture (#39).
		// And whether this build has the Malay pages: the development server always does (#109).
		define: { ...goldenDefine(), ...malayDefine(!build || malay) },
		resolve: {
			tsconfigPaths: true,
			alias: build
				? [{ find: /^\.\/routeTree\.gen$/, replacement: productionRouteTree }]
				: [],
		},
		build: {
			rolldownOptions: {
				output: {
					codeSplitting: {
						groups: [
							{
								// React and the router in a file of their own: every page needs them, and they change
								// only with a dependency update, so a release doesn't download them again (#497).
								name: "framework",
								test: /node_modules[\\/](react|react-dom|scheduler|@tanstack[\\/](history|react-router|react-store|router-core|store))[\\/]/,
							},
						],
					},
				},
			},
		},
		plugins: [
			devtools(),
			jsonPick(),
			tailwindcss(),
			tanstackRouter({
				target: "react",
				autoCodeSplitting: true,
				// The showcase is a development tool: its files stay out of dist/. So are the Malay
				// pages, until they launch.
				...(build && {
					routeFileIgnorePattern: ignoredRouteFolders(malay),
					generatedRouteTree: productionRouteTree,
				}),
			}),
			viteReact({ compiler: reactCompiler }),
			// The articles, checked, for the app (articles.ts, #165). A bad article fails the build.
			articles(),
			// The guides' sources' "check again by" dates (#225): a passed one warns, as an article's does.
			guideChecks(),
			// One HTML shell per page, with its head tags (spec #27 §6.2).
			seoShells(
				{
					routeTree: productionRouteTree,
					redirects: fileURLToPath(
						new URL("public/_redirects", import.meta.url),
					),
					publicDir: fileURLToPath(new URL("public", import.meta.url)),
					malay,
				},
				// Every page, and each article's page with its text in the shell (ADR-0009). Built only
				// for a build: the articles are read and checked here too.
				build ? sitePages(malay) : [],
			),
			devTitle(),
			previewNotFound(),
			// /rules.json, its schema and /llms.txt (spec #27 §7).
			// With the Malay pages, llms.txt gives the Malay prefilled links too (#186).
			answerFiles(malay),
			// The Petawang skill's ZIP, once it launches (#611).
			skillFile(build && buildHasSkill()),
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

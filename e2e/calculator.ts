// The calculator, loaded in Node for the stress test's expected figures. Vite's module runner
// loads it with the json-pick plugin, so the test runs the same `src/breakdown` the screen does,
// not a copy.

import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import { jsonPick } from "../json-pick";

type Calculator = typeof import("../src/breakdown");

const root = fileURLToPath(new URL("..", import.meta.url));

/** The calculator module, as the screen uses it. */
export async function loadCalculator(): Promise<Calculator> {
	const { module } = await runnerImport<Calculator>("/src/breakdown/index.ts", {
		configFile: false,
		root,
		logLevel: "error",
		plugins: [jsonPick(root)],
	});
	return module;
}

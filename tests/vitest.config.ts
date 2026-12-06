import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { jsonPick } from "../json-pick.ts";

export default defineConfig({
	plugins: [jsonPick(fileURLToPath(new URL("..", import.meta.url)))],
	test: {
		name: "calc",
		root: fileURLToPath(new URL(".", import.meta.url)),
		include: ["**/*.test.ts"],
	},
});

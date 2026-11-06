import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		name: "calc",
		root: fileURLToPath(new URL(".", import.meta.url)),
		include: ["**/*.test.ts"],
	},
});

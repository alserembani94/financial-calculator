import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { reactCompiler } from "./react-compiler.ts";

export default defineConfig({
	test: {
		projects: [
			"tests/vitest.config.ts",
			{
				// Same React Compiler as the app, so tests run the code that ships.
				plugins: [viteReact({ compiler: reactCompiler })],
				resolve: { tsconfigPaths: true },
				test: {
					name: "ui",
					environment: "happy-dom",
					include: ["src/**/*.test.{ts,tsx}"],
					setupFiles: ["src/design-system/test/setup.ts"],
				},
			},
		],
	},
});

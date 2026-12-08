import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { goldenDefine } from "./golden-count.ts";
import { jsonPick } from "./json-pick.ts";
import { malayDefine } from "./launch-switch.ts";
import { reactCompiler } from "./react-compiler.ts";

export default defineConfig({
	test: {
		projects: [
			"tests/vitest.config.ts",
			{
				// Same React Compiler as the app, so tests run the code that ships.
				plugins: [jsonPick(), viteReact({ compiler: reactCompiler })],
				// The golden-case count for /about, as the app's build defines it (#39).
				// And the Malay pages, which the unit tests always have, as the development server does.
				define: { ...goldenDefine(), ...malayDefine(true) },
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

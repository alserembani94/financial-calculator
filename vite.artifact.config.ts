// PROTOTYPE (#284): builds artifact/ into one page for a claude.ai artifact. Throwaway.
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { jsonPick } from "./json-pick.ts";
import { reactCompiler } from "./react-compiler.ts";

export default defineConfig({
	base: "./",
	resolve: { tsconfigPaths: true },
	define: { __GOLDEN_CASES__: "0", __MALAY_PAGES__: "true" },
	plugins: [jsonPick(), tailwindcss(), viteReact({ compiler: reactCompiler })],
	publicDir: false,
	build: { outDir: "dist-artifact", emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: { input: "artifact/index.html" } },
});

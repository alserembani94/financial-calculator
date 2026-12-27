import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { articles } from "./articles.ts";
import { goldenDefine } from "./golden-count.ts";
import { jsonPick } from "./json-pick.ts";
import { malayDefine } from "./launch-switch.ts";
import { reactCompiler } from "./react-compiler.ts";

/**
 * Screen test files that need the app loaded for them alone. The others share one loaded app per
 * worker, which about halves the run. A file belongs here when it mocks or resets the app's own
 * modules, or gives React Aria words other than its project's. The devtools mock that most screen
 * tests have is fine to share.
 */
const ownApp = [
	"src/about/wording.test.ts",
	"src/design-system/motion/useAmbientDrawIn.test.tsx",
	"src/education/EducationPage.data.test.tsx",
	"src/error/ErrorScreen.test.tsx",
	"src/guides/InterestPage.example.test.tsx",
	"src/guides/ReliefsPage.example.test.tsx",
	"src/pay-changes/KeepingCurrent.test.tsx",
	"src/routes/ms.test.tsx",
	"src/site/LanguageSwitch.off.test.tsx",
	"src/site/labels-from-wording.test.tsx",
	"src/site/react-aria-strings.control.test.tsx",
	"src/what-you-own/epf-store.test.ts",
];

/** The Malay screens' tests, by their names. */
const malay = "src/**/*.ms.test.{ts,tsx}";

const setup = "src/design-system/test/setup.ts";

/** The screen tests' project: `test` says which files, and whether each gets the app to itself. */
const ui = (test: {
	name: string;
	include: string[];
	exclude?: string[];
	setupFiles?: string[];
	isolate: boolean;
}) => ({
	// Same React Compiler as the app, so tests run the code that ships.
	// The articles' module too, as the app's build has it (articles.ts).
	plugins: [jsonPick(), viteReact({ compiler: reactCompiler }), articles()],
	// The golden-case count for /about, as the app's build defines it (#39).
	// And the Malay pages, which the unit tests always have, as the development server does.
	define: { ...goldenDefine(), ...malayDefine(true) },
	resolve: { tsconfigPaths: true },
	test: {
		environment: "happy-dom",
		setupFiles: [setup],
		...test,
	},
});

export default defineConfig({
	test: {
		projects: [
			"tests/vitest.config.ts",
			ui({
				name: "ui",
				include: ["src/**/*.test.{ts,tsx}"],
				exclude: [...ownApp, malay],
				isolate: false,
			}),
			// Apart from the English ones: React Aria keeps the first words it reads, so files that share
			// an app must share a language.
			ui({
				name: "ui-ms",
				include: [malay],
				setupFiles: [setup, "src/design-system/test/setup.ms.ts"],
				isolate: false,
			}),
			ui({ name: "ui-own-app", include: ownApp, isolate: true }),
		],
	},
});

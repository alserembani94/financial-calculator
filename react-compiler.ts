import type { ReactCompilerOptions } from "@vitejs/plugin-react";

/**
 * React Compiler settings, shared by the app build and the component tests.
 * `panicThreshold: "all_errors"` fails the build when a component can't be
 * compiled, instead of silently skipping it.
 */
export const reactCompiler: ReactCompilerOptions = {
	panicThreshold: "all_errors",
	logDiagnostics: true,
};

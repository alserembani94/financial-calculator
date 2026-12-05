// vitest-axe 0.1 declares its matcher types on the old global `Vi` namespace;
// current Vitest reads them from the "vitest" module instead.
import type { AxeMatchers } from "vitest-axe/matchers";

declare module "vitest" {
	// biome-ignore lint/suspicious/noExplicitAny: mirrors Vitest's own Assertion signature
	interface Assertion<T = any> extends AxeMatchers {}
	interface AsymmetricMatchersContaining extends AxeMatchers {}
}

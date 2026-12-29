// The Malay launch switch (#105, #108). Malay pages are built and tested before launch, but kept
// out of production until every page is translated and Atif has reviewed it, so no page mixes
// the two languages and Malay launches all at once (#114).
//
// While it's off, a production build (`bun run build`, as Workers Builds runs it) leaves out:
// the `src/routes/ms/` routes, the Malay page shells (`ms/<slug>.html`, `ms/404.html`) and their
// share cards, their sitemap lines, and the Malay rules in `_redirects` and `_headers` (the
// block between the `MALAY_BLOCK` markers), the page at `/` that sends a person to their saved
// language (#109; `_redirects` keeps `/ /salary 302`, in its `ENGLISH_ONLY_BLOCK`, instead), and
// the header's language switch (`malayDefine`). The build then checks its own output has none of
// them (`seo-shells.ts`, `checkNoMalay`).
//
// The Malay words still ship with the switch off: only the routes, the page shells, the share
// cards, the sitemap lines and the host rules are left out. Each feature's `words.ts` imports
// both languages' wording modules (`wording.ms.ts`; src/site's has React Aria's Malay strings),
// so the Malay wording modules are in the production JavaScript bundle, and English pages
// download them. No page shows them, but anyone reading the bundle can, before review and
// launch. Atif decided to keep both languages bundled (#110, 8 December 2026): no loading by
// language.
//
// The development server and the unit tests always have the Malay pages: they use the committed
// route tree (src/routeTree.gen.ts), which has every route. The end-to-end suite builds with
// `MALAY_PAGES=on` (playwright.config.ts), so it tests the Malay pages as a launch build has them.
//
// Launched (#114, 9 December 2026): `MALAY_LAUNCHED` is `true`, so every build has the Malay pages.
// The switch stays for now, so setting it back to `false` takes Malay out again in one line.

/** Whether Malay has launched: `true` puts the Malay pages in every production build. */
export const MALAY_LAUNCHED = true;

/**
 * Whether a production build includes the Malay pages: once launched, always; before that, only
 * when `MALAY_PAGES` is `on` in the build's environment. Any other value of `MALAY_PAGES`, apart
 * from unset or empty, throws rather than build something unintended.
 */
export function buildHasMalay(
	env: Readonly<Record<string, string | undefined>> = process.env,
	launched: boolean = MALAY_LAUNCHED,
): boolean {
	// Read first, so a mistyped value throws after launch too.
	const on = isOn(env, "MALAY_PAGES");
	return launched || on;
}

/**
 * Whether the Petawang skill has launched (#609): `true` puts its ZIP on the site and
 * serves it from the calculator tool's server. Until then nothing offers it. Launch is #615's, after the lawyer's answer.
 */
export const SKILL_LAUNCHED = false;

/**
 * Whether a build has the Petawang skill: once launched, always; before that, only when
 * `PETAWANG_SKILL` is `on`, for trying it out. `buildHasMalay`'s rules, so any other value throws.
 */
export function buildHasSkill(
	env: Readonly<Record<string, string | undefined>> = process.env,
	launched: boolean = SKILL_LAUNCHED,
): boolean {
	const on = isOn(env, "PETAWANG_SKILL");
	return launched || on;
}

/** Vite's `define` for the Worker: whether the calculator tool's server serves the skill (#612). */
export function skillDefine(skill: boolean): Record<string, string> {
	return { __PETAWANG_SKILL__: JSON.stringify(skill) };
}

/** Whether a switch is `on` in the environment. Throws on anything but `on`, empty or unset. */
function isOn(
	env: Readonly<Record<string, string | undefined>>,
	name: string,
): boolean {
	const value = env[name];
	if (value !== undefined && value !== "" && value !== "on")
		throw new Error(
			`launch-switch: ${name} is "${value}"; set it to "on" or leave it unset`,
		);
	return value === "on";
}

/**
 * TanStack Router's `routeFileIgnorePattern` for a production build: the route folders it leaves
 * out, by name. The showcase always (#18), and the Malay pages' `ms` folder until they're in.
 */
export function ignoredRouteFolders(malay: boolean): string {
	return malay ? "^showcase$" : "^(?:showcase|ms)$";
}

/**
 * The marker lines around the Malay rules in `public/_redirects` and `public/_headers`. A build
 * without the Malay pages drops the lines between them (`withoutMalayRules`).
 */
export const MALAY_BLOCK = {
	start: "# Malay pages: start (launch-switch.ts)",
	end: "# Malay pages: end",
} as const;

/**
 * The marker lines around the rules a build with the Malay pages leaves out of `public/_redirects`:
 * `/ /salary 302`, which a build without them keeps. With the Malay pages, the build writes a
 * page at `/` instead, whose script sends a person to their saved language (#109, seo-shells.ts).
 * Since Malay launched (#114), every build leaves the block out. It stays in the file so that turning
 * the switch off again brings `/ /salary 302` back.
 */
export const ENGLISH_ONLY_BLOCK = {
	start: "# English only: start (launch-switch.ts)",
	end: "# English only: end",
} as const;

/**
 * A text without one marked block: the lines from `block.start` to `block.end`, markers included.
 * Throws unless the text has exactly one such block with its markers in order, so a moved or
 * deleted marker can't leave the block's rules in, or drop the rest.
 */
export function withoutBlock(
	text: string,
	block: { readonly start: string; readonly end: string },
): string {
	const lines = text.split("\n");
	const at = (marker: string) =>
		lines.flatMap((line, i) => (line.trim() === marker ? [i] : []));
	const starts = at(block.start);
	const ends = at(block.end);
	if (starts.length !== 1 || ends.length !== 1 || ends[0] < starts[0])
		throw new Error(
			`launch-switch: expected one block, "${block.start}" then "${block.end}"`,
		);
	return [...lines.slice(0, starts[0]), ...lines.slice(ends[0] + 1)].join("\n");
}

/**
 * A `_redirects` or `_headers` file without its Malay rules: the lines from `MALAY_BLOCK.start`
 * to `MALAY_BLOCK.end`, markers included. Throws unless the file has exactly one block with its
 * markers in order, so a moved or deleted marker can't leave Malay rules in, or drop the rest.
 */
export function withoutMalayRules(text: string): string {
	return withoutBlock(text, MALAY_BLOCK);
}

/** `public/_redirects` without the rules only a build without the Malay pages keeps. */
export function withoutEnglishOnlyRules(text: string): string {
	return withoutBlock(text, ENGLISH_ONLY_BLOCK);
}

/**
 * Vite's `define` for the app: `__MALAY_PAGES__` (src/site/LanguageSwitch.tsx) is whether this
 * build has the Malay pages, so a page without them shows no link to one (the language switch,
 * #109).
 */
export function malayDefine(malay: boolean): Record<string, string> {
	return { __MALAY_PAGES__: JSON.stringify(malay) };
}

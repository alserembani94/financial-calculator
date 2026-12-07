# Translation setup for English and Malay

Researched 2026-12-07 for #74. **Research only: this doesn't pick an option.** Nothing in `src/`, the build or the ADRs has been changed.

The question: keep the typed per-feature `wording.ts` files, with one module per language, or adopt a library (Lingui, Paraglide JS, react-intl/FormatJS, i18next, or another current option)? Malay is served at `/ms/` URLs. The options are compared on the React Compiler, bundle size and per-language shipping, type safety, plurals and values, use outside React, React Aria's `I18nProvider`, and maintenance health.

## Summary

- **No library and no React Aria version ships Malay strings, so the Malay words are written by hand whichever option is chosen.** The libraries differ in how those words are stored (TypeScript, JSON, `.po` or ICU), checked and shipped.
- **React Aria has no Malay.** `react-aria` 3.54.0 ships strings for 34 locales, and `ms` isn't one of them. With `locale="ms-MY"`, its few built-in strings ("Increase …", "Decrease …", "Number field", "Dismiss", "Empty") fall back to `en-US`. Number, date and plural formatting do follow `ms-MY`, through the browser's `Intl`.
- **Malay has a single plural form.** CLDR's `ms` plural rules have only `other`, so "1 anak" and "2 anak" use the same form. English needs `one`/`other`. Plural machinery matters less here than in most apps.
- **The React Compiler caches strings that don't depend on a reactive value.** A component that renders `m.title()` or `WORDING.title` is compiled to compute it once, on first render. Language switching therefore has to remount the page (a full navigation, or a separate route per language), or the language has to reach the component as a prop, a param or context. This applies to every option, including keeping `wording.ts`.
- **Only Lingui (6.x) and i18next/react-i18next (27/18) say anything about the React Compiler.** Lingui has an open issue about it. Paraglide avoids the problem by reloading the page on a language switch. react-intl's docs don't mention it.
- **Shipping only the current language:** Lingui and react-intl/i18next load one catalogue per language at runtime. Paraglide compiles each message to a function that contains every language unless you use its *experimental* per-locale build. The current `wording.ts` files can do the same with one dynamic import per language.
- **Type safety:** Paraglide types each message's arguments, and so does the current pattern. react-intl 11/12 and i18next 27 type keys and arguments through declaration merging. Lingui keys are source strings, so it has no key typing, but its build can fail on missing translations.

## Sources

| Tag | Source |
|---|---|
| **[NPM]** | npm registry metadata (`registry.npmjs.org`), read 2026-12-07: latest versions, release dates and peer dependencies. |
| **[LG]** | `lingui/js-lingui` `main`, read through `raw.githubusercontent.com`: `CHANGELOG.md`, `website/docs/ref/vite-plugin.md`, `website/docs/installation.mdx`. Issues #2343 and #2648 on github.com. |
| **[LN]** | `@lingui/native-tools` 0.2.0 README (npm). |
| **[PG]** | `@inlang/paraglide-js` 3.5.0: npm README and tarball (`dist/compiler/`). `opral/paraglide-js` `main`: `CHANGELOG.md`, `docs/compiling-messages.md`, `docs/basics.md`, `docs/variants.md`. |
| **[FJ]** | `formatjs/formatjs` `main`: `packages/react-intl/CHANGELOG.md`, `docs/src/docs/react-intl.mdx`, `docs/src/docs/react-intl/api.mdx`, `docs/src/docs/guides/performance.mdx`, `docs/src/docs/tooling/unplugin.mdx`. PR #7420 on github.com. |
| **[IN]** | `i18next/i18next` `master` `CHANGELOG.md`, `i18next/react-i18next` `master` `CHANGELOG.md`. |
| **[RA]** | `react-aria` 3.54.0 tarball (`dist/private/intl/*`, `dist/private/numberfield/useNumberField.mjs`, `dist/private/i18n/server.mjs`), `@internationalized/string` 3.2.10 source (`src/LocalizedStringDictionary.ts`). |
| **[PV]** | `@vitejs/plugin-react` 6.3.1 README (npm). |
| **[TR]** | `TanStack/router` `main`: `docs/router/guide/internationalization-i18n.md`. |
| **[E1]–[E3]** | Local experiments, described [below](#experiments). |
| **[R]** | This repo at `origin/main` (b3b660f). |

**Couldn't reach** (the proxy refused or the name didn't resolve): `lingui.dev`, `paraglidejs.com`, `inlang.com`, `formatjs.github.io`, `www.i18next.com`, `react-spectrum.adobe.com`, `unpkg.com`, and the GitHub REST API for repos outside this one. Each project's docs were read from their source in the repo instead, so the content is the same, though perhaps a few days ahead of the published sites. No blogs or other secondary sources are cited.

## The app today

- **Strings:** `src/salary/wording.ts` (335 lines), `src/education/wording.ts` (284) and `src/about/wording.ts` (82) [R]. They are more than string tables. Many entries are functions that build sentences from calculator results, with conditionals and `formatRinggit` (for example `summary()`, `takeHomeSecondLine()`, `yearHelp()`, `epfBasis(b, year)`). `percent()` hard-codes `toLocaleString("en-MY")`.
- **Locale:** `<I18nProvider locale="en-MY">` in `src/routes/__root.tsx`. Formatting components read it with `useLocale()` (`SourceNote`, `BreakdownBar`, `NumberField`). `src/seo/pages.ts` exports `LANGUAGE = "en-MY"`, and `seo-shells.ts` writes `<html lang="en-MY">` [R].
- **Outside React:** `seo-shells.ts` (a Vite plugin that writes one HTML shell per page, at build time, in Node), `og-cards.ts` (Satori share cards, also at build time) and `src/seo/rules-file.ts`. The Worker (`worker/not-found.js`) has no user-facing strings [R].
- **Build:** Vite 8 with `@vitejs/plugin-react` 6 and `compiler: reactCompiler`. That is the **Rust port of the React Compiler (`oxc-transform-react`), with no Babel in the pipeline** [R; PV "Rust React Compiler … experimental"]. `panicThreshold: "all_errors"` fails the build on any component the compiler can't compile [R `react-compiler.ts`].
- **CSP:** `script-src 'self'`, with no inline scripts [R `public/_headers`].

## Cross-cutting findings

### React Aria and Malay

- **No Malay strings.** `react-aria` 3.54.0 has string tables for these 34 locales: ar-AE, bg-BG, cs-CZ, da-DK, de-DE, el-GR, en-US, es-ES, et-EE, fi-FI, fr-FR, he-IL, hr-HR, hu-HU, it-IT, ja-JP, ko-KR, lt-LT, lv-LV, nb-NO, nl-NL, pl-PL, pt-BR, pt-PT, ro-RO, ru-RU, sk-SK, sl-SI, sr-SP, sv-SE, tr-TR, uk-UA, zh-CN, zh-TW [RA `dist/private/intl/*/`].
- **Fallback.** For a missing locale, the lookup tries an exact match, then the same language, then the default `en-US` [RA `LocalizedStringDictionary.ts` `getStringsForLocale`]. So `ms-MY` shows English for these strings.
- **Which strings this app would show:** the components in use include `NumberField`, `Modal`/`ModalOverlay`, `Popover`, `Select` and `Dialog` [R]. Their built-in strings are `numberfield` "Increase {fieldLabel}", "Decrease {fieldLabel}" and "Number field", `overlays` "Dismiss", and `spinbutton` "Empty" [RA `intl/*/en-US.mjs`].
- **Overrides.** `NumberField`'s stepper labels can be overridden with the `incrementAriaLabel` and `decrementAriaLabel` props [RA `useNumberField.mjs:57,256,270`]. For the rest, React Aria reads a global string table set by `getPackageLocalizationScript(locale, strings)` / `PackageLocalizationProvider` [RA `i18n/server.mjs`]. That is an inline `<script>`, so it would need a CSP hash or a same-origin script file. This route is **untested here**.
- **Formatting works.** Number, date and plural formatting in React Aria and in the app's components use `Intl` with the given locale. Node 22's ICU gives `ms-MY`: `RM 1,234.50` and "6 November 2026", plural categories `[other]` (en-MY: `[one, other]`) [E3].
- **Size.** `@react-aria/optimize-locales-plugin` (2.1.1 [NPM]) can strip the 33 other locales' strings from the bundle whatever is chosen. It's mentioned in React Aria's SSR docs (not read directly: the site was unreachable).

### The React Compiler and switching language

The React Compiler (`babel-plugin-react-compiler` 1.0.0) compiles a component that renders an imported message, `m.title()` or `WORDING.title`, to compute the JSX once, behind a `memo_cache_sentinel` check, and reuse it on every later render [E1]. So when the language is held in a module-level variable (Paraglide's `getLocale()`, Lingui's global `i18n`, an imported `wording` object), a component that stays mounted across a language switch keeps showing the old language.

Three ways out, whichever option is chosen:

1. Make the switch a full page load. This is Paraglide's default [PG `basics.md`].
2. Make each language a separate route subtree, so the switch remounts the page. TanStack Router's optional `{-$locale}` param keeps the *same* route matched, so it would not remount on its own [TR].
3. Pass the language (or the message set) in as a param, prop, context or hook value. Then it's a reactive input and the compiler re-runs.

[E1] used the Babel compiler. The app uses the Rust port, which is meant to behave the same but wasn't tested here.

### Use outside React

The SEO shells, share cards and `rules-file.ts` run in Node at build time. Each option's support for them:

- **Plain TypeScript modules** (the current pattern, and Paraglide's message functions) can be imported there directly.
- **Lingui** works through a global `i18n` object.
- **react-intl** works through `createIntl` [FJ `api.mdx`].
- **i18next** works through an instance's `t`.

Lingui macros and FormatJS descriptors still need the build transform, or `msg`/descriptor objects, in those files.

## Options

Versions are the latest on npm on 2026-12-07 [NPM].

### A. Keep the typed `wording.ts`, one module per language

The pattern: `src/salary/wording.ts` becomes the English module, a `wording.ms.ts` sits beside it, and TypeScript checks that the Malay module has the same shape, for example `satisfies typeof en` or a shared interface. Each page picks its module by the route's language, through a dynamic import or two route subtrees.

**Fits**
- No new dependency or build step. Nothing for the compiler, the CSP or ADR-0002 to check.
- The strongest type safety of the options: a missing key, a wrong argument or a function with a different signature fails `tsc`. Values stay `Sen`, formatted with `formatRinggit`.
- The sentence-building functions (`epfBasis(b, year)`, `takeHomeSecondLine(...)`) stay as code. Malay can order its sentences differently inside its own function, with no ICU to learn.
- It already works in Node for the shells and cards.
- Plurals are easy: English keeps its `=== 1` branches, and Malay needs none (CLDR `ms` = `[other]` [E3]). `Intl.PluralRules` is there if wanted.
- Only one language ships per page if each language is a separate chunk, through a dynamic `import()` or per-language route files.

**Concerns**
- Translators edit TypeScript. There's no `.po`/JSON for translation tools, and no extraction or "untranslated" report beyond `tsc`.
- Logic is copied: a conditional in an English function has to be mirrored in the Malay one, and tests have to cover both.
- The locale has to be threaded through by hand (the `toLocaleString("en-MY")` in `percent()`, `SourceNote` and so on), and so does the compiler caching above.
- No ecosystem to lean on. Fallback from Malay to English for an unfinished string has to be built if it's wanted.

### B. Lingui 6 (`@lingui/core`, `@lingui/react`, `@lingui/vite-plugin` 6.12.0, 2026-11-03)

**Fits**
- **Fits the Babel-free build.** `lingui({ macroTransform: true })` transforms macros with `@lingui/native-tools` (Rust/SWC) in Vite's `pre` stage, before `@vitejs/plugin-react`. It works with Vite 8/Rolldown and needs no Babel or SWC plugin [LG `ref/vite-plugin.md`]. So macros are expanded before the compiler sees the code, which is the order Lingui requires [LG `installation.mdx`].
- **One language per load.** Catalogues are `.po` (or JSON) files imported per language with a dynamic `import()` and compiled at build time [LG `ref/vite-plugin.md`].
- **Small runtime.** `@lingui/core` + `@lingui/react` is about 3.6 KB gzip [E2].
- `failOnMissing` and `failOnCompileError` can fail the build on untranslated Malay [LG `ref/vite-plugin.md`].
- ICU plurals, `select` and named placeholders (`ph()`, v6).
- `.po` is a standard format for translators.
- **Active.** Twelve minor releases since 6.0.0 (2026-04-22), the latest 6.12.0 on 2026-11-03 [LG `CHANGELOG.md`].

**Concerns**
- **The React Compiler is an open question.** Issue #2343, "Compatible with React Compiler?", is open. It says Lingui 6 fixed `i18n` reference stability, but a user still reported a `<Trans>` with nested elements not updating on a language switch (2026-04-30) [LG #2343].
- **Native transform maturity.** `@lingui/native-tools` is pre-1.0 ("API may change between minor versions") and ships only prebuilt binaries, with no WASM fallback [LN; LG `ref/vite-plugin.md`]. `macroTransform` is off by default until the next major. `lingui extract` still uses Babel unless you use the native extractor [LG `ref/vite-plugin.md`]. The request to drop Babel entirely (#2699) is open [LG].
- **No typed keys.** Messages are identified by source text or generated ids, so the arguments aren't typed against the catalogue the way options A and C are.
- **Rewrite.** The `wording.ts` functions become ICU messages plus code that picks among them. Values would be passed already formatted (`formatRinggit(x)`) as plain arguments.

### C. Paraglide JS 3 (`@inlang/paraglide-js` 3.5.0, 2026-12-05)

**Fits**
- **Typed message functions.** Messages compile to typed ESM functions (`m.greeting({ name })`), and "typos become compile errors" [PG README]. That's close to the current `wording.ts` style.
- **No provider, no hook, no React runtime.** A language switch is a full page load by default [PG `basics.md`], which avoids the compiler caching problem.
- The compiled functions are plain JS, so they work in Node, in the shells and cards [PG README].
- **TanStack Router's own i18n guide** uses Paraglide as its integration example. It maps `/ms/...` to canonical routes with `localizeUrl`/`deLocalizeUrl` [TR; PG README].
- Plurals through `Intl.PluralRules` variants [PG `variants.md`].
- **Active.** 3.0.0 on 2026-11-03, 3.5.0 on 2026-12-05 [NPM; PG `CHANGELOG.md`].

**Concerns**
- **Both languages ship by default.** Each message compiles to one function with an `if (locale === "…")` branch per language [PG `dist/compiler/compile-bundle.js:295`]. Tree-shaking drops unused *messages*, not unused *languages*.
- **The fix is experimental.** Shipping only the active language needs `experimentalPerLocaleBuild`, which builds one Rolldown client environment per language under `dist/__paraglide/<locale>/`. It "owns Vite's `builder.buildApp` hook and fails if another orchestrator is installed", and needs the deployment to serve the matching locale output [PG `compiling-messages.md`]. How that sits with `seo-shells.ts` and Workers static assets is untested.
- **Missing translations** fall back to the base language. v3.4 added a dev-time hint that counts missing translations ("never in CI or production builds"), but nothing fails the build [PG `CHANGELOG.md` 3.4.0].
- **Stewardship changed.** The npm package's repository now points to `generaltranslation/paraglide-js`. 3.3.0 relicensed it as "MIT with copyright General Translation, Inc." and added prompts that suggest General Translation's machine-translation service [PG `CHANGELOG.md`, NPM]. Nothing calls that service at runtime, so ADR-0002 isn't touched, but the project's direction is now tied to a commercial translation service.
- Messages live in JSON (inlang message format), so the sentence-building functions become variants and selectors.
- v2 → v3 was a breaking major a month ago.

### D. react-intl / FormatJS (`react-intl` 12.2.3, 2026-12-01)

**Fits**
- A mature ICU MessageFormat implementation, and one catalogue per language.
- **Typed keys and arguments.** Keys can be typed globally (`FormatjsIntl.Message.ids`). Since 11.0, `@formatjs/intl` "check[s] registered message arguments by ID", and `FormattedMessage` values are typed [FJ `react-intl.mdx`; `CHANGELOG.md` 11.0.0-rc.1].
- `createIntl` for Node and non-React code [FJ `api.mdx`].
- `@formatjs/unplugin` (oxc-parser based, "without requiring Babel") for Vite [FJ `tooling/unplugin.mdx`].
- **Active.** Releases every few weeks [FJ `CHANGELOG.md`].

**Concerns**
- **Size.** About 15 KB gzip runtime with the ICU parser. It's about 7.8 KB if every message is precompiled to AST and the parser is aliased to `no-parser` [E2; FJ `guides/performance.mdx` "~40% smaller"].
- **Frequent breaking majors.** 8.0.0 came out on 2025-12-15, then 9, 10, 11 and 12, the last on 2026-09-15 [NPM]. 12.0.0 broke the typed helpers again, and a follow-up issue (#7460) reports that untyped `defineMessages` breaks `formatMessage` [FJ PR #7420].
- **The React Compiler isn't mentioned** in the react-intl changelog or docs [FJ].
- Same rewrite to ICU as Lingui.

### E. i18next + react-i18next (`i18next` 27.2.11, 2026-12-04; `react-i18next` 18.0.3, 2026-11-19)

**Fits**
- **React Compiler.** Changelog entries name it: the `i18n` from `useTranslation` "is still a new object whenever the language changes, for dependency arrays and the React Compiler", and the 17.x line has compiler-compatibility fixes (#1884, #1885) [IN react-i18next `CHANGELOG.md`].
- Typed keys, interpolation and `Trans` values through `CustomTypeOptions` [IN].
- Works anywhere (`t` from an instance).
- **Very active.** Releases most weeks [NPM; IN].
- v26.0.0 removed the console support notice that v25.8 added [IN i18next `CHANGELOG.md`].

**Concerns**
- **Largest runtime.** About 18.6 KB gzip [E2].
- **Not ICU by default.** It has its own `{{var}}` syntax and key-suffix plurals; ICU needs `i18next-icu`.
- **Behaviour changes.** 27.0.0 is "a major breaking release" that changes defaults (for example `returnEmptyString: false`) [IN i18next `CHANGELOG.md`]. Its ecosystem leans on backends and Locize (a hosted service), none of which this app would use.
- **Runtime JSON.** Resources are loaded at runtime. Shipping only one language means a lazy import or a backend plugin.

### F. Others, briefly

- **`use-intl` 4.15.1** (2026-11-12): next-intl's core for plain React. It has typed messages through `AppConfig` and about 11.9 KB gzip with the ICU parser [E2; NPM]. Its project is centred on Next.js.
- **Intlayer 9.10.0** (2026-12-05) and **Tolgee 7.4.0** (2026-12-03) are active [NPM] but built around their own platforms and editors. They weren't researched further.
- **typesafe-i18n 5.27.1** (2026-02-11): one release in over two years before that (5.26.2, 2023-08-25) [NPM]. Not a healthy choice for late 2026.

## Comparison

| | A. `wording.ts` per language | B. Lingui 6 | C. Paraglide 3 | D. react-intl 12 | E. i18next 27 |
|---|---|---|---|---|---|
| React Compiler | Nothing to transform. Same caching caveat | Native macro transform runs first. Open issue #2343 | No runtime. Reload on switch | Not mentioned | Named in changelog |
| Build change | None | Vite plugin + pre-1.0 native binary | Vite plugin + generated `src/paraglide` | Optional unplugin / precompile | None required |
| Only the current language ships | Yes, with per-language chunks | Yes (dynamic catalogue import) | No by default. Experimental per-locale build | Yes (load one catalogue) | Yes (lazy import/backend) |
| Runtime size (gzip, [E2]) | 0 | ~3.6 KB | Generated, not measured | ~15 KB, ~7.8 KB without parser | ~18.6 KB |
| Typed keys / arguments | `tsc`, full | No key typing. `failOnMissing` | Typed functions. Missing translations fall back silently | Typed via declaration merging | Typed via `CustomTypeOptions` |
| Translator format | TypeScript | `.po` / JSON | JSON (inlang) | JSON (ICU) | JSON |
| Use in Node (shells, cards) | Direct import | Global `i18n` | Direct import | `createIntl` | Instance `t` |
| Releases in late 2026 | n/a | Monthly minors | Weekly; new major 2026-11 | Frequent; 5 majors in 9 months | Weekly; new major 2026 |

## Open questions for the decision

1. Will translation be done by the owner in code, or by someone else using translation tools? This decides whether TypeScript or `.po`/JSON is the right format for strings.
2. How should switching between `/` and `/ms/` work: a full load, or a client-side navigation? This decides how much the compiler caching caveat matters.
3. Should the few React Aria strings ("Dismiss", "Number field", "Empty") be in Malay? If so, it means stepper label props plus a localisation script that the CSP allows.
4. Is a pre-1.0 native binary (Lingui) or an experimental build mode (Paraglide) acceptable in the build?

## Experiments

- **[E1] React Compiler caching.** Compiled two components, `<h1>{m.title()}</h1>` and `<h1>{WORDING.title}</h1>`, with `babel-plugin-react-compiler` 1.0.0. Both outputs compute the JSX inside `if ($[0] === Symbol.for("react.memo_cache_sentinel"))` and reuse `$[0]` afterwards.
- **[E2] Runtime size.** Bundled a minimal provider-and-hook entry for each library with esbuild 0.25 (`--minify`, React external), then measured `gzip -9`. Lingui 6.12.0: 8,539 B min / 3,574 B gz. react-intl 12.2.3: 51,607 / 15,024. The same with `@formatjs/icu-messageformat-parser` aliased to `no-parser.js`: 25,083 / 7,765. i18next 27.2.11 + react-i18next 18.0.3: 56,174 / 18,613. use-intl 4.15.1: 39,236 / 11,929. Message catalogues are not included. Paraglide's runtime is generated per project and wasn't measured.
- **[E3] `Intl` in Node 22.23.5.** `new Intl.PluralRules("ms").resolvedOptions().pluralCategories` gives `["other"]` (`ms-MY` the same, `en-MY` `["one","other"]`). `Intl.NumberFormat("ms-MY", {style:"currency", currency:"MYR"})` gives `RM 1,234.50`. `Intl.DateTimeFormat("ms-MY", {dateStyle:"long"})` gives "6 November 2026". Browsers ship their own ICU data, which can differ.

# Strings not in a wording file yet

Task for "Where are the strings not in a wording file yet?" (#77), map "English and Malay: language support" (#72). Taken from `main` at b3b660f on 2026-12-07 with a TypeScript AST scan (JSX text, `aria-*`/`label`/`title`/`alt` attributes, capitalised string and template literals) plus a grep for single-word literals and hard-coded locales, then read by hand to drop comments, class names and build errors.

Not counted: `/showcase` (development only, kept out of `dist/` by `vite.config.ts`), tests, build-time error messages (`seo-shells.ts`, `og-cards.ts`, `answer-files.ts`, `rules.ts`, `money.ts` throws), and the machine files `rules.json`, `rules.schema.json` and `llms.txt` (`src/seo/rules-file.ts`, `answer-files.ts`), which stay English (map: Out of scope).

## Summary

| Area | Strings | Notes |
| --- | ---: | --- |
| Already in `wording.ts` (Salary, education pages, About) | ~190 | English-only functions; each needs a Malay counterpart, not a move |
| Salary screen components | 44 | 5 sentences are built from fragments around values |
| Site chrome (footer, display panel, not-found) | 15 | already in `const` objects, but outside any wording file |
| Design-system English defaults | 13 | prop defaults; callers rarely override them |
| React Aria built-in strings | n/a | stepper, dialog and select names come from React Aria, which has no Malay pack (#74) |
| Data with English text | 9 | source titles, the About "who" block |
| SEO and share text | ~47 | titles, descriptions, card lines, JSON-LD names, the shared brand lines |
| Hard-coded locale | 12 places | `en-MY` for numbers, `en-GB` for dates, `lang="en-MY"` |

About 130 strings sit outside wording files, against about 190 inside. Most of the outside ones are on the Salary breakdown and in the SEO registry.

## 1. Salary screen components (44)

`src/salary/BreakdownView.tsx` (32)
- 90 `aria-label` "Your breakdown"; 107 label "Take-home a month"; 115 "of" (between two figures); 133 label "Financial year"; 157 "Where your salary goes"
- Row titles 170 "Gross salary", 176 "Employees Provident Fund (EPF)", 183 "Social Security (SOCSO)", 206 "Employment Insurance (EIS)", 213 "Income tax (PCB)", 220 "Total deductions"
- Zakat block: 228 "Zakat, for information"; 244 "Your zakat is more than your income tax"; 246 "The part above your tax isn't refunded."; 253, 261 "Zakat a month"; 266 "Left after paying zakat, a month"; 271 "Zakat for the year"; 276 "Claimable as a tax rebate, for the year"; 282 "Not refunded, for the year"; 290 the paragraph on zakat as a rebate
- Employer block: 309 "What your employer pays"; **311–313 fragments**: "… a month goes into your EPF account: … from you and … from your employer."; 317 "Scheme", 319 "You", 320 "Your employer" (table headers); **341 fragments** "Your employer's total cost: … a month."
- How it's worked out: 346 "How this is worked out"; **350 fragment** "…'s rules. Older payslips may have used earlier ones."; 353 "PCB may turn out lower once your reliefs are counted when you file."; **358 fragment** "EPF may differ from your payslip by up to …"

`src/salary/DetailsCard.tsx` (9): 85 / 132 "Your details"; 141 "Done" / "Edit details"; 158 title `You saved these details on ${date}`; 160 "Check your age is still right."; 162 "Edit your age"; 198 "Take-home a month"; 207 "See your breakdown"; 254 "Clear saved details"

`src/salary/SalaryScreen.tsx` (2): 165 "Edit details"; 175 "Salary breakdown"

`src/salary/SourcesSection.tsx` (1): 15 "Sources"

## 2. Site chrome (15)

- `src/site/SiteFooter.tsx` 7–16 `FOOTER` (7): nav name, lead, scheme link names, and a list joined from `", "`, `" and "`, `"."` (a list built from fragments; `Intl.ListFormat` or a per-language joiner)
- `src/site/DisplaySettings.tsx` 16–23 `DISPLAY` (4): "Change display", "Display", "Appearance", "Motion"
- `src/not-found/NotFoundScreen.tsx` 6–8 (3): "Page not found", "The address you followed has no page.", "Go to the Salary page"
- `worker/not-found.js` 16 "Not found" (1): plain-text 404 for `/assets/*` and `/og/*` only; no person reads it, can stay English

## 3. Design-system English defaults (13)

- `components/Dialog.tsx` 103 `closeLabel = "Close"`; `patterns/TermHint.tsx` 65 `closeLabel = "Close"`
- `components/Button.tsx` 94 `pendingLabel = "Working on it"`
- `components/Select.tsx` 96 `placeholder = "Choose one"`
- `patterns/SourceNote.tsx` 55–56 `sourceLabel = "Source"`, `checkedLabel = "Checked"`
- `components/ThemeSwitcher.tsx` 54–57 "Appearance", "Same as device", "Light", "Dark"
- `components/MotionSwitcher.tsx` 51–54 "Motion", "Same as device", "Less motion", "Full motion"
- `lib/MoneyText.tsx` 28 "RM" (the same in Malay; listed for completeness)
- `patterns/BenchmarkScale.tsx` 87 builds `aria-label` as `${valueLabel}. ${benchmarkLabel}.` (punctuation joins two caller strings; fine in Malay)

React Aria's own strings (NumberField "Increase"/"Decrease", dialog and select names) follow `I18nProvider`'s locale. React Aria has no Malay pack (#74), so `ms` would fall back to English unless each is passed in.

## 4. Data with English text (9)

- `src/breakdown/sources.ts` 19, 27, 36, 53 (4): source titles shown in the Sources section ("Third Schedule contribution rates, from 1 October 2025", "SOCSO (Act 4) and EIS (Act 800) contribution tables", `PCB specification for ${year}`, "Zakat on income, and the nisab for each year"). Also feed `rules.json`, which stays English, so the screen and the file may need different fields.
- `src/about/who.ts` 35–44 (5): the "Who's behind it" block (Atif's bio, contact line, link names). Gated by the About merge-gate test.

## 5. SEO and share text (~47)

- `src/seo/titles.ts` 12–18 (7): every page `<title>`
- `src/seo/pages.ts` (~27): card lines and alts (100–101), Salary JSON-LD name and "Requires JavaScript." (155, 160), each scheme's name with its Malay acronym, short name, line and description (198–223), About (337–349), Salary (365–378), not-found description (389)
- `src/seo/brand.ts` 6–34 (12): tagline, `DISCLAIMER` (also shown in the footer), the long description, privacy line, the four "Not a…" lines
- `og-cards.ts` 246 (1): "Your money, mapped." on the default card

## 6. Hard-coded locale (12 places)

- Numbers `en-MY`: `src/design-system/lib/money.ts` 4, 8 (`formatRinggit`); `src/salary/wording.ts` 98 (percent); `src/education/wording.ts` 18; `src/about/wording.ts` 14
- Dates `en-GB`: `src/salary/wording.ts` 284; `src/education/wording.ts` 29; `src/about/wording.ts` 76
- Page language: `src/routes/__root.tsx` 57 `I18nProvider locale="en-MY"`; `src/seo/pages.ts` 38 `LANGUAGE`; `seo-shells.ts` 111 `<html lang="en-MY">`; `index.html` 3
- Already locale-aware through `useLocale()`: `patterns/BreakdownBar.tsx` 104, `patterns/SourceNote.tsx` 62

Per "What are the official Malay terms and Malay formats?" (#76), money and numbers format the same in `ms-MY` and `en-MY`, so only the three date sites and the page language change output.

## What this means for the setup decision

- The wording-file pattern already holds about 60% of the text, so a setup that keeps it moves about 130 strings, mostly from `BreakdownView.tsx` and the SEO registry.
- Five sentences in `BreakdownView.tsx` and the footer list are built from fragments, which the brief rules out for translation. They need whole-sentence functions with values as arguments whatever setup is chosen.
- The SEO registry and `brand.ts` are read by the build (`seo-shells.ts`, `og-cards.ts`) as well as the app, so the setup has to work outside React.
- The design-system defaults and React Aria's own strings need the locale passed in, or Malay defaults supplied, since React Aria has none.

Petawang is the design system for a Malaysian personal-finance discovery app. *Peta wang* means "money map": someone enters their salary, commitments and savings and sees the whole picture, each measure compared with a benchmark published by a public body, with the source and date shown. The system has one job: **make the facts plain and the working visible, without judging the person.**

The visual direction is **the survey map**: warm paper, deep ink, one sea-teal for anything you can act on, and ochre contour lines as the only decoration. It should feel calm and trustworthy, like a well-made map, not like a bank or a trading app.

The repo's `docs/brand.md` holds the brand core and the full voice rules. A live showcase of every token and component lives in the app at `/showcase`.

## Principles

- **Show the working.** Every figure gets a plain name, the basis it was worked out on, and its source. One total. Nothing needed to trust a result is hidden behind a tap.
- **One result per screen.** Each screen has one dominant figure (on the salary screen, the take-home in `TakeHomeHero`). Everything else is quieter.
- **One signal per measure, never one for the person.** A measure is compared with its own named, dated benchmark. There's no overall score, grade or rating anywhere.
- **Describe numbers, not people.** Colour, icons and words say where a number sits against a benchmark, never whether the person is doing well or badly.
- **Mostly calm, one colour of action.** Screens are mostly `surface-screen` with `content-primary` and `content-secondary` text. `interactive-primary` marks what you can act on. `surface-accent` appears once, behind the result.
- **Date every figure.** Rules and benchmarks change. Every result carries a `SourceNote` naming the publisher, the rules year and when it was checked.

## Content and voice

Follow `docs/brand.md`. The essentials:
- **Language:** plain, friendly British-Malaysian English in short sentences. Sentence case everywhere. No exclamation marks, no emoji, no all caps.
- **Names:** say "you" and "your employer". Name schemes plain name first, then the acronym: "Employees Provident Fund (EPF)".
- **Buttons:** start with a verb and say what happens: "See your breakdown", "Show as table".
- **Order:** the fact first, then the reason.
- **Errors:** say what to do and never blame.
- **Signals:** the position and the benchmark, nothing more: "Below EPF's Basic Savings for age 30". Never "bad", "healthy", "on track" or "great job".
- **Projections:** start with "if", show scenarios in today's ringgit, and put the assumptions next to the result. Never "you'll reach", "you need" or "goal".
- **Advice:** never "you should", "we recommend" or "best". Petawang compares; the person decides.
- **Translation:** strings are written to be translated whole: no sentences built from fragments, no amounts glued into words.

## Numbers and money

- **Format:** "RM 4,268.20", with the "RM" prefix, a no-break space, thousands commas and two decimals: `Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' })`. Projections and benchmarks drop the sen: "RM 390,000".
- **RM once per group (decided in issue #6):** where every amount in a list, table or legend is ringgit, write "RM" once at its head ("Amounts in RM, a month", "You (RM)") and show bare figures: "550.00". Amounts that stand alone keep "RM": the hero figure, and amounts inside sentences ("11% of RM 5,000.00").
- **The largest figure fits its card:** the hero amount is `min(amount-hero, 13cqi)` on the card's own width, so it never exceeds its type style and shrinks instead of overflowing at 320px or 200% text.
- **Figures:** every amount uses tabular figures and never wraps. Amounts in rows and tables are right-aligned.
- **Signs:** deductions are positive amounts listed under a "Deductions" label. If a sign is ever needed, use the true minus "−" (U+2212).
- **Percentages** are trimmed: "11%", "0.2%", "26.9%".
- **Screen readers:** keep "RM 4,268.20 a month" in a single text node so it isn't split. Bare figures in rows, tables and legends carry a visually hidden "RM " before the number, so each amount is still read as ringgit.

## Colour

Colours are named by role. Each token has a light and a dark value; components use the token, never a hex.

- **Text:** `content-primary` (ink) for headings, amounts and body; `content-secondary` for subtitles, helper text and sources; `content-tertiary` for placeholders only.
- **Action:** `interactive-primary` (sea-teal) is the only colour of action: the primary button, links, the selected segment, the selected nav item and the focus ring. Text on its fill is `on-interactive`. Hover and press use `interactive-primary-hover` and `interactive-primary-active`; `interactive-subtle` is the quiet hover fill.
- **Control edges:** `interactive-secondary` outlines inputs and controls at rest. Never for text.
- **Surfaces:**
  - `surface-screen` is the page, warm paper;
  - `surface-elevated` holds cards, sheets and popovers;
  - `surface-neutral` groups quietly (input fills, totals, table headers);
  - `surface-accent` is only the result card and covers.
- **Lines:** `line-neutral` divides rows and outlines cards. It's decoration, never the only sign of a control.
- **Signals:** `signal-concern` (amber, diamond icon) when a measure sits on the side its publisher marks for care, and `signal-within` (blue, dot icon) when it sits on the other side. Each has its own `-surface`. With no published benchmark, a signal uses `surface-neutral` and a dash icon. Signals never use the status colours, so a measure never looks like an error or a success.
- **Status:** `negative`, `positive` and `warning-content`, each with its own `-surface`, are for forms and system messages only: input errors, "Saved on this device", notes that change a result. Red is never used for someone's figures.
- **Brand:** `brand-contour` (ochre) draws the contour lines and nothing else.
- **Charts:** the breakdown uses `chart-takehome`, `chart-epf`, `chart-socso`, `chart-eis` and `chart-pcb`, always in that order. A colour belongs to its scheme everywhere (an EPF projection is `chart-epf`), never to its size. Every series is also named in a legend.
- **Backdrop:** `scrim` sits behind a bottom sheet or dialog.

### Light and dark

- **Appearance choice:** offer three options: "Same as device" (the default), "Light" and "Dark". "Same as device" follows `prefers-color-scheme`; the other two set `data-theme` on `<html>` and win over the device.
- **Dark mode is designed, not inverted.** The paper map turns to night:
  - deep ink-teal pages;
  - `surface-elevated` a step lighter, so cards lift towards the light;
  - no shadows, with depth from `surface-elevated` and the stronger `line-neutral`;
  - `interactive-primary` lightens and `on-interactive` turns dark, and hover and press get lighter, not darker;
  - signal and status colours become pastel text on deep tinted surfaces.
- **Contrast:** every text pair named here meets WCAG 2.2 AA (4.5:1) in both themes. Chart colours are at least 3:1 on cards in both themes and pass colour-vision checks.

## Typography

- **Two families, each with one job.**
  - **Fraunces**, a soft serif like the labels on an atlas, sets titles only: `display`, `title-lg` and `title-md`. It's also the wordmark's face.
  - **Inter** sets everything else, including every amount, with tabular figures.
- **Use the type styles**, not ad hoc sizes:
  - **Titles:** `display` for covers and empty states only; `title-lg` for the page title; `title-md` for sections. These three are Fraunces. `title-sm` (Inter) is for cards and groups.
  - **Amounts:** `amount-hero` (phones) and `amount-hero-lg` (from 840px) for the one dominant figure only; `amount-row` for amounts in rows and tables.
  - **Text:** `body` for everything else, `body-strong` for totals, `small` for subtitles, helper text and sources, and `caption` for chart labels only.
- **Body text is 16px**, so inputs don't zoom on phones. Keep lines under about 65 characters.
- **Sizes are in rem** (16px = 1rem), so they follow the reader's text-size setting.
- **Fonts:** load from Google Fonts in prototypes. Self-host them in the app, so no request leaves the device without need.

## Spacing and layout

- **Spacing scale:** `space-1` (4px) up to `space-14` (56px). Below 16px it steps by 4; from 16px up it steps by 8.
- **Mobile first, in one column:**
  - **Side gutter:** `space-4` on phones, `space-6` from `bp-sm` (600px), `space-8` from `bp-lg` (1160px).
  - **Content column:** grows to `container-max` at most.
  - **From `bp-lg`:** inputs sit on the left and results on the right. The inputs card sticks at the same offset it starts at (the content's top padding), so it never slides before sticking, and only while it fits the screen with that padding above and below. Taller than that, it scrolls with the page, so no field is out of reach.
- **Navigation:** four sections: Salary, Commitments, Savings and investments, and Your map.
  - **Phones:** a bottom tab bar, using the short label "Savings".
  - **From `bp-md`:** a top bar with the wordmark.
  - **Selected item:** shown in `interactive-primary` on `interactive-subtle`, with `aria-current="page"`.
- **Rows are grids, not cards:** title on the left, amount in a `max-content` column on the right. Under 320px the amount drops under its title instead of truncating.
- **Component breakpoints:** components that sit in both narrow and wide places (such as the breakdown legend) respond to their container's width, not the window's.
- **Sticky header:** the top bar sticks only when the screen is at least 37.5rem tall at the current text size (600px at 100%); shorter, it scrolls away, so it never takes a large share of the screen at 200% text.
- **Jumps within a page** (such as the header's "Edit details" taking you back to your details) scroll only the content area, never `scrollIntoView` on a page with a sticky header, and allow for the header with `scroll-padding-top`. Focus moves to the first field with `preventScroll`.
- **Safe areas:** anything pinned to the bottom adds `env(safe-area-inset-bottom)` to its padding.

## Shape and depth

- **Radius:**
  - `radius-md` (12px) for buttons, inputs and segmented controls;
  - `radius-lg` (16px) for cards, the result card and prompts;
  - `radius-sm` (8px) for chips, signals, bar segments and popovers;
  - `radius-xl` (24px) for a bottom sheet's top corners;
  - `radius-full` for discs, legend dots and the benchmark track only.

  Buttons aren't pills.
- **Depth comes from surface colour.** Cards are `surface-elevated` with a `line-neutral` outline and no shadow. Only overlays (popovers, sheets, menus, chart tooltips) get `shadow-overlay`, and only in light mode.
- **Focus:** a 2px solid `focus-ring` with a 2px gap, on keyboard focus only (`:focus-visible`). Never remove it.

## Motion

- **Timing:** change colours over `duration-fast` (150ms). Open popovers, sheets and expanding sections over `duration-overlay` (200ms). Use `ease-standard` for everything.
- **Reduced motion:** nothing moves when `prefers-reduced-motion` is set. Sheets appear instead of sliding, and numbers update without counting up.
- **No loaders for calculations,** because they're instant. No pull-to-refresh, no haptics, no celebration effects.

## Mobile

- **Touch targets:** every control is at least `target-min` (44px) in both directions, including segment options, steppers, checkbox and radio rows, and stand-alone links and link-style buttons such as "What is EIS?" and "2026 rules". Links inside a sentence are the exception.
- **Control height:** inputs, selects and large buttons are `control-height` (48px).
- **No browser-default controls.** Every form control is one of the system's components (`TextInput`, `MoneyInput`, `NumberStepper`, `RadioGroup`, `Checkbox`, `SegmentedControl`, `Disclosure`), built on the native element and restyled, so it behaves natively but looks the same on every phone and browser.
- **One of many:** two or three short options use `SegmentedControl`, four to about seven use `RadioGroup`, and longer lists use a select (not specified until the first long list needs one).
- **Keypads:** money fields open the decimal keypad (`inputmode="decimal"`) and format when you leave them, never while typing.
- **Pinned action:** a must-take action is one full-width primary button pinned above the tab bar. Everything else scrolls.
- **Explanations** open in a bottom sheet (see `TermHint`). Sheets are for supporting detail only: never stacked, no navigation inside, always a visible close button.
- **Wrapping:** labels wrap rather than truncate. Amounts never wrap; their row reflows instead.
- **Testing:** check every screen at 320px wide and at 200% text size before shipping it.

## Accessibility

- **Target:** WCAG 2.2 AA.
- **Live result:** the dominant figure is a polite live region, announced once the person stops typing, not on every keystroke.
- **Inputs:** every input has a visible label that matches its accessible name. Errors are linked with `aria-describedby` and use `role="alert"`.
- **Never colour alone:**
  - prompts have an icon and words;
  - signals have a shaped icon (diamond, dot or dash) and words;
  - benchmark scales hatch the concern side;
  - chart series have a legend.
- **Charts** have a text summary and a "Show as table" view.
- **Dialogs and sheets** move focus in when they open, and return it to the trigger when they close (including on Escape).

## Signals, benchmarks and projections

- **Signal:** a short chip, as described under Colour. It states the position and the benchmark ("Below BNM's 60% high-leverage marker"). One per measure.
- **BenchmarkScale:**
  - a `radius-full` track on `surface-neutral`;
  - the benchmark as a `content-secondary` tick with its label below;
  - the person's value as an ink dot with its label above;
  - the publisher's concern side hatched in `signal-concern`.
- **MeasureCard:** title, value, context, signal, scale and source. The building block of "Your map".
- **ProjectionChart:**
  - scenarios as a `chart-epf` band (lower to higher) with a 2px middle line;
  - the benchmark as a dashed `content-secondary` line;
  - a crosshair tooltip on hover, a table view, the assumptions next to it, and the line "This is an estimate, not a prediction".

  All amounts are in today's ringgit.
- **What counts as a benchmark:** only a figure published by a named public body. Lender practice and rules of thumb are never shown as signals.

These four exist as mock components in the app's `/showcase` route. They become system components once the features are settled.

## Iconography and imagery

- **The mark:** contour rings around a dot, on a rounded square of `interactive-primary`, standing for "you are here" on your own money map. The wordmark is "petawang" in lowercase Fraunces 600 beside it. Both are first sketches, to be refined.
- **Contour lines** in `brand-contour` are the brand's one graphic. They appear on covers and the result card, faded towards any text so they never cross copy at full strength. They're decorative and hidden from screen readers.
- **Icons:** simple outline icons on a 24px grid with a 1.5px stroke, coloured with `currentColor`. Pick an openly licensed set when the app is built, and record it here.
- **Icons support words; they never replace them.** Decorative icons are hidden from screen readers.
- **No mascots, stock photos or illustrations of people.** The figures and the map are the product's picture.

## Building it

- **Tokens** live in `tokens.json`. In the app (`src/styles.css`):
  - keep raw values as `--app-*` variables, so light and dark switch at runtime;
  - map them with Tailwind v4's `@theme inline`;
  - reset Tailwind's default `--color-*`, `--font-*`, `--text-*`, `--radius-*`, `--shadow-*` and `--breakpoint-*` namespaces, so only these tokens exist.
- **Utilities** then read like the roles: `text-content-secondary`, `bg-surface-accent`, `border-line-neutral`, `bg-interactive-primary text-on-interactive`, `bg-signal-concern-surface text-signal-concern`, `font-display text-title-lg`.
- **Logical properties** (`text-end`, `ps-4`) keep the layout ready for a right-to-left script (Jawi) later.

## Where the method came from

The structure follows lessons from studying a large consumer fintech's public design system: role-named tokens, one dominant result, labelled rows with right-aligned amounts, dated sources, and dark mode designed rather than inverted. None of that company's brand is used: the name, palette, typefaces, mark, motif and signal treatment are Petawang's own. `docs/research/design-reference-summary.md` in the repo records the lessons.

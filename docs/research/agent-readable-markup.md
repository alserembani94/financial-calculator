# How Salary and Your map should be marked up for browser-driving AI agents

Researched 2026-12-10. **Research only:** no source, config or test file was changed. Code was read at `846b368` (2026-12-10). The live site was probed with Playwright (Chromium) on 2026-12-10 at `https://finance.alserembani.com/salary#gross=8000&age=30&status=married&spouse=working&kids=2`, its Malay twin, and `/map#…&epf=85000&epftype=syariah`, at 1280px and 375px wide. The scripts stayed in `/tmp`.

Markers: **[C]** read in this repo's code; **[L]** seen on the live site with Playwright; **[D]** primary doc, read in full; **[S]** primary source seen **through web-search excerpts only**, because this session's network blocked `docs.anthropic.com` and `openai.com` (`ENOTFOUND`), and after two blocked hosts the session stopped trying others (`ai.google.dev`, `react-spectrum.adobe.com`, `html.spec.whatwg.org`, `w3.org`, `playwright.dev`). Where a doc couldn't be read, the library's own published code was read instead (marked [C]). **[J]** judgement.

## The short answer

- **The page already reads well where most agents look.** The accessibility tree, which Playwright MCP, Claude's browser tool and Claude in Chrome read, names every field by its visible label. It reads the take-home **once**, and it shows the employer table and Your map's figures as a real `table` and `term`/`definition` pairs [L][D].
- **The repeated take-home is deliberate, and it's right for the accessibility tree.** The visible digits are split into one span per character so the changed ones can nudge, and those spans are `aria-hidden`. A hidden copy carries the true value [C]. Without that, Chromium's tree reads the amount as "R M 6 , 5 8 2 . 8 7" (tested) [L]. Only tools that read raw `innerText`/`textContent` see it twice, or three times after an edit, because the polite status message keeps its text [L]. **Keep it**, and don't remove the hidden copy.
- **The reviewer is right about `name`, though it matters less than they implied.** Every field has a label, and `salary` and `age` already have stable ids. But the radio groups' `name` is React Aria's generated id (`react-aria…-_r_19_`), and the children field, the switches and Your map's fields have no stable id or name [L]. Agents that read the accessibility tree don't use either attribute. Agents and scripts that work through selectors or JavaScript do [D][J]. Adding them is cheap, changes nothing on screen or in either language, and changes no form behaviour, because there's no `<form>` [C][L].
- **The deductions list: a description list (`dl`), not a `table`.** Each deduction is a name with a value and a working line. HTML defines `dl` for exactly that, and `table` for data with more than one dimension [S]. Today each row reads as one run-on list item, "Employees Provident Fund (EPF) RM 880.00 11% of RM 8,000.00" [L]. A `dl` pairs the name with the amount in the tree, as Your map's chart reading already does (`term` / `definition`) [L]. Add `data-` attributes as well, but they only help scripts: the accessibility tree doesn't carry them [J].
- **For agents, the most reliable path is still the prefilled link** (`/go/salary#gross=…`, published in `llms.txt`, #186). It needs no form filling at all [C]. Use the same English keys as the `name`s, so both paths share one vocabulary.

## 1. What the pages expose today

### 1.1 Fields (Salary, desktop 1280px, English) [L]

| Field | Element | `id` | `name` | Accessible name |
|---|---|---|---|---|
| Monthly salary | `input type=text inputmode=decimal` | `salary` | none | "Monthly salary" |
| Age | `input type=text inputmode=numeric` | `age` | none | "Age" |
| Marital status (4 radios) | `input type=radio`, values `single`, `married-spouse-working`, `married-spouse-not-working`, `divorced-or-widowed` | none | `react-aria3950730128-_r_19_` (changes per load) | "Single", "Married, spouse works", … |
| Children under 18 | `input type=text` in a stepper group | `react-aria…-_r_1e_` | none | "Children under 18" |
| Include LINDUNG 24 Jam (SKBBK) | `input type=checkbox role=switch` | none | none | label text |
| Show zakat | `input type=checkbox role=switch` | none | none | label text |
| Year (behind "2026 rules", closed by default) | radio group | none | generated | "Year" |

- **`/ms/salary`:** the ids stay `salary` and `age`, and the radio values stay English (`single`, …). Only the labels are Malay ("Gaji bulanan", "Bujang") [L]. Any new ids or names would behave the same, because they come from code, not from the wording modules [C].
- **No `<form>` element** on either page [L]. `id`s for `salary`/`age` come from `FIELD_ID` in `DetailsCard.tsx`, which the screen uses to move focus (§8) [C].
- **At 375px** the Details card is collapsed once there's a result. The fields aren't in the DOM until "Edit details" is pressed [L][C] (`showForm = wide || open`). Anthropic recommends 1280×800 or 1366×768 for web apps [D], where the form is always open.
- **Your map:** the savings field (`id` generated, label "Akaun Persaraan now"), the "Dividends for" radios (generated `name`, values `conventional`/`syariah`) and the chart's age slider (generated id, named "Age" through its group) [L].
- **A Playwright quirk, not a page bug:** `getByLabel('Age')` also matches the nav "Pages", because the match is a substring. `{ exact: true }` or `getByRole('textbox', { name: 'Age' })` is unambiguous [L].

### 1.2 Figures [L]

- **Take-home:** `region "Take-home a month"` > `heading` > `paragraph: RM 6,582.87`, read once in the accessibility snapshot.
- **The bar's legend** repeats each share ("Take-home RM 6,582.87 · 82.3%"), and its `img` has a name listing every part.
- **Deductions:** a `list` of `listitem`s. Each concatenates name, amount and working, and some add buttons and a switch.
- **Employer comparison:** a real `table` with a caption, column headers and row headers at desktop width. Below 24rem it switches to stacked groups and the table is `display:none` (`visible: false` at 375px). Only one form is in the tree at a time [C][L].
- **Your map:** the chart reading is `term`/`definition` pairs ("Low dividend, 4.75%" → "RM 1,015,000"), and the path is a captioned `table`. That page is already in good shape.
- **`data-` attributes present:** `data-slot` (`result-figure`, `result-amount`, `amount-row`, `breakdown-figures`), `data-pos`, plus React Aria's state attributes. The repo's own e2e tests read the take-home through `[data-slot="result-amount"] .sr-only` (`e2e/stress.spec.ts`, `e2e/amounts.ts`) [C].
- **No third-party requests** during a load of either page [L], consistent with ADR-0002.

### 1.3 Why the take-home appears twice

`ResultFigure.tsx` renders the amount as one `inline-block` span per character inside an `aria-hidden` span, so `nudgeChanged` can replay `animate-digit-nudge` on the characters that changed. A `.sr-only` span beside it holds the formatted value [C]. That design comes from the motion research: "Animated numbers have an accessibility rule of their own" (`reports/Motion with GSAP and view transitions.md`, line 69). Its pattern is: animated digits `aria-hidden`, the true value as visually hidden text, and the settled value announced once through a polite status region. It was built in #14 and #15 (`8c629b2`, `d901eb2`), and its test asserts the amount is "readable as one piece" [C].

What each reader gets (live, after one edit):

| Reader | Sees the take-home |
|---|---|
| Accessibility tree (Playwright `ariaSnapshot`, Claude `read_page`, Playwright MCP) | once, plus the status message once its text arrives |
| `innerText` | "RM 7,219.53\nRM 7,219.53", then the status text "Take-home a month: RM 7,219.53", then the bar legend: **4** matches of the amount |
| `textContent` | "RM 7,219.53RM 7,219.53", run together |
| Screenshot | once |

Tested in Chromium on a bare page [L]:
- Per-character `inline-block` spans with no `aria-hidden`: the tree reads "R M 6 , 5 8 2 . 8 7". So removing the hidden copy would break the tree that most agents read, as well as screen readers.
- The same text in plain inline spans (no `inline-block`) merges back to "RM 6,582.87" in Chromium's tree. Screen readers such as VoiceOver weren't tested, and they are the reason for the current design.

## 2. How agents read pages (primary sources)

| Agent / tool | How it reads the page | What it uses to act | Source |
|---|---|---|---|
| Claude, computer use tool | Screenshots of the display; `zoom` for small text. The page never mentions the DOM or an accessibility tree. | Mouse and keyboard at screenshot-pixel coordinates. For tricky dropdowns, the docs suggest prompting Claude to use keyboard shortcuts. | [D] [platform.claude.com computer use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool) |
| Claude, browser use tool | Two ways: the page's structure (accessibility tree, elements, forms, tabs) and screenshots with viewport coordinates. `read_page` returns the accessibility tree with a `[ref_N]` per element; `find` matches by natural language; `get_page_text` returns visible text "prioritizing the main article content". | Refs or coordinates; `form_input` sets a value by ref (a boolean for checkboxes, option value or text for selects). `javascript_exec` exists but is off by default. | [D] [platform.claude.com browser use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) |
| Claude in Chrome | Same shape: `read_page` is "an accessibility tree representation"; `find`, `get_page_text` and `form_input` by ref. | Refs from `read_page` | [D] the extension's tool descriptions as served to this session (not a web page) |
| Playwright MCP | The README says it works from accessibility snapshots, not screenshots or vision models, and calls the snapshot "better than screenshot". | A ref from the snapshot, "or a unique element selector" | [D] [github.com/microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) |
| OpenAI Operator / CUA | Raw pixels from screenshots; acts with a virtual mouse and keyboard. | Coordinates | [S] [openai.com/index/computer-using-agent](https://openai.com/index/computer-using-agent/) (excerpts only) |
| ChatGPT agent | A visual (GUI) browser and a separate text-based browser, chosen per step. | Unknown: what the text browser extracts (DOM text, `innerText`, or an accessibility tree) isn't stated in what was seen. | [S] launch coverage quoting OpenAI's post (e.g. [ITPro](https://www.itpro.com/technology/artificial-intelligence/everything-you-need-to-know-about-openais-new-agent-for-chatgpt-including-how-to-access-it-and-what-it-can-do)); OpenAI's page couldn't be opened |
| Gemini 2.5 Computer Use / Project Mariner | A loop of request + screenshot + recent actions → one UI action; "primarily optimized for web browsers"; powers Project Mariner. | Unknown whether any DOM or accessibility data is used: nothing found says so. | [S] search excerpts of Google's announcement; `ai.google.dev` not read |

What follows [J]:
- **Labels and roles carry almost everything.** Screenshot agents read the visible label. Accessibility-tree agents read the accessible name. Neither reads `name` or `id`.
- **`name`/`id` and `data-` attributes help the minority path:** `javascript_exec`, Playwright MCP's "unique element selector", scripted Playwright or Puppeteer, scrapers, and the repo's own tests. They are also what reviewers and audit tools look for.
- **Text-extraction readers** (`get_page_text`, a text browser, any `innerText` dump) are where the duplicate take-home shows. How each vendor extracts text is **unknown**: whether Claude's `get_page_text` skips visually hidden text depends on the executor, and the doc leaves that to the application.

## 3. Description list vs table vs `data-` for label-value figures

- **HTML `dl`:** an association list of name-value groups: one or more `dt` followed by one or more `dd`, and a group may be wrapped in a `div` [S] (WHATWG commit [5454d70](https://github.com/whatwg/html/commit/5454d702e0262749aba55576dda32c48e0e498f0); older W3C drafts). `dd` takes flow content, so the "What is EPF?" button and the SKBBK switch can sit in a `dd` [J]. Chromium maps `dt`/`dd` to `term`/`definition`, as Your map shows [L].
- **HTML `table`:** data with more than one dimension; tables must not be used as layout aids [S] ([WHATWG dev edition, tabular data](https://html.spec.whatwg.org/dev/tables.html), excerpt). The employer comparison (scheme × who pays) is two-dimensional and is already a table. The deductions list is one dimension (item → amount, with a working note), so a table would only be defensible as item/amount/working columns, and its controls inside cells would make it read like a grid [J].
- **`aria-hidden`:** removes the element and its descendants from the accessibility tree [S] (WAI-ARIA 1.0/1.1 working material; 1.2 text not read).
- **`data-*` and `<data value>`:** neither is exposed in the accessibility tree [J, consistent with the snapshots in §1, where no data attribute appears]. They help DOM readers only.

## 4. React Aria: `name` and `id` [C]

Read from the installed packages, `react-aria@3.53.1` and `react-aria-components@1.22.1` (from `bun.lock`; the docs site wasn't reachable):

- **`RadioGroup`:** `useRadioGroup` takes `name` and sets the group's name with `useId(name)`. React Aria's `useId` keeps a given value and generates one only when none is given. `useRadio` puts that name on every radio `<input>`. So `name="status"` yields `<input type="radio" name="status" value="single">`.
- **`TextField`** (which our free-entry `NumberField` and `MoneyField` are built on): `useTextField` passes `props.name` to the `<input>`. Our `TypedNumberField` spreads the remaining props into `RACTextField`, so a `name` reaches the input. `id` already does: `salary`, `age` [L].
- **`NumberField`, stepper** (children): `useNumberField` sets the visible input's `name` to `undefined`. With `name`, RAC renders a separate `<input type="hidden" name=…>` holding the raw number. So the children field would get a hidden named input, not a named textbox. Its `id` still goes on the visible input [C], and that is the selector to give it.
- **`Switch`:** `useToggle` passes `name` to the checkbox input.
- **Effect on behaviour:**
  - `name` is used for native form submission and for the browser's radio grouping (radios sharing a `name` are mutually exclusive).
  - Neither page has a `<form>` [L]. Every group is controlled by React state (`value`/`onChange`), and each proposed name is unique on its page. So nothing observable changes [J].
  - The one thing to keep is uniqueness: two radio groups on one page given the same `name` would interfere natively. That's why names belong at the call sites, not as defaults in the design system [J].
  - Chrome's autofill reads `name`, `id` and `autocomplete`. `id="age"` is already there with no reported problem. Whether `name="age"` or `name="gross"` invites autofill suggestions is untested [J].

## 5. Risks and constraints

- **React Compiler (CLAUDE.md):** adding string props (`name`, `id`, `data-*`) at call sites, and an `as="dl-group"`-style option on `AmountRow`, are plain render outputs that mutate nothing [J]. `ResultFigure` already touches the DOM only in an effect, through a ref (`nudgeChanged`). Leave it as it is.
- **Visual design:** none of the changes below alters what's drawn. `dl`/`dt`/`dd` take the same Tailwind classes as today's `div`s. Browsers' default `dd` margin must be reset (`ms-0`) [J]. The figure markup stays as it is.
- **Bilingual:** `name`, `id` and `data-` keys are code, not wording: English in both `/salary` and `/ms/salary`, as the radio values and `salary`/`age` ids already are [L]. No new visible strings, so no Malay copy is needed. If a `dl` ever needs a caption or label, it must come in both languages.
- **Screen readers:**
  - A `dl` changes what they say. Today it's "list, 6 items"; with a `dl` it would be a description list, which VoiceOver and NVDA announce differently and support unevenly [J, untested]. Test with VoiceOver (Safari, iOS) and NVDA before shipping.
  - Removing the take-home's hidden copy is **not** proposed. §1.3 shows why.
- **Duplicate ids:** new ids must be unique on the page, including when the year group is open and on the showcase page. Use fixed strings at the screen level, as `FIELD_ID` does [J].
- **Agents and advice (ADR-0001):** none of this adds wording for agents. `llms.txt` already says what an assistant may say around a link [C].

## 6. Concrete change list

Each is optional and independent; ordered by value for effort.

| # | Change | Where | Effect |
|---|---|---|---|
| 1 | `name` matching the prefilled-link keys: salary `name="gross"`, age `name="age"`, marital status `name="status"`, children `id="kids"` plus `name="kids"` (hidden input), SKBBK `name="skbbk"`, zakat `name="zakat"`, wife deduction `name="wife"`, year `name="year"` | `DetailsCard.tsx`, `BreakdownView.tsx` call sites | Stable selectors (`input[name=status][value=single]`) that match `llms.txt`'s keys in both languages |
| 2 | Same on Your map: savings `id="epf" name="epf"`, dividends `name="epftype"` | `MapScreen.tsx` | As above |
| 3 | Stable ids for the switches and the children field, from a screen-level constant beside `FIELD_ID` | `DetailsCard.tsx`, `BreakdownView.tsx` | `#kids`, `#skbbk`, … for selector-driven tools |
| 4 | `data-figure="<key>"` and `data-sen="<integer>"` on each figure: `ResultFigure` (`take-home`), each `AmountRow` (`gross`, `epf`, `socso`, `eis`, `pcb`, `total-deductions`, zakat rows), employer cells (`epf-employer`, …), Your map's range (`low`, `median`, `high`) | design-system patterns take an optional `figureKey`; screens pass it | Machine-readable whole-sen values for scripts and tests; no visual or tree change. Sen, per CLAUDE.md, so nothing parses "RM 6,582.87" |
| 5 | Deductions and zakat rows as a `dl`: `AmountRow` gets an option to render `div > dt(title) + dd(amount) + dd(basis) + dd(hint)` inside a `<dl>` | `AmountRow.tsx`, `BreakdownView.tsx` | Tree pairs each name with its amount (`term`/`definition`), as Your map already does |
| 6 | (Optional) clear the status message's text a few seconds after it's announced | `ResultFigure.tsx` | One fewer copy for text extractors; screen readers have already heard it. Check that clearing doesn't re-announce in VoiceOver/NVDA |
| 7 | (Not proposed now) remove the `.sr-only` copy by making the digit spans plain inline except while nudging | `ResultFigure.tsx` | Would end the `innerText` duplicate. Chromium's tree merges plain inline spans [L], but screen-reader behaviour is untested, and it is the reason for the design |

Tests:
- Add a unit test per screen that the inputs carry the expected `name`/`id` in English and in Malay. `SalaryScreen.ms.test.tsx` and `MapScreen.ms.test.tsx` already exist.
- Extend `e2e/a11y.spec.ts` with an `ariaSnapshot` assertion that the take-home appears once, and that a deduction reads as `term`/`definition`.

## 7. Recommendation and effort

- **Do 1 to 4 now.** It's an hour or two including tests: string props at call sites, plus an optional prop on three patterns. There's no visual, wording or behaviour change, and it answers the reviewer's main point. It also ties form fields to the link keys that four assistants were already tested with (#131).
- **Do 5 after a screen-reader check** (half a day with the check). It's the real fix for "the breakdown should be a table". Use a `dl`, because the data is name → value, not a grid.
- **Keep the take-home's hidden copy.** Treat the `innerText` duplicate as a known, documented cost of an accessibility decision. Revisit 6 and 7 only if an agent is seen misreading it.
- **Keep pointing agents at prefilled links** (`llms.txt`) as the primary machine path. Form filling is the fallback.

## 8. Open questions for Atif

1. **Names = link keys?** Should the field `name`s be exactly the prefilled-link keys (`gross`, `status`, `kids`, `epftype`), or plainer words (`salary`, `marital-status`, `children`)? Link keys give one vocabulary; plain words read better in a selector.
2. **A `dl` for the deductions?** Are you willing to change the deductions' screen-reader announcement from "list" to a description list, after testing with VoiceOver and NVDA? Or should they stay a list, with `data-` attributes only?
3. **Status text:** should it be cleared after it's announced (change 6), or left as it is?
4. **Retest with a real agent?** Is a check with an actual agent (Claude in Chrome, ChatGPT agent) worth doing before and after, using the #131 prompts? How OpenAI's text browser and Google's agents extract text is unknown from primary sources.
5. **Who flagged the duplicate?** Which tool showed "RM 6,519.53 | RM 6,519.53"? If it's a vendor's text browser, that answers question 4 for that vendor.

## Sources

| Source | Used for | Read |
|---|---|---|
| [Claude computer use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool) | screenshots, coordinates, resolution, keyboard tip | in full (first 100k characters) |
| [Claude browser use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) | accessibility tree + refs, `read_page`, `find`, `get_page_text`, `form_input` | in full |
| Claude in Chrome tool descriptions (this session) | `read_page` is an accessibility tree; `form_input` by ref | in full |
| [microsoft/playwright-mcp README](https://github.com/microsoft/playwright-mcp) | accessibility snapshots, ref or selector | in full |
| [OpenAI, Computer-Using Agent](https://openai.com/index/computer-using-agent/) | pixels + virtual mouse/keyboard | search excerpts only |
| ChatGPT agent launch (OpenAI post via [ITPro](https://www.itpro.com/technology/artificial-intelligence/everything-you-need-to-know-about-openais-new-agent-for-chatgpt-including-how-to-access-it-and-what-it-can-do), [VentureBeat](https://venturebeat.com/ai/openai-unveils-chatgpt-agent-that-gives-chatgpt-its-own-computer-to-autonomously-use-your-email-and-web-apps-download-and-create-files-for-you)) | visual + text browser | secondary, excerpts |
| Gemini 2.5 Computer Use / Project Mariner ([9to5Google](https://9to5google.com/2025/10/07/gemini-2-5-computer-use-model/)) | screenshot loop | secondary, excerpts; Google's docs not read |
| [WHATWG HTML, tabular data](https://html.spec.whatwg.org/dev/tables.html); [whatwg/html 5454d70](https://github.com/whatwg/html/commit/5454d702e0262749aba55576dda32c48e0e498f0) | `table` vs `dl` | excerpts |
| `react-aria@3.53.1`, `react-aria-components@1.22.1` (installed code: `useRadioGroup`, `useRadio`, `useId`, `useTextField`, `useNumberField`, `NumberField`, `useToggle`) | how `name` reaches the inputs | read |
| This repo: `ResultFigure.tsx` and its test, `AmountRow.tsx`, `AmountTable.tsx`, `NumberField.tsx`, `RadioGroup.tsx`, `DetailsCard.tsx`, `BreakdownView.tsx`, `MapScreen.tsx`, `src/prefill/link.ts`, `answer-files.ts`, the motion report | current markup and why | read |
| Live site, Playwright, 2026-12-10 | §1 | run |

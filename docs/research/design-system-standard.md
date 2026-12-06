# Design system standard: what the shared post recommends

Research note, written 2026-11-06. The owner shared the post below as "the next standard while we are building our design system". This note records what it says, checks its library claims against official docs, and maps each practice onto Petawang's decisions. **Nothing here is decided.** Questions for the owner are collected at the end.

## The source

An X post by rico ([@_heyrico](https://x.com/_heyrico)), a product designer whose bio reads "agentic product design" ([acedesign.io](http://acedesign.io)), published on Sunday 1 November 2026 at 18:02 UTC: [x.com/_heyrico/status/2116953958279479760](https://x.com/_heyrico/status/2116953958279479760). The post's only text is a link to an X article, [Build the design system and skills your agent can follow](https://x.com/i/article/2116953952608731136). x.com refused an automated fetch (HTTP 402), so the full article text, code blocks and media were read from the public mirror [api.fxtwitter.com](https://api.fxtwitter.com/_heyrico/status/2116953958279479760) and cross-checked against [api.vxtwitter.com](https://api.vxtwitter.com/_heyrico/status/2116953958279479760). The article links to nothing outside X. It has a cover image (one sample app's sidebar in five states: collapsed, expanded, workspace menu open, "More" expanded, and a task list) and a 19-second video, captioned "A full screen, taken apart. Each section is a block with its own name and states". Only the video's preview frame was viewed: an analytics dashboard with a sidebar, an AI overview, stat cards, a chart and a live-events panel. Neither has alt text. Of the 19 replies, the 17 the mirror returned include none from the author, so there is no thread.

**What the post is, and isn't.** It is about making a design system that a coding agent (Claude Code) can follow: a stack of five layers, each written down. It doesn't mention React Aria, Tailwind, tailwind-variants, cva, render props, data attributes or testing. It builds on shadcn/ui. So most of this note is about tokens, documentation and agent instructions, not component code.

## The practices

### Tokens and theming

1. **Keep raw values ("primitives") in one file that every product reads.** Colours, type, spacing, radius, shadows and motion. They mean nothing on their own; they are "a palette you pick from later". (Article, §1 "Start with design primitives", with a CSS sample of `--gray-*`, `--blue-500`, `--font-*`, `--text-*` in px, `--space-*`, `--radius-*`, `--shadow-*`, `--ease-smooth`, `--duration-*`.)
2. **Put a note at the top of that file telling the agent to take values from it and never invent new ones.** The author found strays such as "a 13.5px font or a 10px gap that didn't come from anywhere". (§1.)
3. **Don't use primitives in components; they only feed the semantic layer.** (§1.)
4. **Name semantic tokens by job, not appearance.** "text muted", not "gray-500"; "status success", not "green". Each points to a primitive. The sample groups them as surface, text, action (including `--focus-ring`), status, layout (`--gap-inline`, `--padding-card`, `--radius-control`, `--radius-card`), elevation (card, popover, dialog) and motion (`--motion-hover`, `--motion-enter`, `--motion-panel`). (§2 "Define the semantic foundations".)
5. **Use status colours only when they mean something.** Green, amber and red only for a real event, never decoration. (§2.)
6. **Mark undecided values with a note telling the agent to ask first.** Otherwise "it tends to fill the gaps with reasonable guesses, and those guesses slowly become part of the product". (§2.)

Library check: in Tailwind v4, variables in a theme namespace become utilities, `@theme inline` is the documented way to point a theme variable at another variable, and `--color-*: initial` removes a whole default namespace ([tailwindcss.com/docs/theme](https://tailwindcss.com/docs/theme), sections "Theme variable namespaces", "Referencing other variables" and "Overriding the default theme"). The same page says to "use `:root` for defining regular CSS variables that shouldn't have corresponding utility classes". Its namespace table has `--ease-*` and `--animate-*` but no duration namespace, so the article's `--duration-*` would be plain CSS variables in a Tailwind project, not utilities.

### Component structure

7. **Start from an existing component set and build on top.** The author uses shadcn/ui and lists its full set grouped by job: actions, inputs, overlays, navigation, layout, data, feedback, and agent and chat. (§3 "Map the components".) Checked against [ui.shadcn.com/docs/components](https://ui.shadcn.com/docs/components) on 2026-11-06: the list matches the current catalogue, with two small differences. "form" is now a forms guide ([ui.shadcn.com/docs/forms](https://ui.shadcn.com/docs/forms)), not a component page, and the catalogue also has Data Table, Date Picker and Typography, which the article omits. shadcn/ui's own summary says it is "built with TypeScript, Tailwind CSS, and Radix UI primitives" ([ui.shadcn.com/llms.txt](https://ui.shadcn.com/llms.txt)). Its component URLs now redirect to `/docs/components/base/...`, which suggests a Base UI variant as well. **Not confirmed:** no page read states this.
8. **Add a "blocks" layer between components and screens.** A block is a small named section built from components (the article's examples: a run card, an approval panel, a task row). (§4 "Define the blocks".)
9. **Don't design blocks up front.** Design a few real screens, notice what you keep rebuilding, then promote it to a block. (§4.)
10. **Treat every screen as a stack of named blocks.** If a screen needs something no block can do, "slow down and ask if it really belongs". (§4, and the video caption.)

### State styling

11. **Document how each component looks in every state: hover, pressed, loading, empty, disabled and error.** (§3, as part of each component's notes.)

The article names the states but not how to style them. React Aria Components, Petawang's chosen library, exposes them as data attributes: "React Aria exposes UI states such as pressed, hovered, and selected using data attributes", and `className` and `style` also accept functions of the state ([react-aria.adobe.com/styling](https://react-aria.adobe.com/styling)). The React Aria Components source declares these attributes:
- Button: `data-hovered`, `data-pressed`, `data-focused`, `data-focus-visible`, `data-disabled` and `data-pending` ([Button.tsx](https://github.com/adobe/react-spectrum/blob/main/packages/react-aria-components/src/Button.tsx)).
- TextField: `data-disabled`, `data-invalid`, `data-readonly` and `data-required` ([TextField.tsx](https://github.com/adobe/react-spectrum/blob/main/packages/react-aria-components/src/TextField.tsx)).

So the article's "loading" corresponds to Button's `isPending`, which "disables press and hover events while retaining focusability, and announces the pending state to screen readers" ([react-aria.adobe.com/Button](https://react-aria.adobe.com/Button), "Pending"). Its "error" corresponds to `isInvalid` / `data-invalid` with `FieldError` ([react-aria.adobe.com/TextField](https://react-aria.adobe.com/TextField)). "Empty" has no attribute: it is a content state of a block, not a control state.

Tailwind v4 can target these without a plugin: a bare `data-*` variant checks that the attribute exists, so `data-pressed:bg-…` works ([tailwindcss.com/docs/hover-focus-and-other-states](https://tailwindcss.com/docs/hover-focus-and-other-states), "Data attributes"). React Aria also offers a plugin, `tailwindcss-react-aria-components`, which drops the `data-` prefix (react-aria.adobe.com/styling).

### Documentation

12. **For each component used, write down:**
    - when to use it, and when to use something else;
    - which variant is the default;
    - one good and one bad example from real code;
    - every state (as in practice 11).

    (§3.)
13. **Only document what exists.** "When I described a variant that wasn't built yet, the agent kept trying to use it." (§3.)
14. **Write rules: one short sentence, with the reason right after it, in a file the agent reads every time** (`CLAUDE.md` or `AGENTS.md`). The reason lets the agent handle cases nobody wrote down. The examples given:
    - "Use only one primary button per screen. If everything is important, nothing is."
    - "Show a status badge on every run card, even while it's running."

    (§5 "Set the rules and skills", Rules.)
15. **Write a rule when the agent gets something wrong:** what it did, what you wanted and why. (§5.)
16. **Write skills for one-off jobs, such as reviewing a screen.** Rules are always on; a skill loads only when its job comes up. "A good skill is clear enough that two people would follow it the same way." The sample `review-screen` skill (description "Use after building or changing a screen") does three things: it flags any raw value that isn't a token, checks that each block has loading, empty and error states, and checks that status text matches the real state. (§5, Skills.)

Library check, Claude Code docs:
- Practice 14: `CLAUDE.md` files are "loaded at the start of every conversation", and "the more specific and concise your instructions, the more consistently Claude follows them" ([code.claude.com/docs/en/memory](https://code.claude.com/docs/en/memory), "CLAUDE.md vs auto memory"). Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`, unless `CLAUDE.md` imports it (same page, "AGENTS.md").
- Practice 15: the same page advises adding to `CLAUDE.md` when "Claude makes the same mistake a second time" ("When to add to CLAUDE.md"). It also suggests keeping each file under 200 lines and moving instructions for part of the codebase into path-scoped rules in `.claude/rules/`, which load only when matching files are in use ("Organize rules with .claude/rules/").
- Practice 16: "skill descriptions are loaded into context so Claude knows what's available, but full skill content only loads when invoked", and project skills live in `.claude/skills/<skill-name>/SKILL.md` ([code.claude.com/docs/en/skills](https://code.claude.com/docs/en/skills)).

### What the source doesn't cover

It says nothing about file layout, styling libraries or variant tooling (tailwind-variants, cva, render props, data attributes), component API conventions (props, composition, controlled and uncontrolled, refs, className merging), accessibility or automated testing. The library notes under the headings above are this note's checks, not the article's.

## How this applies to Petawang

Petawang's stack: React 19, TanStack Router, Vite, Tailwind v4 (role-named `--app-*` variables mapped through `@theme inline` in `src/styles.css`), Biome and Vitest. Decided so far:
- React Aria Components for behaviour;
- code is the source of truth for tokens;
- money is passed as integer sen;
- `/showcase` (dev only) is the catalogue;
- tests sit next to each component;
- fonts are self-hosted, with a `font-numeric` token;
- icons come from Lucide;
- the first build is tokens and primitives only.

| # | Practice | Fit | Notes |
|---|---|---|---|
| 1 | One file of raw values | **Adapt** | `src/styles.css` is already the one file. It has no separate primitive layer: each `--app-*` variable holds a hex value directly, once per theme. Adding a primitive palette (for example `--ink-900`, `--teal-600`) under the role tokens is optional. See Q1. |
| 2 | "Use these values" note at the top | **Fits** | Extend the existing header comment: no raw hex, px or arbitrary Tailwind values such as `text-[13px]` in components. The header currently says "Source of truth for names and usage: the Petawang design system", which reads against the decision that code is the source of truth. See Q2. |
| 3 | Components never use primitives | **Fits** | Only the `@theme inline` names (`bg-interactive-primary`, `text-content-secondary`, …) become utilities, because the default colour namespace is reset. If primitives are added (Q1), keep them in `:root` outside `@theme` so they produce no utilities, as tailwindcss.com/docs/theme advises. |
| 4 | Role-named semantic tokens | **Fits, with gaps** | Colour, shadow (`shadow-overlay`) and type (`text-amount-row`, `text-title-sm`) are already role-named. Radius is named by size (`rounded-sm` to `rounded-xl`). Spacing uses Tailwind's default `--spacing` scale. There are no motion tokens beyond `--ease-standard`, and the showcase uses `duration-150`. The article's role names for layout (`radius-control`, `radius-card`, `padding-card`) and motion are the gap. See Q3. Elevation needs only one token, because our design reference says depth comes from surface colour and only overlays get a shadow (`docs/research/design-reference-summary.md`). |
| 5 | Status colours only with meaning | **Fits, already stricter** | `docs/brand.md` keeps signals on their own amber and blue and never uses error red or success green, so a measure never looks like a mistake or a prize. Worth stating as a rule with its reason (practice 14). |
| 6 | Mark undecided values | **Fits** | Candidates: the monospace font behind `font-numeric` (`--font-mono` is still a system stack and there is no `font-numeric` token yet), motion durations, and the spacing steps. `brand.md` already uses **Proposed**; use the same word in `styles.css` comments. Note that `brand.md` says Inter sets "every amount, with tabular figures", while the decision is a monospace font for dense amounts. See Q4. |
| 7 | Start from shadcn/ui | **Conflicts** | shadcn/ui is built on Radix UI; Petawang chose React Aria Components for behaviour. Its grouping by job still works as a checklist. Our first set covers actions (Button, Link), inputs (TextField, NumberField, Select, Checkbox, Switch, RadioGroup), overlays (Popover, Dialog or bottom sheet), layout (Card, Disclosure), feedback (InlineAlert) and support pieces (Icon, VisuallyHidden, ThemeSwitcher, the brand mark and wordmark). See Q5. |
| 8–10 | Blocks from real screens; screens as stacks of blocks | **Fits** | This matches "tokens and primitives first". The showcase's money and insight pieces (`TakeHomeHero`, `BreakdownList`, `Row`, `Signal`, `BenchmarkScale` in `src/showcase/`) are block candidates, to promote only once real screens repeat them. "Ask if it really belongs" fits the education-only line in ADR-0001. |
| 11 | Every state documented | **Adapt** | Map each state to React Aria: hover to `data-hovered`, pressed to `data-pressed`, focus to `data-focus-visible`, disabled to `data-disabled`, loading to `isPending` / `data-pending` (Button only), error to `isInvalid` / `data-invalid` with `FieldError`, selected to `data-selected`. Style them with Tailwind's built-in `data-*` variants; no plugin is needed (Q6). "Empty" belongs to blocks, not primitives. Add a showcase row per state. `src/styles.css` also has a global `:focus-visible` outline. **Not confirmed:** whether it always agrees with React Aria's `data-focus-visible`; check while building Button. |
| 12 | Usage notes per component | **Adapt** | Where they live is open. Agents read files, not the rendered `/showcase`. Options: a short doc comment at the top of each component file, a Markdown page per component, or showcase captions. See Q7. |
| 13 | Only document what exists | **Fits, with a risk** | `src/showcase/controls.tsx` holds mock components with variants (primary, secondary, tertiary) and inline classes. Its header says they will be replaced, and `docs/brief.md` calls the mocks reference only. An agent may still copy them. Mark them clearly, or move them out of the import path, once real primitives exist. |
| 14–15 | Short rules with reasons, added when the agent errs | **Adapt** | `CLAUDE.md` currently only configures agent skills. Rules ready to state with reasons: money as integer sen, no raw values, one colour of action, signals never red or green, one primary action per screen, and the voice rules in `brand.md`. They could go in `CLAUDE.md` or in a path-scoped `.claude/rules/design-system.md` for `src/**/*.tsx`. See Q8. |
| 16 | A review-screen skill | **Adapt** | A project skill at `.claude/skills/review-screen/SKILL.md`. Beyond the article's three checks, it could check that every figure shows its source and date, that signal wording follows `brand.md`, that projections start with their condition (ADR-0003), that every amount comes from integer sen, and that the component's vitest-axe test passes. It would sit next to the installed `mattpocock-skills` skills. See Q8. |

### Questions for the owner

1. **Primitive layer.** Add a primitive palette under the role tokens, as the article does, or keep each role token holding its own hex value per theme, as now?
2. **Source of truth wording.** The `src/styles.css` header and `docs/brand.md` ("The spec: the Petawang design system") point to the external design system, but the decision says code is the source of truth. Should the comment and `brand.md` be updated to say so?
3. **Role-named radius, spacing and motion.** Rename or add radius tokens by role (`rounded-control`, `rounded-card`), add spacing roles, and add motion tokens? Tailwind v4 has no duration namespace, so durations would be plain variables or arbitrary values.
4. **Numbers font.** `brand.md` says Inter with tabular figures for every amount; the decision says a monospace font via `font-numeric` for dense amounts. Which amounts use which, and which monospace font?
5. **shadcn/ui.** The post's standard starts from shadcn/ui, which conflicts with React Aria Components. Is the post's standard meant as method only (layers, documentation, rules, skills), with React Aria kept?
6. **Tailwind plugin.** Use plain `data-*` variants (no new dependency) or add `tailwindcss-react-aria-components` for the shorter state names?
7. **Where component notes live.** In the component file, in a Markdown page per component, or in the showcase?
8. **Where rules and the skill live.** Rules in `CLAUDE.md` or in `.claude/rules/`, and should the `review-screen` skill be written now or once the first screen exists, as the article suggests?

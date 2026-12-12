# Making llms.txt's prefilled links hard to get wrong

Researched 2026-12-10, after an assistant built `/go/salary?gross=8000&age=25` (a query, not a fragment) and the person got an empty form. **Research only:** no source, config, test or `llms.txt` wording was changed. The Prefilled links section is locked word for word by `tests/answer-files.test.ts` as tested on #131, and Atif decided on 2026-12-10 to make no draft changes ([P] `ai-results/summary.md`). Everything below is a proposal for him to decide on.

## The short answer

- **The format is right; the text doesn't stop the most likely mistake.** It never shows the wrong form, its start addresses end in `#…`, which is easy to drop, and the `#` rule appears once, in prose. An assistant that skims, or a fetch tool that summarises the file before the model sees it, falls back on the web's default: `?key=value`.
- **A query link reaches Cloudflare.** A fragment never does. `_redirects` passes the query through: `/go/salary?gross=8000&age=25` gets a 302 to `/salary?gross=8000&age=25`, checked live. Nothing on the page reads `?`, so the form is empty.
- **Cheapest fix (recommended now):** reword the section so the `#` can't be missed. Give a full link template first, say "`#`, not `?`" with the broken form shown, and add one worked example with its figures. Generate those figures at build time from the link's own text, through `readLink` and `breakdown`, so they can't drift. Then re-run the two AI test kits.
- **A `?` fallback on the page is possible and small, but it's a privacy decision, not a bug fix.** By the time the page could read a query, the figures have already been sent to Cloudflare's edge. Under today's config Petawang stores none of it. But Logpush is now open to Free plans, and its HTTP requests logs carry the query. Reading the query would also need the page to clear it from the address. Atif should decide this, recorded against ADR-0002. Don't advertise it in `llms.txt`.
- **Commitments makes this more pressing.** Its links are longer, repeat keys and put `:` in values. The current reader keeps only the first value of a repeated key, and there are no `/go/commitments` redirects yet.

## Sources and how they're cited

| Tag | Source |
|---|---|
| **[R]** | This repo as checked out on 2026-12-10: `answer-files.ts` (`llmsTxt`, `prefilledLinks`, `answerFileContents`), `src/prefill/link.ts`, `src/prefill/useLinkArrival.ts`, `src/salary/SalaryScreen.tsx`, `src/breakdown/index.ts`, `src/seo/rules-file.ts`, `src/design-system/lib/money.ts`, `public/_redirects`, `public/_headers`, `wrangler.jsonc`, `worker/not-found.js`, `tests/answer-files.test.ts`, `docs/adr/0002-data-stays-on-device.md`. |
| **[P]** | Project files: `prefilled-links/ai-test-kit.md`, `prefilled-links/ai-results/*.md` (summary, chatgpt, gemini, claude, perplexity), `commitments-form/llms-commitments-draft.md`, `commitments-form/ai-test-kit-commitments.md`, `commitments-form/ai-results/chatgpt.md`. |
| **[L]** | `curl` against `https://finance.alserembani.com`, 2026-12-10 14:51 UTC: `/llms.txt`, and `HEAD` on `/go/salary?gross=8000&age=25` and `/go/salary#gross=8000`. |
| **[F]** | WHATWG Fetch Standard source, `whatwg/fetch` `fetch.bs` on `main` (raw.githubusercontent.com, ETag `d45e806f…`), fetched 2026-12-10. |
| **[CF]** | `cloudflare/cloudflare-docs` at `46ccba2f3f0a1f12fbb73ddb8a548f7079c52f28` (2026-12-10). Paths are under `src/content/`. The same text was also returned by the Cloudflare docs search tool. |
| **[CS]** | `cloudflare/workers-sdk`, `packages/workers-shared/asset-worker/src/handler.ts` on `main`, fetched raw on 2026-12-10. The commit hash wasn't available (the GitHub API was blocked). |
| **[A]** | Anthropic, "Web fetch tool", `platform.claude.com/docs/en/agents-and-tools/tool-use/web-fetch-tool`, fetched 2026-12-10. |
| **[X]** | A throwaway script in `/tmp` (not in the repo) that loads `src/breakdown` through Vite with `json-pick`, as `loadRules` does, run with Bun on 2026-12-10. |
| **[W]** | Web search excerpts only. llmstxt.org couldn't be opened from this session (`ENOTFOUND`), so these lines are unverified. |

**Not reached:** this session's network blocked llmstxt.org, rfc-editor.org and ietf.org (RFC 3986, RFC 9110), html.spec.whatwg.org and url.spec.whatwg.org, developers.cloudflare.com (covered by [CF]), and OpenAI's and Google's documentation. Claims that rest on those are marked **unverified**. To close them, allow those hosts and re-read.

## 1. What llms.txt says about link building

**What the proposal covers [W, unverified].** The search excerpts describe the format as follows:

- An H1 with the name, which is the only required part.
- An optional blockquote summary and free text.
- H2 sections holding "file lists": `[name](url)`, then optionally `: notes`.
- An `Optional` section for secondary links.

The excerpts also describe a **v2** (changes page dated August 2026) with these changes:

- It adds discovery links: `rel="alternate" type="text/markdown"` and `rel="describedby"` pointing to the covering llms.txt, as a `<link>` or a `Link:` header.
- It accepts both `.md` URL forms.
- It defines how files in subpaths apply.
- It drops the special mechanical meaning of `Optional`.

None of the excerpts mention URL templates, query or fragment parameters, or worked examples.

**What that means for Petawang.** The proposal offers no convention for "how to build a link", so the Prefilled links section is free prose. That's allowed, since the format permits free text. But no consumer will treat it specially, and an assistant reads it the way it reads any instructions. So the guidance has to work on its own: short, early, redundant where the risk is, with complete examples. Its H2 is also not a file list. That is harmless, but a strict parser may skip it. **Unverified:** whether v2 changed any of this. Re-read llmstxt.org once the host is allowed.

**The current section [R][L].** The live `/llms.txt` matches `prefilledLinks()`:

- The `#` rule is stated once, in the first paragraph: "Put what they told you after the `#`…".
- The start addresses are written `…/go/salary#…`.
- A key table follows.
- Three examples with full links.
- Then what to tell the person.

There's no negative example, no link template with placeholders, and nothing that says what a `?` link does.

## 2. Fragments, queries and the redirect

| Claim | Verdict | Evidence |
|---|---|---|
| The fragment is never sent to the server. | **Confirmed for Cloudflare's side; RFC text unverified.** Cloudflare's redirects doc says "fragments are evaluated by your browser and not Cloudflare's network". RFC 3986 §3.5 is the usual citation for this but couldn't be opened here. | [CF] `docs/workers/static-assets/redirects.mdx:40`; [F]: request URLs are serialized with *exclude fragment* in the spec's length and reporting steps (`fetch.bs` around lines 2493, 7448) |
| After a redirect whose `Location` has no fragment, the browser keeps the original fragment. | **Confirmed.** The *location URL* steps say: "If *location* is a URL whose fragment is null, then set *location*'s fragment to *requestFragment*", and HTTP-redirect fetch passes the request's current URL's fragment in. Navigations go through Fetch. | [F] `fetch.bs` around lines 2828–2835 and 5976; Atif checked this in a browser; [P] E1 in `chatgpt.md` |
| Petawang's `/go/` 302 sends no fragment and keeps the query. | **Confirmed live.** `/go/salary?gross=8000&age=25` gets `302`, `location: /salary?gross=8000&age=25`, `cache-control: no-store`. `/go/salary#gross=8000` gets `302`, `location: /salary`. | [L] |
| Cloudflare `_redirects` keeps the request's query when the destination has none. | **Confirmed in code.** For a same-origin destination, `Location` = destination path + (`destination.search \|\| search`) + destination hash. So the request's query is used unless the rule names its own. The docs say only that a destination "can include fragments, query strings". | [CS] `handler.ts` `handleRedirects` (around lines 1168–1230); [CF] `redirects.mdx:44` |
| Nothing on the page reads `?`. | **Confirmed.** The link reader takes only the hash. The arrival hook and the Salary screen keep `location.search` as they found it when they clear the hash. | [R] `link.ts` `readLink(hash)`; `useLinkArrival.ts:61–72`; `SalaryScreen.tsx:138` |

**What AI tools do with fragments.** Only Anthropic's own document was reachable.

- **Anthropic web fetch [A]:**
  - It fetches only URLs that "have previously appeared in the conversation". It "cannot fetch URLs that appear only in Claude's own output", and the error code for that is `url_not_in_prior_context`. So an assistant can't fetch a link it just built to check it.
  - It "does not support websites dynamically rendered with JavaScript". So even a fetched Petawang page would show no figures.
  - It rejects URLs over 250 characters (`url_too_long`).
  - The doc says nothing about fragments.
- **OpenAI and Google: unknown.** Their docs were blocked. One observation is on record [P]: in ChatGPT's chat interface, every link gained `?utm_source=chatgpt.com` before the `#`, and those links worked through the 302.
- **Gemini [P]** built all ten links correctly. It also worked out its own figures and gave an "on track" verdict.

**Why an assistant writes `?`.** This is judgement, not a source. Query strings are how almost every prefill and search link on the web works, and the section asks for the unusual form without warning against the usual one. Both test kits pasted the section into the chat whole ([P] `ai-test-kit.md`, Message 1), so they tested an assistant that had read every word. They didn't test one that fetched `/llms.txt` itself, or read a summary of it. Which assistant built the `?` link, and how it read `llms.txt`, isn't recorded (see open questions).

## 3. If the page also read `?query`: what Cloudflare would see and keep

A query link sends the figures to Cloudflare whether or not Petawang reads them. The questions are what gets kept, and whether honouring the query makes that worse.

| Place | Sees the query? | Kept under today's config? | Evidence |
|---|---|---|---|
| `_redirects` 302 and the static asset response | Yes, on the request line | Not by Petawang. Static asset requests and redirects are answered without running the Worker script: a matching redirect is a response, so the router serves assets. | [CS] `handler.ts` `canFetch` and `handleRedirects` (inference from code); [CF] `docs/workers/static-assets/billing-and-limitations.mdx:14–16` |
| Workers Logs | Only for requests that run the script; `request.url` there includes "any query string, after redaction" (redaction is by parameter name; `gross` wouldn't match) | No: `"observability": { "enabled": false }`, and `/salary` doesn't run the script anyway | [CF] `docs/workers/observability/logs/workers-logs.mdx:22, 234, 241–249`; [R] `wrangler.jsonc` |
| `wrangler tail` (real-time logs) | Only for script runs; works without Workers Logs | Nothing is stored ("Real-time logs does not store Workers Logs"); only while someone is watching | [CF] `docs/workers/observability/logs/real-time-logs.mdx:85, 111` |
| Zone analytics | The Pro+ HTTP Traffic view can filter by "Query string" | The Free plan shows requests, bandwidth, visitors and countries only | [CF] `docs/analytics/account-and-zone-analytics/zone-analytics.mdx:47–86` |
| Logpush (HTTP requests logs, `ClientRequestURI`) | Yes | **Off unless someone turns it on.** Since 2026-09-30 it's available on Free through self-service, paid by usage | [CF] `changelog/logs/2026-09-30-logpush-usage-based-pricing.mdx`; `docs/logs/logpush/index.mdx` (Availability); `docs/logs/logpull/understanding-the-basics.mdx:48` |
| Instant Logs, Logpull | Yes | Not on Free (Business+ and Enterprise only) | [CF] `docs/logs/instant-logs.mdx:17`; `docs/logs/logpull/index.mdx:13, 29` |
| Referer to other sites | Would carry it | No: `Referrer-Policy: no-referrer`, and the CSP allows no other origin | [R] `public/_headers` |
| Browser history, the address bar, screenshots | Yes | Until the page clears it. Today it never does (it clears only the hash) | [R] `useLinkArrival.ts` |

**So:**

- Honouring `?` doesn't change what has already been sent. Under the current account settings, nothing at Cloudflare keeps it for Petawang.
- The risk is one setting away. Logpush on the Free plan would put salaries in log files, and `llms.txt`'s promise ("Nothing after the `#` is sent to Petawang") would still be true while the query was being logged.
- A Worker-side fix fares worse. That means making `/go/*` run the script (`run_worker_first`) to turn `?` into `#` in the `Location`. Script runs are what Workers Logs records. On the Free plan, `run_worker_first` routes get 429s once the daily request allowance is used up ([CF] `billing-and-limitations.mdx:18`). And `_redirects` isn't applied to requests the script serves ([CF] `redirects.mdx`, caution).

## 4. Worked examples with their figures

**Would they help?** Partly. This is judgement from [P], not a measured result.

- **For:** an example with its figures shows the assistant what Petawang does with the link and what the person will see. That is the one thing it can't find out itself (§2: it can't fetch its own link, and the page needs JavaScript). It also gives a check that's hard to fake: open this link and you'll see these figures. Gemini worked out "rough" figures of its own on P1, P6 and P7 [P].
- **Against:** an assistant may quote the example's figures for someone else's salary, or skip the link. Every figure in `llms.txt` would also have to stay exact through new years of rules.

**One example is enough, on Salary only.** Your map's figures are projections (ADR-0003). In a file that assistants quote, they read as a forecast. Leave them out.

**How to keep it from drifting [R][X].**

- `answerFileContents` already holds the rules module that `loadRules` reads through Vite with `json-pick`. `src/seo/rules-file.ts` already imports from `src/breakdown` and `formatRinggit`.
- A new export there, say `linkExample(hash)`, would:
  - read the example's own link text with `readLink`;
  - turn the link's values into `Details` and `Options`, with the defaults for anything the link leaves out;
  - call `breakdown()`, and format each amount with `formatRinggit`.
- `prefilledLinks` would then take the result as an argument. The link and its figures come from one string, so they can't disagree, and a new year of rules updates the figures in the next build.
- **Tests:** the word-for-word test in `tests/answer-files.test.ts` would build its expected figure lines the same way, as it already does for the years row. A second test would check that the figures in the file equal `breakdown(readLink(example))`.
- The script for this note produced, for the first existing example (`gross=8000&age=30&status=married&spouse=working&kids=2`, 2026 rules, defaults otherwise):
  - EPF RM 880.00
  - SOCSO RM 74.40
  - EIS RM 11.90
  - PCB RM 450.83
  - Total deductions RM 1,417.13
  - Take-home RM 6,582.87

  Figures like these would be generated, not typed.
- **Wording:** label them "what the page shows", not as the assistant's answer. Add "Don't reuse these figures for anyone else; give them their own link." `formatRinggit` writes a no-break space after "RM". That's fine in plain text, but the test should build its expected string with `formatRinggit` rather than type it.

## 5. The Commitments draft

The draft was tested on #194 with 35/35 links right ([P] `llms-commitments-draft.md`). It adds `/go/commitments` with `loan`, `card`, `bnpl` and `pay` keys.

- **Repeated keys.** "Commitment keys can repeat… up to 20". Today's `pairs()` keeps "the first value of each known key; a later duplicate is ignored" ([R] `link.ts`). The reader needs a list-valued path for these keys. Any `?` fallback would need the same thing (`URLSearchParams.getAll`).
- **`:` inside values** (`loan=car:706.70`). This is fine in a fragment, and `decodeURIComponent` leaves it alone. Assistants that percent-encode it (`car%3A706.70`) would still decode correctly through `decode()`.
- **Length.** The draft's first example is 135 characters. Twenty lines at about 23 characters each, plus salary keys, stays under the reader's 1,000-character cap ([R] `MAX_LENGTH`). Long links make a dropped or replaced `#` likelier and harder for a person to spot. Anthropic's fetch tool rejects URLs over 250 characters, though an assistant shouldn't be fetching these anyway (§2).
- **Redirects.** `_redirects` has `/go/salary`, `/go/map` and their `ms/` twins only, "so any other /go/ address is a 404" ([R]). `/go/commitments` and `/go/ms/commitments` must ship with the page.
- **The rewording should cover both sections at once.** If the `#` warning and template live in the shared intro, Commitments inherits them, and its "####" examples can carry figures too. These would be what's left after commitments, DSR and NDI, generated the same way once the Commitments calculation exists.
- **Advice.** ChatGPT added consolidation tips and quoted PIDM's 30–40% as "suggests keeping" around a correct link ([P] commitments `chatgpt.md` C8). The draft already says not to. Worked figures for DSR would raise the stakes. A DSR figure in `llms.txt` must not read as a threshold (CLAUDE.md: rules of thumb never shown as a signal).
- **Retest together.** Both kits paste both sections. One re-run of each kit, with a new prompt or two that tempt the `?` form, covers both.

## Options

| | What | Cost | Fixes the `?` link? | Privacy |
|---|---|---|---|---|
| **A** | Rewording only:<br>- a full link template first (`https://finance.alserembani.com/go/salary#gross=<monthly ringgit>&age=<years>`)<br>- a "Use `#`, not `?`" line that shows `/go/salary?gross=8000` and says it opens an empty form<br>- full links, not `#…`, in the start-address list<br>Re-run both kits. | Small: `prefilledLinks()`, its test, a retest | Makes it less likely | No change |
| **B** | A, plus one generated worked example with its figures (§4) | Small to medium: one export in `rules-file.ts` and two tests | Less likely; also gives assistants exact figures to point to | No change |
| **C** | B, plus a page-side fallback: when there's no link in the hash, read known keys from `location.search`, ignoring `utm_*` and other unknown keys. Treat them as the link, then clear them from the address with the hash. Not mentioned in `llms.txt`. | Medium: `readLink` input, `useLinkArrival` clearing, tests, an ADR-0002 note | Yes, for links already sent | The figures were already sent; reading them adds nothing at Cloudflare, but it makes a leaky link look fine to the person |
| **D** | A Worker on `/go/*` that rewrites `?` into `#` in the 302 | Medium, plus Worker runs and Free-plan 429 risk | Yes | Worse: the script runs on each such request, and turning observability on later would log the figures |
| **E** | Do nothing (the decision of 2026-12-10) | None | No | No change |

`llms.txt` and these keys aren't shown to people, so the English and Malay rule doesn't apply to A or B. Under C, any note the page shows about the link would need both languages.

## Recommendation

**Do B now, with the Commitments section and in the same retest.** Add two prompts to each kit that tempt the `?` form, for example "give me a link with my details as URL parameters". Also run one test where the assistant fetches the live `/llms.txt` itself instead of having it pasted.

**Hold C for Atif's decision, recorded against ADR-0002.** If he wants it, keep it out of `llms.txt`, clear the query from the address at once, and keep Logpush off for this zone. Leaving out a Logpush job is the one setting that keeps "nothing kept" true. **Don't do D.**

## Open questions for Atif

1. **Which assistant built the `?` link, and how did it get the instructions?** Did it fetch `/llms.txt`, read a summary, or have the text pasted? Was it in a chat app, an agent or a browser extension? This decides whether rewording reaches the failure.
2. **Is the "kept as tested" lock open again?** The section can change only with a retest (#131 and #194 kits).
3. **Worked figures in `llms.txt`:** yes or no? If yes, Salary only, and a single example, as proposed?
4. **A `?` fallback (C):** do you want links already sent with `?` to work? If so, should the page say anything to the person? For example, that this link carried their figures in a part of the address that is sent.
5. **Logpush:** confirm no Logpush job exists or is planned for this zone. Should ADR-0002 say so, given Free plans can now turn it on?
6. **llms.txt v2 discovery** (`rel="describedby"` link to `/llms.txt` from each page): worth a look once llmstxt.org can be read and the spec checked? Unverified here.

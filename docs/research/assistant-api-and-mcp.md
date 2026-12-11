# An interface for assistants: a JSON endpoint, a remote MCP server, or neither

Researched 2026-12-10, because the owner is now open to MCP ("no MCP for now" was the earlier answer) and most features are in place. **Research only: no code, config, ADR, `llms.txt` or wording has been changed. The experiments ran on a throwaway copy in `/tmp`, never in the repo, and nothing was deployed.**

The short answer: **yes, it can be done on the Free plan without making the privacy promise false, but only if the promise is split in two and a new ADR says so.** The calculator already runs in a Worker unchanged, apart from one build step: a stateless MCP tool built on it answered both the old and the new MCP protocol in `wrangler dev`, at about 0.15 ms of compute a call. What makes the design work:

- **POST only.** Cloudflare's zone analytics keep the query string with the client IP for at least 31 days on every plan, so figures must never go in a URL. The body isn't kept.
- **No bindings, no logs, no `console`.** Workers Logs are already off.
- **New wording that keeps two cases apart:** what someone types into Petawang (still never sent) and what an assistant sends Petawang's tool (worked out and forgotten).

MCP is the part assistants can actually use. Claude's web fetch can't call an address the model built itself, and a POST endpoint is out of reach of any fetch tool, so a JSON API only serves developers.

**Recommendation:** build one shared core, then an MCP server with only `calculate_salary`. Hold the public JSON API and the retirement-projection tool until the salary tool has been tested with real assistants. Keep the prefilled links (`/go/…#…`) as the default, fully local path. WebMCP is the only option that keeps the calculation on the device, but it is still an origin trial, and WebKit opposes it. Wait.

## Sources and how they're cited

| Tag | Source |
|---|---|
| **[R]** | This repo as it stands (2026-12-10). Paths are from the repo root. |
| **[H]** | [`cloudflare-workers-hosting.md`](cloudflare-workers-hosting.md), the earlier research, for facts it already established. |
| **[D]** | `cloudflare/cloudflare-docs` at commit `46ccba2f3f0a1f12fbb73ddb8a548f7079c52f28` (2026-12-10). Paths are under `src/content/`. |
| **[G]** | Cloudflare's GraphQL Analytics API, read through the owner's Cloudflare connection on 2026-12-10. It was a schema introspection of `ZoneHttpRequestsAdaptiveGroupsDimensions` only, with no zone data read. |
| **[M]** | `modelcontextprotocol/modelcontextprotocol` at commit `8ac6f19d8ba53dde4860021ab9e7f3e1187f120f` (2026-12-08): the spec (`docs/specification/2026-07-28/`), the schema and the blog. |
| **[T]** | `modelcontextprotocol/typescript-sdk` at commit `afbf9de8303246c7af7a60fa5baa5c85fe6e20db` (2026-12-08), `@modelcontextprotocol/server` 2.5.0. |
| **[C1]** | Claude Help Center, "Getting started with custom connectors using remote MCP" (support.claude.com article 11175166), read 2026-12-10 ("Updated this week"). |
| **[C2]** | Anthropic Software Directory Policy (support.claude.com article 13145358), dated 2026-10-27. |
| **[C3]** | Claude API docs, "Web fetch tool" (platform.claude.com), read 2026-12-10. |
| **[O]** | OpenAI's developer docs (developers.openai.com). **Not reachable from this session** (the host isn't on its network allowlist). What's cited came through web-search summaries of those pages, so it is marked *unconfirmed*. |
| **[W]** | `webmachinelearning/webmcp` at commit `1fb314bc5a3c1acdacc9ee43791354432b897941` (2026-12-10): `index.bs` and `implementation-status.md`. |
| **[P]** | `WebKit/standards-positions` (`summary.json`, 2026-12-07) and `mozilla/standards-positions` (`activities.yml`, 2026-11-19). |
| **[E1]–[E5]** | Local experiments: wrangler 4.170.0, Vite 8.4.2 and `@modelcontextprotocol/server` 2.5.0 in `/tmp/pw-exp`, with copies of `src/breakdown`, `src/projection`, `docs/research/data` and `json-pick.ts`. See [Experiments](#experiments). |

Blink-dev and chromestatus.com couldn't be opened from this session (not on its network allowlist). The Chrome facts come from the WebMCP repo's own status page [W], and anything beyond that is marked *unconfirmed*.

## 1. Can the calculation run in the Worker?

**Yes, with a pre-build.** `src/breakdown` and `src/projection` are plain TypeScript. They use no DOM and no browser APIs, money is whole sen, and the data comes in as JSON imports [R]. There is one snag, which is the Vite-only import:

- `src/breakdown/data.ts` imports two parts of JSON files with `?pick=` (`socso-act4-2026.json?pick=phases.0` and `socso-config.json?pick=years.2026.periods.2.nonEmploymentInjury.keyDates`), which only the repo's Vite plugin `json-pick.ts` understands [R].
- Wrangler's own bundler (esbuild) drops the query and fails with "No matching export … for import `bands`" [E1]. Wrangler can't take custom esbuild plugins, so the Worker can't be bundled from `src/` directly.
- **Fix:** build the Worker entry with Vite (an SSR build with `ssr.target: "webworker"`, `noExternal: true` and the same `jsonPick()` plugin). Point `main` at the output, which Wrangler then uploads as it is. That worked: 23 modules, 140 KB, and a dry-run upload of 24 KiB gzip [E1]. The same build must also run `lawOnlyBundle()`, so that the Worker can't carry a proposal either (CLAUDE.md, "Budget 2027"; `answer-files.ts` [R]).
- **Alternative:** the Cloudflare Vite plugin builds the client and the Worker in one Vite run. It would change how `vite.config.ts`, `dist/` and the deploy fit together, so it's a bigger change than a second build config. It's not needed.
- `src/prefill/link.ts` (the prefilled-link reader, whose keys and limits an assistant interface should reuse) imports `SAVINGS_NOW_MAX` from `src/salary/storage.ts`. Moving that constant, or checking that `storage.ts` touches no `window` at import, is a small part of the core ticket [R].

**Size and CPU.**

- **Calculation alone:** breakdown plus projection took **0.148 ms per call** in Node 22 (2,000 calls) [E2].
- **With the MCP SDK and zod** (minified): 408 KB, or an upload of 117 KiB gzip [E3].
- **Free-plan limits:**
  - 10 ms CPU per request, 100,000 requests a day (resetting at midnight UTC), 1 s startup, 64 MiB Worker size ([D] `docs/workers/platform/limits.mdx`);
  - an isolate that "infrequently" runs over is tolerated (`partials/workers/isolate-cpu-flexibility.mdx`).
- **Not measured:** first-request schema compilation in production. Check it once deployed. The SDK ships a "Cloudflare Workers shim" with a schema warm-up ([T] `packages/server/CHANGELOG.md`, 2.5.0).

**Routing: no `run_worker_first` needed.**

- **What the current config does:** with a `main` script, `not_found_handling: "404-page"` and a compatibility date after 2025-04-01, any request that matches no file and isn't a page navigation already runs the Worker [H §2].
- **Tested [E4]:**
  - `POST /mcp` and `POST /api/salary` reached the Worker, and so did a plain `GET /api/salary`;
  - a browser navigation to `/api/salary` got `404.html` with a 404;
  - a navigation `POST` got 405 from the asset server;
  - `/assets/missing.js` still got the script's plain 404.
- **Why not add it anyway:** listing `/api/*` and `/mcp` in `run_worker_first` would also work, but an array there turns off the navigation check for every path. That brings back the year-cached `404.html` for missing `/assets/` files, which ADR-0006 avoids (ADR-0006, #31/#33 amendments [R]; [D] `docs/workers/static-assets/routing/single-page-application.mdx`).
- **One condition:** no file may ever exist at `/mcp` or under `/api/`. A test in `e2e/headers.spec.ts` can guard that.

**What changes in the config.**

- `main` moves from `worker/not-found.js` to the built entry, which routes `/mcp` (and `/api/salary`) and keeps the current not-found logic for the rest.
- `e2e/headers.spec.ts` asserts `main` is `worker/not-found.js`, so it changes with ADR-0006 [R].
- `observability` stays `{ enabled: false }`. No bindings are added, except possibly the rate limiter (§3.6).
- `zod` moves from `devDependencies` to `dependencies`. The SDK uses `zod/v4`, and the repo already pins 4.6.7 [R].

Server rendering the SPA was judged too big earlier and isn't needed here: the Worker returns JSON only, and the pages stay static files.

## 2. Privacy: what Cloudflare records, and what ADR-0002 needs

### 2.1 Today

No request carries a figure:

- **Prefilled links** put the figures after `#`, which the browser never sends (`public/_redirects` comment; `answer-files.ts` `prefilledLinks` [R]).
- **Page loads** carry no input.
- **`/llms.txt`** says outright: "Petawang works out every figure in the browser and sends nothing anywhere, so there is no calculation endpoint to call" [R]. That sentence has to change if an endpoint ships.

### 2.2 Who sees the figures with an endpoint

For MCP, the person has already told the assistant their figures. The assistant's provider then calls Petawang from its own cloud: "Claude connects to your remote MCP server from Anthropic's cloud infrastructure", for every Claude client including Desktop [C1]. So the request's IP address is the provider's, not the person's. The new recipients are **Cloudflare** (the edge and the Worker) and **Petawang's code**.

### 2.3 What Cloudflare records for a Worker on the Free plan with observability off

| Record | Free plan? | Holds | Kept | Source |
|---|---|---|---|---|
| Workers Logs (invocation logs, `console` output) | Yes, but **off** in `wrangler.jsonc` | Request, response, logs | 7 days when on | [D] `docs/workers/observability/logs/workers-logs.mdx` |
| Real-time logs (`wrangler tail`, dashboard **Live**) | Yes, and **works with Workers Logs off** | `event.request` with `url`, `method`, `headers`, `cf`, plus `console` logs and exceptions. **No body** in the documented event shape. | Not stored: only while an account member has a session open (up to 10 at a time) | [D] `logs/real-time-logs.mdx` ("Limits", example JSON) |
| Workers Trace Events Logpush | **No** (Workers Paid) | Request metadata, logs, exceptions | Destination's | [D] `logs/logpush.mdx` |
| Tail Workers | **No** (Paid and Enterprise) | Same as tail | Yours | [D] `logs/tail-workers.mdx` |
| Worker metrics | Yes | Invocation counts, errors, CPU and duration | 3 months | [D] `docs/workers/observability/metrics-and-analytics.mdx` |
| **Zone HTTP analytics, `httpRequestsAdaptiveGroups`** | **Yes, on every plan** | Dimensions include `clientIP`, `clientRequestPath`, **`clientRequestQuery`**, `clientRequestQueryParameterNames`, `userAgent` and `clientRequestReferer`. **No body field.** Adaptive, so sampled. | **At least 31 days** | [G]; [D] `docs/analytics/graphql-api/limits.mdx` |
| Security events, `firewallEventsAdaptive` | Yes | `clientIP`, `clientRequestPath`, `clientRequestQuery`, user agent, for requests a security rule acted on (such as a rate-limiting block) | At least 31 days | [D] `analytics/graphql-api/limits.mdx`, `getting-started/execute-graphql-query.mdx` |
| Logpull, Instant Logs | **No** (Enterprise; Business and above) | Full request logs | — | [D] `docs/logs/logpull/index.mdx`, `logs/instant-logs.mdx` |

**Consequences for the design:**

- **Figures only in a POST body, never in a URL.** A `GET /api/salary?gross=8000&age=25` leaves the query in zone analytics for 31 days or more, next to the caller's IP. Nothing on the Free plan stores a body. MCP is POST-only by design ([M] `basic/transports/streamable-http.mdx`, "Sending Messages"). A JSON API should answer `GET` with 405 and say "POST" in its docs. A client that sends a query anyway still gets recorded, which can't be prevented from the server, so the docs must never show a GET example.
- **No `Mcp-Param-*` headers.** The 2026-07-28 transport lets a tool mirror arguments into `Mcp-Param-{Name}` headers with `x-mcp-header`. Petawang's tools must not use it, because headers are in the tail event ([M] `streamable-http.mdx`, "Custom Headers from Tool Parameters").
- **Nothing that persists.** No KV, D1, R2, Durable Object or Analytics Engine binding. No `console.*` (tail would show it). Pass a no-op `logger` to the SDK: version 2.5.0 logs to `console` when none is given, and its OpenTelemetry option stays off ([T] `packages/server/CHANGELOG.md`). Errors say what was wrong ("age must be 15 to 99") without echoing the value.
- **`Cache-Control: no-store`** on every response, and no CORS header. `_headers` doesn't apply to Worker responses, so the code sets them itself ([H §3]). Browsers on other sites then can't call it. Assistants call from servers, so they don't need CORS.
- **Residual exposure to state in the ADR:**
  - a Cloudflare account member running `wrangler tail` sees URLs and headers, though never a POST body;
  - Cloudflare processes every request as Petawang's host;
  - the assistant provider holds the conversation under its own terms.

  Whether the PDPA treats this transient processing differently from "no server at all" is a lawyer's question. ADR-0002 already leaves one open.

### 2.4 What ADR-0002 needs

ADR-0002's first consequence reads: "Any future feature that sends a user's figures off the device (… AI calls …) needs a new decision first" [R]. So the new decision is required, not optional.

Write it as a **new ADR that amends ADR-0002** and doesn't supersede it, because the app's promise stands unchanged. Suggested content:

- **Scope.** Only figures an assistant sends to Petawang's tool or endpoint. The app in the browser still sends nothing, and the CSP's `connect-src 'self'` and the rest of ADR-0006 stay as they are.
- **The guarantees** from §2.3: POST only, no bindings, no logs, no `console`, `no-store`, no CORS, no echo in errors, observability off, a test that fails if any of these change.
- **The residuals** from §2.3, named plainly.
- **Review.** Any later change that stores or logs anything needs another decision.
- **ADR-0006 amendments:** `main` and the build change; Worker responses set their own headers.
- **Free plan.** The daily cap is the cost ceiling (§3.6).

### 2.5 Wording for people

- **Keep the privacy line.** "What you enter stays on this device. Petawang doesn't send it anywhere." [R] (`src/seo/brand.ts`) stays true: it's next to inputs on Petawang's own pages.
- **Add a separate, plainly worded section** to `/about`, `llms.txt` and the privacy page that directories require (§3.4). An English draft, for the brand review:
  > If you ask an AI assistant to use Petawang's calculator tool, the assistant sends Petawang the figures you gave it. Petawang works out the breakdown, sends it back and keeps nothing: no record of the figures, no logs, no account. What you type into Petawang's own pages still never leaves your device.
- **Change `llms.txt`'s "no calculation endpoint" sentence** at the same time.
- **Ship it in both languages.** CLAUDE.md requires every new string in English and Malay in the same change, with the Malay written from the meaning (brand.md's Malay voice). That covers the About section, the privacy page, `llms.txt` (already built with a Malay part), and any text the tool returns (§4).

## 3. MCP

### 3.1 Spec version and transport

- **Current revision:** 2026-07-28, marked "(latest)" in the docs nav and announced as GA on 2026-07-28 ([M] `docs/docs.json`; `blog/content/posts/2026-07-28-spec-ga/index.md`).
- **What changed:** the protocol is now **stateless**. No `initialize` handshake, no `Mcp-Session-Id`, no GET stream. Each request carries its protocol version and capabilities in `_meta`, and servers implement `server/discover` ([M] `specification/2026-07-28/changelog.mdx`, items 1–4). New required request headers are `Mcp-Method` and `Mcp-Name` (minor change 4).
- **Older clients:** a server should answer GET and DELETE with 405 and ignore `Mcp-Session-Id` ([M] `streamable-http.mdx`, "Backward Compatibility"). Clients on 2025-11-25 and earlier still send `initialize`.
- **The SDK handles both:** `createMcpHandler` serves 2026-07-28 and, by default, serves "old-school stateless 2025-era" traffic from the same factory ([T] `packages/server/src/server/createMcpHandler.ts`, header comment). Both worked in [E5].
- **Auth and Origin:**
  - authorization is **optional** in MCP ([M] `basic/authorization/index.mdx`);
  - servers **must** validate `Origin` and answer 403 to a present, invalid one ([M] `streamable-http.mdx`, "Security & Endpoint");
  - the SDK does no Origin or Host checks itself, so wrap it with `hostHeaderValidationResponse` and `originValidationResponse` ([T] `docs/serving/web-standard.md`).
  - Server-side clients send no `Origin`, and a request without one passes [T]. An allowlist of none is a reasonable start (any present `Origin` gets 403). Revisit if a browser-based client needs it.

### 3.2 Cloudflare's options

| Option | State | Fit |
|---|---|---|
| `@modelcontextprotocol/server` `createMcpHandler` directly | v2 stable line; returns a `{ fetch }` "the shape Cloudflare Workers … expect" | **Best fit.** Fewest dependencies, no CORS added, the version is Petawang's choice. [T] `docs/serving/web-standard.md` |
| Agents SDK `createMcpHandler` (`agents/mcp/server`) | Stateless; wraps SDK v2; the docs install `@modelcontextprotocol/server@2.3.1` and say "use the exact version required by your installed Agents release" | Works, but it **defaults to wildcard CORS** (`corsOptions`) and adds a dependency. [D] `docs/agents/model-context-protocol/apis/handler-api.mdx` |
| Agents SDK `McpAgent` | "Deprecated and feature-frozen"; uses Durable Objects | No. [D] `apis/agent-api.mdx` |

Cloudflare's own guide offers a server "without authentication — anyone can connect", and an authless template ([D] `guides/remote-mcp-server.mdx`).

### 3.3 Clients, and whether authless is allowed

| Client | How a person adds it | Authless? | Source |
|---|---|---|---|
| Claude (web, Desktop, Cowork; Free, Pro, Max, Ultra, Team, Enterprise) | Customize → Connectors (Pro, Max); on Team and Enterprise an owner adds it and members connect. Free: one custom connector. | **Yes**: sign-in method "No sign-in" | [C1] |
| Claude Code | `claude mcp add --transport http petawang https://…/mcp` | Yes | [D] `guides/remote-mcp-server.mdx` |
| ChatGPT | Developer mode: Settings → Connectors → Advanced. Apps directory by submission. | **Unconfirmed, but reported yes:** the developer-mode guide lists "OAuth, No Authentication, and Mixed Authentication". Plan limits are only in secondary sources. | [O] |
| Claude API (MCP connector), MCP Inspector, other Streamable HTTP clients | Server URL | Yes | [D], [T] |

Notes:

- **Server must be public:** it must be reachable from Anthropic's IP ranges on port 443 [C1]. The custom domain already is.
- **Directory listing is separate from "add by URL", and optional.** Anthropic's directory policy requires:
  - tool annotations, "readOnlyHint, destructiveHint, and title";
  - "a clear, accessible privacy policy link explaining data collection, usage, and retention" for software that connects to a remote service;
  - OAuth 2.0 only for servers that *require* authentication;
  - "must not collect extraneous conversation data, even for logging purposes" [C2].

  OpenAI's app submission reportedly requires `readOnlyHint`, `destructiveHint` and `openWorldHint` on every tool, each with a justification [O, unconfirmed].

### 3.4 Tool shape and annotations

Annotations are hints; `readOnlyHint` defaults to false and `openWorldHint` to true ([M] `schema/2026-07-28/schema.ts`, `ToolAnnotations`). For Petawang's tools:

- set `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true` and `openWorldHint: false` (it changes nothing and reaches nothing outside itself);
- give each tool a `title`;
- give each tool an `outputSchema` and return `structuredContent`. SDK 2.5.0 adds a text block with the JSON automatically when `content` is left out ([T] CHANGELOG #3153), as [E5] showed.

### 3.5 What the tools would take and return

- **Inputs:** the prefilled-link keys, typed: `gross`, `age`, `status`, `spouse`, `kids`, `epf`, `epftype`, `year`, `skbbk`, `zakat`, `wife`. They have the same limits as `src/prefill/link.ts`, which `llms.txt` already publishes and #131 already tested with four assistants [R].
- **Outputs:**
  - whole-sen integers (CLAUDE.md), plus ringgit strings made with `formatRinggit` for display;
  - each deduction with its reason codes, the rules year, and each source's publisher, title, `checkedOn` and link (`src/breakdown/sources.ts`);
  - **the prefilled `/go/…#…` link**, so the person can open the full breakdown on their own device and check it.
- **Retirement tool for Your map:** `projection()` needs the calendar year (the caller reads the clock), savings now and the savings type [R]. It is cheap to add technically. The risk is ADR-0003 (§4), not code.

### 3.6 Abuse, rate limiting and cost

- **Cost ceiling:** the Free plan allows 100,000 Worker requests a day. Past that, Cloudflare answers error 1027 ([D] `limits.mdx`, "Daily requests"). Static assets are free and unlimited and never invoke the Worker ([D] `platform/pricing.mdx`), so the site's pages keep working when the cap is hit. Only `/mcp`, `/api/` and asset misses are affected. No bill can arise on the Free plan.
- **Workers rate-limiting binding:** GA since 2025-09-19, with periods of 10 s or 60 s, counted per Cloudflare location and approximate ([D] `docs/workers/runtime-apis/bindings/rate-limit.mdx`; `changelog/workers/2025-09-19-ratelimit-workers-ga.mdx`). The docs page names no plan restriction. **Unconfirmed** that a Free account can deploy it; try it with a real deploy before relying on it.
  - Key it on a fixed string (one global budget), not the IP: MCP calls arrive from the provider's IPs [C1], so an IP key would throttle every Claude user together and gain nothing. A fixed key also stores nothing personal.
- **WAF rate-limiting rules on Free:** 1 rule, matching on path, counting by IP, 10 s period ([D] `partials/waf/rate-limiting-availability-by-plan.mdx`). It runs before the Worker, so blocked calls don't count against the cap. Blocks go into `firewallEventsAdaptive` with path and query, and POST keeps the query empty.
- **Request size:** cap the body (a few KB) before parsing, and reject anything else as 413 or 400.

## 4. ADR-0001 and ADR-0003: what descriptions and outputs must say

The rule is the same as on the pages: facts and comparisons with a named published benchmark, never "you should" (ADR-0001 [R]). In practice:

- **Description: what the tool does and its scope.**
  > "Works out the statutory deductions (EPF, SOCSO, EIS, PCB), take-home pay and the employer's cost for a monthly salary in Malaysia, for a private-sector employee, from the published rules for a given year. Returns figures, the reason for any figure that isn't the usual rate, and each rule's publisher, source and the day it was checked. It doesn't give advice or recommend products."

  Anthropic's policy requires descriptions that "precisely match actual functionality" and say "what it does and when it should be invoked", with no hidden instructions [C2]. A factual "doesn't give advice" fits. An instruction telling the model how to answer the person does not.
- **No verdict fields** ("good", "low", "should increase"), no ranking, and no product names. Nothing in `breakdown()` or `projection()` returns one today [R]. The projection's `side` (`above-all` / `below-all` / `depends`) compares against EPF's published tiers, which ADR-0003 allows.
- **No free-text "ask" tool.** ADR-0001 puts "AI that answers personal 'what should I do' questions" out of scope. Petawang's tools take numbers and return numbers.
- **A projection tool must carry ADR-0003's guardrails inside its output**, because the assistant may quote only part of it:
  - all three scenarios with their dividend rates;
  - inflation and today's money;
  - the benchmark with its source and date;
  - brand.md's line "This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ." [R].

  Even so, an assistant can drop them. That is the main reason to ship the projection tool second, after testing how assistants retell it.
- **Text in outputs is wording.** Reason explanations and the estimate line need English and Malay. A `language: "en" | "ms"` input could choose which, with the Malay from the existing wording modules (ADR-0008). Whether tool titles and descriptions, which people see on connector pages, also need Malay versions is an owner question.
- **Lawyer:** whether giving an AI assistant a calculation tool, which the assistant may wrap in its own advice, changes Petawang's position under ADR-0001. Add it to the questions in `reports/Malaysia personal finance and advice line.md`.

## 5. WebMCP

- **What it is:** a W3C Community Group draft (`Status: CG-DRAFT`, Web Machine Learning CG), with editors from Microsoft and Google [W] `index.bs`. The page registers JavaScript tools on **`document.modelContext`**, not `navigator.modelContext` [W] (`document.modelContext.registerTool`). Secondary sources say the older name was deprecated in Chrome 150, which is *unconfirmed* here.
- **Browser and agent status** [W] `implementation-status.md`:
  - **Chrome:** an origin trial from Chrome 149, plus a testing flag. Linked: the blink-dev Intent to Experiment and chromestatus entry 5117755740913664.
  - **Edge:** an origin trial in Edge 150.
  - **Opera AI / Neon and ChatGPT Desktop:** supported.
  - **Brave Leo:** support expected from 1.102.2 (January 2027).
  - **Meta Ray-Ban Display:** "coming soon".
  - **Shipping status:** a search summary of blink-dev reports an Intent to Extend Experiment to Chrome 162 and no Intent to Ship. *Unconfirmed*: blink-dev wasn't reachable.
- **Positions:** WebKit **opposes**, citing duplication, internationalization, privacy, security, venue, use cases, portability and API design [P] `summary.json`. Mozilla has an issue (standards-positions #1412) but **no position recorded** in `activities.yml` [P].
- **Fit:** it's the only option where the calculation stays in the person's browser. The page's own script would answer the agent, so ADR-0002 would need no amendment for the calculation itself, though the agent's model still sees the result. It needs no Worker and fits the CSP (`script-src 'self'`).
- **Verdict:** not yet. It's origin-trial only, and one engine opposes it. Revisit when Chrome sends an Intent to Ship; it would reuse the same core as MCP.

## 6. Options

| | What | Privacy | Who can use it | Effort |
|---|---|---|---|---|
| **A. Stay as is** | `llms.txt`, `/rules.json`, prefilled links | Unchanged: nothing leaves the device | Any assistant that can write a link. The person opens it and sees the result in Petawang, not in the chat. | 0 |
| **B. JSON API only** (`POST /api/salary`) | Stateless Worker endpoint | New ADR; POST-only | Developers and code. **Not** assistants' fetch tools: Claude's web fetch only fetches URLs already in the conversation, never one the model built ("url_not_in_prior_context"), GET only, and caches results [C3]. | ~5 days |
| **C. Shared core + MCP `calculate_salary`** | `/mcp`, stateless, authless, read-only | New ADR; POST by design | Claude (all plans, by URL), Claude Code, ChatGPT developer mode [O], other MCP clients | ~7 days |
| **D. C + JSON API + projection tool** | All of it on one core | Same ADR | All of the above | ~10–11 days |
| **E. Local stdio MCP package** (npm) | Runs on the person's computer | Calculation stays on the device | Desktop clients only (Claude Desktop, Claude Code). Not claude.ai on the web, not ChatGPT. | ~4 days + package upkeep |
| **F. WebMCP** | Tools registered by the page | Calculation stays on the device | Chrome/Edge origin trial, Opera, ChatGPT Desktop [W] | ~3 days, later |

## 7. Recommendation

**C, built so that D is cheap later.**

1. One shared core module used by both servers, which needs no Worker to test.
2. The MCP server with `calculate_salary` only.
3. Test it with Claude (custom connector, "No sign-in"), Claude Code, ChatGPT developer mode and MCP Inspector, the same way #131 tested prefilled links.
4. Then decide on the projection tool, after seeing whether assistants keep ADR-0003's assumptions when they retell it.
5. Add the JSON API only if a developer asks for it. It is a thin wrapper over the same core.

Prefilled links stay the default path in `llms.txt`, and every tool result includes one, so the fully local route is always offered.

**Why MCP before the JSON API:** assistants can call MCP tools, and the provider's cloud sends a POST, which keeps figures out of URLs. A JSON API reachable by assistants would have to be GET, which is the one shape §2.3 rules out.

## 8. Tickets, in order

| # | Ticket | Depends on | Estimate |
|---|---|---|---|
| 1 | **ADR: assistant interface**, amending ADR-0002 and ADR-0006 (§2.4): scope, guarantees, residuals, cost ceiling. Owner decides the open questions below. | — | 0.5 d |
| 2 | **Shared core** (for example `src/assistant/`): input schema from the prefilled-link keys and limits (reuse `checkDetails` and `link.ts`'s limits; move `SAVINGS_NOW_MAX` out of `storage.ts`); output with sen and `formatRinggit` strings, reasons, sources, rules year and a prefilled link; tests that pin it to `breakdown()` and the golden cases. | 1 | 1.5–2 d |
| 3 | **Worker build**: Vite SSR config with `jsonPick()` and `lawOnlyBundle()`; one entry that routes `/mcp` (and later `/api/salary`) and keeps `not-found.js`'s behaviour; `wrangler.jsonc` `main`; `zod` to dependencies; e2e updates (`main`, no file at `/mcp` or `/api/`, privacy settings unchanged, no bindings). | 1 | 1 d |
| 4 | **MCP server**: `@modelcontextprotocol/server` `createMcpHandler`; `calculate_salary` with annotations, `outputSchema` and `title`; Origin and Host guard; no-op logger; `no-store`, no CORS; errors without values; tests under `wrangler dev` for both protocol eras. | 2, 3 | 1.5–2 d |
| 5 | **Abuse limits**: the Workers rate-limiting binding with a fixed key (confirm Free-plan availability with a real deploy), or one WAF rule on `/mcp`; a body-size cap. | 4 | 0.5 d |
| 6 | **Wording, EN + MS together**: About section, privacy page (needed for any directory), `llms.txt` (replace "no calculation endpoint", add the MCP address), tool titles and descriptions, reason text; brand review. | 1, 4 | 1–1.5 d |
| 7 | **Assistant testing** (like #131): Claude, Claude Code, ChatGPT developer mode, Inspector. Record how each retells the result and whether it adds advice. | 4, 6 | 0.5–1 d |
| 8 | *(Later)* **Retirement tool** with ADR-0003's guardrails in its output, after 7. | 7 | 1 d |
| 9 | *(Later)* **`POST /api/salary`**, a thin wrapper over 2, POST-only, with a 405 for GET; docs without GET examples. | 3 | 0.5–1 d |
| 10 | *(Optional)* **Directory submissions** (Anthropic, OpenAI): annotations with justifications, privacy policy link. | 6, 7 | 0.5 d + review |

Tickets 1–7 come to about **7 working days**, and the full set to about **10–11**.

## Experiments

All ran in `/tmp/pw-exp` with copies of `src/breakdown`, `src/projection`, `docs/research/data` and `json-pick.ts`; wrangler 4.170.0, Vite 8.4.2, Node 22.23.5. Every `wrangler dev` used `--local --ip 127.0.0.1` and was stopped afterwards. No deploy, and no request to the live site.

| # | What | Result |
|---|---|---|
| E1 | `wrangler deploy --dry-run` of a Worker importing `src/breakdown` and `src/projection` directly | **Fails**: esbuild can't resolve the `?pick=` named exports. Built first with Vite (`ssr.target: "webworker"`, `noExternal`, `jsonPick()`), then dry-run: **ok**, total upload 152.79 KiB / gzip 24.11 KiB, no bindings. |
| E2 | The E1 bundle's `fetch` (breakdown + projection + JSON) called 2,000 times in Node | 0.148 ms per call. In `wrangler dev`, `GET /api?gross=8000&age=25` answered in 4–7 ms wall time, take-home 651,953 sen (EPF 88,000, SOCSO 7,440, EIS 1,190, PCB 51,417; the same function the app calls, not checked against the golden cases). |
| E3 | MCP Worker: `@modelcontextprotocol/server` 2.5.0 + zod 4.6.7 + `calculate_salary`, Vite-built and minified | 407.71 KB (103 KB gzip); dry-run total upload 527.40 KiB / gzip 117.39 KiB. |
| E4 | Routing with `main` + `ASSETS` binding + `not_found_handling: "404-page"`, no `run_worker_first` | `POST /api/salary`, `POST /mcp`, `GET /api/salary` → Worker. Navigation `GET /api/salary` → `404.html` 404. Navigation `POST /mcp` → 405. `/assets/missing.js` → script's plain 404. `/salary` (navigation) → the page. |
| E5 | E3 under `wrangler dev` | 2025-11-25 `initialize` → result with `protocolVersion: "2025-11-25"`. 2025-11-25 `tools/call` (no session) → SSE result with `structuredContent` and an auto-added text block. 2026-07-28 `tools/call` with `_meta` and `Mcp-Method` → `application/json` result. `tools/list` returned the annotations. Repeat calls 4–6 ms wall time. |

## Open questions for the owner (Atif)

1. **Go ahead with C** (shared core + MCP `calculate_salary`), with the JSON API and the projection tool held back until assistant testing? Or is the JSON API wanted from the start, for developers?
2. **The new ADR:** is "what an assistant sends is worked out and forgotten" acceptable beside "what you type never leaves your device"? Does the About page explain the difference, or a separate privacy page (which directories need anyway)?
3. **Authless and public**, with only the Free-plan daily cap and a global rate limit as protection? Or behind a WAF rule too?
4. **Listing:** add-by-URL only, or submit to Anthropic's and OpenAI's directories (more reach, plus a privacy policy, annotations with justifications, and review)?
5. **Malay for tool text:** should tool titles and descriptions (seen on connector pages) be bilingual, or English with a `language` input that picks the language of the returned text?
6. **Lawyer:** add the question in §4 (a tool an AI may wrap in advice) and the PDPA question in §2.3 (transient processing at Cloudflare) to the lawyer's list?
7. **Retirement projection over MCP:** acceptable at all, given an assistant may quote one scenario without the assumptions? Or Your map stays prefilled-link only?

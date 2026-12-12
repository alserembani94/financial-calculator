# Rate-limiting one Worker path on the Free plan

Researched 2026-12-10 for issue #211 (part of #206), to settle what [assistant-api-and-mcp.md](https://github.com/alserembani94/financial-calculator/blob/claude/project-thread-bs2zvb/docs/research/assistant-api-and-mcp.md) §3.6 left unconfirmed: how a future public, authless MCP server at `/mcp` on the Petawang Worker could be capped on the Free plan. **Research only: nothing in `wrangler.jsonc`, `worker/`, ADRs or the Cloudflare account has been changed, and nothing was deployed.**

## Short answer

- **Workers rate-limiting binding (`ratelimits`).** Wrangler accepts it and a `--dry-run` deploy builds with it. No Cloudflare doc names a plan restriction or a price for it, but no primary source confirms that the API accepts it from a Free account either. Only a real deploy can confirm that, and the owner would have to do it. Even when it works, **it can't protect the daily cap**: `limit()` runs inside the Worker, so a call it rejects has already counted as a Worker request. Limits are per Cloudflare location and approximate, with a period of 10 s or 60 s.
- **WAF rate-limiting rule (Free zone).** You get one rule. It can match only on path (and verified bot), it counts by IP per data centre, and both the period and the block last 10 s. It runs before the Worker, so a blocked request never reaches it. But MCP calls come from the assistant provider's IPs, so one IP counter covers many people at once, and an attacker who rotates IPs gets past it. It also fails open when Cloudflare is under load.
- **The daily cap is the real ceiling.** It's 100,000 Worker requests a day per account, reset at 00:00 UTC (08:00 in Malaysia), and three Workers on the account share it. Past it, a Worker with static assets **keeps serving every asset**. Any request that would run the script gets a Cloudflare HTML page with **429**, "This website has been temporarily rate limited", not error 1027. The pages keep working, `/mcp` stops until the reset, and nothing is billed.
- **Durable Objects on Free.** Only SQLite-backed ones are available, with 100,000 requests a day. They can give one strict global counter, but every call still runs the Worker first. A DO binding also goes against the "no persistent bindings" line in assistant-api-and-mcp.md §2.3, unless the counter lives in memory only.
- **Turnstile** doesn't apply, because an MCP client is a server with no browser.

## Sources and how they're cited

| Tag | Source |
|---|---|
| **[D]** | `cloudflare/cloudflare-docs` at commit `525f5be7e556b10ff820513873c5b3b4d759806c` (2026-12-10). Paths are under `src/content/`. |
| **[S]** | `cloudflare/workers-sdk` at commit `4b495b6e1eb8fcee930aae8cd59ab17843249e0c` (2026-12-10; wrangler 4.173.0). Paths are under `packages/`. |
| **[E1]–[E2]** | `wrangler deploy --dry-run` with the repo's wrangler 4.170.0 on a throwaway copy in `/tmp`, described in [Experiments](#experiments). |
| **[A]** | Read-only Cloudflare API calls on the owner's account, 2026-12-10: the zone plan, the `http_ratelimit` phase entrypoint and the list of Worker scripts. Nothing was written. |
| **[R]** | This repo: `wrangler.jsonc`, `worker/not-found.js`, and `docs/research/assistant-api-and-mcp.md` on branch `claude/project-thread-bs2zvb`. |

No blogs or other secondary sources were used. Where a point is an inference rather than a statement in a source, it says so.

## 1. Workers rate-limiting binding

**What it is.** It's a `ratelimits` entry in the Wrangler config, with `name`, `namespace_id` (an integer in a string, unique to the account) and `simple: { limit, period }`. The Worker calls `env.X.limit({ key, delta? })` and gets `{ success }` back ([D] `docs/workers/runtime-apis/bindings/rate-limit.mdx`, "Get started", "Configuration"). It needs wrangler 4.36.0 or later, and 4.157.0 for `delta` in local dev (same file). The repo pins 4.170.0 [R].

**Status.** It has been generally available since 2025-09-19. The older `unsafe` binding keeps working "to allow for a smooth transition" ([D] `changelog/workers/2025-09-19-ratelimit-workers-ga.mdx`). Weighted calls (`delta`) came on 2026-11-04 ([D] `changelog/workers/2026-11-04-rate-limit-weighted-requests.mdx`).

**Limits.**

| Property | Value | Source |
|---|---|---|
| Period | 10 or 60 seconds only | [D] `rate-limit.mdx` "Configuration"; [S] `workers-utils/src/config/validation.ts` `validateRateLimitBinding` (rejects other values); [E2] |
| Scope | Per Cloudflare location. "These counts do not combine into one worldwide limit." | [D] `rate-limit.mdx` "Locality" |
| Accuracy | Approximate and eventually consistent: "Requests can exceed your configured limit before those updates arrive" | [D] `rate-limit.mdx` "Accuracy" |
| Strict alternative | "implement a rate limiter with Durable Objects" | [D] `rate-limit.mdx` "Strict limits" |
| Shared namespace | Bindings with the same `namespace_id` share counters per key and location, across Workers | [D] `rate-limit.mdx` note under "Configuration" |
| Visibility | Not shown in the dashboard. Monitoring means Workers Logs or Analytics Engine. | [D] `rate-limit.mdx` "Monitoring" |

**Free plan and cost.**

- The binding page names no plan and no price ([D] `rate-limit.mdx`). The pricing page has no rate-limiting section and no rate-limiting charge. Paid-only products there are marked as such (Logpush: "only available on the Workers Paid plan"; Vectorize: "only available on the Workers paid plan") ([D] `docs/workers/platform/pricing.mdx`). Inference: if it's available on Free, it doesn't cost anything.
- Wrangler does no plan check. The config validator checks only shape and period ([S] `validation.ts`), and the upload form passes a `ratelimit` binding through unchanged ([S] `wrangler/src/__tests__/create-worker-upload-form/bindings.test.ts`, "should pass through $type binding unchanged"). A dry run with the binding builds and lists `env.MCP_LIMIT (60 requests/60s) Rate Limit` [E1].
- So **any Free-plan restriction would be applied by the API at deploy time, and no primary source settles it.** It is still **unconfirmed** whether a Free account can deploy the binding. A real deploy of a throwaway Worker is the only check, and only the owner can do it.

**Why it can't protect the daily cap.** `limit()` is code inside the Worker ([D] `rate-limit.mdx`: "applied after your Worker starts, only once a specific part of your code is reached"). By the time it says no, the request has already invoked the Worker. Inference: a rejected call counts against the 100,000 a day just like an accepted one. What the binding does save is the work after the check. On the Free plan that's CPU time (10 ms a call, [D] `pricing.mdx`), not money.

**Key choice** (unchanged from §3.6 [R]). A per-IP key is no good, because MCP calls come from the provider's cloud. Cloudflare's own docs also advise against IP keys ([D] `rate-limit.mdx` "Best practices"). A fixed key such as `"mcp"` gives one approximate budget per location and stores nothing personal.

## 2. WAF rate-limiting rules on a Free zone

The zone `alserembani.com` is on the **Free Website** plan and has no `http_ratelimit` ruleset yet: the entrypoint returns 404 with code 10003 [A].

| Feature | Free | Source |
|---|---|---|
| Number of rules | **1** | [D] `partials/waf/rate-limiting-availability-by-plan.mdx` |
| Fields in the rule expression | **Path**, Verified Bot. So `http.request.uri.path eq "/mcp"` works, but method, host and query don't. | same |
| Counting characteristics | **IP** only, plus the data centre ID, which every rule has | same; [D] `docs/waf/rate-limiting-rules/request-rate.mdx` |
| Counting period | **10 s** | availability partial |
| Mitigation timeout | **10 s** | same |
| Behaviour | Applies the action for the whole timeout (Enterprise-only throttling) | same; [D] `partials/waf/rate-limiting-rule-parameters.mdx` |
| Custom counting expression, cache exclusion | No | availability partial |
| Price | Included in the plan: the table lists 1 rule for Free | availability partial |

**Behaviour that matters here.**

- **Per data centre.** "Cloudflare does not support global rate limiting counters across the entire network. Each data center maintains its own counters." Data centres in the same city share counters ([D] `request-rate.mdx`).
- **Fails open.** Under infrastructure load, Cloudflare "may skip rate counter updates and rate limit enforcement", with "no customer-visible signal" ([D] `docs/waf/rate-limiting-rules/troubleshooting.mdx`, "Rate limiting fail-open behavior").
- **Runs before the Worker.** The `http_ratelimit` phase comes among the request phases before `http_request_snippets` ([D] `docs/ruleset-engine/reference/phases-list.mdx`), and "Snippets can modify incoming requests before they reach a Worker" ([D] `docs/rules/snippets/when-to-use.mdx`). A terminating action stops the request there ([D] `docs/waf/feature-interoperability.mdx`, "Execution order"). Inference: a blocked `/mcp` call never invokes the Worker, so it doesn't count against the daily cap. This is the only Free-plan tool here that saves the cap.
- **Wrong unit for MCP.** Counting is by IP only, and an assistant calls from its provider's cloud ([R] §2.2). So one IP's counter covers many people using the same assistant, and a single abuser who rotates IPs isn't held back. Inference: the rule can only be a coarse flood brake, for example a high threshold per IP every 10 s, not a fair per-user limit.
- **Privacy.** A block is recorded in Security events (`firewallEventsAdaptive`) with client IP, path and query, kept for at least 31 days ([R] §2.3). POST-only MCP keeps the query empty.

## 3. The Free plan's daily request cap

**The rule.** "Accounts on the Workers Free plan have a daily request limit of 100,000 requests, resetting at midnight UTC." Past it, "Cloudflare returns Error 1027". For a **route**, you can choose to fail open (bypass the Worker) or fail closed ([D] `docs/workers/platform/limits.mdx`, "Daily requests"). Petawang uses a Custom Domain, not a route [R], so there's no origin to fail open to. The docs don't describe a fail-open choice for Custom Domains.

**It's per account.** The account has three Worker scripts: `financial-app`, `financial-calculator` and `syntype` [A]. They share the 100,000.

**Static assets don't count and keep being served.**

- "Requests to static assets are free and unlimited." Requests that invoke the script are billed under Workers pricing ([D] `docs/workers/static-assets/billing-and-limitations.mdx`, "Billing"; `docs/workers/platform/pricing.mdx`, note 3).
- One exception is new: with Workers Caching enabled, cache hits for static assets are billed as requests ([D] `pricing.mdx`, note 4). Petawang doesn't enable it [R].
- With `compatibility_date` 2025-04-01 or later and `not_found_handling` set, a browser navigation (`Sec-Fetch-Mode: navigate`) to a missing file is answered from assets without running the script ([D] `partials/workers/navigation_requests.mdx`). Petawang's date is 2026-12-01 [R].

**What happens past the cap, from the code.** The router that sits in front of a Worker with assets checks `limitedAssetsOnly` before sending a request to the user's script. When it's set, the router returns `429` with `Content-Type: text/html` and a Cloudflare page, and records `userWorkerFreeTierLimiting` ([S] `workers-shared/router-worker/src/worker.ts:184-192`). The page reads "This website has been temporarily rate limited … the owner has reached their plan limits" ([S] `router-worker/src/limited-response.ts:1382-1388`). Requests that match an asset never reach that check ([S] `worker.ts:328-345`: assets are served unless the request is routed to the user Worker). The docs say the same for `run_worker_first` paths: past the free-tier limit they "receive a 429 (Too Many Requests) response instead of falling back to static asset serving" ([D] `billing-and-limitations.mdx`). The metrics docs file both 1027 and the free-tier limit under "Exceeded resources" ([D] `docs/workers/observability/metrics-and-analytics.mdx`).

So, for Petawang past the cap:

| Request | Result |
|---|---|
| Any page, script, style or image that exists in `dist/` | Served as normal |
| Navigation to a missing page | `404.html` from assets, as normal |
| Non-navigation request for a missing file (what `worker/not-found.js` handles) | Cloudflare's 429 HTML page |
| `POST /mcp` (or `/api/*`) | Cloudflare's 429 HTML page until 00:00 UTC |

No bill can arise: the Free plan has no overage ([D] `pricing.mdx`). The 1027 in `limits.mdx` and the 429 in the code differ in what the caller sees. Neither affects the pages. Inference: the 429 page applies to Workers with static assets, and 1027 to Workers without them.

## 4. Other free options

- **Durable Objects.** Available on Free, SQLite-backed only ([D] `partials/durable-objects/do-plans-note.mdx`). The Free plan allows 100,000 DO requests a day and 13,000 GB-s a day. "If you exceed any one of the free tier limits, further operations of that type will fail with an error" ([D] `partials/durable-objects/durable-objects-pricing.mdx`; `docs/durable-objects/platform/pricing.mdx`). One object with a fixed name gives one strict global counter, which Cloudflare recommends for strict limits ([D] `rate-limit.mdx`, "Strict limits").
  - It costs a DO request on every call, and every call still invokes the Worker first, so the daily cap is used the same way.
  - The object's in-memory state goes when it's evicted. Persisting the counter writes rows (100,000 a day on Free).
  - assistant-api-and-mcp.md §2.3 rules out any Durable Object binding ([R]). Using one needs that line revisited, even if the counter holds nothing personal.
- **Turnstile.** It needs a browser widget to produce a token, and an MCP client is a server. Not applicable.
- **Body-size cap and cheap rejection** (from §3.6 [R]). Not a rate limit, but it keeps each abusive call within the 10 ms of CPU a Free invocation gets ([D] `pricing.mdx`).

## What this means for `/mcp`

These follow from the sources above. Nothing has been decided.

- On the Free plan, the cost ceiling is the daily cap, and worst-case abuse takes `/mcp` down until 08:00 Malaysian time without touching the pages. That matches §3.6. Two corrections: callers then get a **429 HTML page, not 1027**, and the same outage hits `financial-app` and `syntype`, because they share the cap.
- To stop abuse from using up the cap, only the **WAF rule** acts before the Worker. On Free it's a crude per-IP, 10-second brake.
- The **binding** is worth having only to limit work inside the Worker. Its Free-plan availability needs one real test deploy, by the owner, before anything relies on it.

## Experiments

**[E1] Dry run with a binding.** I copied `wrangler.jsonc` to `/tmp/rl-dry` and added `"ratelimits": [{ "name": "MCP_LIMIT", "namespace_id": "1001", "simple": { "limit": 60, "period": 60 } }]`. The stub Worker calls `env.MCP_LIMIT.limit({ key: "mcp" })` on `/mcp` and passes everything else to `env.ASSETS`, with a two-file `dist/`. `npx wrangler@4.170.0 deploy --dry-run --outdir out` printed:

```
Your Worker has access to the following bindings:
Binding                              Resource
env.MCP_LIMIT (60 requests/60s)      Rate Limit
env.ASSETS                           Assets

--dry-run: exiting now.
```

A dry run doesn't call the API, so it can't show whether a Free account would accept the binding.

**[E2] Invalid period.** The same copy with `"period": 30` failed config validation: `"ratelimits[0]" bindings "simple.period" must be either 10 or 60 but got 30.`

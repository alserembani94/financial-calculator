# Hosting Petawang on Cloudflare Workers (static assets)

Researched 2026-12-06 for the move from Cloudflare Pages (ADR-0006) to a Worker with static assets, because the owner's dashboard no longer offers new Pages projects. **Research only: nothing in ADR-0006, `docs/deploy.md`, `public/_headers`, `e2e/headers.spec.ts` or the config has been changed.**

The short answer: a Worker serves `dist/` with the same `_headers` format and semantics as Pages. The difference that matters is the fallback. With no Worker script, `not_found_handling: "single-page-application"` returns `index.html` with a 200 for *every* missing path, including `/assets/missing.js`, and that response picks up the one-year `immutable` header. Pages' trick of a nested `assets/404.html` does nothing on Workers in SPA mode. The leanest correct setup is SPA mode plus an eight-line Worker script that runs only on misses that are not page navigations, and returns 404 for `/assets/*`. Static-asset requests stay free; the script runs only on misses.

## Sources and how they're cited

| Tag | Source |
|---|---|
| **[D]** | `cloudflare/cloudflare-docs` at commit `d249ca92b72d010e182c746768489e7ac5e0edd6` (2026-12-05). Paths are under `src/content/`. |
| **[S]** | `cloudflare/workers-sdk` at commit `4e2992a00ebaf2e3eff394de3449de7e79c9df37` (2026-12-04; wrangler 4.171.0). Paths are under `packages/`. |
| **[E1]–[E7]** | Local experiments with the repo's wrangler 4.170.0 (`wrangler dev --local`), described in [Experiments](#experiments). |
| **[L]** | `curl` against the owner's live Worker, `https://finance.alserembani.com`, 2026-12-06 11:29 UTC. It serves an old starter build. |

No blogs or other secondary sources were used. The workers-sdk code is one wrangler patch release ahead of the installed one; the experiments are on the installed 4.170.0.

## Verdict on the two starting claims

| Claim | Verdict | Evidence |
|---|---|---|
| Workers `_headers` works like Pages: rules apply in file order, a header set twice is joined with a comma, and `! Name` detaches a header. | **Confirmed.** In local dev, a header set by two rules arrives as two field lines, which HTTP treats the same as one comma-joined value. | [D] `docs/workers/static-assets/headers.mdx` ("joined with a comma", "applied in the order they appear", "Detach a header"); [S] `workers-shared/asset-worker/src/utils/headers.ts:64-110` (`set` on first, `append` on repeat, `delete` for `! `); [E6] |
| With no Worker script and SPA mode, a non-navigation request for a missing `/assets/x.js` gets `index.html` with a 200, with the `/assets/*` one-year cache; the navigation-only fallback applies only when a script exists. | **Confirmed**, in docs, code and experiment. | [D] `docs/workers/static-assets/routing/single-page-application.mdx` (the routing diagram goes "Worker script present? → No → asset serving", with no navigation check) and `partials/workers/navigation_requests.mdx` ("If you have a Worker script (`main`)…"); [S] `workers-shared/router-worker/src/worker.ts:332-345` (no user Worker → always asset worker) and `asset-worker/src/handler.ts:284-322` (the `Sec-Fetch-Mode` check lives only in `canFetch`, which the router calls only to decide whether to invoke a user Worker); [E1] |

## 1. Creating a Worker from Git (Workers Builds)

**Flow.** Create application → GitHub → pick the repo → configure → Save and Deploy. An existing Worker is connected under Settings → Builds → Connect ([D] `docs/workers/ci-cd/builds/index.mdx`). The Worker's name in the dashboard must match `name` in the Wrangler file, or the build fails ([D] same file, caution; `troubleshoot.mdx` "Workers name requirement"). On Wrangler v3 and later, Builds overrides the name with `WRANGLER_CI_OVERRIDE_NAME` (same troubleshoot note). If the repo has no Wrangler config, the deploy command runs autoconfig and opens a PR ([D] `configuration.mdx`, "Automatic configuration").

**Where settings live.** Builds settings (repo, production branch, preview triggers, build, deploy and preview commands, root directory, build variables) are stored in Workers Builds, not in Wrangler config. Runtime settings (name, compatibility date, assets, routes, custom domains) come from the Wrangler file at deploy time. Builds ignores Wrangler's `build.command` as its CI build, but `wrangler deploy` still runs it, so a project can build twice ([D] `docs/workers/ci-cd/builds/configuration.mdx`, "Sources of truth").

| Setting | Default | Source |
|---|---|---|
| Build command | Optional, empty | [D] `ci-cd/builds/configuration.mdx` |
| Deploy command | `npx wrangler deploy` | same |
| Preview command | `npx wrangler preview` (creates or updates a Worker Preview). Set it to `npx wrangler versions upload` to get Version URLs instead. | same |
| Root directory | Optional | same |
| Git branch | Defaults to `main`; Branch control defaults to the repo's default branch | `configuration.mdx`; `build-branches.mdx` |
| Default CI variables | `CI=true`, `WORKERS_CI=1`, `WORKERS_CI_BUILD_UUID`, `WORKERS_CI_COMMIT_SHA`, `WORKERS_CI_BRANCH` | `configuration.mdx` |

**Build variables.**
- `BUN_VERSION` sets Bun's version. The default is **1.4.4**, which is the version Petawang's lockfile was made with. The `packageManager` field in `package.json` also sets it, and must be an exact version ([D] `docs/workers/ci-cd/builds/build-image.mdx`). The 2026-10-14 changelog moved the default from 1.2.15 to 1.4.3 ([D] `changelog/workers/2026-10-14-workers-builds-default-tooling.mdx`), so the default drifts. For tools without semver, such as Bun, changes that may break builds come with 3 months' notice (`build-image.mdx`, "Build Image Policy"). **Pin it.**
- `SKIP_DEPENDENCY_INSTALL=1` (or `true`) turns off the automatic install so the build command can install itself (`build-image.mdx`).
- The lockfile decides which package manager installs (`build-image.mdx`). **Unconfirmed:** the docs don't say what install command Builds runs for Bun, or with what flags. That remains the reason to skip it and run `bun install --frozen-lockfile` yourself.
- Limits: 64 variables of 5 KB each; builds time out after 20 minutes; Free plan gets 3,000 build minutes a month and 1 concurrent build ([D] `ci-cd/builds/limits-and-pricing.mdx`).

**Build image.** Ubuntu 24.04, x86_64. Node.js 24.22.1 by default (22.23.4 is also installed), npm 10.9.2, pnpm 9.10.0, yarn 4.18.1, Bun 1.4.4, Python 3.14.8, Go, Ruby, Hugo and uv. apt packages include `curl`, `git`, `git-lfs`, `build-essential`, `unzip`, `zstd`, `libvips-dev` and others. CA bundle variables are preset, and `NODE_OPTIONS` gets `--use-openssl-ca` ([D] `build-image.mdx`).

**Wrangler version.** "Workers Builds will use the Wrangler version set in your `package.json`" ([D] `configuration.mdx`, deploy and preview command rows). Petawang already pins `wrangler` `4.170.0` in `package.json`. **Unconfirmed:** what Builds uses when `package.json` doesn't list wrangler. The docs don't say; `npx` would fetch one. Worker Previews need ≥ 4.135.0, and `assets.base_path` needs ≥ 4.148.0 ([D] `docs/workers/previews/index.mdx`; `changelog/workers/2026-11-11-static-assets-base-path.mdx`). So wrangler in `package.json` isn't documented as required, but the version you get is only defined when it's there.

**Branches and previews.**

| Thing | Default | Turn it off | Source |
|---|---|---|---|
| Production branch | The repo's default branch | Settings → Build → Branch control, dropdown | [D] `ci-cd/builds/build-branches.mdx` |
| Preview builds (non-production branches) | New Workers use Worker Previews (`wrangler preview`) | Settings → Build → Branch control → untick **Enable Preview Builds** | same |
| Worker Previews URLs | `<preview>-<worker>.<sub>.workers.dev` and/or a custom domain; public by default; workers.dev Preview URLs carry `X-Robots-Tag: noindex` | Disable preview builds; `preview_urls: false`; or put them behind Cloudflare Access | [D] `docs/workers/previews/index.mdx`, `previews/custom-domains.mdx` |
| Version URLs | Follow `workers_dev` when no setting exists | `"preview_urls": false` (the Wrangler key keeps the old name) or the dashboard toggle | [D] `docs/workers/versions-and-deployments/version-urls.mdx` |
| `workers.dev` route | `true` if the config has no `route`/`routes`, else `false` | `"workers_dev": false`. Disabling it in the dashboard only lasts until the next `wrangler deploy`. | [D] `docs/workers/configuration/routing/workers-dev.mdx`; [S] `deploy-helpers/src/triggers/deploy.ts:936-952` |

Workers connected to Builds before Worker Previews keep the old model until a one-way switch ("Set up Worker Previews" banner) ([D] `build-branches.mdx`). Which model the owner's existing Worker is on is **unconfirmed**. With preview builds turned off, it doesn't matter.

**GitHub checks and gating.** Builds posts a PR comment and **GitHub check runs** per build ([D] `ci-cd/builds/git-integration/github-integration.mdx`). No documented setting makes Builds wait for GitHub Actions. The documented levers are:
- branch protection on GitHub, as today;
- a deploy command of `npx wrangler versions upload`, which builds a version without deploying it and leaves promotion manual ([D] `ci-cd/builds/index.mdx`, "Disconnecting builds");
- Deploy Hooks ([D] `ci-cd/builds/deploy-hooks.mdx`).

Builds skips a queued build when a newer one for the same trigger is queued ([D] `changelog/workers/2026-07-24-skip-superseded-builds.mdx`). Builds and their logs are kept for 90 days (`limits-and-pricing.mdx`). The auto-created build token can edit Workers Routes on all zones ([D] `configuration.mdx`, "API token").

## 2. Wrangler config for assets

Keys under `assets` ([D] `docs/workers/wrangler/configuration.mdx`, "Assets"):
- `directory`;
- `binding`, which is only useful with `main`;
- `base_path`, default `/`;
- `run_worker_first`, a boolean or up to 100 patterns, default `false`;
- `html_handling`, default `auto-trailing-slash`;
- `not_found_handling`, default `none`.

`_headers` and `_redirects` in the assets directory are parsed, not served. `/_headers` returned 404 in [E6] ([D] `static-assets/headers.mdx`).

### `not_found_handling`: what a request for a missing path returns

"Navigation" means a request with `Sec-Fetch-Mode: navigate`. The compatibility flag `assets_navigation_prefers_asset_serving` is on by default from compatibility date **2025-04-01**; `assets_navigation_has_no_effect` turns it off. The flag has no effect with `run_worker_first = true` ([D] `compatibility-flags/assets-navigation-prefers-asset-serving.md`; [S] `asset-worker/src/compatibility-flags.ts`).

| Mode | No `main` script: navigation | No `main`: subresource | With `main`, date ≥ 2025-04-01: navigation | With `main`: subresource | Nearest `404.html`? |
|---|---|---|---|---|---|
| `none` | 404, empty body | 404, empty body | Worker runs | Worker runs | No |
| `404-page` | 404 with the **nearest** `404.html`, walking up from the path; with none, an empty 404 | Same | 404 page served, Worker not run | Worker runs | **Yes** |
| `single-page-application` | **200 `/index.html`** (root only) | **200 `/index.html`** | 200 `/index.html`, Worker not run | Worker runs | **No.** SPA mode only looks at `/index.html`. Without it, an empty 404. |

With `main` but a compatibility date before 2025-04-01, every miss runs the Worker, navigations included.

Sources: [D] `docs/workers/static-assets/index.mdx` ("Routing behavior"), `routing/single-page-application.mdx` and `routing/static-site-generation.mdx` (diagrams); [S] `asset-worker/src/handler.ts:1034-1072` (`notFound`: SPA → `/index.html`; 404-page → loop over `${cwd}/404.html`), `handler.ts:284-322` (`canFetch` keeps `not_found_handling` only for navigations or when `run_worker_first` is an array), `router-worker/src/worker.ts:326-345`. Confirmed in [E1]–[E5]:
- E1, SPA with no `main`: `/assets/missing.js` gets a 200 `text/html` page with `Cache-Control: public, max-age=31536000, immutable`, with or without the navigation header.
- E2, 404-page: `/assets/missing.js` gets `assets/404.html` with a 404; `/salary` gets an empty 404.
- E4, SPA with `main`: a non-navigation request runs the Worker; a navigation gets `index.html`.
- E5, date 2025-03-01: every miss runs the Worker.

With `run_worker_first` as an array, automatic navigation detection is off: misses that match no pattern get the `not_found_handling` fallback whatever the request type ([D] `single-page-application.mdx`, "Advanced routing control"; [S] `handler.ts:292-302`, `has_static_routing`).

### `html_handling`

Options are `auto-trailing-slash` (the default), `force-trailing-slash`, `drop-trailing-slash` and `none`. Under the default, `/index.html` and `/folder/index.html` **redirect with 307** to `/` and `/folder/`, and `/file.html` redirects 307 to `/file`. With `none`, files are served only at their exact path ([D] `routing/advanced/html-handling.mdx`; [S] `handler.ts:153` `TemporaryRedirectResponse`). Seen in [E1]–[E5] (`/index.html` → `307 Location: /`) and live in [L].

### A 404 for missing hashed assets, with SPA navigation still working

| Option | Missing `/assets/*` | Deep link (browser) | Deep link (client without `Sec-Fetch-Mode`, such as a crawler or curl) | Worker invocations | `_headers` on the 404 |
|---|---|---|---|---|---|
| SPA, no `main` | 200 `index.html`, cached a year **(the problem)** | 200 | 200 | 0 | Yes |
| `404-page` with no root `404.html` + `assets/404.html` | 404 page | **Empty 404** | Empty 404 | 0 | Yes |
| `404-page`, root `404.html` = copy of `index.html` | 404 page | App renders, **status 404** | Status 404 | 0 | Yes |
| SPA + `main` that always returns 404 [E4] | 404 | 200 | **404** | Misses that aren't navigations | No (the script sets its own) |
| **SPA + `main` + binding: 404 for `/assets/*`, else `env.ASSETS.fetch`** [E7] | **404** | **200** | **200** | Misses that aren't navigations | 404: no (the script sets its own). Deep links: **yes**, through the binding. |

The last row is the leanest correct option. Static-asset hits never run the script, and navigations to missing paths are served from assets without it. Only non-navigation misses run it: old-chunk requests after a deploy, bots, and probes. The binding applies `html_handling`, `not_found_handling` and `_headers` ([D] `static-assets/binding.mdx`, "`fetch()`"; [S] `handler.ts:324-364` ends in `attachCustomHeaders`; [E7] `/salary` without the navigation header returned 200 with the CSP). One quirk remains: a *navigation* to `/assets/missing.js` (someone typing the URL) still gets `index.html` with the `/assets/*` immutable header [E7]. It's harmless, since no script loads it.

## 3. `_headers` on Workers

- **Matching:** the pattern is matched against the *request* path, or `https://host/path` for absolute rules, whose scheme and port are ignored. One splat (`*`) per rule, exposed as `:splat`. Placeholders are `:name` (`[A-Za-z]\w*`), each used once, stopping at `/` (and `.` in the host). A request matching several rules gets all of them ([D] `static-assets/headers.mdx`, `partials/workers/headers_redirects_placeholders.mdx`; [S] `asset-worker/src/utils/rules-engine.ts`). [E6]: `/:p/:file` → `x-place: a-x.txt`.
- **Joining and detaching:** a header a later rule sets again is *appended*; `! Name` deletes what earlier rules or the defaults added. A detach above the rule it targets has no effect. Detach-then-set gives a single value ([D] `headers.mdx`; [S] `utils/headers.ts:91-110`; [E6] `/a/x.txt` got only `Cache-Control: max-age=5`).
- **Limits:** 100 rules, 2,000 characters per line. `_redirects` allows 2,000 static and 100 dynamic rules ([D] `docs/workers/platform/limits.mdx`, "Static Assets"; [S] `workers-shared/utils/configuration/constants.ts`).
- **Precedence:** redirects run before headers ([D] `headers.mdx`). `_headers` is **not** applied to responses made by Worker code ([D] `headers.mdx`, caution).
- **Which responses get them:** `handleRequest` calls `attachCustomHeaders` on every response the asset worker returns ([S] `handler.ts:343-364`):

| Response | `_headers` applied? | Evidence |
|---|---|---|
| 404-page responses, including the empty 404 | Yes | [S] `handler.ts:364`; [E2]/[E3] (CSP on the 404s) |
| SPA fallback | Yes, using the rules for the *requested* path, not for `/` | [E1]: `/salary` got the defaults' `max-age=0, must-revalidate`, not the `/` rule's `no-cache`; `/assets/missing.js` got `immutable` |
| `html_handling` redirects (307) | Yes | [E1] `/index.html` 307 carried the CSP |
| `_redirects` redirects | Yes, by code (the redirect `Response` goes through the same `attachCustomHeaders`) | [S] `handler.ts:57-66, 343-364`. Not run as an experiment. |
| 304 Not Modified | Yes, with the asset's defaults | [S] `handler.ts:244`; [E1] 304 carried the CSP, `Cache-Control`, ETag and `Content-Type` |
| Worker-script responses | No | [D] `headers.mdx`; [E4]/[E7] (`csp=0` on the script's 404) |

- **Defaults the asset server adds:**
  - `ETag` (strong, quoted; served weak when compressed in [L]);
  - `Content-Type` from the extension at upload;
  - `Cache-Control: public, max-age=0, must-revalidate`, unless the request has `Authorization` or `Range`;
  - `CF-Cache-Status`, which the docs call "probabilistic".

  The docs reserve the right to add more ([D] `headers.mdx`; [S] `utils/headers.ts:20-62`, `asset-worker/src/constants.ts:2`). The asset worker adds **no CORS header** (no `Access-Control-Allow-Origin`), and none was seen live on the existing Worker [L]. The edge adds `server`, `cf-ray`, `date`, `alt-svc` and, on the owner's zone, **`nel` and `report-to`** (Network Error Logging, which sends failed-request reports to `a.nel.cloudflare.com`) [L]. NEL is a zone setting that can be turned off in the dashboard or the API, or permanently through support ([D] `docs/network-error-logging/index.mdx`, "Privacy"). A report carries the page URL and referrer.
- **Differences from Pages:**
  - Pages always adds `Access-Control-Allow-Origin: *`, `Referrer-Policy: strict-origin-when-cross-origin` and `X-Content-Type-Options: nosniff`; Workers adds none of them ([D] `docs/pages/configuration/serving-pages.mdx`, "Headers", vs `workers/static-assets/headers.mdx`).
  - Pages guesses SPA vs 404 from the presence of `404.html`, and its nested `404.html` works alongside the SPA fallback ([D] `serving-pages.mdx`). Workers makes you choose a mode, and in SPA mode nested `404.html` files are ignored ([D] `migration-guides/migrate-from-pages.mdx`, "Serving behavior"; [S] `handler.ts:1040-1050`).
  - Pages kept cached assets up to a week after a deploy (`serving-pages.mdx`, "Asset retention"). Workers versions don't carry other versions' files (section 5).

## 4. Custom domains and routes

- Custom domains can be added in the dashboard, with Wrangler (`routes: [{ "pattern": "finance.alserembani.com", "custom_domain": true }]`), or through the API ([D] `docs/workers/configuration/routing/custom-domains.mdx`).
- **Does `wrangler deploy` remove what was added in the dashboard?**
  - **Plain routes:** if the config has `route`/`routes`, deploy `PUT`s the script's route list, which "will delete previous routes on this script" ([S] `deploy-helpers/src/triggers/publish-routes.ts:93-118`; [D] `wrangler/configuration.mdx`, "Source of truth"). The fallback for tokens without "All Zones" doesn't delete; it warns "already associated with this worker, and have not been deleted" (`publish-routes.ts:240-252`).
  - **Custom domains:** published only when the config lists one (`triggers/deploy.ts:369-381`). Then wrangler asks for a changeset with `replace_state=true` and `PUT`s `domains/records` with `override_scope: true` (`publish-routes.ts:257-390`). Whether that *removes* dashboard-only custom domains is a server-side behaviour the client code implies but doesn't show; **unconfirmed**. With no custom domain in the config, they're left alone: the code comment says trigger configuration changes "only for route categories present in the local configuration" ([S] `deploy/helpers/validate-worker-props.ts:272-276`).
  - In CI (non-TTY), wrangler overrides an existing DNS record or another Worker's custom domain **without asking** (`publish-routes.ts:343-347`).
  - Docs: to manage routes only in the dashboard, remove `route`/`routes` and set `workers_dev = false` (`configuration.mdx`, "Source of truth").
- **Conflict warning:** if the Worker was last deployed from the dashboard, deploy diffs remote vs local config and warns "differs from the remote configuration … set via the Cloudflare Dashboard". In CI it continues automatically unless `--strict` is set ([S] `validate-worker-props.ts:272-335`, `deploy/helpers/deploy-confirm.ts`).
- **Defaults:** `workers_dev` is true with no routes, false with routes. `preview_urls`: if omitted, wrangler leaves the existing setting alone, and an unset one follows `workers_dev` ([D] `wrangler/configuration.mdx`; [S] `triggers/deploy.ts:936-972`). A workers.dev disable made only in the dashboard is re-enabled by the next deploy unless the config says `false` ([D] `routing/workers-dev.mdx`).
- A custom domain can't be created on a hostname that already has a CNAME. Wrangler can replace the record ([D] `custom-domains.mdx`; `migrate-from-pages.mdx`, "Migrate a live custom domain").

## 5. Release management

- **Versions and deployments:** every upload or settings change makes a version (code, assets, bindings, compatibility settings). A deployment points at one version, or two in a gradual split. `wrangler deploy` and Builds upload a version and deploy it to 100% ([D] `docs/workers/versions-and-deployments/index.mdx`, `deployment-management.mdx`). Asset routing config and `_headers`/`_redirects` travel in each version's upload ([S] `deploy-helpers/src/deploy/helpers/create-worker-upload-form.ts:91-96`), so a rollback also restores them. That's an inference from the upload form, not a doc statement.
- **`wrangler versions upload` / `versions deploy`:** upload without deploying, then deploy at 100% or split. `versions upload` doesn't change triggers; use `wrangler triggers deploy`. A Worker's first upload must be `wrangler deploy`. Deployments use the 100 most recent versions ([D] `deployment-management.mdx`; [S] `deploy-helpers/src/deploy/versions-upload.ts:562-569`).
- **Rollback:** dashboard (Deployments → ⋯ → Rollback) or `wrangler rollback`. It makes a new 100% deployment, reaches back only to the 100 most recent versions, and only to versions not yet deleted (retention: 30 days, but always the latest 100 and anything deployed). Bound resources aren't rolled back, and rollback is refused if a bound KV, R2 or queue no longer exists or a Durable Object class changed ([D] `versions-and-deployments/rollbacks.mdx`; `changelog/workers/2026-11-19-workers-pages-version-retention.mdx`). None of this binds Petawang, which has no bindings.
- **Version skew:** each version serves only its own manifest. There is **no automatic retention of earlier versions' assets**. During propagation ("up to a few seconds"), a gradual split, or a rollback, an open page can ask for a file the serving version lacks. A cached copy from another version doesn't count ([D] `versions-and-deployments/version-skew.mdx`; `static-assets/index.mdx`, "Caching behavior"). The tools are:
  - **version affinity** (`Cloudflare-Workers-Version-Key`, set by a Transform Rule, for gradual splits);
  - **version overrides** (`Cloudflare-Workers-Version-Overrides: name="id"`, only for versions in the current deployment);
  - shipping older hashed files in newer builds.

  ([D] `gradual-deployments/version-affinity.mdx`, `version-overrides.mdx`, `version-skew.mdx`.) For Petawang, what an old tab gets for a lazily loaded chunk depends on `not_found_handling`. With the recommended script it's a 404, which the app can catch and reload. With plain SPA it's HTML that fails as a module, and stays cached for a year.
- **Observability:** Workers Logs, metrics and traces record **Worker invocations**. New Workers get `observability` on by default ([D] `docs/workers/observability/logs/workers-logs.mdx`). Requests served from assets don't invoke a Worker ([D] `static-assets/index.mdx`). That they don't appear in Workers Logs is an inference; **unconfirmed** whether the Worker metrics page counts them. Builds keeps its logs for 90 days.
- **Billing:** requests to static assets are free and unlimited; requests that invoke the script are billed as Worker requests. Free plan: 100,000 a day ([D] `static-assets/billing-and-limitations.mdx`; `docs/workers/platform/pricing.mdx`). With `run_worker_first` patterns, Free-plan requests over the limit get a 429 instead of falling back to assets ([D] `billing-and-limitations.mdx`; [S] `router-worker/src/worker.ts:184-191`).

## 6. The status of Pages

- **The docs steer new projects to Workers.** Pages' overview description reads "For new static and full-stack applications, use Cloudflare Workers", and every Pages overview shows a "start with Cloudflare Workers" partial. The Git-integration guide says "For new Git-connected web applications, use Workers Builds" ([D] `docs/pages/index.mdx`, `partials/pages/workers-for-new-projects.mdx`, `docs/pages/get-started/git-integration.mdx`).
- **No deprecation or end-of-life notice** for Pages was found in the docs or changelogs at this commit. Pages still gets changelog entries (`changelog/pages/2026-08-11-skip-superseded-builds.mdx`).
- **Creating a Pages project:**
  - The docs still describe a "Continue to Pages" link under Create application ([D] `partials/pages/get-started-git-connect-pages.mdx`). That contradicts the owner's dashboard in December 2026, which doesn't offer it; the docs may lag the UI.
  - Wrangler 4.170.0 still has `wrangler pages project create` (`wrangler pages project create --help`, run locally), and the Direct Upload guide still documents it ([D] `docs/pages/get-started/direct-upload.mdx`). Whether the API still accepts a new project is **unconfirmed**; it wasn't tried, since there was no account access.
- **Migration guide points that matter here** ([D] `docs/workers/static-assets/migration-guides/migrate-from-pages.mdx`):
  - set `assets.directory`;
  - choose `not_found_handling` explicitly, since Pages' auto-detection is gone;
  - `_headers` and `_redirects` work natively;
  - Pages' default ignores (`node_modules`, `.git`) need an `.assetsignore`;
  - Pages build variables map across: `CF_PAGES*` becomes `WORKERS_CI*`, and there's no `CF_PAGES_URL`;
  - previews become Worker Previews;
  - `pages.dev` becomes `workers.dev`;
  - a live custom domain moves by deleting the CNAME and adding the Worker custom domain, with a possible gap, and the Pages project is kept until the move is verified;
  - Cache Rules don't cache Worker-generated responses;
  - review version skew.

## Experiments

All runs used `node_modules/.bin/wrangler dev --local --ip 127.0.0.1` (4.170.0) on ports 8790–8797, with `compatibility_date` `2026-12-01` unless noted, against a copy of `dist/` with the current `public/_headers` (4 rules parsed). All processes were stopped afterwards. Requests were made with `curl`, with and without `-H 'Sec-Fetch-Mode: navigate'`.

| # | Config | Key results |
|---|---|---|
| E1 | SPA, no `main` | `/salary` and `/assets/missing.js` (either mode) → 200 `index.html`. `/assets/missing.js` had `Cache-Control: public, max-age=31536000, immutable`. `/salary` had `public, max-age=0, must-revalidate`; `/` had `no-cache`. `/index.html` → 307 `Location: /` with the CSP. A real asset with matching `If-None-Match` → 304 with every `_headers` header. `HEAD` gives the same headers. No `Access-Control-Allow-Origin` anywhere. |
| E2 | `404-page`, `assets/404.html`, no root `404.html` | `/assets/missing.js` → 404 with `assets/404.html` and `immutable`. `/salary`, `/deep/x/y.js` → 404 with an empty body and the CSP. |
| E3 | `404-page` plus a root `404.html` | `/salary` → 404 with the root page. `/assets/missing.js` → `assets/404.html` (nearest wins). |
| E4 | SPA + `main` (always 404) | Non-navigation `/salary` and `/assets/missing.js` → the script's 404, without `_headers`. Navigation → 200 `index.html`. |
| E5 | E4 with `compatibility_date` `2025-03-01` | Every miss, navigation included → the script's 404. |
| E6 | `_headers` with a join, a detach-and-set and placeholders | `x-test: one` and `x-test: two` (two field lines). `Cache-Control: max-age=5` alone. `x-place: a-x.txt`. `/_headers` → 404. |
| E7 | SPA + `main` + `ASSETS` binding (404 for `/assets/*`, else `env.ASSETS.fetch`) | Non-navigation `/assets/missing.js` → 404 text. Navigation → 200 `index.html` (`immutable`). `/salary`, either mode → 200 `index.html` with the CSP. `/`, `/preferences.js` and `/index.html` unchanged. |

[L], the live starter build on finance.alserembani.com:
- `/` → 200 with `cache-control: public, max-age=0, must-revalidate`, `cf-cache-status: HIT`, `nel` and `report-to`, and no ETag on that HTML response;
- `/no-such-page` and `/assets/no-such-file.js` → 404 with an empty body, so it runs `not_found_handling: none`;
- `/index.html` → 307 to `/`;
- a CSS asset had a strong ETag, which turned weak under `br`;
- no `access-control-allow-origin`.

## What this means for Petawang

**`not_found_handling`:** use `single-page-application`, plus a minimal Worker script that 404s `/assets/*` and hands everything else to the assets binding (E7). It is the only option that keeps every client's deep links at 200, makes a missing hashed file a 404 that isn't cached, and applies `_headers` to every HTML response. It costs a Worker invocation only for non-navigation misses. Pure SPA with no script reproduces the year-cached HTML-as-JS problem ADR-0006 was written to prevent.

The unreviewed draft on `backup/step-5-headers-wip` (commit `2572d0b`) has no script, and its comment ("anything else that is missing … gets a 404") is wrong per E1.

**Config** (`wrangler.jsonc` at the repo root):

```jsonc
{
	"$schema": "node_modules/wrangler/config-schema.json",
	"name": "financial-calculator",            // must match the dashboard Worker
	"compatibility_date": "2026-12-01",        // ≥ 2025-04-01: navigations skip the script
	"main": "worker/not-found.js",             // runs only on non-navigation misses
	"assets": {
		"directory": "./dist",
		"binding": "ASSETS",
		"not_found_handling": "single-page-application"
		// html_handling stays auto-trailing-slash: /index.html → 307 /
	},
	"routes": [{ "pattern": "finance.alserembani.com", "custom_domain": true }],
	"workers_dev": false,
	"preview_urls": false,
	"observability": { "enabled": false }      // owner's choice; set it explicitly either way
}
```

```js
// worker/not-found.js: a hashed file that isn't in this version is a 404, never the app.
export default {
	fetch(request, env) {
		if (new URL(request.url).pathname.startsWith("/assets/"))
			return new Response("Not found\n", { status: 404, headers: {
				"Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" } });
		return env.ASSETS.fetch(request);
	},
};
```

Keeping the custom domain in config makes the repo the source of truth. Two side effects: CI deploys override a conflicting DNS record without asking, and dashboard-only custom domains may be replaced (unconfirmed). If the domain isn't final, leave `routes` out and keep `workers_dev: false`; deploys then don't touch dashboard domains.

**Dashboard (Worker "financial-calculator" → Settings → Build):**
- Build command: `bun install --frozen-lockfile && bun run build`
- Deploy command: `bunx wrangler deploy` (or the default `npx wrangler deploy`). Both use the pinned 4.170.0.
- Build variables: `SKIP_DEPENDENCY_INSTALL=1`, `BUN_VERSION=1.4.4`
- Branch control: production branch `main`; untick **Enable Preview Builds**.
- Leave the root directory empty.
- Check that Version URLs and workers.dev show disabled after the first deploy.
- Zone: leave Web Analytics, Rocket Loader and Zaraz off, as today. Decide on **Network Error Logging**: it's on for the zone today and sends failure reports, with the page URL, to Cloudflare. Petawang's URLs carry no input (no search params in `src/`), so this is a policy call under ADR-0002, not a leak of figures.
- Gating still relies on GitHub branch protection, since Builds can't wait for Actions. For manual promotion, set the deploy command to `bunx wrangler versions upload` and promote under Deployments.

**What would need to change (not done here):**
- **ADR-0006:**
  - Title and context: Pages → a Worker with static assets, and why (no new Pages projects in the dashboard; docs point new projects at Workers).
  - Replace the bullet saying Pages serves `index.html` for unknown paths with the SPA mode plus the 404 script.
  - Drop "Pages adds `Access-Control-Allow-Origin: *`": Workers adds no CORS header.
  - Replace the `public/assets/404.html` bullet: nested 404 pages are ignored in SPA mode.
  - Add version skew (no asset retention across versions), NEL, Builds settings (`SKIP_DEPENDENCY_INSTALL`, `BUN_VERSION`, preview builds off, `workers_dev`/`preview_urls` false), and that the Builds token can edit routes.
  - The joining rule and the `/index.html` → `/` redirect (307) still hold.
- **docs/deploy.md:**
  - Rewrite steps 1–2 for the existing Worker (Settings → Build), not "Continue to Pages", and delete the warning to "delete it and start again through Pages".
  - Branch control → untick Enable Preview Builds.
  - Expected headers: no `Access-Control-Allow-Origin`; `nel`/`report-to` may appear.
  - `/assets/no-such-file.js` → 404 `text/plain` from the script; `/no-such-page` → 200 with the CSP (with `curl`, which sends no `Sec-Fetch-Mode`, it goes through the script and binding, which is the same result).
  - Rollback: Deployments → ⋯ → Rollback or `wrangler rollback`, the last 100 versions; note version skew.
- **public/_headers:**
  - Update the comments from Pages to Workers ("Workers redirects /index.html to / with a 307"; joining is the same).
  - Rules are fine as they are. Optionally move `Cache-Control: no-cache` into `/*` and give `/assets/*` `! Cache-Control` before its `immutable` line (detach verified in E6). That would cover future deep links, which today get the default `max-age=0, must-revalidate` because SPA fallbacks match the requested path, not `/`.
  - Delete `public/assets/404.html` if it is restored; it does nothing in SPA mode.
- **e2e/headers.spec.ts:**
  - Replace the `dist/assets/404.html` test with one that checks `wrangler.jsonc`: SPA mode, `main` set, compatibility date ≥ 2025-04-01.
  - Better, run a few requests against `wrangler dev` on `dist/`: `/assets/missing.js` → 404, `/deep/link` → 200 with the CSP, and `/assets/*` gets the year-long `Cache-Control`. Workers' local dev runs the same asset-worker code, so the e2e suite can then see the caching rules, which `vite preview` can't.
  - Update the "Pages joins" wording.
  - If the optional detach is adopted, relax the "later rules set only Cache-Control" check to allow `! Cache-Control`.

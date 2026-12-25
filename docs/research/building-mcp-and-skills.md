# Building and shipping the calculator tools and a skill

Researched 2026-12-25. **Research only: no code, config, ADR or `llms.txt` was changed.** Builds on [assistant-api-and-mcp.md](assistant-api-and-mcp.md) (2026-12-10), which covers the Worker, privacy and transport. Sources are numbered at the end, all read 2026-12-25. *(Inference)* marks our reasoning; *(snippet)* marks a page seen only through a search summary.

## Findings

1. **Claude can now load a skill from the MCP server itself.** It works from connectors in chats on Pro, Max, Ultra, Team and Enterprise, and in Claude Code, with exceptions [1]. Such a skill is updated by a deploy, though Claude says its first appearance can take a day and a changed list hours [1]; an uploaded ZIP is never updated. Free isn't listed, so those people still need the ZIP or links. This updates the earlier "client support unconfirmed".
2. **Adding an output field to a live tool can break clients.** The live `outputSchema` has `additionalProperties: false` [R1]. The SDK client rejects a result that doesn't match the schema it fetched earlier [2]. A new enum value does the same (section 8). Loosen the schema before adding either.
3. **`serverInfo.version` is only a label.** The spec says clients should not change behaviour because of it [3]. Compatibility comes from stable names and additive changes.
4. **Add two tools, not one large one or many small ones.** One per question a person asks, each complete in one call.
5. **The in-process tests already match the SDK's guide** [4]. Missing: a stored copy of the tool definitions, and scripted runs of the hand-run prompts.
6. **The draft skill is well within the size limits, but has gaps that would produce wrong or refused links** (section 4).
7. **The live `llms.txt` contradicts the live tool.** It says "there is no calculation endpoint to call" [R2], while `/mcp` answers publicly. ADR-0010 says people read about the tool there.

## 1. Tool design

**What the sources say**

- More tools don't always help. A tool can combine several steps, should return what matters rather than everything, and should name inputs unambiguously [5].
- Anthropic's `mcp-builder` skill says to cover the whole API when unsure [6]. That suits large APIs, not three calculators *(inference)*.
- Input mistakes belong in tool results with `isError`, so the model can correct itself. Unknown tools are protocol errors [7].
- Server `instructions` are for what tool descriptions can't say: how tools relate, and shared limits. They shouldn't repeat descriptions, and no client is guaranteed to use them [8]. Claude Code loads only tool names and `instructions` at the start, and cuts `instructions` at 4,096 characters [9].

**When to split or combine** *(inference)*: split when the questions need different inputs or have different limits on what may be said. Combine when a model would always call both.

**Size.** The `salary_breakdown` definition is about 16,000 characters, of which about 13,000 are the output schema; its description is 842. A typical result is about 2,000 characters, sent twice [R1]. Three tools of that size would be roughly 12,000 tokens at four characters a token *(inference)*. Whether clients give the output schema to the model is unconfirmed.

### Commitments (`commitments_breakdown`, suggested)

| | Proposal *(inference from the code)* |
|---|---|
| **Takes** | `payments`: up to 20 of `{kind, amount, every}`, where `every` is month, two weeks or year as the kind allows. `cardsOwed`: statement balances, kept separate because a card's number is what's owed, not what's paid. |
| **Salary** | **Yes, again.** The server keeps nothing, so it needs the same salary fields to get take-home. Make them all-or-nothing: with none, return totals and a warning; with some, refuse and name what's missing (ADR-0010). |
| **Returns** | Each line's monthly amount, group totals, take-home used, what's left, DSR and NDI, the benchmark beside each with source and date, warnings, link. |
| **Never returns** | A verdict, a target or an overall rating. "Above BNM's 60% high-DSR line" is the ceiling of what it says. |

Don't ask for a take-home copied from the first tool: a miscopied number would go unnoticed, and the link needs salary details anyway.

### What you own (`what_you_own_breakdown`, suggested)

| | Proposal *(inference from the code)* |
|---|---|
| **Takes** | `items`: up to 20 of `{kind, value}`; EPF by account; `age` only when EPF is given, since it decides which accounts exist and when they open; `owed`: balances still owed, optional. |
| **Salary** | **No.** Net worth and access groups don't use it. Months covered and the household ratios need commitments or salary, so leave them to the page. |
| **Returns** | Total owned, the four access groups, what's owed, net worth with and without EPF, warnings, link. |
| **Leave out** | Projections. ADR-0003's scenarios and assumptions must stay together, and an assistant may quote one number. |

**A link gap to settle:** a prefilled link carries loan instalments and card balances, but not loan balances. If the tool subtracts a house loan, the page opened from its link will show a higher net worth. Return a warning that says so, or leave `owed` out of the first version.

## 2. Versioning and compatibility

- A server's tool list may change over time. `listChanged` only says whether it sends notifications [7]. Keeping it `false` is fine.
- The 2026-07-28 spec requires `ttlMs` and `cacheScope` on `tools/list` [10]. The SDK sends `0` and `private` by default [11], and so does Petawang [R1]. That means "treat as stale at once", which is the safe setting while tools are being added.
- Some clients keep their own copy. Claude says a changed *skill* list can take hours to show in chats [1]. OpenAI scans tool metadata at submission and checks changes *(snippet)* [12].
- I found no spec rule for retiring a server's own tool; its deprecation policy covers protocol features [10].

**Suggested rules** *(inference)*

| Change | Safe? |
|---|---|
| New tool; new optional input; clearer description | Yes. Re-run the evals: descriptions change behaviour |
| New output field, warning id or enum value | Only once the output schema allows it |
| New required input; renamed or removed field; changed meaning | No. Add a new tool and keep the old one answering |
| New rules year | Yes, if the shape is unchanged |

Keep one version constant, raised on each tool or skill change and noted in a short changelog. When retiring a tool, take it off the list but keep answering it, as Sentry does with old names [13].

## 3. Testing

| Layer | What to do | Cost |
|---|---|---|
| **In-process client** | Keep. Run the same suite for each tool | None |
| **Stored definitions** | Save each tool's name, description and schemas; fail when they change unnoticed. GitHub does this for every tool [14] | None |
| **Live smoke test** | Inspector's command line can connect, list and call, with exit codes for CI; pin its version [15]. Add to `live-check.yml` | None |
| **Model evals** | Turn T1–T11 and the link prompts into a file with expected figures and forbidden phrases | See below |
| **By hand** | One pass per release in claude.ai, plus ChatGPT and Gemini | Owner's time |

**Evals.** Anthropic advises pairing each prompt with a checkable result, avoiding checks that fail on formatting, and holding some prompts back [5]. For skills: at least three evaluations, a run without the skill to compare against, and tests on each model you expect people to use [16]. To test when a skill triggers, the Agent Skills guide suggests about 20 prompts, three runs each [17]; `skill-creator` automates that [18].

**Automating Petawang's kit** *(inference)*:

- Use `claude -p` with `--mcp-config` and JSON output, which reports `total_cost_usd` [19].
- Check with code: the right tool was called, its arguments, figures in the reply, the link after `#`, no `?gross=`. Use a person or a model only for "did it advise?".
- `claude -p` can't load skills from an MCP server [9], so test the skill from a local folder.
- Use invented figures. Run before a merge that changes tool text, not on every commit.

**Cost.** No source gives a price for a run like this. Our estimate: 36 prompts at about 30,000 input and 1,000 output tokens each is about **US$2.50 on Sonnet 5.6** or **US$0.13 on Haiku 5.5**, at list prices [20]. Claude Code's own prompt adds to that.

## 4. The draft skill against official guidance

**Passes:** the name is valid; the description is 454 characters (limit 1,024), in the third person, and says what and when; the file is 89 lines (guidance: under 500) [16][21]; `metadata.version` is a permitted field [21]; the ZIP has the folder at the top, as Claude requires [22].

| Line | Fault | Fix |
|---|---|---|
| 47 | No limits on `gross`. The page refuses below RM1,700 or above RM100,000 [R3] | Add the range, and give no link outside it |
| 55, 57–62 | "Amounts are a month" has no rule for yearly or two-weekly payments, and the card row is an amount owed | Add the conversions `llms.txt` has: yearly ÷ 12; two-weekly × 26 ÷ 12 |
| 73 | Warns that saving replaces the list for `own` only. A link with commitments covers that whole record too [R3] | Say it for both |
| 43–53 | `skbbk` and `wife` are missing, though test prompts T10 and P9 use them | Add both |
| 52 | "Never swap in another year" is right for links, but the tool uses the latest rules and warns. "From `2025`" will also need upkeep | Limit the rule to links; say to pass on the tool's warning |
| 16 | Anthropic advises full tool names, `Server:tool` [16]. People can name a connector differently *(inference)* | Write "Petawang's `salary_breakdown` tool" and test it |
| 19 | Says Petawang doesn't keep figures, but not that the AI provider keeps the conversation (ADR-0010) | Add one sentence |
| 3 | One Malay phrase, and no limits on scope | Add *komitmen*, *simpanan*, *harta*; exclude tax relief, which has no link start, and other countries |

There are no evaluations yet. Keep it as one file: it's short, and easy to upload or paste. The key tables repeat `llms.txt` and `link.ts`, so generate them from the same constants or test that they match.

## 5. Distribution

| Route | Needs | Upkeep | For Petawang |
|---|---|---|---|
| **Add by URL** | Nothing more | None | Keep as the main route |
| **Skill served by the server** [1] | Skills extension, 2026-07-28 protocol, `resources` capability | Ships with each deploy | **Best fit** |
| **ZIP download** [22] | A page with the file and version | People replace it themselves | Yes, for Free and other apps |
| **Claude connector directory** [23][24] | Paid plan; titles and annotations; documentation and privacy policy URLs; support contact; every tool tested | Tools change by deploying; listing edits are reviewed | Later. Automatic scan, listed as Community by default |
| **Claude plugin directory** [25] | Public GitHub repo, README, licence, scans. Skills can't be submitted alone | New commits rescanned; raise the version | Later, if at all |
| **OpenAI plugin directory** *(snippet)* [12] | Verified identity; four listing URLs; five positive and three negative tests; a demo recording | Skill or listing changes need a new review | Skip for now |
| **MCP Registry** [26] | `server.json`, proof of the domain or GitHub name | New version for each change; still in preview | Skip: aimed at apps and aggregators |
| **Marketplace in a repo; `npx skills add`; `.well-known`** [27] | JSON files, or an index at `/.well-known/agent-skills/` or `/skills/` | Low; the user runs the update | Skip: for people using coding tools |

ChatGPT is marked "Partial" for skills over MCP in a community-kept table [28]. OpenAI's help page names only Business, Enterprise, Healthcare and Edu for skills *(snippet)* [29], so personal plans remain unresolved.

## 6. What companies do

| Project | Tools | Versions | Tests | Skill and server |
|---|---|---|---|---|
| **Cloudflare** [30] | 4 listed in its README, instead of about 2,600 | Main URL has no version | Unit tests, plus blind agent tasks | Skills repo; the server syncs it and serves it |
| **Sentry** [13] | 73 in its token report; fallback limit 25 | Old names kept but unlisted | Unit, output snapshots, model evals on tool changes, token report | One folder, served by the server and installed by its CLI |
| **GitHub** [14] | 166 stored definitions, including variants | Aliases for renamed tools | Definition snapshots and a diff on each PR | Skills built in, off by default |
| **Notion** (local server) [31] | 22 | v2.0.0 removed three tools and listed replacements | 13 test files | None in this repo; the hosted server is favoured |
| **Stripe** [32] | Hosted server; source not in this repo | Local packages retired for the hosted server | Plugin script tests | Skills published on its docs site, copied hourly; edits to copies blocked |
| **Anthropic skills** [18] | — | One of its skills has a version field | Eval tools in `skill-creator` | Marketplace file in the repo |

The shared pattern: **one source for the skill, copied by machine, next to a hosted server.**

## 7. What it means for Petawang

### Order *(inference)*

1. **Foundations.** Correct `llms.txt` when the tool may be announced. Allow extra output fields. Add the version constant, stored definitions, two or three sentences of `instructions`, and the eval script with today's prompts.
2. **Commitments tool.** The harder one: it reuses salary input and carries benchmarks.
3. **The skill, served from the server, with a ZIP of the same file.** Claude's docs say a few well-named tools may need no skill [33], so first compare results with and without it.
4. **What you own tool**, once the loan-balance question is settled.
5. **Directories**, only if people ask.

The skill already says "a connected Petawang tool that covers the question", so an older copy still works when a tool is added.

### Share across tools

- Salary fields and their checks; the `amount`, `source`, `note` and `warning` shapes; `language`; the wrapper that hides thrown errors; annotations.
- **A link writer for `loan`, `card`, `bnpl`, `pay` and `own`.** `writeLink` handles only salary and one EPF key today [R3].
- The test setup, so ADR-0010's promises run against every tool.
- Page wording in both languages. Trial builds with either calculation, or with Commitments' English DSR and NDI text, pulled in no React and added under 6 KB gzipped to the Worker's 110 KB [R4].

### Definition of done, per tool

- [ ] Figures match the page for hand-worked cases, in whole sen
- [ ] Each input is listed as warn or reject, with a test; errors never repeat a value
- [ ] Benchmarks carry publisher and date; no verdict, product or "should"
- [ ] English and Malay together
- [ ] The link reopens the same figures, or a warning says what differs
- [ ] The largest allowed request fits 8 KB; stored definition reviewed; version raised
- [ ] About 12 prompts pass, some in Malay, including one asking for advice and one with missing details
- [ ] One hand run in claude.ai; `llms.txt`, About and the skill updated

### Skip

A search tool, a do-everything tool, retirement projections, sign-in, a second repository, URL versions, scripts in the skill, and evals on every commit.

### Questions for the owner

1. May the tool be announced now, or does `llms.txt` wait for the lawyer's answer (ADR-0010)?
2. Is a skill served by the server, plus a ZIP, the right shape? The SDK marks its `extensions` option experimental [34].
3. Should Commitments also accept a take-home from a payslip, for people who won't share age and status?
4. Should What you own subtract loan balances the link can't carry, with a warning, or wait until links carry them?
5. Is a few US dollars per release, on an API key, acceptable for evals?
6. Is a licence wanted? The public repo has none detected, and a plugin listing requires one [25].

## 8. Does today's server hold up? (second pass, 2026-12-25)

**Yes: the foundation is right and needs no rebuild.** One thing should change before the next output change, and three before or with the Commitments tool. Checked on the live server and in the code; nothing was changed.

### Already right

| Part | Evidence |
|---|---|
| Speaks the current protocol (2026-07-28) and the older ones | Live calls in both [R5] |
| Follows the protocol's rules for one read-only tool | Official conformance suite [35], ten scenarios. Every failure was traced; see below |
| Refuses wrong methods, versions, headers, oversized bodies and web pages | Live calls [R5]; the tests cover the methods, body size and web pages |
| Input errors come back as tool results that name the field | Matches the spec [7] and Claude's review checklist [23] |
| Read-only annotations and title, name under 64 characters, no hidden instructions | Claude's review checklist [23] |
| Small answers: about 4,000 characters, against Claude's limit of about 150,000 | [36] |
| No sign-in, one address, no redirect | Claude's connector guide [36][37] |
| The rate limit is on, as #212 decided | Read from Cloudflare [R5]. #241 is still open: its other half is the monthly count |

**The conformance failures aren't faults here.** Five header checks failed because the suite sends plain HTTP to port 80, which Cloudflare redirects; the same five kinds of wrong header sent over HTTPS were all refused correctly (`400`, `-32020`). Seven need test tools, prompts or resources we don't have. Two are about change notifications, which we refuse on purpose because we declare `listChanged: false`. The localhost check can't run against a public address.

### Should change

1. **Open the answer format, before the next output change.** Reproduced with our SDK version (2.6.0): a client that had listed the tool rejected the next call after we added a field, and also after we added **a new value to an enum** [R6]. So a new `warnings[].id` or `reasons` code breaks it too, not only a new field.
   - Sentry met this in production. It now removes `additionalProperties: false` from the listed schema and keeps its own strict check [38].
   - That doesn't open enums. List the ids in the description and type them as text, as `notes[].id` already is.
   - Ship the looser schema first and new fields in a later deploy. The risk is small today, because our list is marked stale at once and only chats already open are affected.
2. **Add server `instructions`, with the Commitments tool.** With one tool there's little to say. With three, they should say which tool answers which question and that salary details must be sent again. Cloudflare, GitHub and Context7 all send them [14][30][39]. Lead with what matters: Claude Code cuts them at 4,096 characters [9].
3. **Watch the CPU limit as tools are added.** The Free plan allows 10 ms a request [40]. In a local run, a warm request used about 2 ms, but the first after a start used about 19 to 27 ms [R6]. Live, the slowest 1% of Worker requests used about 55 ms, with **no errors in seven days** [R5]; Cloudflare tolerates occasional overruns. Each new tool adds schemas to build, so measure the first request in each tool's pull request. If errors appear, build the schemas once at start-up, or move to the paid plan.
4. **Store the tool definitions and run the conformance suite** when the server or SDK changes (section 3). The suite would need a short list of expected failures.

### Know, but don't change

- **The rate limit counts by IP address, and all Claude users share Anthropic's addresses** [41]. A limit hit by one busy address could block other people's calls for a few seconds. The current threshold leaves plenty of room at about two calls an answer. If use grows, Claude's guide suggests letting Anthropic's addresses through [37].
- **Refusing unknown inputs is stricter than some.** Context7 accepts common wrong names for its inputs [39]. Ours refuses and names them, which fits ADR-0010.
- **No name prefix on the tool.** Anthropic's builder guide suggests one [6], but Sentry and Cloudflare don't use one, and renaming a live tool breaks people.
- **Server Card and AI Catalog** (public files that describe a server) are experimental in the SDK [42]. Skip until they settle.

## Couldn't verify

- `developers.openai.com` is blocked by the session's network settings, and `help.openai.com` was already known to be. OpenAI facts are snippets. `modelcontextprotocol.io` and `agentskills.io` were read from their GitHub sources.
- That a skill served by Petawang's Worker loads in Claude: nothing was built.
- Stripe's and Notion's hosted servers: source isn't public in the repos read.

## Sources

**This repo and the live site**

- **[R1]** `POST https://finance.alserembani.com/mcp`, `tools/list` and one made-up `tools/call`; `worker/mcp.ts`; `src/tool/salary-breakdown.ts`
- **[R2]** `https://finance.alserembani.com/llms.txt`
- **[R3]** `src/prefill/link.ts`; `src/breakdown/details.ts`; draft skill and test kits in the project files
- **[R4]** Trial Vite builds of a copy in `/tmp`; not deployed
- **[R5]** Live calls to `/mcp`, and Cloudflare's own rate-limit rule and Worker metrics for the seven days to 2026-12-25 (the metrics cover the whole Worker, not only `/mcp`)
- **[R6]** Two throwaway tests run in the repo and deleted: a client that listed a tool before its output changed, and CPU time per request

**Official documents and source code**

1. Claude, [Serve skills from your MCP server](https://claude.com/docs/connectors/building/skills.md)
2. MCP TypeScript SDK `09a097d`, [clients/calling.md](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/clients/calling.md)
3. MCP spec 2026-07-28, `1840cf5`, [discover.mdx](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/server/discover.mdx)
4. MCP TypeScript SDK, [testing.md](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/testing.md)
5. Anthropic, [Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (read as extracted quotes)
6. `anthropics/skills` `719bc4d`, [mcp-builder](https://github.com/anthropics/skills/blob/main/skills/mcp-builder/SKILL.md)
7. MCP spec, [tools.mdx](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/server/tools.mdx)
8. MCP blog, [Server instructions](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/blog/content/posts/2025-11-03-using-server-instructions.md)
9. Claude Code, [MCP](https://code.claude.com/docs/en/mcp.md)
10. MCP spec, [caching.mdx](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/server/utilities/caching.mdx) and [changelog.mdx](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/changelog.mdx)
11. MCP TypeScript SDK, [clients/caching.md](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/clients/caching.md)
12. OpenAI, [MCP review requirements](https://developers.openai.com/plugins/deploy/app-review) and [submission](https://developers.openai.com/plugins/deploy/submission) *(snippets)*
13. `getsentry/sentry-mcp` `2127dec`, [adding-tools.md](https://github.com/getsentry/sentry-mcp/blob/main/docs/contributing/adding-tools.md), `adding-agent-skills.md`, `token-cost-tracking.md`, `eval.yml`
14. `github/github-mcp-server` `abadc77`, [testing.md](https://github.com/github/github-mcp-server/blob/main/docs/testing.md), `tool-renaming.md`, `feature-flags.md`, `mcp-diff.yml`
15. MCP Inspector `635d445`, [cli-smoke-testing.md](https://github.com/modelcontextprotocol/inspector/blob/main/docs/cli-smoke-testing.md)
16. Anthropic, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
17. Agent Skills `83021e2`, [evaluating skills](https://github.com/agentskills/agentskills/blob/main/docs/skill-creation/evaluating-skills.mdx) and [optimizing descriptions](https://github.com/agentskills/agentskills/blob/main/docs/skill-creation/optimizing-descriptions.mdx)
18. `anthropics/skills`, [skill-creator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md)
19. Claude Code, [headless mode](https://code.claude.com/docs/en/headless.md)
20. Anthropic, [Pricing](https://platform.claude.com/docs/en/about-claude/pricing.md)
21. Agent Skills, [specification.mdx](https://github.com/agentskills/agentskills/blob/main/docs/specification.mdx)
22. Claude, [Create custom skills](https://claude.com/docs/skills/how-to.md)
23. Claude, [Submit a connector](https://claude.com/docs/connectors/building/submission.md) and [review criteria](https://claude.com/docs/connectors/building/review-criteria.md)
24. Claude, [After publishing](https://claude.com/docs/connectors/building/after-publishing.md)
25. Claude, [Submit a plugin](https://claude.com/docs/plugins/submit.md) and [its checklist](https://claude.com/docs/plugins/pre-submission-checklist.md)
26. MCP Registry, [remote servers](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/registry/remote-servers.mdx) and [versioning](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/registry/versioning.mdx)
27. `vercel-labs/skills` `cf40f6e`, [commands.md](https://github.com/vercel-labs/skills/blob/main/docs/commands.md), `src/diagnostics.ts`
28. MCP, [client-matrix.mdx](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/extensions/client-matrix.mdx)
29. OpenAI, [Skills in ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) *(snippet)*
30. `cloudflare/mcp` `616f5db`, [README](https://github.com/cloudflare/mcp/blob/main/README.md), `bench/README.md`, `src/skills/sync.ts`; `cloudflare/skills` `632f781`
31. `makenotion/notion-mcp-server` `9508ae7`, [README](https://github.com/makenotion/notion-mcp-server/blob/main/README.md)
32. `stripe/ai` `335fe82`, [README](https://github.com/stripe/ai/blob/main/README.md), `sync-skills.yml`, `guard-skills.yml`
33. Claude, [Decide what to include in your plugin](https://claude.com/docs/connectors/building/what-to-build.md)
34. MCP TypeScript SDK, [skills guide](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/skills/mcp-typescript-sdk-skills/references/server.md)
35. MCP, [conformance suite](https://github.com/modelcontextprotocol/conformance) 0.2.0
36. Claude, [Build an MCP server](https://claude.com/docs/connectors/building/index.md)
37. Claude, [Troubleshoot your connector](https://claude.com/docs/connectors/building/troubleshooting.md)
38. `getsentry/sentry-mcp` `2127dec`, [output-schema.ts](https://github.com/getsentry/sentry-mcp/blob/main/packages/mcp-core/src/internal/tool-helpers/output-schema.ts)
39. `upstash/context7` `6bbb0fa`, [packages/mcp/src/index.ts](https://github.com/upstash/context7/blob/master/packages/mcp/src/index.ts)
40. Cloudflare, [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
41. Anthropic, [IP addresses](https://platform.claude.com/docs/en/api/ip-addresses)
42. MCP TypeScript SDK, [server-card.md](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/servers/server-card.md)

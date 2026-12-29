# The calculator tool: what an assistant sends is worked out and forgotten

Amends [ADR-0002](0002-data-stays-on-device.md). It doesn't replace it.

People already paste their figures into AI assistants and ask for a Malaysian salary breakdown. The assistants guess at the rules or build a prefilled link to Petawang (#129). We will offer the breakdown as a **calculator tool**: an MCP server at `/mcp` on the existing Worker, which an assistant calls with the figures a person gave it (#206, decided on #210, #212, #213). The figures come from the assistant provider's cloud, not from the person's device. So ADR-0002's promise can't cover them, and Petawang now makes two promises side by side:

- **Petawang's pages:** "What you enter stays on this device." Unchanged. The pages send nothing, and nothing in this decision changes them.
- **The calculator tool:** "What an assistant sends is worked out and forgotten." Petawang works out the breakdown, sends it back and keeps nothing: no record of the figures, no logs, no account.

We chose this over a JSON API (no demand, and assistants can't call one from chat) and over keeping no server at all (assistants would go on guessing). The trade-off: a person's figures do reach Cloudflare and Petawang's code now, for the length of one request.

## Guarantees

Each guarantee is backed by a test that fails if it changes.

- **POST only.** Figures never go in an address. Cloudflare's zone analytics keep the query string for 31 days or more on every plan. Any other method gets 405. A body over a few KB is refused with 413 before it is read.
- **No storage of any kind.** The Worker has no KV, D1, R2, Durable Object or Analytics Engine binding.
- **No logs.** The tool writes no `console` output and uses a no-op SDK logger. Worker observability stays off. The zone has no Logpush job and never gets one, whatever the plan allows: Logpush request logs carry full addresses. Atif's Free plan doesn't offer it today, but a 2026-09-30 Cloudflare changelog says Free can turn it on, so this is a rule, not a plan limit.
- **`Cache-Control: no-store`** on every response, and **no CORS**: browsers on other sites can't call it.
- **Errors say what's wrong without repeating the value** ("gross must be a whole number of ringgit", never the number sent).
- **No figure is copied into request headers**, so no `Mcp-Param-*` or similar.
- **Read-only and without sign-in.** The tool changes nothing, and Petawang has no accounts to sign in to.
- **Any later change that stores or logs anything needs a new decision**, including counting by input or "anonymised" samples.

## Warn or reject

Decided by Atif on 2026-12-12, for this tool and every calculator tool Petawang adds later. When the input has one sensible reading and the figures stay right, the tool **warns and still works it out**. When working it out would mean guessing something about the person, it **rejects**: missing or contradictory details, impossible values and unknown keys.

- **Warns:** a salary below the RM1,700 minimum wage is worked out, with a warning. Since 2026-12-26 its EPF is on the salary itself. It has a link since 2026-12-26, when Atif decided the Salary page takes such a salary too, from RM0. A salary above RM100,000 a month, the Salary page's limit, is still worked out, up to RM10,000,000, with a warning and no link. `spouse: working` sent with a status other than married is left out: a married person whose spouse works gets no spouse relief and is taxed as someone without a spouse, so either reading gives the same figures. Since 2026-12-27 it takes allowances, overtime and commission, as the Salary page does. A prefilled link can't carry them, so the link opens the salary alone, with a warning.
- **Rejects:** married without `spouse`, since it sets the tax category. `spouse: not-working` with a status other than married, since the person may be married, and then the spouse relief changes the tax (RM514.20 against RM450.85 PCB a month at RM8,000 in 2026). Children with single, since the person may not be single. `wife` with a status other than married, since the person may be married. An allowance without an answer on whether EPF is taken from it, or whether it's taxed, since employers differ and both change the figures. The assistant is told the usual answers, the ones the Salary page starts with, for someone who doesn't know, and to say they're assumed. A bonus, since the figures are for a usual month.

The second tool, `commitments_breakdown`, follows the same rule (2026-12-27):

- **Warns:** no salary and no take-home, since the totals are right without one. It gives no DSR or NDI then. The person's own take-home, since DSR and NDI are right for it but the link can't carry it: in a real chat, an assistant that couldn't send one worked DSR out itself, with lending limits that had no source. A take-home worked out from the salary as RM0 or less, since there's nothing for DSR and NDI to be a share of. Everything said above about a salary also holds here.
- **Rejects:** a salary without its age or status, a take-home and a salary together, a take-home of RM0 or less sent as the person's own, a loan's balance in place of what's paid, how often a payment is made or payments left for a kind the Commitments page doesn't ask it of, and more lines than the page's list holds.
- **Benchmarks** come with their publisher and the day they were checked, in the page's own words. The tool gives no overall rating.

The third, `what_you_own_breakdown`, does too (2026-12-27):

- **Warns:** nothing said about what's owed, since what's owned is still right. A prefilled link can't carry what's owed, so the page opened from it shows another net worth. From 55 it leaves out EPF too: that key needs the age, and saving a link with an age but no salary would replace the saved salary.
- **Rejects:** EPF without the age, or without each of the accounts that age has, since which can be used now would be a guess. EPF as one total is the common case: the assistant is told to ask for each account.
- **No projection.** [ADR-0003](0003-projections-accepted-at-medium-risk.md)'s range and what it assumes stay together, on the page, since an assistant may repeat one number alone.

A refusal returns no figures. It names the fields that are wrong and what each accepts (an answer that turns on another field is checked once that field is right), and it never repeats the value sent.

## The Petawang skill

Decided on 2026-12-29 (#609). The server can also offer the **Petawang skill**: a file of instructions that tells an assistant when to use Petawang and how to give its answers.

- It's fixed text, the same for everyone. An assistant asks for it by name and sends no figures, and the guarantees above hold for those requests too. One differs: when an assistant asks for a skill that isn't there, the refusal repeats the name it asked for. That's a name, never a figure.
- The three tools, what they take and what they answer don't change with it.
- One switch turns it on, together with its ZIP on the site. It stays off until the lawyer says whether Petawang answers for what an assistant says when it follows Petawang's instructions (#615).

## What it can't promise

- An account member running a live tail on the Worker sees request addresses and headers, but never the POST body.
- Cloudflare processes every request as Petawang's host.
- The assistant's provider keeps the conversation, figures included, under its own terms. Petawang can't change that and says so where people read about the tool.

## Consequences

- People read about it on About and in `llms.txt`, under the name **Calculator tool**. "MCP" appears only in `llms.txt` and developer-facing text. A separate privacy page comes only if the tool is listed in connector directories (#215).
- Use is watched without logs: `/mcp` call and error counts from Worker metrics carry no figures, are kept for 3 months, and join the monthly read of `/go/` counts (#187).
- Protection on the Free plan (#212): one free WAF rate-limiting rule on `/mcp`, with a generous threshold that Atif sets at launch. It acts before the Worker. There is no Workers rate-limiting binding. The account's daily cap of 100,000 Worker requests is accepted as the ceiling. It is shared with the account's other Workers and resets at 08:00 MYT. Past the cap, pages keep loading and `/mcp` answers 429 until the reset. Nothing is billed. If abuse shows up, we decide then between Workers Paid and a tighter rule.
- ADR-0001 still holds: the tool returns figures, reasons and sources, never advice. Every answer carries what it assumes and the site's line that it's an estimate, not financial advice. An assistant may wrap it in advice of its own. Whether that changes Petawang's position is question 13 on the lawyer list. Building doesn't wait for the answer; launch does.
- Whether the PDPA treats a breakdown worked out at Cloudflare and forgotten differently from one that never leaves the device is question 14 on the lawyer list.
- The research is in `docs/research/assistant-api-and-mcp.md` and `docs/research/free-plan-rate-limit.md`.

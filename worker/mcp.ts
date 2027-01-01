// The calculator tool at /mcp (ADR-0010, spec #231): an MCP server with three read-only tools,
// `salary_breakdown`, `commitments_breakdown` and `what_you_own_breakdown`. Stateless: a fresh server per request, nothing kept between requests.
//
// What it promises, each part tested in tests/calculator-tool*.test.ts:
// - POST only (405 otherwise), so figures never travel in an address.
// - A body over MAX_BODY bytes gets 413 before anything is read.
// - A request that carries an Origin gets 403: no web page may call it (no CORS either), and one
//   for a host other than Petawang's gets 403 too. (`wrangler dev` serves the route's host.)
// - No subscription streams: the tool list never changes, and an open stream would hold the
//   Worker for nothing.
// - No logs: the SDK's logger and error callback are no-ops, and nothing here calls `console`.
// - A failure inside the calculation gets a fixed message: a thrown message could hold a figure.
// - Every response is `Cache-Control: no-store`.
// - Errors name the field and its limits, never the value (src/tool/).
//
// Once it launches, it also serves the Petawang skill (worker/skill.ts, #612), under the same promises.

import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import {
	commitmentsBreakdown,
	commitmentsBreakdownInput,
	commitmentsBreakdownOutput,
} from "#/tool/commitments-breakdown";
import {
	salaryBreakdown,
	salaryBreakdownInput,
	salaryBreakdownOutput,
} from "#/tool/salary-breakdown";
import {
	whatYouOwnBreakdown,
	whatYouOwnBreakdownInput,
	whatYouOwnBreakdownOutput,
} from "#/tool/what-you-own-breakdown";
import { servedSkill } from "./skill";

/** Bytes. A real call is well under 2 KB, envelope included. */
export const MAX_BODY = 8192;

const HOST = "finance.alserembani.com";

/** What the tool is for and what it takes, first: an assistant chooses by it. */
const DESCRIPTION =
	"Works out a monthly salary breakdown for a private-sector employee in Malaysia, under the published rules for a year (the latest by default): take-home, EPF, SOCSO, EIS and PCB (monthly tax deduction), the employer's shares and cost, and, when asked, PPZ's zakat working for Muslims working in Kuala Lumpur, Putrajaya or Labuan. It needs the salary, age and marital status, and whether the spouse works when married. It also takes the allowances, overtime and commission someone usually gets every month, but not a bonus. Missing details, and contradictory ones that would change the figures, are refused rather than guessed. A year Petawang doesn't have gets the latest rules, with a warning. A salary below the RM1,700 minimum wage, or above RM100,000 (the Salary page's limit), is still worked out, with a warning, and above RM100,000 without a link. Returns each amount in whole sen and as ringgit text, any warnings, a link that opens the salary's breakdown on Petawang, what the figures assume, the reason for any figure that isn't the usual rate, and the rules year and sources, in English or Malay. The figures are estimates. It doesn't give advice or recommend products.";

const COMMITMENTS_DESCRIPTION =
	"Works out what someone in Malaysia pays a month for loans, cards and other regular payments: each as a monthly amount (a credit card at its minimum payment), with the totals. With their salary details or take-home it also gives what's left of the take-home, the debt service ratio (DSR) and the net disposable income (NDI), beside benchmarks from Bank Negara Malaysia and PIDM, each with its source and the day it was last checked. Use it, rather than working it out yourself, for how much of a pay goes to debts, what's left after them, or DSR: it has the benchmarks and their sources. A salary without age or marital status is refused rather than guessed. It doesn't take loan balances or day-to-day spending, and doesn't say whether a loan would be approved. Returns each amount in whole sen and as ringgit text, any warnings, a link that opens the same list on Petawang, and what the figures assume, in English or Malay. The figures are estimates. It doesn't give advice or recommend products.";

const WHAT_YOU_OWN_DESCRIPTION =
	"Works out the net worth of someone in Malaysia: what they own less what they still owe, with and without EPF, and what they own split by when the money can be used (now, for set purposes or later, locked until 55 or 60, and property and things). It takes savings, investments, property and vehicles at the values the person gives, EPF by account with their age, and the balances still owed on loans and cards. It takes no salary, looks up no prices and projects nothing. Returns each amount in whole sen and as ringgit text, any warnings, a link that opens what's owned on Petawang, and what the figures assume, in English or Malay. The figures are estimates. It doesn't give advice or recommend products.";

/**
 * How to choose a tool and use an answer, most important first, for assistants whose app passes a
 * server's instructions on. Not every app does, so nothing here is the only place a limit is given.
 */
const INSTRUCTIONS = [
	"Petawang works out figures from Malaysia's public rules. `salary_breakdown` is for take-home and deductions. `commitments_breakdown` is for loans and other regular payments, what's left after them, and DSR. `what_you_own_breakdown` is for savings, investments, property and net worth. Petawang keeps nothing between calls, so send the details again to each. When you use it:",
	"1. Use only what the person told you. `salary_breakdown` always needs a salary; `commitments_breakdown` needs one only for what's left, DSR and NDI, and takes the person's own take-home in its place. A salary needs an age and marital status too. If one is missing, or whether the spouse works when married, ask; never guess. For someone married, divorced or widowed, ask about children under 18 too: none given counts as 0.",
	"2. Allowances, overtime and commission paid every month go in `otherPay`, never in the salary: ask if a salary given may already include them. For an allowance, ask whether EPF is taken from it, which the payslip shows, and whether it's taxed. A bonus and claims aren't counted: say so. For a bonus, Petawang's Pay changes page works out the year: `https://finance.alserembani.com/pay-changes`, or `https://finance.alserembani.com/ms/pay-changes` in Malay, with no values in the address.",
	"3. For a credit card, ask what's owed on the latest statement. For a loan, ask what the person pays a month, not the balance. Net worth is the other way round: it needs the balance.",
	"4. Pass on every warning in the answer.",
	"5. Give the figures as they are, and say every time that they're estimates, not financial advice (`notAdvice`). Give a benchmark with its publisher. Add no plan, such as a figure to budget or live on, no verdict on a figure and no product.",
	"6. Give the person the `link`, so they can check the breakdown on their own device. When it's null, give none and don't build one.",
	"7. Ask for `zakat` only when the person asks about zakat, and say who the figure is for (`zakat.appliesTo`).",
	"8. If the payslip differs, `assumptions` and `notes` give the usual reasons.",
].join("\n");

declare const __PETAWANG_SKILL__: boolean;

/**
 * Whether this build serves the Petawang skill (`skillDefine`, launch-switch.ts). Off when nothing says,
 * as in the unit tests. A build with it off doesn't carry the skill.
 */
const SERVES_SKILL =
	typeof __PETAWANG_SKILL__ === "boolean" && __PETAWANG_SKILL__;

/** A label for people, raised with each change to what the tool takes or gives. */
const VERSION = "1.5.0";

const CALCULATION_FAILED =
	"The breakdown couldn't be worked out for these details. Nothing was kept.";

const quiet = () => {};

/** Every tool works figures out and changes nothing. */
const ANNOTATIONS = {
	readOnlyHint: true,
	destructiveHint: false,
	idempotentHint: true,
	openWorldHint: false,
};

/** A tool's answer, or the fixed message when working it out fails: a thrown one could hold a figure. */
function answered<T extends Record<string, unknown>>(work: () => T) {
	try {
		const result = work();
		return {
			content: [{ type: "text" as const, text: JSON.stringify(result) }],
			structuredContent: result,
		};
	} catch {
		return {
			isError: true,
			content: [{ type: "text" as const, text: CALCULATION_FAILED }],
		};
	}
}

async function server(): Promise<McpServer> {
	const mcp = new McpServer(
		{ name: "petawang", title: "Petawang", version: VERSION },
		{
			logger: {},
			capabilities: {
				tools: { listChanged: false },
				// Without this the SDK offers a stream of changes, which `maxSubscriptions` then refuses.
				...(SERVES_SKILL && { resources: { listChanged: false } }),
			},
			instructions: INSTRUCTIONS,
			...(SERVES_SKILL && { extensions: [await servedSkill()] }),
		},
	);
	mcp.registerTool(
		"salary_breakdown",
		{
			title: "Salary breakdown (Malaysia)",
			description: DESCRIPTION,
			inputSchema: salaryBreakdownInput,
			outputSchema: salaryBreakdownOutput,
			annotations: ANNOTATIONS,
		},
		async (input) => answered(() => salaryBreakdown(input)),
	);
	mcp.registerTool(
		"commitments_breakdown",
		{
			title: "Commitments, DSR and NDI (Malaysia)",
			description: COMMITMENTS_DESCRIPTION,
			inputSchema: commitmentsBreakdownInput,
			outputSchema: commitmentsBreakdownOutput,
			annotations: ANNOTATIONS,
		},
		async (input) => answered(() => commitmentsBreakdown(input)),
	);
	mcp.registerTool(
		"what_you_own_breakdown",
		{
			title: "What you own and net worth (Malaysia)",
			description: WHAT_YOU_OWN_DESCRIPTION,
			inputSchema: whatYouOwnBreakdownInput,
			outputSchema: whatYouOwnBreakdownOutput,
			annotations: ANNOTATIONS,
		},
		async (input) => answered(() => whatYouOwnBreakdown(input)),
	);
	return mcp;
}

const handler = createMcpHandler(server, {
	maxRequestBodySize: MAX_BODY,
	maxSubscriptions: 0,
	logger: {},
	onerror: quiet,
});

const answer = (status: number, text: string, headers: HeadersInit = {}) =>
	new Response(`${text}\n`, {
		status,
		headers: { "Content-Type": "text/plain; charset=utf-8", ...headers },
	});

/** Sets the headers every /mcp response carries, whoever wrote it. */
function finish(response: Response): Response {
	const headers = new Headers(response.headers);
	headers.set("Cache-Control", "no-store");
	headers.set("X-Content-Type-Options", "nosniff");
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}

export async function mcp(request: Request): Promise<Response> {
	if (request.method !== "POST")
		return finish(answer(405, "Method not allowed", { Allow: "POST" }));
	if (request.headers.has("Origin") || new URL(request.url).host !== HOST)
		return finish(answer(403, "Forbidden"));
	try {
		return finish(await handler.fetch(request));
	} catch {
		return finish(answer(500, "Something went wrong"));
	}
}

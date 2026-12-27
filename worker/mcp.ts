// The calculator tool at /mcp (ADR-0010, spec #231): an MCP server with one read-only tool,
// `salary_breakdown`. Stateless: a fresh server per request, nothing kept between requests.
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
// - Errors name the field and its limits, never the value (src/tool/salary-breakdown.ts).

import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import {
	salaryBreakdown,
	salaryBreakdownInput,
	salaryBreakdownOutput,
} from "#/tool/salary-breakdown";

/** Bytes. A real call is well under 2 KB, envelope included. */
export const MAX_BODY = 8192;

const HOST = "finance.alserembani.com";

/** What the tool is for and what it takes, first: an assistant chooses by it. */
const DESCRIPTION =
	"Works out a monthly salary breakdown for a private-sector employee in Malaysia, under the published rules for a year (the latest by default): take-home, EPF, SOCSO, EIS and PCB (monthly tax deduction), the employer's shares and cost, and, when asked, PPZ's zakat working for Muslims working in Kuala Lumpur, Putrajaya or Labuan. It needs the salary, age and marital status, and whether the spouse works when married. It also takes the allowances, overtime and commission someone usually gets every month, but not a bonus. Missing details, and contradictory ones that would change the figures, are refused rather than guessed. A year Petawang doesn't have gets the latest rules, with a warning. A salary below the RM1,700 minimum wage, or above RM100,000 (the Salary page's limit), is still worked out, with a warning, and above RM100,000 without a link. Returns each amount in whole sen and as ringgit text, any warnings, a link that opens the salary's breakdown on Petawang, what the figures assume, the reason for any figure that isn't the usual rate, and the rules year and sources, in English or Malay. The figures are estimates. It doesn't give advice or recommend products.";

/**
 * How to use an answer, most important first, for assistants whose app passes a server's
 * instructions on. Not every app does, so nothing here is the only place a limit is given.
 */
const INSTRUCTIONS = [
	"Petawang works out figures from Malaysia's public rules. When you use it:",
	"1. Use only what the person told you. If their salary, age or marital status is missing, or whether the spouse works when married, ask; never guess. For someone married, divorced or widowed, ask about children under 18 too: none given counts as 0.",
	"2. Allowances, overtime and commission paid every month go in `otherPay`, never in the salary: ask if a salary given may already include them. For an allowance, ask whether EPF is taken from it, which the payslip shows, and whether it's taxed. A bonus and claims aren't counted: say so.",
	"3. Pass on every warning in the answer.",
	"4. Give the figures as they are, and say they're estimates, not financial advice (`notAdvice`). Add no plan, no verdict on a figure and no product.",
	"5. Give the person the `link`, so they can check the breakdown on their own device. When it's null, give none and don't build one.",
	"6. Ask for `zakat` only when the person asks about zakat, and say who the figure is for (`zakat.appliesTo`).",
	"7. If the payslip differs, `assumptions` and `notes` give the usual reasons.",
].join("\n");

/** A label for people, raised with each change to what the tool takes or gives. */
const VERSION = "1.1.0";

const CALCULATION_FAILED =
	"The breakdown couldn't be worked out for these details. Nothing was kept.";

const quiet = () => {};

function server(): McpServer {
	const mcp = new McpServer(
		{ name: "petawang", title: "Petawang", version: VERSION },
		{
			logger: {},
			capabilities: { tools: { listChanged: false } },
			instructions: INSTRUCTIONS,
		},
	);
	mcp.registerTool(
		"salary_breakdown",
		{
			title: "Salary breakdown (Malaysia)",
			description: DESCRIPTION,
			inputSchema: salaryBreakdownInput,
			outputSchema: salaryBreakdownOutput,
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async (input) => {
			try {
				const result = salaryBreakdown(input);
				return {
					content: [{ type: "text", text: JSON.stringify(result) }],
					structuredContent: result,
				};
			} catch {
				return {
					isError: true,
					content: [{ type: "text", text: CALCULATION_FAILED }],
				};
			}
		},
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

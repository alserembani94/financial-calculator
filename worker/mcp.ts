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

const DESCRIPTION =
	"Works out a monthly salary breakdown for a private-sector employee in Malaysia, under the published rules for a year (the latest by default): EPF, SOCSO, EIS and PCB (monthly tax deduction), the take-home, and the employer's shares and cost, and zakat for information when asked. Returns each amount in whole sen and as ringgit text, the reason for any figure that isn't the usual rate, the rules year and sources, and a link that opens the same breakdown on Petawang, in English or Malay. A year Petawang doesn't have gets the latest rules, with a warning. A salary below the RM1,700 minimum wage, or above RM100,000 (the Salary page's limit), is still worked out, with warnings and no link. Missing details, and contradictory ones that would change the figures, are refused rather than guessed. It doesn't give advice or recommend products.";

const CALCULATION_FAILED =
	"The breakdown couldn't be worked out for these details. Nothing was kept.";

const quiet = () => {};

function server(): McpServer {
	const mcp = new McpServer(
		{ name: "petawang", title: "Petawang", version: "1.0.0" },
		{ logger: {}, capabilities: { tools: { listChanged: false } } },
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

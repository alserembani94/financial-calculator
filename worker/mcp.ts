// The calculator tool at /mcp (ADR-0010, spec #231): an MCP server with one read-only tool,
// `salary_breakdown`. Stateless: a fresh server per request, nothing kept between requests.
//
// What it promises, each part tested in tests/calculator-tool.test.ts:
// - POST only (405 otherwise), so figures never travel in an address.
// - A body over MAX_BODY bytes gets 413 before anything is read.
// - A request that carries an Origin gets 403: no web page may call it (no CORS either), and a
//   Host other than Petawang's (or a local one, for development) gets 403 too.
// - No logs: the SDK's logger and error callback are no-ops, and nothing here calls `console`.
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

/** Petawang's host, and local ones for `wrangler dev`. */
const HOST =
	/^(?:finance\.alserembani\.com|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)$/;

const DESCRIPTION =
	"Works out a monthly salary breakdown for a private-sector employee in Malaysia, under the published rules for the latest year: EPF, SOCSO, EIS and PCB (monthly tax deduction), the take-home and the employer's cost. Returns each amount in whole sen and as ringgit text. It doesn't give advice or recommend products.";

const quiet = () => {};

function server(): McpServer {
	const mcp = new McpServer(
		{ name: "petawang", title: "Petawang", version: "1.0.0" },
		{ logger: {} },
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
			const result = salaryBreakdown(input);
			return {
				content: [{ type: "text", text: JSON.stringify(result) }],
				structuredContent: result,
			};
		},
	);
	return mcp;
}

const handler = createMcpHandler(server, {
	responseMode: "json",
	maxRequestBodySize: MAX_BODY,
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
	for (const name of [...headers.keys()])
		if (name.startsWith("access-control-")) headers.delete(name);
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
	if (
		request.headers.has("Origin") ||
		!HOST.test(request.headers.get("Host") ?? new URL(request.url).host)
	)
		return finish(answer(403, "Forbidden"));
	const length = Number(request.headers.get("Content-Length") ?? 0);
	if (!(length <= MAX_BODY)) return finish(answer(413, "Request too large"));
	try {
		return finish(await handler.fetch(request));
	} catch {
		return finish(answer(500, "Something went wrong"));
	}
}

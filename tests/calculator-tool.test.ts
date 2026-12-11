// The calculator tool at /mcp (ADR-0010, spec #231, #238), called through the Worker's own fetch
// handler, the way Cloudflare calls it, with a real MCP client: in the 2026-07-28 revision and as a
// 2025-era stateless client. Every guarantee in ADR-0010 that the code can keep is checked here.

import {
	Client,
	StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	breakdown,
	DEFAULT_OPTIONS,
	LATEST_YEAR,
	SALARY_MIN,
} from "../src/breakdown";
import { formatRinggit } from "../src/design-system/lib/money";
import worker from "../worker/index";
import { MAX_BODY } from "../worker/mcp";
import golden from "./fixtures/golden.json";

const URL_MCP = "https://finance.alserembani.com/mcp";
const env = {
	ASSETS: { fetch: async () => new Response("asset", { status: 404 }) },
};

/** Every request the client sent, to check no figure travels in an address or a header. */
let sent: Request[] = [];
const viaWorker = async (input: RequestInfo | URL, init?: RequestInit) => {
	const request = new Request(input, init);
	sent.push(request.clone());
	return worker.fetch(request, env);
};

/** Fails the test on any console output: the tool logs nothing (ADR-0010). */
const printed: unknown[][] = [];
beforeEach(() => {
	sent = [];
	printed.length = 0;
	for (const method of [
		"log",
		"info",
		"warn",
		"error",
		"debug",
		"trace",
	] as const)
		vi.spyOn(console, method).mockImplementation((...args) => {
			printed.push([method, ...args]);
		});
});
afterEach(() => {
	vi.restoreAllMocks();
	expect(printed).toEqual([]);
});

type Era = "modern" | "legacy";
async function connect(era: Era): Promise<Client> {
	const client = new Client(
		{ name: "test", version: "1.0.0" },
		era === "modern"
			? { versionNegotiation: { mode: { pin: "2026-07-28" } } }
			: {},
	);
	await client.connect(
		new StreamableHTTPClientTransport(new URL(URL_MCP), { fetch: viaWorker }),
	);
	return client;
}

const post = (body: string, headers: Record<string, string> = {}) =>
	worker.fetch(
		new Request(URL_MCP, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json, text/event-stream",
				...headers,
			},
			body,
		}),
		env,
	);

const BASIC = { gross: 8000, age: 30, status: "single" } as const;

describe.each<Era>([
	"modern",
	"legacy",
])("the calculator tool (%s client)", (era) => {
	it("lists salary_breakdown, read-only, with its title, description and schemas", async () => {
		const client = await connect(era);
		const { tools } = await client.listTools();
		expect(tools.map((tool) => tool.name)).toEqual(["salary_breakdown"]);
		const [tool] = tools;
		expect(tool.title).toBe("Salary breakdown (Malaysia)");
		expect(tool.description).toMatch(
			/It doesn't give advice or recommend products\.$/,
		);
		expect(tool.annotations).toEqual({
			readOnlyHint: true,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false,
		});
		expect(tool.inputSchema.required).toEqual(["gross", "age", "status"]);
		expect(Object.keys(tool.inputSchema.properties ?? {})).toEqual([
			"gross",
			"age",
			"status",
			"spouse",
			"kids",
		]);
		expect(tool.outputSchema).toBeDefined();
		await client.close();
	});

	it("answers the breakdown in whole sen and RM text, as structured content", async () => {
		const client = await connect(era);
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: BASIC,
		});
		expect(result.isError).toBeFalsy();
		const out = result.structuredContent as Record<
			string,
			{ sen: number; text: string }
		>;
		const expected = breakdown(
			{ salary: 800000, age: 30, status: "single", children: 0 },
			DEFAULT_OPTIONS,
		).takeHome;
		expect(out.takeHome).toEqual({
			sen: expected,
			text: formatRinggit(expected),
		});
		for (const value of Object.values(out)) {
			expect(Number.isInteger(value.sen)).toBe(true);
			expect(value.text).toBe(formatRinggit(value.sen));
		}
		expect(JSON.parse((result.content as { text: string }[])[0].text)).toEqual(
			out,
		);
		await client.close();
	});

	it("never puts a figure in an address or a header", async () => {
		const client = await connect(era);
		await client.callTool({
			name: "salary_breakdown",
			arguments: {
				gross: 8123.45,
				age: 47,
				status: "married",
				spouse: "working",
				kids: 3,
			},
		});
		await client.close();
		expect(sent.length).toBeGreaterThan(0);
		// A 2025-era client may also try GET for a stream; it gets 405 and carries nothing.
		for (const request of sent) {
			expect(["POST", "GET"]).toContain(request.method);
			expect(request.url).toBe(URL_MCP);
			const headers = [...request.headers].flat().join(" ");
			expect(headers).not.toMatch(/8123|47/);
		}
	});
});

describe("the calculator tool's results", () => {
	// The research script's cases for the latest year, with the page's defaults (SKBBK on), within
	// Petawang's salary limits. A single person's children don't count, so those cases are left to
	// the breakdown's own tests.
	type Case = [number[], number[]];
	const statuses = golden.statuses;
	const cases = (golden.cases as Case[]).filter(
		([[salary, , year, status, children, optedOut]], i) =>
			year === LATEST_YEAR &&
			salary >= SALARY_MIN &&
			optedOut === 0 &&
			!(statuses[status] === "single" && children > 0) &&
			i % 7 === 0,
	);

	it("match the breakdown for the golden cases", async () => {
		expect(cases.length).toBeGreaterThan(50);
		const client = await connect("modern");
		for (const [[salary, age, , status, children], expected] of cases) {
			const name = statuses[status];
			const result = await client.callTool({
				name: "salary_breakdown",
				arguments: {
					gross: salary / 100,
					age,
					status: name.startsWith("married") ? "married" : name,
					...(name.startsWith("married") && {
						spouse:
							name === "married-spouse-working" ? "working" : "not-working",
					}),
					...(name !== "single" && { kids: children }),
				},
			});
			expect(result.isError, JSON.stringify(result)).toBeFalsy();
			const out = result.structuredContent as Record<string, { sen: number }>;
			const [epf, , socso, , eis, , , pcb, takeHome, employerCost] = expected;
			expect(
				[
					out.epf.sen,
					out.socso.sen,
					out.eis.sen,
					out.pcb.sen,
					out.takeHome.sen,
					out.employerCost.sen,
				],
				JSON.stringify([salary, age, name, children]),
			).toEqual([epf, socso, eis, pcb, takeHome, employerCost]);
			expect(out.grossSalary.sen).toBe(salary);
		}
		await client.close();
	}, 60_000);

	it("take ringgit as a number or as text, sen included", async () => {
		const client = await connect("modern");
		const take = async (gross: number | string) =>
			(
				(
					await client.callTool({
						name: "salary_breakdown",
						arguments: { ...BASIC, gross },
					})
				).structuredContent as { grossSalary: { sen: number } }
			).grossSalary.sen;
		expect(await take(8000.5)).toBe(800050);
		expect(await take("8000.50")).toBe(800050);
		expect(await take("8000")).toBe(800000);
		await client.close();
	});
});

describe("the calculator tool's errors", () => {
	const wrong = [
		[{ ...BASIC, gross: 98765432 }, "gross"],
		[{ ...BASIC, gross: 1234.5 }, "gross"],
		[{ ...BASIC, gross: 7777.777 }, "gross"],
		[{ ...BASIC, gross: "RM 7777" }, "gross"],
		[{ ...BASIC, age: 101 }, "age"],
		[{ ...BASIC, age: 33.5 }, "age"],
		[{ ...BASIC, status: "complicated" }, "status"],
		[{ ...BASIC, status: "married" }, "spouse"],
		[{ ...BASIC, status: "married", spouse: "sometimes" }, "spouse"],
		[{ ...BASIC, kids: 3 }, "kids"],
		[{ ...BASIC, spouse: "working" }, "spouse"],
		[{ ...BASIC, status: "divorced-or-widowed", kids: 21 }, "kids"],
		[{ age: 30, status: "single" }, "gross"],
		[{ gross: 8000, status: "single" }, "age"],
		[{ gross: 8000, age: 30 }, "status"],
	] as const;

	it.each(
		wrong,
	)("name the field and its limits, never the value: %j", async (args, field) => {
		const client = await connect("modern");
		const result = await client
			.callTool({ name: "salary_breakdown", arguments: args })
			.catch((error: Error) => ({ isError: true, thrown: error.message }));
		await client.close();
		expect(result.isError).toBe(true);
		const text = JSON.stringify(result);
		expect(text).toContain(`${field}:`);
		for (const value of Object.values(args))
			if (typeof value === "number" && value > 3)
				expect(text).not.toContain(String(value));
		for (const value of ["complicated", "sometimes", "RM 7777"])
			expect(text).not.toContain(value);
	});
});

describe("the calculator tool's other refusals", () => {
	it("refuse an argument it doesn't take, naming the key, never its value", async () => {
		const client = await connect("modern");
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: { ...BASIC, zakat: 98765, year: 2031 },
		});
		await client.close();
		expect(result.isError).toBe(true);
		const text = JSON.stringify(result);
		expect(text).toMatch(/zakat/);
		expect(text).not.toMatch(/98765|2031/);
	});

	it("report every field that is wrong at once", async () => {
		const client = await connect("modern");
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: { gross: "abc", status: "married", spouse: "working" },
		});
		await client.close();
		const text = JSON.stringify(result);
		expect(text).toContain("gross:");
		expect(text).toContain("age:");
	});

	it("open no subscription stream: the tool list never changes", async () => {
		const client = await connect("modern");
		expect(client.getServerCapabilities()?.tools?.listChanged).toBeFalsy();
		await expect(client.listen({ toolsListChanged: true })).rejects.toThrow();
		await client.close();
	});
});

describe("a failure inside the calculation", () => {
	afterEach(() => {
		vi.doUnmock("../src/breakdown");
		vi.resetModules();
	});

	it("gets a fixed message that repeats nothing", async () => {
		vi.resetModules();
		vi.doMock("../src/breakdown", async (original) => ({
			...(await original<typeof import("../src/breakdown")>()),
			breakdown: () => {
				throw new Error("No EPF row for 812345 sen");
			},
		}));
		const fresh = (await import("../worker/index")).default;
		const client = new Client({ name: "test", version: "1.0.0" });
		await client.connect(
			new StreamableHTTPClientTransport(new URL(URL_MCP), {
				fetch: async (input, init) =>
					fresh.fetch(new Request(input, init), env),
			}),
		);
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: { ...BASIC, gross: 8123.45 },
		});
		await client.close();
		expect(result.isError).toBe(true);
		const text = JSON.stringify(result);
		expect(text).toContain("couldn't be worked out");
		expect(text).not.toMatch(/812345|8123/);
	});
});

describe("the calculator tool prints nothing", () => {
	afterEach(() => vi.resetModules());

	it("when the Worker starts, or when the SDK refuses a request", async () => {
		// Imported afresh under the console spy: a logger left at `console` would print here.
		vi.resetModules();
		const fresh = (await import("../worker/index")).default;
		const send = (body: string, headers: Record<string, string>) =>
			fresh.fetch(new Request(URL_MCP, { method: "POST", headers, body }), env);
		const json = "application/json";
		const both = "application/json, text/event-stream";
		const list = JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method: "tools/list",
		});
		expect(
			(await send(list, { "Content-Type": "text/plain", Accept: both })).status,
		).toBe(415);
		expect(
			(await send(list, { "Content-Type": json, Accept: "text/html" })).status,
		).toBe(406);
		expect(
			(await send("{not json", { "Content-Type": json, Accept: both })).status,
		).toBe(400);
		expect(
			(
				await send(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "nope" }), {
					"Content-Type": json,
					Accept: both,
				})
			).status,
		).toBeLessThan(500);
	});
});

describe("the /mcp address", () => {
	it("refuses every method but POST, and says so", async () => {
		for (const method of ["GET", "HEAD", "PUT", "DELETE", "OPTIONS", "PATCH"]) {
			const res = await worker.fetch(new Request(URL_MCP, { method }), env);
			expect(res.status, method).toBe(405);
			expect(res.headers.get("allow")).toBe("POST");
			expect(res.headers.get("cache-control")).toBe("no-store");
		}
	});

	it("refuses a body over the limit before reading it", async () => {
		const res = await post("x".repeat(MAX_BODY + 1));
		expect(res.status).toBe(413);
		expect(res.headers.get("cache-control")).toBe("no-store");
		// Without a length up front, the SDK stops reading at the same limit.
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(new TextEncoder().encode(" ".repeat(MAX_BODY + 1)));
				controller.close();
			},
		});
		const chunked = await worker.fetch(
			new Request(URL_MCP, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: stream,
				duplex: "half",
			} as RequestInit),
			env,
		);
		expect(chunked.status).toBe(413);
	});

	it("refuses a request from a web page (Origin) or for another host, and allows no CORS", async () => {
		const body = JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method: "tools/list",
		});
		for (const origin of [
			"https://example.com",
			"https://finance.alserembani.com",
			"null",
		]) {
			const res = await post(body, { Origin: origin });
			expect(res.status, origin).toBe(403);
			expect(res.headers.get("access-control-allow-origin")).toBeNull();
		}
		const other = await worker.fetch(
			new Request("https://evil.example/mcp", { method: "POST", body }),
			env,
		);
		expect(other.status).toBe(403);
	});

	it("marks every answer no-store, and sets no cookie or CORS header", async () => {
		const client = await connect("modern");
		await client.callTool({ name: "salary_breakdown", arguments: BASIC });
		await client.close();
		const res = await post(
			JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
		);
		for (const name of [...res.headers.keys()]) {
			expect(name).not.toMatch(/^access-control-|^set-cookie$/);
		}
		expect(res.headers.get("cache-control")).toBe("no-store");
	});
});

// The calculator tool at /mcp (ADR-0010, spec #231, #238), called through the Worker's own fetch
// handler, the way Cloudflare calls it, with a real MCP client: in the 2026-07-28 revision and as a
// 2025-era stateless client. Every guarantee in ADR-0010 that the code can keep is checked here.
// The full breakdown is in calculator-tool.breakdown.test.ts; when the tool warns or rejects, in
// calculator-tool.limits.test.ts.

import {
	Client,
	StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { breakdown, DEFAULT_OPTIONS, LATEST_YEAR } from "../src/breakdown";
import { formatRinggit } from "../src/design-system/lib/money";
import type { SalaryBreakdownOutput } from "../src/tool/salary-breakdown";
import worker from "../worker/index";
import { MAX_BODY } from "../worker/mcp";
import {
	BASIC,
	connect,
	type Era,
	env,
	sent,
	URL_MCP,
} from "./calculator-tool-setup";
import golden from "./fixtures/golden.json";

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

describe.each<Era>(["modern", "legacy"])(
	"the calculator tool (%s client)",
	(era) => {
		it("lists each tool, read-only, with its title, description and schemas", async () => {
			const client = await connect(era);
			const { tools } = await client.listTools();
			expect(tools.map(({ name, title }) => [name, title])).toEqual([
				["salary_breakdown", "Salary breakdown (Malaysia)"],
				["commitments_breakdown", "Commitments, DSR and NDI (Malaysia)"],
				["what_you_own_breakdown", "What you own and net worth (Malaysia)"],
			]);
			const [tool, commitments, own] = tools;
			for (const tool of tools) {
				expect(tool.description).toMatch(
					/It doesn't give advice or recommend products\.$/,
				);
				expect(tool.annotations).toEqual({
					readOnlyHint: true,
					destructiveHint: false,
					idempotentHint: true,
					openWorldHint: false,
				});
				expect(tool.outputSchema).toBeDefined();
				// Open, so an app holding an older definition doesn't refuse an answer with a new field.
				expect(JSON.stringify(tool.outputSchema)).not.toContain(
					'"additionalProperties":false',
				);
				// Nor one with a new code: only the language is a closed list.
				expect(
					JSON.stringify(tool.outputSchema).match(/"enum":\[[^\]]*\]/g),
				).toEqual(['"enum":["en","ms"]']);
			}
			expect(tool.inputSchema.required).toEqual(["gross", "age", "status"]);
			expect(Object.keys(tool.inputSchema.properties ?? {})).toEqual([
				"gross",
				"age",
				"status",
				"spouse",
				"kids",
				"otherPay",
				"year",
				"skbbk",
				"zakat",
				"wife",
				"language",
			]);
			expect(Object.keys(commitments.inputSchema.properties ?? {})).toEqual([
				"payments",
				"cardsOwed",
				"salary",
				"takeHome",
				"language",
			]);
			expect(Object.keys(own.inputSchema.properties ?? {})).toEqual([
				"items",
				"epf",
				"owed",
				"language",
			]);
			// How to use an answer: every field it names is one the answer has.
			const instructions = client.getInstructions() ?? "";
			for (const rule of [
				"never guess",
				"Pass on every warning",
				"not financial advice",
				"When it's null, give none",
			])
				expect(instructions).toContain(rule);
			const fields = [...instructions.matchAll(/`([a-zA-Z._]+)`/g)].map(
				(match) => match[1],
			);
			expect(fields).toEqual([
				"salary_breakdown",
				"commitments_breakdown",
				"what_you_own_breakdown",
				"salary_breakdown",
				"commitments_breakdown",
				"otherPay",
				"notAdvice",
				"link",
				"zakat",
				"zakat.appliesTo",
				"assumptions",
				"notes",
			]);
			for (const field of fields.slice(5))
				expect(tool.outputSchema?.properties).toHaveProperty(
					field.replace(".", ".properties."),
				);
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
			const amounts = [
				"grossSalary",
				"epf",
				"socso",
				"eis",
				"pcb",
				"totalDeductions",
				"takeHome",
				"employerCost",
			].map((key) => out[key]);
			const expected = breakdown(
				{
					salary: 800000,
					otherPay: [],
					age: 30,
					status: "single",
					children: 0,
				},
				DEFAULT_OPTIONS,
			).takeHome;
			expect(out.takeHome).toEqual({
				sen: expected,
				text: formatRinggit(expected),
			});
			for (const value of amounts) {
				expect(Number.isInteger(value.sen)).toBe(true);
				expect(value.text).toBe(formatRinggit(value.sen));
			}
			expect(
				JSON.parse((result.content as { text: string }[])[0].text),
			).toEqual(out);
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
	},
);

it("keeps the definition in fixtures, so a change to it is seen in review", async () => {
	const client = await connect("modern");
	const { tools } = await client.listTools();
	const definition = {
		server: client.getServerVersion(),
		instructions: client.getInstructions(),
		tools,
	};
	await client.close();
	await expect(
		`${JSON.stringify(definition, null, "\t")}\n`,
	).toMatchFileSnapshot("fixtures/calculator-tool.json");
});

describe("the calculator tool's results", () => {
	// The research script's cases for the latest year, with the page's defaults (SKBBK on), from the
	// minimum wage. A single person's children don't count, so those cases are left to
	// the breakdown's own tests.
	type Case = [number[], number[]];
	const statuses = golden.statuses;
	const cases = (golden.cases as Case[]).filter(
		([[salary, , year, status, children, optedOut]], i) =>
			year === LATEST_YEAR &&
			salary >= 170_000 &&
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
			const out = result.structuredContent as SalaryBreakdownOutput;
			const [
				epf,
				epfEmployer,
				socso,
				socsoEmployer,
				eis,
				eisEmployer,
				,
				pcb,
				takeHome,
				employerCost,
			] = expected;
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
			// The employer's shares, which with the gross make the employer's cost.
			const { employer } = out;
			expect([employer.epf.sen, employer.socso.sen, employer.eis.sen]).toEqual([
				epfEmployer,
				socsoEmployer,
				eisEmployer,
			]);
			expect(
				out.grossSalary.sen +
					employer.epf.sen +
					employer.socso.sen +
					employer.eis.sen,
			).toBe(out.employerCost.sen);
			expect(employer.epf.text).toBe(formatRinggit(employer.epf.sen));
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
		[{ ...BASIC, gross: 0.99 }, "gross"],
		[{ ...BASIC, gross: "0.99" }, "gross"],
		[{ ...BASIC, gross: 0 }, "gross"],
		[{ ...BASIC, gross: 7777.777 }, "gross"],
		[{ ...BASIC, gross: "RM 7777" }, "gross"],
		[{ ...BASIC, age: 101 }, "age"],
		[{ ...BASIC, age: 33.5 }, "age"],
		[{ ...BASIC, status: "complicated" }, "status"],
		[{ ...BASIC, status: "married" }, "spouse"],
		[{ ...BASIC, status: "married", spouse: "sometimes" }, "spouse"],
		[{ ...BASIC, spouse: "not-working" }, "spouse"],
		[
			{ ...BASIC, status: "divorced-or-widowed", spouse: "not-working" },
			"spouse",
		],
		[{ ...BASIC, kids: 3 }, "kids"],
		[{ ...BASIC, gross: 10000001 }, "gross"],
		[{ ...BASIC, gross: "10000000.01" }, "gross"],
		[{ ...BASIC, gross: 1e21 }, "gross"],
		[{ ...BASIC, status: "married", kids: 2 }, "spouse"],
		[{ ...BASIC, status: "divorced-or-widowed", kids: 21 }, "kids"],
		[{ age: 30, status: "single" }, "gross"],
		[{ gross: 8000, status: "single" }, "age"],
		[{ gross: 8000, age: 30 }, "status"],
		[{ ...BASIC, year: 2026.5 }, "year"],
		[{ ...BASIC, year: 20266 }, "year"],
		[{ ...BASIC, year: 999 }, "year"],
		[{ ...BASIC, year: "2026" }, "year"],
		[{ ...BASIC, skbbk: "yes" }, "skbbk"],
		[{ ...BASIC, zakat: 1 }, "zakat"],
		[{ ...BASIC, zakat: true, wife: true }, "wife"],
		[{ ...BASIC, status: "divorced-or-widowed", wife: true }, "wife"],
		[{ ...BASIC, language: "tlh" }, "language"],
	] as const;

	it.each(wrong)(
		"name the field and its limits, never the value: %j",
		async (args, field) => {
			const client = await connect("modern");
			const result = await client
				.callTool({ name: "salary_breakdown", arguments: args })
				.catch((error: Error) => ({ isError: true, thrown: error.message }));
			await client.close();
			expect(result.isError).toBe(true);
			const text = JSON.stringify(result);
			expect(text).toContain(`${field}:`);
			// The limit named is the tool's own, not the Salary page's RM100,000.
			if (field === "gross") expect(text).toContain("from 1 to 10000000");
			for (const value of Object.values(args))
				if (typeof value === "number" && value > 3)
					expect(text).not.toContain(String(value));
			for (const value of [
				"0.99",
				"complicated",
				"sometimes",
				"RM 7777",
				"2026.5",
				"10000000.01",
				"1e+21",
				"yes",
				"tlh",
			])
				expect(text).not.toContain(value);
		},
	);
});

describe("the calculator tool's other refusals", () => {
	it("refuse an argument it doesn't take, naming the key, never its value", async () => {
		const client = await connect("modern");
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: { ...BASIC, epf: 98765, epftype: "syariah" },
		});
		await client.close();
		expect(result.isError).toBe(true);
		const text = JSON.stringify(result);
		expect(text).toMatch(/epf/);
		expect(text).not.toMatch(/98765|syariah/);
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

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
	type Details,
	LATEST_YEAR,
	type Options,
	PPZ_SOURCE,
	SALARY_MIN,
	sources,
	YEARS,
	type Year,
	yearFacts,
} from "../src/breakdown";
import { formatRinggit } from "../src/design-system/lib/money";
import { readLink } from "../src/prefill/link";
import * as salaryEn from "../src/salary/wording";
import * as salaryMs from "../src/salary/wording.ms";
import { ORIGIN } from "../src/seo/pages";
import * as siteEn from "../src/site/wording";
import * as siteMs from "../src/site/wording.ms";
import type { SalaryBreakdownOutput } from "../src/tool/salary-breakdown";
import * as toolEn from "../src/tool/wording";
import * as toolMs from "../src/tool/wording.ms";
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
	// With no year asked, the tool reads the calendar and warns once it has passed the latest rules.
	// Fixed inside those rules' year, so the tests give the same result on any day. Only Date is
	// faked: the MCP client needs real timers.
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date(`${LATEST_YEAR}-06-01T00:00:00+08:00`));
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
	vi.useRealTimers();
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

describe.each<Era>(["modern", "legacy"])(
	"the calculator tool (%s client)",
	(era) => {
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
				"year",
				"skbbk",
				"zakat",
				"wife",
				"language",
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
				{ salary: 800000, age: 30, status: "single", children: 0 },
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

/** One call to the tool with a fresh client: its structured result, or its error text. */
async function call(
	args: Record<string, unknown>,
): Promise<SalaryBreakdownOutput> {
	const client = await connect("modern");
	const result = await client.callTool({
		name: "salary_breakdown",
		arguments: args,
	});
	await client.close();
	expect(result.isError, JSON.stringify(result)).toBeFalsy();
	return result.structuredContent as SalaryBreakdownOutput;
}

/** The figures a result shows, in sen, to set beside the breakdown's. */
const figuresOf = (out: SalaryBreakdownOutput) => ({
	grossSalary: out.grossSalary.sen,
	epf: out.epf.sen,
	socso: out.socso.sen,
	eis: out.eis.sen,
	pcb: out.pcb.sen,
	totalDeductions: out.totalDeductions.sen,
	takeHome: out.takeHome.sen,
	employerCost: out.employerCost.sen,
	zakat: out.zakat?.monthly.sen,
});
const figuresFrom = (details: Details, options: Options) => {
	const b = breakdown(details, options);
	return {
		grossSalary: b.grossSalary,
		epf: b.epf.employee,
		socso: b.socso.employee,
		eis: b.eis.employee,
		pcb: b.pcb.amount,
		totalDeductions: b.totalDeductions,
		takeHome: b.takeHome,
		employerCost: b.employerCost,
		zakat: b.zakat?.monthly,
	};
};

const SINGLE: Details = {
	salary: 800000,
	age: 30,
	status: "single",
	children: 0,
};

type Zakat = NonNullable<ReturnType<typeof breakdown>["zakat"]>;
const m = (sen: number) => ({ sen, text: formatRinggit(sen) });
/** The zakat card's figures and words as a result gives them; `extra` is the basis or over-tax line. */
const zakatCard = (
	z: Zakat,
	words: { heading: string; explanation: string },
	extra: { basis?: string; overTax?: { title: string; body: string } },
) => ({
	heading: words.heading,
	monthly: m(z.monthly),
	leftAfterZakat: m(z.leftAfterZakat),
	annual: m(z.annual),
	rebate: m(z.rebate),
	notRefunded: m(z.notRefunded),
	counted: m(z.counted),
	nisab: m(z.nisab),
	reasons: [...z.reasons],
	...extra,
	explanation: words.explanation,
});

describe("the full breakdown (#239)", () => {
	it("gives the employer's cost, and each figure's reasons and basis as the Salary page says them", async () => {
		// Age 62 above the ceilings and RM20,000: EPF stops, SOCSO and EIS too, with their reasons.
		const cases: [Record<string, unknown>, Details][] = [
			[BASIC, SINGLE],
			[
				{ gross: 25000, age: 62, status: "single" },
				{ salary: 2500000, age: 62, status: "single", children: 0 },
			],
			[
				{ gross: 2000, age: 16, status: "single" },
				{ salary: 200000, age: 16, status: "single", children: 0 },
			],
			[
				{ gross: 30000, age: 40, status: "single" },
				{ salary: 3000000, age: 40, status: "single", children: 0 },
			],
			// Some tax, but under RM10 a month: no PCB, with its reason (#443).
			[
				{ gross: 3500, age: 30, status: "single" },
				{ salary: 350000, age: 30, status: "single", children: 0 },
			],
		];
		for (const [args, details] of cases) {
			const out = await call(args);
			const b = breakdown(details, DEFAULT_OPTIONS);
			expect(out.employerCost).toEqual({
				sen: b.employerCost,
				text: formatRinggit(b.employerCost),
			});
			expect(out.epf.reasons).toEqual(b.epf.reasons);
			expect(out.socso.reasons).toEqual(b.socso.reasons);
			expect(out.eis.reasons).toEqual(b.eis.reasons);
			expect(out.pcb.reasons).toEqual(b.pcb.reasons);
			expect(out.epf.basis).toBe(salaryEn.epfBasis(b, LATEST_YEAR));
			expect(out.socso.basis).toBe(salaryEn.socsoBasis(b, DEFAULT_OPTIONS));
			expect(out.eis.basis).toBe(salaryEn.eisBasis(b, LATEST_YEAR));
			expect(out.pcb.basis).toBe(salaryEn.pcbBasis(b, LATEST_YEAR));
			expect(out.notes).toEqual(
				salaryEn.notes(b, DEFAULT_OPTIONS, LATEST_YEAR),
			);
		}
		const usual = await call(BASIC);
		expect(usual.epf.reasons).toEqual([]);
		const older = await call({ gross: 25000, age: 62, status: "single" });
		expect(older.epf.reasons).toEqual(["age-60", "above-20000"]);
		expect(older.socso.reasons).toEqual(["ceiling", "age-60"]);
		expect(older.eis.reasons).toEqual(["age-60"]);
		expect(older.notes.map((note) => note.id)).toContain("age-60");
		const young = await call({ gross: 2000, age: 16, status: "single" });
		expect(young.eis.reasons).toEqual(["under-18"]);
		expect(young.notes.map((note) => note.id)).toContain("under-18");
		const under = await call({ gross: 3500, age: 30, status: "single" });
		expect(under.pcb).toMatchObject({ sen: 170, reasons: ["under-minimum"] });
		expect(under.pcb.basis).toContain(
			"so the tax is deducted later in the year instead",
		);
		expect((await call(BASIC)).pcb.basis).toContain(
			"rounded up to the next 5 sen (Source: LHDN, PCB specification for",
		);
	});

	it("gives the rules year, and each rule's publisher, source, checked date and link", async () => {
		const out = await call(BASIC);
		expect(out.rulesYear).toBe(LATEST_YEAR);
		expect(out.sources).toEqual(
			sources(LATEST_YEAR).map((source) => ({
				id: source.id,
				publisher: source.publisher,
				title: source.title,
				checkedOn: source.checkedOn,
				href: source.href,
			})),
		);
		expect(out.sources.map((source) => source.publisher)).toEqual([
			"EPF",
			"PERKESO",
			"LHDN",
		]);
		for (const source of out.sources) {
			expect(source.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(source.href).toMatch(/^https:\/\//);
		}
	});

	it("uses a published year asked for, with that year's rules and sources", async () => {
		const out = await call({ ...BASIC, year: 2025 });
		expect(out.rulesYear).toBe(2025);
		expect(figuresOf(out)).toEqual(
			figuresFrom(SINGLE, { ...DEFAULT_OPTIONS, year: 2025 }),
		);
		expect(out.sources.find((source) => source.id === "lhdn")?.title).toBe(
			"PCB specification for 2025",
		);
	});

	it("uses the latest rules for a year Petawang doesn't have, with a note, and never a proposal", async () => {
		const latest = figuresFrom(SINGLE, DEFAULT_OPTIONS);
		// Budget 2027 is proposed, not law: 2027 gets the latest law's rules.
		for (const year of [2019, 2024, LATEST_YEAR + 1, LATEST_YEAR + 2, 9999]) {
			const out = await call({ ...BASIC, year });
			expect(out.rulesYear, String(year)).toBe(LATEST_YEAR);
			expect(figuresOf(out), String(year)).toEqual(latest);
			expect(out.link).toContain(`year=${LATEST_YEAR}`);
		}
		const later = await call({ ...BASIC, year: LATEST_YEAR + 1 });
		expect(later.notes[0]).toEqual({
			id: "calendar",
			title: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
			sentence: `This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
		});
		const earlier = await call({ ...BASIC, year: 2019 });
		expect(earlier.notes[0]).toEqual({
			id: "earlier-year",
			title: toolEn.YEAR_NOTE.earlier(2019, LATEST_YEAR),
		});
		expect(earlier.notes[0].title).toBe(
			`2019's rules aren't in Petawang, so this uses ${LATEST_YEAR}'s rules.`,
		);
		// A year it has gets no such note.
		const published = await call({ ...BASIC, year: LATEST_YEAR });
		expect(
			published.notes.filter((note) => /year|calendar/.test(note.id)),
		).toEqual([]);
		// Every year the tool can use is law: only YEARS, which the law-only bundle check guards.
		expect(YEARS).toContain(published.rulesYear);
	});

	it("warns, as well as notes, when the year asked for isn't in Petawang", async () => {
		const earlier = await call({ ...BASIC, year: 2023 });
		expect(earlier.requestedYear).toBe(2023);
		expect(earlier.rulesYear).toBe(LATEST_YEAR);
		expect(earlier.warnings).toEqual([
			{
				id: "year-not-available",
				text: toolEn.YEAR_NOTE.earlier(2023, LATEST_YEAR),
			},
		]);
		const later = await call({ ...BASIC, year: LATEST_YEAR + 1 });
		expect(later.requestedYear).toBe(LATEST_YEAR + 1);
		expect(later.warnings).toEqual([
			{
				id: "year-not-available",
				text: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet. This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
			},
		]);
		// No year asked: null, and no warning while the calendar is in the latest rules' year.
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR}-06-01T00:00:00+08:00`));
		try {
			const none = await call(BASIC);
			expect(none.requestedYear).toBeNull();
			expect(none.warnings).toEqual([]);
		} finally {
			vi.useRealTimers();
		}
		const published = await call({ ...BASIC, year: 2025 });
		expect(published.requestedYear).toBe(2025);
		expect(published.warnings).toEqual([]);
	});

	it("takes any four-digit year, 1000 the first", async () => {
		const out = await call({ ...BASIC, year: 1000 });
		expect(out.rulesYear).toBe(LATEST_YEAR);
		expect(out.notes[0]).toEqual({
			id: "earlier-year",
			title: toolEn.YEAR_NOTE.earlier(1000, LATEST_YEAR),
		});
	});

	it("warns when no year is asked and the calendar has passed the latest rules, in the note's words", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR + 1}-03-01T00:00:00+08:00`));
		try {
			for (const language of ["en", "ms"] as const) {
				const out = await call({ ...BASIC, language });
				expect(out.requestedYear).toBeNull();
				expect(out.rulesYear).toBe(LATEST_YEAR);
				const calendar = out.notes.find((n) => n.id === "calendar");
				if (!calendar?.sentence) throw new Error("no calendar note");
				expect(calendar.title).toContain(String(LATEST_YEAR + 1));
				expect(out.warnings).toEqual([
					{
						id: "year-not-available",
						text: `${calendar.title}. ${calendar.sentence}`,
					},
				]);
			}
			// A published year asked for gets the note but no warning: the person chose it.
			const published = await call({ ...BASIC, year: LATEST_YEAR });
			expect(published.notes.map((n) => n.id)).toContain("calendar");
			expect(published.warnings).toEqual([]);
		} finally {
			vi.useRealTimers();
		}
	});

	it("names the later year asked for, even once the calendar has passed it", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR + 2}-03-01T00:00:00+08:00`));
		try {
			const out = await call({ ...BASIC, year: LATEST_YEAR + 1 });
			expect(out.notes[0]).toEqual({
				id: "calendar",
				title: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
				sentence: `This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
			});
		} finally {
			vi.useRealTimers();
		}
	});

	it("reads the calendar year in Malaysian time, not UTC", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		// 16:30 UTC on 31 December is 00:30 on 1 January in Malaysia.
		vi.setSystemTime(new Date(`${LATEST_YEAR}-12-31T16:30:00Z`));
		try {
			const out = await call(BASIC);
			expect(out.notes[0]).toEqual({
				id: "calendar",
				title: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
				sentence: `This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
			});
		} finally {
			vi.useRealTimers();
		}
	});

	it("notes, as the page does, when the calendar has passed the latest rules", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR + 1}-03-01T00:00:00+08:00`));
		try {
			const out = await call(BASIC);
			expect(out.rulesYear).toBe(LATEST_YEAR);
			expect(out.notes[0].id).toBe("calendar");
			expect(out.notes[0].title).toBe(
				`${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
			);
		} finally {
			vi.useRealTimers();
		}
	});

	it("leaves SKBBK in by default, and out when asked", async () => {
		// Under SOCSO's ceiling, so the basis line is about LINDUNG 24 Jam.
		const args = { ...BASIC, gross: 5000 };
		const details = { ...SINGLE, salary: 500000 };
		const on = await call(args);
		expect(on.options).toEqual({ skbbk: true, zakat: false, wife: false });
		expect(on.notes.map((note) => note.id)).toContain("skbbk");
		const off = await call({ ...args, skbbk: false });
		expect(off.options.skbbk).toBe(false);
		expect(figuresOf(off)).toEqual(
			figuresFrom(details, { ...DEFAULT_OPTIONS, skbbk: false }),
		);
		expect(off.socso.sen).toBeLessThan(on.socso.sen);
		expect(off.socso.basis).toBe("LINDUNG 24 Jam not included");
		expect(off.notes.map((note) => note.id)).not.toContain("skbbk");
	});

	it("gives the LINDUNG 24 Jam part of SOCSO, 0 when it's out", async () => {
		const args = {
			gross: 7500,
			age: 30,
			status: "married",
			spouse: "working",
			kids: 1,
		};
		const on = await call(args);
		const off = await call({ ...args, skbbk: false });
		expect(on.socso.skbbk.sen).toBe(on.socso.sen - off.socso.sen);
		expect(on.socso.skbbk).toEqual({ sen: 4465, text: formatRinggit(4465) });
		expect(off.socso.skbbk).toEqual({ sen: 0, text: formatRinggit(0) });
	});

	it("reports SKBBK as not applied for a year without it", async () => {
		const out = await call({ ...BASIC, year: 2025 });
		expect(out.options.skbbk).toBe(false);
		expect(out.socso.skbbk.sen).toBe(0);
		const off = await call({ ...BASIC, year: 2025, skbbk: false });
		expect(off.options).toEqual(out.options);
		// The link keeps the person's choice, as the page does, though 2025 doesn't apply it.
		const choice = (link: string | null) => {
			if (link === null) throw new Error("no link");
			const read = readLink(new URL(link).hash);
			if (read.kind !== "values") throw new Error(`no values: ${read.kind}`);
			return read.values.skbbk;
		};
		expect(choice(out.link)).toBe(true);
		expect(choice(off.link)).toBe(false);
	});

	it("works out zakat only when asked, labelled as information, with PPZ as its source", async () => {
		const without = await call(BASIC);
		expect("zakat" in without).toBe(false);
		expect(without.sources.map((source) => source.id)).not.toContain("ppz");

		const out = await call({ ...BASIC, zakat: true });
		const z = breakdown(SINGLE, { ...DEFAULT_OPTIONS, zakat: true }).zakat;
		if (!z) throw new Error("no zakat");
		expect(out.zakat?.heading).toBe("Zakat, for information");
		// Above the nisab and under the tax: no "none" line and no over-the-tax line.
		expect(z.reasons).toEqual([]);
		expect(z.notRefunded).toBe(0);
		expect(out.zakat).toEqual(zakatCard(z, salaryEn.BREAKDOWN.zakat, {}));
		// Information only: the take-home is the same with it or without.
		expect(out.takeHome).toEqual(without.takeHome);
		expect(out.sources.at(-1)).toMatchObject({
			id: "ppz",
			publisher: PPZ_SOURCE.publisher,
			href: PPZ_SOURCE.href,
		});

		const low = await call({
			gross: 2000,
			age: 30,
			status: "single",
			zakat: true,
		});
		const lowZ = breakdown(
			{ salary: 200000, age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, zakat: true },
		).zakat;
		if (!lowZ) throw new Error("no zakat");
		expect(low.zakat?.reasons).toEqual(["below-nisab"]);
		expect(low.zakat).toEqual(
			zakatCard(lowZ, salaryEn.BREAKDOWN.zakat, {
				basis: salaryEn.zakatNoneBasis(lowZ.counted, lowZ.nisab, LATEST_YEAR),
			}),
		);

		// Over 60, so no EPF, and PCB is less than the zakat: the part above the tax isn't refunded.
		const over = await call({
			gross: 3900,
			age: 61,
			status: "single",
			zakat: true,
		});
		const overZ = breakdown(
			{ salary: 390000, age: 61, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, zakat: true },
		).zakat;
		if (!overZ) throw new Error("no zakat");
		expect(overZ.reasons).toEqual([]);
		expect(overZ.notRefunded).toBeGreaterThan(0);
		expect(over.zakat).toEqual(
			zakatCard(overZ, salaryEn.BREAKDOWN.zakat, {
				overTax: salaryEn.BREAKDOWN.zakat.overTax,
			}),
		);
	});

	it("counts PPZ's deduction for a wife only when asked, and only for someone married", async () => {
		const married = {
			gross: 9000,
			age: 35,
			status: "married",
			spouse: "not-working",
			kids: 2,
			zakat: true,
		};
		const details: Details = {
			salary: 900000,
			age: 35,
			status: "married-spouse-not-working",
			children: 2,
		};
		const without = await call(married);
		const withWife = await call({ ...married, wife: true });
		expect(withWife.options.wife).toBe(true);
		expect(figuresOf(withWife)).toEqual(
			figuresFrom(details, {
				...DEFAULT_OPTIONS,
				zakat: true,
				wifeDeduction: true,
			}),
		);
		expect(withWife.zakat?.annual.sen).toBeLessThan(
			without.zakat?.annual.sen ?? 0,
		);
		// false is allowed for anyone: it changes nothing.
		const single = await call({ ...BASIC, zakat: true, wife: false });
		expect(single.options.wife).toBe(false);
	});
});

describe("the link in every result (#239)", () => {
	/** What the Salary page opens from a link: its values, with the page's defaults for the rest. */
	function opened(link: string): { details: Details; options: Options } {
		const hash = link.slice(link.indexOf("#"));
		const read = readLink(hash);
		if (read.kind !== "values") throw new Error(`no values: ${read.kind}`);
		expect(read.notes).toEqual({ unusable: false, askedYear: null });
		const { values } = read;
		if (
			values.salary === null ||
			values.age === null ||
			values.status === null ||
			values.status === "married"
		)
			throw new Error("a required value is missing");
		return {
			details: {
				salary: values.salary,
				age: values.age,
				status: values.status,
				children: values.children ?? 0,
			},
			options: {
				year: (values.year ?? LATEST_YEAR) as Year,
				skbbk: values.skbbk ?? true,
				zakat: values.zakat ?? false,
				wifeDeduction: values.wifeDeduction ?? false,
			},
		};
	}

	it.each<[string, Record<string, unknown>]>([
		["the basic case", BASIC],
		[
			"sen, a published year and SKBBK out",
			{
				gross: "8123.45",
				age: 47,
				status: "divorced-or-widowed",
				kids: 3,
				year: 2025,
				skbbk: false,
			},
		],
		[
			"married with zakat and the wife's deduction",
			{
				gross: 12000,
				age: 41,
				status: "married",
				spouse: "not-working",
				kids: 1,
				zakat: true,
				wife: true,
			},
		],
		["a published year without SKBBK", { ...BASIC, year: 2025 }],
		["a year Petawang doesn't have", { ...BASIC, year: LATEST_YEAR + 1 }],
		[
			"Malay",
			{ ...BASIC, status: "married", spouse: "working", language: "ms" },
		],
	])("opens the same figures on the page: %s", async (_, args) => {
		const out = await call(args);
		const page = args.language === "ms" ? "/go/ms/salary#" : "/go/salary#";
		expect(out.warnings.filter((w) => w.id !== "year-not-available")).toEqual(
			[],
		);
		if (out.link === null) throw new Error("no link");
		expect(out.link.startsWith(`${ORIGIN}${page}`)).toBe(true);
		const { details, options } = opened(out.link);
		expect(options.year).toBe(out.rulesYear);
		// The page keeps the choice for a year without SKBBK, but doesn't apply it.
		expect(options.skbbk && yearFacts(options.year).hasSkbbk).toBe(
			out.options.skbbk,
		);
		expect(options.zakat).toBe(out.options.zakat);
		expect(options.wifeDeduction).toBe(out.options.wife);
		expect(figuresFrom(details, options)).toEqual(figuresOf(out));
	});
});

describe("the full breakdown in Malay (#239)", () => {
	it("gives notes, reasons, the zakat working and sources from the Malay wording", async () => {
		const args = {
			gross: 25000,
			age: 62,
			status: "single",
			zakat: true,
			language: "ms",
		};
		const details: Details = {
			salary: 2500000,
			age: 62,
			status: "single",
			children: 0,
		};
		const options = { ...DEFAULT_OPTIONS, zakat: true };
		const out = await call(args);
		const b = breakdown(details, options);
		expect(out.language).toBe("ms");
		expect(out.epf.basis).toBe(salaryMs.epfBasis(b, LATEST_YEAR));
		expect(out.socso.basis).toBe(salaryMs.socsoBasis(b, options));
		expect(out.eis.basis).toBe(salaryMs.eisBasis(b, LATEST_YEAR));
		expect(out.pcb.basis).toBe(salaryMs.pcbBasis(b, LATEST_YEAR));
		expect(out.notes).toEqual(salaryMs.notes(b, options, LATEST_YEAR));
		expect(out.zakat?.heading).toBe("Zakat, untuk makluman");
		expect(out.zakat?.explanation).toBe(salaryMs.BREAKDOWN.zakat.explanation);
		expect(out.sources.map((source) => source.publisher)).toEqual(
			["epf", "perkeso", "lhdn", "ppz"].map((id) =>
				siteMs.sourcePublisher(id as "epf"),
			),
		);
		expect(out.sources[0].publisher).toBe("KWSP");
		expect(out.sources.map((source) => source.title)).toEqual(
			out.sources.map((source) => siteMs.sourceTitle(source.id, LATEST_YEAR)),
		);
		// The figures, codes and links don't change with the language.
		const english = await call({ ...args, language: "en" });
		expect(figuresOf(out)).toEqual(figuresOf(english));
		expect(out.epf.reasons).toEqual(english.epf.reasons);
		expect(out.notes.map((note) => note.id)).toEqual(
			english.notes.map((note) => note.id),
		);
		expect(out.sources.map((source) => source.href)).toEqual(
			english.sources.map((source) => source.href),
		);
		expect(english.sources.map((source) => source.title)).toEqual(
			english.sources.map((source) =>
				siteEn.sourceTitle(source.id, LATEST_YEAR),
			),
		);
		expect(out.link?.replace("/go/ms/", "/go/")).toBe(english.link);
	});

	it("says why there's no zakat below the nisab in Malay", async () => {
		const out = await call({
			gross: 2000,
			age: 30,
			status: "single",
			zakat: true,
			language: "ms",
		});
		const z = breakdown(
			{ salary: 200000, age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, zakat: true },
		).zakat;
		if (!z) throw new Error("no zakat");
		expect(z.reasons).toEqual(["below-nisab"]);
		expect(out.zakat?.basis).toBe(
			salaryMs.zakatNoneBasis(z.counted, z.nisab, LATEST_YEAR),
		);
		expect(out.zakat).toEqual(
			zakatCard(z, salaryMs.BREAKDOWN.zakat, {
				basis: salaryMs.zakatNoneBasis(z.counted, z.nisab, LATEST_YEAR),
			}),
		);
	});

	it("notes a year Petawang doesn't have in Malay", async () => {
		const later = await call({
			...BASIC,
			year: LATEST_YEAR + 1,
			language: "ms",
		});
		expect(later.notes[0]).toEqual({
			id: "calendar",
			title: `Peraturan tahun ${LATEST_YEAR + 1} belum ada dalam Petawang`,
			sentence: `Pecahan ini menggunakan peraturan tahun ${LATEST_YEAR}, jadi slip gaji anda bagi ${LATEST_YEAR + 1} mungkin berbeza.`,
		});
		const earlier = await call({ ...BASIC, year: 2019, language: "ms" });
		expect(earlier.notes[0]).toEqual({
			id: "earlier-year",
			title: toolMs.YEAR_NOTE.earlier(2019, LATEST_YEAR),
		});
		expect(earlier.warnings).toEqual([
			{
				id: "year-not-available",
				text: toolMs.YEAR_NOTE.earlier(2019, LATEST_YEAR),
			},
		]);
		expect(later.warnings).toEqual([
			{
				id: "year-not-available",
				text: `Peraturan tahun ${LATEST_YEAR + 1} belum ada dalam Petawang. Pecahan ini menggunakan peraturan tahun ${LATEST_YEAR}, jadi slip gaji anda bagi ${LATEST_YEAR + 1} mungkin berbeza.`,
			},
		]);
	});

	it("answers in English when no language is asked", async () => {
		const out = await call(BASIC);
		expect(out.language).toBe("en");
		expect(out.link?.startsWith(`${ORIGIN}/go/salary#`)).toBe(true);
		expect(out.epf.basis).toBe(
			salaryEn.epfBasis(breakdown(SINGLE, DEFAULT_OPTIONS), LATEST_YEAR),
		);
	});
});

describe("a salary below the minimum wage", () => {
	const minimum = SALARY_MIN / 100;
	const details = (salary: number, age = 19): Details => ({
		salary,
		age,
		status: "single",
		children: 0,
	});

	it("is worked out as the breakdown does, with warnings and no link", async () => {
		const out = await call({ gross: 1500, age: 19, status: "single" });
		const b = breakdown(details(150000), DEFAULT_OPTIONS);
		expect(figuresOf(out)).toEqual(
			figuresFrom(details(150000), DEFAULT_OPTIONS),
		);
		expect(out.epf.reasons).toEqual(["wage-floor"]);
		expect(out.epf.basis).toBe(salaryEn.epfBasis(b, LATEST_YEAR));
		expect(out.notes.map((note) => note.id)).toContain("wage-floor");
		expect(b.takeHome).toBeGreaterThan(0);
		expect(out.warnings).toEqual([
			{
				id: "below-minimum-wage",
				text: toolEn.WARNINGS.belowMinimumWage(SALARY_MIN, SALARY_MIN),
			},
			{ id: "no-page-link", text: toolEn.WARNINGS.noPageLink.from(SALARY_MIN) },
		]);
		expect(out.warnings[0].text).toContain(
			`, ${formatRinggit(yearFacts(LATEST_YEAR).minimumWage, { whole: true })} a month`,
		);
		expect(out.warnings[0].text).toContain("RM\u00a01,700 a month");
		expect(out.warnings[0].text).toContain("Minimum Wages Order 2024");
		expect(out.warnings[0].text).toContain(
			"EPF is still worked out on RM\u00a01,700.",
		);
		expect(out.link).toBeNull();
	});

	it("says when the deductions are more than the salary, with the take-home below zero", async () => {
		const out = await call({ gross: 100, age: 30, status: "single" });
		const b = breakdown(details(10000, 30), DEFAULT_OPTIONS);
		expect(b.takeHome).toBeLessThan(0);
		expect(out.takeHome).toEqual({
			sen: b.takeHome,
			text: formatRinggit(b.takeHome),
		});
		expect(out.takeHome.text).toMatch(/^-RM\u00a0\d/);
		expect(out.warnings.map((warning) => warning.id)).toEqual([
			"below-minimum-wage",
			"take-home-below-zero",
			"no-page-link",
		]);
		expect(out.warnings[1].text).toBe(toolEn.WARNINGS.takeHomeBelowZero);
		expect(out.link).toBeNull();
	});

	it("from age 60, says the employer's EPF is still worked out on the minimum wage", async () => {
		const out = await call({ gross: 1500, age: 60, status: "single" });
		expect(figuresOf(out)).toEqual(
			figuresFrom(details(150000, 60), DEFAULT_OPTIONS),
		);
		expect(out.epf.reasons).toEqual(["age-60", "wage-floor"]);
		expect(out.epf.sen).toBe(0);
		expect(out.employer.epf.sen).toBe(6800);
		expect(out.warnings).toEqual([
			{
				id: "below-minimum-wage",
				text: toolEn.WARNINGS.belowMinimumWage(SALARY_MIN, SALARY_MIN),
			},
			{ id: "no-page-link", text: toolEn.WARNINGS.noPageLink.from(SALARY_MIN) },
		]);
	});

	it("from age 75, where there's no EPF, leaves out the EPF sentence in both languages", async () => {
		const args = { gross: 1500, age: 75, status: "single" };
		const out = await call(args);
		expect(out.epf.reasons).toEqual(["age-75"]);
		expect(out.epf.sen).toBe(0);
		expect(out.employer.epf.sen).toBe(0);
		expect(out.warnings).toEqual([
			{
				id: "below-minimum-wage",
				text: toolEn.WARNINGS.belowMinimumWage(SALARY_MIN, null),
			},
			{ id: "no-page-link", text: toolEn.WARNINGS.noPageLink.from(SALARY_MIN) },
		]);
		expect(out.warnings[0].text).not.toContain("EPF");
		const ms = await call({ ...args, language: "ms" });
		expect(ms.warnings[0]).toEqual({
			id: "below-minimum-wage",
			text: toolMs.WARNINGS.belowMinimumWage(SALARY_MIN, null),
		});
		expect(ms.warnings[0].text).not.toContain("KWSP");
	});

	it("at RM10 or less there's no EPF, so no minimum-wage EPF in the reasons, notes or warning", async () => {
		for (const gross of ["5", "10", "10.00"]) {
			const out = await call({ gross, age: 30, status: "single" });
			expect(out.epf.sen).toBe(0);
			expect(out.employer.epf.sen).toBe(0);
			expect(out.epf.reasons).toEqual([]);
			expect(out.notes.map((note) => note.id)).not.toContain("wage-floor");
			expect(out.warnings[0]).toEqual({
				id: "below-minimum-wage",
				text: toolEn.WARNINGS.belowMinimumWage(SALARY_MIN, null),
			});
		}
		const above = await call({ gross: "10.01", age: 30, status: "single" });
		const b = breakdown(details(1001, 30), DEFAULT_OPTIONS);
		expect(above.epf.sen).toBe(b.epf.employee);
		expect(above.epf.sen).toBeGreaterThan(0);
		expect(above.epf.reasons).toEqual(["wage-floor"]);
		expect(above.notes.map((note) => note.id)).toContain("wage-floor");
		expect(above.warnings[0]).toEqual({
			id: "below-minimum-wage",
			text: toolEn.WARNINGS.belowMinimumWage(SALARY_MIN, SALARY_MIN),
		});
	});

	it("gives no below-zero warning when the take-home is exactly zero", async () => {
		const options: Options = { ...DEFAULT_OPTIONS, year: 2025 };
		const b = breakdown(details(18820, 30), options);
		expect(b.takeHome).toBe(0);
		const out = await call({
			gross: "188.20",
			age: 30,
			status: "single",
			year: 2025,
		});
		expect(out.takeHome).toEqual({ sen: 0, text: formatRinggit(0) });
		expect(out.warnings.map((warning) => warning.id)).toEqual([
			"below-minimum-wage",
			"no-page-link",
		]);
	});

	it("starts at RM1.00; RM1,700 itself has no warning and a link", async () => {
		const one = await call({ gross: "1.00", age: 30, status: "single" });
		expect(one.grossSalary.sen).toBe(100);
		expect(one.link).toBeNull();
		const at = await call({ gross: minimum, age: 30, status: "single" });
		expect(at.warnings).toEqual([]);
		expect(at.epf.reasons).toEqual([]);
		expect(at.link?.startsWith(`${ORIGIN}/go/salary#`)).toBe(true);
		const below = await call({
			gross: (SALARY_MIN - 1) / 100,
			age: 30,
			status: "single",
		});
		expect(below.warnings.map((warning) => warning.id)).toContain(
			"below-minimum-wage",
		);
	});

	it("gives the warnings in Malay, with the same ids and figures", async () => {
		const args = { gross: 100, age: 30, status: "single" };
		const out = await call({ ...args, language: "ms" });
		const english = await call(args);
		expect(out.warnings).toEqual([
			{
				id: "below-minimum-wage",
				text: toolMs.WARNINGS.belowMinimumWage(SALARY_MIN, SALARY_MIN),
			},
			{ id: "take-home-below-zero", text: toolMs.WARNINGS.takeHomeBelowZero },
			{ id: "no-page-link", text: toolMs.WARNINGS.noPageLink.from(SALARY_MIN) },
		]);
		expect(out.warnings[0].text).toContain("Perintah Gaji Minimum 2024");
		expect(out.warnings[0].text).toContain(
			"KWSP tetap dikira atas RM\u00a01,700.",
		);
		expect(figuresOf(out)).toEqual(figuresOf(english));
		expect(out.link).toBeNull();
	});
});

describe("a salary above the Salary page's limit (warn or reject, ADR-0010)", () => {
	const details = (salary: number): Details => ({
		salary,
		age: 30,
		status: "single",
		children: 0,
	});

	it("is worked out as the breakdown does, with a no-page-link warning and no link", async () => {
		const out = await call({ gross: 150000, age: 30, status: "single" });
		expect(figuresOf(out)).toEqual(
			figuresFrom(details(15_000_000), DEFAULT_OPTIONS),
		);
		const b = breakdown(details(15_000_000), DEFAULT_OPTIONS);
		expect([
			out.employer.epf.sen,
			out.employer.socso.sen,
			out.employer.eis.sen,
		]).toEqual([b.epf.employer, b.socso.employer, b.eis.employer]);
		// By hand, from the rules: EPF 11% and 23% rounded up to the ringgit, SOCSO and EIS at their
		// ceilings, and PCB on the 28% band: (1,800,000 - 13,000 - 600,000) x 28% + 136,400, over 12, cut to
		// the sen and rounded up to the next 5 sen.
		expect(out.epf.sen).toBe(1_650_000);
		expect(out.employer.epf.sen).toBe(1_800_000);
		expect(out.socso.sen).toBe(7440);
		expect(out.eis.sen).toBe(1190);
		expect(out.pcb.sen).toBe(3_906_335);
		expect(out.epf.reasons).toEqual(["above-20000"]);
		expect(out.socso.reasons).toEqual(["ceiling"]);
		expect(out.eis.reasons).toEqual(["ceiling"]);
		expect(out.warnings).toEqual([
			{ id: "no-page-link", text: toolEn.WARNINGS.noPageLink.upTo(10_000_000) },
		]);
		expect(out.warnings[0].text).toContain("up to RM\u00a0100,000");
		expect(out.link).toBeNull();
	});

	it("uses the last tax band, open above RM2,000,000 a year, up to RM10,000,000 a month", async () => {
		// RM200,000: (2,400,000 - 13,000 - 2,000,000) x 30% + 528,400, over 12, up to the
		// next 5 sen.
		const at = await call({ gross: 200000, age: 30, status: "single" });
		expect(at.pcb.sen).toBe(5_370_835);
		for (const gross of [100000.01, 200000, "10000000", 10000000]) {
			const out = await call({
				gross,
				age: 45,
				status: "married",
				spouse: "not-working",
				kids: 2,
			});
			const salary = Math.round(Number(gross) * 100);
			const d: Details = {
				salary,
				age: 45,
				status: "married-spouse-not-working",
				children: 2,
			};
			expect(figuresOf(out)).toEqual(figuresFrom(d, DEFAULT_OPTIONS));
			expect(Number.isSafeInteger(out.pcb.sen)).toBe(true);
			expect(out.warnings.map((w) => w.id)).toEqual(["no-page-link"]);
			expect(out.link).toBeNull();
		}
	});

	it("at RM100,000 exactly has no warning and a link", async () => {
		const out = await call({ gross: 100000, age: 30, status: "single" });
		expect(out.warnings).toEqual([]);
		expect(out.link?.startsWith(`${ORIGIN}/go/salary#`)).toBe(true);
	});

	it("gives the warning in Malay, with the same id and figures", async () => {
		const args = { gross: 150000, age: 30, status: "single" };
		const out = await call({ ...args, language: "ms" });
		expect(out.warnings).toEqual([
			{ id: "no-page-link", text: toolMs.WARNINGS.noPageLink.upTo(10_000_000) },
		]);
		expect(out.warnings[0].text).toContain("sehingga RM\u00a0100,000");
		expect(figuresOf(out)).toEqual(figuresOf(await call(args)));
		expect(out.link).toBeNull();
	});
});

describe("a spouse sent with a status other than married (warn or reject, ADR-0010)", () => {
	it.each([
		["single", "working"],
		["divorced-or-widowed", "working"],
	] as const)(
		"%s with spouse %s: left out, with a warning, the same figures and link",
		async (status, spouse) => {
			const args = {
				gross: 8000,
				age: 30,
				status,
				...(status !== "single" && { kids: 2 }),
			};
			const without = await call(args);
			const out = await call({ ...args, spouse });
			expect(figuresOf(out)).toEqual(figuresOf(without));
			expect(out.notes).toEqual(without.notes);
			expect(out.warnings).toEqual([
				{ id: "spouse-ignored", text: toolEn.WARNINGS.spouseIgnored },
			]);
			expect(out.link).toBe(without.link);
			expect(out.link).not.toContain("spouse");
		},
	);

	it("gives the warning in Malay", async () => {
		const out = await call({ ...BASIC, spouse: "working", language: "ms" });
		expect(out.warnings).toEqual([
			{ id: "spouse-ignored", text: toolMs.WARNINGS.spouseIgnored },
		]);
		expect(figuresOf(out)).toEqual(figuresOf(await call(BASIC)));
		expect(out.link).not.toContain("spouse");
	});

	it.each(["single", "divorced-or-widowed"] as const)(
		"%s with spouse not-working: refused at spouse, without echoing a value",
		async (status) => {
			const client = await connect("modern");
			const result = await client.callTool({
				name: "salary_breakdown",
				arguments: {
					gross: 8123.45,
					age: 30,
					status,
					spouse: "not-working",
				},
			});
			await client.close();
			expect(result.isError).toBe(true);
			expect(result.structuredContent).toBeUndefined();
			const text = JSON.stringify(result);
			expect(text).toContain(
				"spouse: working or not-working, required when status is married, and not-working only when status is married",
			);
			for (const value of ["8123", status]) expect(text).not.toContain(value);
		},
	);

	it("refuses not-working because a married reading would change the tax", async () => {
		// RM8,000 in 2026: single (Category 1) against married with a spouse who doesn't work
		// (Category 2, with the RM4,000 spouse relief). Guessing either would be wrong for someone.
		const single = await call({ ...BASIC, year: 2026 });
		const married = await call({
			...BASIC,
			status: "married",
			spouse: "not-working",
			year: 2026,
		});
		expect(single.pcb.sen).toBe(51_420);
		expect(married.pcb.sen).toBe(45_085);
	});

	it("puts the warnings in a fixed order when several apply", async () => {
		const out = await call({
			gross: 150000,
			age: 30,
			status: "single",
			spouse: "working",
			year: 2030,
		});
		expect(out.warnings.map((w) => w.id)).toEqual([
			"year-not-available",
			"no-page-link",
			"spouse-ignored",
		]);
	});

	it("still refuses a value it doesn't know, even when it would be left out", async () => {
		const client = await connect("modern");
		const result = await client.callTool({
			name: "salary_breakdown",
			arguments: { ...BASIC, spouse: "sometimes" },
		});
		await client.close();
		expect(result.isError).toBe(true);
		const text = JSON.stringify(result);
		expect(text).toContain("spouse:");
		expect(text).not.toContain("sometimes");
	});
});

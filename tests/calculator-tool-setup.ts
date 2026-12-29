// Tests only: a real MCP client that calls the tool through the Worker. Importing this also fixes the
// date for each test, and fails any test that prints to the console (ADR-0010).

import {
	Client,
	StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { afterEach, beforeEach, expect, vi } from "vitest";
import {
	breakdown,
	type Details,
	LATEST_YEAR,
	type Options,
} from "../src/breakdown";
import type { CommitmentsBreakdownOutput } from "../src/tool/commitments-breakdown";
import type { SalaryBreakdownOutput } from "../src/tool/salary-breakdown";
import type { WhatYouOwnBreakdownOutput } from "../src/tool/what-you-own-breakdown";
import worker from "../worker/index";

export const URL_MCP = "https://finance.alserembani.com/mcp";

export const env = {
	ASSETS: { fetch: async () => new Response("asset", { status: 404 }) },
};

/** Every request the client sent, to check no figure travels in an address or a header. */
export let sent: Request[] = [];

export const viaWorker = async (
	input: RequestInfo | URL,
	init?: RequestInit,
) => {
	const request = new Request(input, init);
	sent.push(request.clone());
	return worker.fetch(request, env);
};

/** Fails the test on any console output: the tool logs nothing (ADR-0010). */
export const printed: unknown[][] = [];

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

export type Era = "modern" | "legacy";

/** `through` is the Worker the client talks to, for a test that loads one of its own. */
export async function connect(era: Era, through = viaWorker): Promise<Client> {
	const client = new Client(
		{ name: "test", version: "1.0.0" },
		era === "modern"
			? { versionNegotiation: { mode: { pin: "2026-07-28" } } }
			: {},
	);
	await client.connect(
		new StreamableHTTPClientTransport(new URL(URL_MCP), { fetch: through }),
	);
	return client;
}

export const BASIC = { gross: 8000, age: 30, status: "single" } as const;

/** One call to a tool with a fresh client, whatever it answers. */
export async function ask(name: string, args: Record<string, unknown>) {
	const client = await connect("modern");
	const result = await client.callTool({ name, arguments: args });
	await client.close();
	return result;
}

/** A call that must be answered: its structured result. */
async function answer(name: string, args: Record<string, unknown>) {
	const result = await ask(name, args);
	expect(result.isError, JSON.stringify(result)).toBeFalsy();
	return result.structuredContent;
}

export const call = async (args: Record<string, unknown>) =>
	(await answer("salary_breakdown", args)) as SalaryBreakdownOutput;

export const callCommitments = async (args: Record<string, unknown>) =>
	(await answer("commitments_breakdown", args)) as CommitmentsBreakdownOutput;

export const callWhatYouOwn = async (args: Record<string, unknown>) =>
	(await answer("what_you_own_breakdown", args)) as WhatYouOwnBreakdownOutput;

/** The figures a result shows, in sen, to set beside the breakdown's. */
export const figuresOf = (out: SalaryBreakdownOutput) => ({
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

export const figuresFrom = (details: Details, options: Options) => {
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

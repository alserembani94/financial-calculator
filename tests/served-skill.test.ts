// The Petawang skill served from the calculator tool's server (#612), called through the Worker with a
// real MCP client, with the launch switch on and off. What the skill says is in skill.test.ts.

import { readFileSync } from "node:fs";
import { SkillsClient } from "@modelcontextprotocol/client/ext/skills";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SKILL_FILE } from "../skill-zip.ts";
import {
	BASIC,
	connect,
	type Era,
	env,
	URL_MCP,
	viaWorker,
} from "./calculator-tool-setup";

const URI = "skill://petawang-malaysia-money/SKILL.md";
const text = readFileSync(SKILL_FILE, "utf8");

/** The Worker as a build with the skill has it, and every answer it gave. */
async function launched() {
	vi.stubGlobal("__PETAWANG_SKILL__", true);
	vi.resetModules();
	const worker = (await import("../worker/index")).default;
	const answers: Response[] = [];
	const through: typeof viaWorker = async (input, init) => {
		const response = await worker.fetch(new Request(input, init), env);
		answers.push(response.clone());
		return response;
	};
	return { worker, through, answers };
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.resetModules();
});

/** What an app sees of the server besides its skills. */
const seen = async (through: typeof viaWorker, era: Era) => {
	const client = await connect(era, through);
	const { tools } = await client.listTools();
	const answer = await client.callTool({
		name: "salary_breakdown",
		arguments: BASIC,
	});
	const instructions = client.getInstructions();
	const server = client.getServerVersion();
	await client.close();
	return { tools, answer: answer.structuredContent, instructions, server };
};

describe("the served skill, launched", () => {
	it("is listed, and reads as the source file, checked against its digest", async () => {
		const { through } = await launched();
		const client = await connect("modern", through);
		// What Claude looks for before it lists skills.
		expect(client.getServerCapabilities()).toMatchObject({
			// No stream of changes is offered, since the server opens none.
			resources: { listChanged: false },
			extensions: { "io.modelcontextprotocol/skills": {} },
		});
		const skills = new SkillsClient(client);
		const listed = await skills.list();
		expect(listed.skills.map((entry) => entry.uri)).toEqual([URI]);
		const { skill } = await skills.get(URI);
		const file = await skills.read(skill);
		await client.close();
		expect(file.verified).toBe(true);
		expect(file.text).toBe(text);
	});

	it.each<Era>(["modern", "legacy"])(
		"changes nothing about the tools (%s client)",
		async (era) => {
			const { through } = await launched();
			const on = await seen(through, era);
			expect(on.tools).toHaveLength(3);
			expect(on).toEqual(await seen(viaWorker, era));
		},
	);

	it("keeps the calculator tool's promises: no-store, no cookie or CORS, POST only, no web page", async () => {
		const { worker, through, answers } = await launched();
		const client = await connect("modern", through);
		const skills = new SkillsClient(client);
		await skills.read((await skills.get(URI)).skill);
		await expect(
			client.listen({ resourcesListChanged: true }),
		).rejects.toThrow();
		await client.close();
		expect(answers.length).toBeGreaterThan(2);
		for (const { headers } of answers) {
			expect(headers.get("cache-control")).toBe("no-store");
			for (const name of headers.keys())
				expect(name).not.toMatch(/^access-control-|^set-cookie$/);
		}
		const body = JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method: "skills/list",
		});
		const from = (init: RequestInit) =>
			worker.fetch(new Request(URL_MCP, init), env);
		expect((await from({ method: "GET" })).status).toBe(405);
		expect(
			(
				await from({
					method: "POST",
					body,
					headers: { Origin: "https://example.com" },
				})
			).status,
		).toBe(403);
		// calculator-tool-setup.ts fails the test if anything was printed.
	});
});

describe("a skill whose text is broken", () => {
	afterEach(() =>
		vi.doUnmock("../skills/petawang-malaysia-money/SKILL.md?raw"),
	);

	it("is left out, the tools go on working, and nothing is printed", async () => {
		vi.doMock("../skills/petawang-malaysia-money/SKILL.md?raw", () => ({
			default: "No name or description",
		}));
		const { through } = await launched();
		const client = await connect("modern", through);
		expect((await new SkillsClient(client).list()).skills).toEqual([]);
		await client.close();
		expect((await seen(through, "modern")).answer).toBeDefined();
		// calculator-tool-setup.ts fails the test if anything was printed.
	});
});

describe("the served skill, before launch", () => {
	it("isn't there: no extension, no resources, and a request for it is refused", async () => {
		const client = await connect("modern");
		expect(Object.keys(client.getServerCapabilities() ?? {})).toEqual([
			"tools",
		]);
		const skills = new SkillsClient(client);
		expect(skills.supported).toBe(false);
		await expect(skills.get(URI)).rejects.toThrow();
		await expect(client.readResource({ uri: URI })).rejects.toThrow();
		await client.close();
	});
});

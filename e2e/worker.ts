// The build as the Cloudflare Worker serves it, through `wrangler dev`, which runs Cloudflare's own
// asset serving. For worker.spec.ts and worker-pages.spec.ts.

import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type APIRequestContext, request } from "@playwright/test";
import { EXPECTED } from "./built";
import { test } from "./fixtures";

export const navigate = {
	"Sec-Fetch-Mode": "navigate",
	"Sec-Fetch-Dest": "document",
};
export const script = {
	"Sec-Fetch-Mode": "no-cors",
	"Sec-Fetch-Dest": "script",
};
export const security = (res: { headers: Headers }) =>
	Object.fromEntries(Object.keys(EXPECTED).map((n) => [n, res.headers.get(n)]));

/**
 * Serves the build on `port` for a whole file, whose tests then share one Playwright worker. Each
 * file needs a port of its own, as two files can run at once.
 */
export function serveWorker(port: number) {
	test.describe.configure({ mode: "serial" });
	const base = `http://127.0.0.1:${port}`;
	let server: ChildProcess | undefined;
	let api: APIRequestContext;
	let state = "";

	test.beforeAll(async () => {
		test.setTimeout(90_000);
		api = await request.newContext();
		state = mkdtempSync(join(tmpdir(), "wrangler-"));
		server = spawn(
			join(import.meta.dirname, "../node_modules/.bin/wrangler"),
			[
				"dev",
				"--port",
				String(port),
				"--ip",
				"127.0.0.1",
				// Two wranglers started together picked the same debugging port, and shared one
				// state database: either way one of them exited.
				"--inspector-port",
				String(port + 50),
				"--persist-to",
				state,
			],
			{
				cwd: join(import.meta.dirname, ".."),
				env: {
					...process.env,
					WRANGLER_SEND_METRICS: "false",
					// No lookup at workers.cloudflare.com either (SEC5-17).
					CLOUDFLARE_CF_FETCH_ENABLED: "false",
					CI: "1",
				},
				stdio: ["ignore", "pipe", "pipe"],
			},
		);
		// Ready means this wrangler said so on this port, not just that something answers there.
		let output = "";
		await new Promise<void>((ready, fail) => {
			const timer = setTimeout(
				() =>
					fail(
						new Error(`wrangler dev did not start:\n${output.slice(-2000)}`),
					),
				80_000,
			);
			const read = (chunk: Buffer) => {
				output += chunk;
				if (
					output.includes("Ready on") &&
					output.includes(`127.0.0.1:${port}`)
				) {
					clearTimeout(timer);
					ready();
				}
			};
			server?.stdout?.on("data", read);
			server?.stderr?.on("data", read);
			server?.on("exit", (code) => {
				clearTimeout(timer);
				fail(
					new Error(`wrangler dev exited (${code}):\n${output.slice(-2000)}`),
				);
			});
		});
	});
	test.afterAll(async () => {
		const stopped = new Promise((done) => {
			if (server && server.exitCode === null) server.once("exit", done);
			else done(null);
		});
		server?.kill();
		await stopped;
		await api?.dispose();
		if (state) rmSync(state, { recursive: true, force: true });
	});

	/**
	 * Playwright's response, for its bytes and repeated headers. Playwright's request, not fetch:
	 * fetch replaces Sec-Fetch-Mode with "cors", so it can't send a real page navigation.
	 */
	const raw: APIRequestContext["get"] = (path, options) =>
		api.get(base + path, options);
	/** The response with its headers as `Headers`, no redirect followed. */
	const get = async (path: string, headers: Record<string, string> = {}) => {
		const res = await raw(path, { headers, maxRedirects: 0 });
		return {
			status: res.status(),
			headers: new Headers(res.headers()),
			text: () => res.text(),
		};
	};

	return { base, get, raw };
}

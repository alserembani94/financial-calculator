// The design system's showcase, which is a development tool kept out of the build (#18): a test that
// needs it starts Vite's dev server, on a port of its own.

import { type ChildProcess, spawn } from "node:child_process";
import { join } from "node:path";

/** Starts the dev server on `port`, once it says it's ready there. The caller kills it. */
export async function startShowcase(port: number): Promise<ChildProcess> {
	const server = spawn(
		join(import.meta.dirname, "../node_modules/.bin/vite"),
		["dev", "--port", String(port), "--strictPort"],
		{ cwd: join(import.meta.dirname, ".."), stdio: ["ignore", "pipe", "pipe"] },
	);
	// Ready means this server said so on this port, not just that something answers there.
	let output = "";
	await new Promise<void>((ready, reject) => {
		// Not left running on its port when it never got ready.
		const fail = (why: Error) => {
			server.kill();
			reject(why);
		};
		const timer = setTimeout(
			() => fail(new Error(`vite dev did not start:\n${output.slice(-2000)}`)),
			80_000,
		);
		const read = (chunk: Buffer) => {
			// biome-ignore lint/suspicious/noControlCharactersInRegex: Vite's colours.
			output += String(chunk).replace(/\x1b\[[\d;]*m/g, "");
			if (output.includes(`localhost:${port}/`)) {
				clearTimeout(timer);
				ready();
			}
		};
		server.stdout?.on("data", read);
		server.stderr?.on("data", read);
		server.on("exit", (code) => {
			clearTimeout(timer);
			fail(new Error(`vite dev exited (${code}):\n${output.slice(-2000)}`));
		});
	});
	return server;
}

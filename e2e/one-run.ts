// One e2e run per checkout at a time (QA315-1, CR315-5). Each run's web server rebuilds dist/, and
// Vite empties dist/ before it writes, so a second run started in the same checkout pulls the pages
// out from under the first run's `vite preview` for as long as its build takes. The first run's
// next goto or reload then finds no page, and whichever test is at that step fails waiting for a
// region or a button: #312's axe test and the 200% text tests, on #315, each passing alone. E2E_PORT
// keeps two runs' ports apart, not their builds: run a second suite from another worktree.
//
// The web server's first command (playwright.config.ts), before anything is built: it stops, saying
// why, while another run's server from this checkout is still up, then records this run's. A run
// that ended (its server stopped) or a record left by a crash doesn't hold the next run back, nor
// does an unreadable record. The record names its checkout, because node_modules (where it lives) can
// be shared by several worktrees, whose runs don't touch each other's dist/ (RE315-1). A run still
// building when the next starts hasn't written its record yet, so the guard can't see it (RE315-3).
//
// `bun e2e/one-run.ts <port>`

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join, resolve } from "node:path";

const record = join(
	import.meta.dirname,
	"../node_modules/.cache/petawang-e2e-run.json",
);
const port = Number(process.argv[2]);
/** This checkout, so a shared node_modules doesn't tie separate worktrees together. */
const root = resolve(import.meta.dirname, "..");

/** Whether a process is still running. */
function running(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return (error as NodeJS.ErrnoException).code === "EPERM";
	}
}

/** Whether something answers on the port. */
const answers = (on: number) =>
	new Promise<boolean>((resolve) => {
		const socket = connect({ port: on, host: "localhost" });
		socket.setTimeout(1_000);
		socket.once("connect", () => {
			socket.destroy();
			resolve(true);
		});
		socket.once("timeout", () => {
			socket.destroy();
			resolve(false);
		});
		socket.once("error", () => resolve(false));
	});

/** The last run's record, or nothing if there's none or it can't be read (RE315-2). */
function lastRun(): { root?: string; pid?: number; port?: number } {
	if (!existsSync(record)) return {};
	try {
		return JSON.parse(readFileSync(record, "utf8")) ?? {};
	} catch {
		return {};
	}
}

const other = lastRun();
if (
	other.root === root &&
	Number.isInteger(other.pid) &&
	Number.isInteger(other.port) &&
	other.port !== port &&
	running(other.pid as number) &&
	(await answers(other.port as number))
) {
	console.error(
		`Another e2e run from this checkout is serving its build on port ${other.port}. This run would rebuild dist/ under it, and its tests would fail for want of a page. Wait for it to finish, or run this suite from another worktree.`,
	);
	process.exit(1);
}
mkdirSync(dirname(record), { recursive: true });
// The shell that runs the web server's command: it lasts as long as this run's server.
writeFileSync(record, JSON.stringify({ root, pid: process.ppid, port }));

// Data upkeep reminders (data-upkeep.ts, #93; #70). Every date is given to the code, never read
// from the clock, so no test here can start failing because the calendar moved (#70 D1).

import { spawnSync } from "node:child_process";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
	alreadyOpen,
	DATA_FILES,
	type DataFile,
	dueOn,
	issueBody,
	issueTitle,
	malaysiaDay,
	marker,
	type OpenIssue,
	readDataFiles,
	remind,
	type Tracker,
	upkeepOf,
	WORKFLOW_BOT,
} from "../data-upkeep.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

/** A data file with the upkeep fields, and `nextExpected` as given. */
const file = (
	name: string,
	nextExpected: unknown,
	extra: Record<string, unknown> = {},
): DataFile => ({
	file: `docs/research/data/${name}`,
	data: {
		source: {
			publisher: "EPF",
			title: "Dividend rates",
			url: "https://www.kwsp.gov.my/en/others/resource-centre/dividend",
		},
		coversYears: { from: 2016, to: 2025 },
		checkedOn: "2026-12-07",
		nextExpected,
		nextExpectedNote: "The 2026 dividend.",
		...extra,
	},
});

const names = (due: readonly { file: string }[]) => due.map((u) => u.file);

/** An open issue opened by the workflow, or by `login`. */
const issue = (
	title: string,
	body: string | null,
	login: string = WORKFLOW_BOT,
): OpenIssue => ({ user: { login }, title, body });

/** A tracker that records what it was asked to open. */
function fakeTracker(open: OpenIssue[] = []) {
	const opened: { title: string; body: string }[] = [];
	let listed = 0;
	const tracker: Tracker = {
		openIssues: () => {
			listed++;
			return open;
		},
		open: (title, body) => {
			opened.push({ title, body });
		},
	};
	return { tracker, opened, listed: () => listed };
}

it("recognises its own issues by the login GitHub gives GITHUB_TOKEN posts", () => {
	expect(WORKFLOW_BOT).toBe("github-actions[bot]");
});

describe("which files are due on a day", () => {
	const a = file("a.json", "2027-03-07");

	it("is due on its nextExpected day and after, not the day before", () => {
		expect(dueOn([a], "2027-03-06")).toEqual([]);
		expect(names(dueOn([a], "2027-03-07"))).toEqual([a.file]);
		expect(names(dueOn([a], "2027-03-08"))).toEqual([a.file]);
		expect(names(dueOn([a], "2030-01-01"))).toEqual([a.file]);
	});

	it("compares across months and years, not only days", () => {
		const b = file("b.json", "2027-01-01");
		expect(dueOn([b], "2026-12-31")).toEqual([]);
		expect(names(dueOn([b], "2027-01-01"))).toEqual([b.file]);
	});

	it("returns every due file, in the list's order, and leaves out the rest", () => {
		const files = [
			file("cpi.json", "2027-01-31"),
			file("dividends.json", "2027-03-07"),
			file("basic.json", "2027-01-01"),
		];
		expect(names(dueOn(files, "2027-02-01"))).toEqual([
			files[0].file,
			files[2].file,
		]);
		expect(names(dueOn(files, "2027-03-07"))).toEqual(
			names(files.map(upkeepOf)),
		);
		expect(dueOn(files, "2026-12-31")).toEqual([]);
	});

	it("fails, naming the file, when nextExpected is missing or isn't a day, even if no file is due", () => {
		for (const bad of [
			undefined,
			null,
			"",
			"2027-3-7",
			"7 March 2027",
			"2027-02-30",
			"2027-13-01",
			20270307,
		]) {
			const files = [file("good.json", "2099-01-01"), file("bad.json", bad)];
			expect(() => dueOn(files, "2026-12-07"), String(bad)).toThrow(
				"data-upkeep: docs/research/data/bad.json has no valid nextExpected (YYYY-MM-DD)",
			);
		}
	});

	it("fails on a file missing any field the issue names", () => {
		const cases: [Record<string, unknown>, string][] = [
			[{ source: undefined }, "source.publisher"],
			[
				{ source: { publisher: "EPF", url: "https://x.gov.my/" } },
				"source.title",
			],
			[
				{ source: { publisher: "EPF", title: "T", url: "x.gov.my" } },
				"source.url",
			],
			[
				{ source: { publisher: "EPF", title: "T", url: "http://x.gov.my/" } },
				"source.url",
			],
			[
				{
					source: { publisher: "EPF", title: "T", url: "https://x.gov.my/ a" },
				},
				"source.url",
			],
			[{ coversYears: { from: 2016 } }, "coversYears {from, to}"],
			[{ checkedOn: "yesterday" }, "checkedOn (YYYY-MM-DD)"],
			[{ nextExpectedNote: " " }, "nextExpectedNote"],
		];
		for (const [extra, field] of cases)
			expect(() =>
				dueOn([file("x.json", "2027-01-01", extra)], "2026-12-07"),
			).toThrow(`data-upkeep: docs/research/data/x.json has no valid ${field}`);
		expect(() =>
			dueOn([{ file: "empty.json", data: null }], "2026-12-07"),
		).toThrow("empty.json has no valid");
	});

	it("fails on a day that isn't one", () => {
		expect(() => dueOn([a], "2027-02-30")).toThrow("2027-02-30 isn't a day");
	});
});

describe("today, in Malaysia", () => {
	it("is the day in UTC+8, so a Sunday-evening UTC run already counts Monday", () => {
		expect(malaysiaDay(new Date("2027-03-06T15:59:59Z"))).toBe("2027-03-06");
		expect(malaysiaDay(new Date("2027-03-06T16:00:00Z"))).toBe("2027-03-07");
		expect(malaysiaDay(new Date("2026-12-31T16:00:00Z"))).toBe("2027-01-01");
	});
});

describe("the issue", () => {
	const real = readDataFiles().map(upkeepOf);

	it("names the file, its source, the years it covers, when it was checked, what's expected and what to check", () => {
		const [dividends] = real;
		const body = issueBody(dividends, "2027-03-08");
		expect(issueTitle(dividends)).toBe(
			`Data upkeep: check epf-dividends.json, new data expected from ${dividends.nextExpected}`,
		);
		expect(body.split("\n").slice(0, 8)).toEqual([
			"<!-- data-upkeep: docs/research/data/epf-dividends.json -->",
			`New data for \`docs/research/data/epf-dividends.json\` was expected from ${dividends.nextExpected} (its \`nextExpected\`). Today in Malaysia is 2027-03-08.`,
			"",
			`- **Source:** EPF, [${dividends.source.title}](https://www.kwsp.gov.my/en/others/resource-centre/dividend)`,
			`- **Covers:** ${dividends.coversYears.from} to ${dividends.coversYears.to}`,
			`- **Last checked:** ${dividends.checkedOn}`,
			`- **What's expected:** ${dividends.nextExpectedNote}`,
			"",
		]);
		expect(body).toContain("## What to check");
		expect(body).toContain(
			"Set `checkedOn` to the day you looked, and `nextExpected` to the next day new data is expected, with the reason in `nextExpectedNote`. Until `nextExpected` moves, a closed reminder opens again the next week.",
		);
		expect(body).toContain("`tests/projection-data.test.ts`");
		expect(body).toContain("`.github/workflows/data-upkeep.yml`");
	});

	it("is written for each real file from that file's own fields", () => {
		for (const u of real) {
			const body = issueBody(u, "2030-01-01");
			for (const value of [
				u.file,
				u.source.publisher,
				u.source.title,
				u.source.url,
				`${u.coversYears.from} to ${u.coversYears.to}`,
				u.checkedOn,
				u.nextExpected,
				u.nextExpectedNote,
			])
				expect(body, `${u.file}: ${value}`).toContain(value);
			expect(issueTitle(u)).toContain(u.file.split("/").at(-1));
		}
	});

	it("gives each file's source as a whole address, never one cut short (CR317-5)", () => {
		// An address ending in a hyphen, underscore or "=" is a slug or query cut off, except one
		// publisher's address that really ends so: DOSM's 2025 wage survey release, opened by the
		// owner on 20 Dec 2026 (the "-malaysia-2025" address loads an empty page).
		const endsSoForReal = new Set([
			"https://www.dosm.gov.my/portal-main/release-content/salaries-and-wages-survey-report-",
		]);
		for (const u of real)
			if (!endsSoForReal.has(u.source.url))
				expect(u.source.url, u.file).not.toMatch(/[-_=]$/);
	});

	it("follows the voice: no exclamation marks, no advice", () => {
		for (const u of real) {
			const words = `${issueTitle(u)}\n${issueBody(u, "2030-01-01")}`;
			expect(words).not.toMatch(/!(?!--)/);
			expect(words).not.toMatch(/you should/i);
		}
	});
});

describe("duplicates", () => {
	const [u] = readDataFiles().map(upkeepOf);
	const other = upkeepOf(file("other.json", "2027-01-01"));

	it("an open issue with the file's marker, or a title for the same file, is a duplicate", () => {
		expect(alreadyOpen(u, [])).toBe(false);
		expect(
			alreadyOpen(u, [
				issue("Renamed by the owner", `x\n${marker(u.file)}\ny`),
			]),
		).toBe(true);
		expect(alreadyOpen(u, [issue(issueTitle(u), null)])).toBe(true);
		// The same file, an older due day: still that file's reminder.
		expect(
			alreadyOpen(u, [
				issue(
					"Data upkeep: check epf-dividends.json, new data expected from 2026-03-07",
					"",
				),
			]),
		).toBe(true);
	});

	it("only the workflow's own issues count: anyone else's, with the title or the marker, doesn't silence a reminder", () => {
		const copied = [
			issue(issueTitle(u), issueBody(u, "2027-03-08"), "a-stranger"),
			issue("Totally unrelated", marker(u.file), "a-stranger"),
			// The owner's own issue doesn't count either: only the workflow closes the loop.
			issue(issueTitle(u), null, "alserembani94"),
			{ user: null, title: issueTitle(u), body: marker(u.file) },
		];
		expect(alreadyOpen(u, copied)).toBe(false);
		expect(alreadyOpen(u, [...copied, issue(issueTitle(u), null)])).toBe(true);
	});

	it("another file's issue isn't", () => {
		const open = [issue(issueTitle(other), issueBody(other, "2027-01-01"))];
		expect(alreadyOpen(u, open)).toBe(false);
		expect(alreadyOpen(other, open)).toBe(true);
		expect(
			alreadyOpen(u, [issue("EPF's 2026 dividend", "epf-dividends.json")]),
		).toBe(false);
	});
});

describe("a run", () => {
	const files = [
		file("cpi.json", "2027-01-31"),
		file("dividends.json", "2027-03-07"),
	];

	it("opens one issue for each due file, with its title and body", () => {
		const { tracker, opened } = fakeTracker();
		expect(remind(files, "2027-03-07", tracker)).toEqual(
			files.map((f) => issueTitle(upkeepOf(f))),
		);
		expect(opened).toEqual(
			files.map((f) => ({
				title: issueTitle(upkeepOf(f)),
				body: issueBody(upkeepOf(f), "2027-03-07"),
			})),
		);
	});

	it("doesn't open a second issue for a file with one open, and still opens the others", () => {
		const cpi = upkeepOf(files[0]);
		const { tracker, opened } = fakeTracker([
			issue(issueTitle(cpi), issueBody(cpi, "2027-02-01")),
		]);
		expect(remind(files, "2027-03-07", tracker)).toEqual([
			issueTitle(upkeepOf(files[1])),
		]);
		expect(opened.map((o) => o.title)).toEqual([
			issueTitle(upkeepOf(files[1])),
		]);
	});

	it("asks GitHub nothing when nothing is due", () => {
		const { tracker, opened, listed } = fakeTracker();
		expect(remind(files, "2027-01-30", tracker)).toEqual([]);
		expect(opened).toEqual([]);
		expect(listed()).toBe(0);
	});

	it("opens nothing when a file can't be read, rather than skipping it", () => {
		const { tracker, opened } = fakeTracker();
		expect(() =>
			remind([...files, file("bad.json", "soon")], "2027-03-07", tracker),
		).toThrow("bad.json has no valid nextExpected");
		expect(opened).toEqual([]);
	});
});

describe("the real files", () => {
	it("are the projection's data files (Your map's three, What you own's four scheme records, the Simulator's wage reference), and every research data file with a nextExpected", () => {
		const dir = join(root, "docs/research/data");
		const withDate = readdirSync(dir)
			.filter((f) => f.endsWith(".json"))
			.filter(
				(f) => "nextExpected" in JSON.parse(readFileSync(join(dir, f), "utf8")),
			)
			.map((f) => `docs/research/data/${f}`)
			.sort();
		expect([...DATA_FILES].sort()).toEqual(withDate);
		expect(DATA_FILES).toHaveLength(8);
	});

	it("a file that isn't JSON fails, naming the file", () => {
		const dir = mkdtempSync(join(tmpdir(), "data-upkeep-json-"));
		mkdirSync(join(dir, "data"));
		writeFileSync(join(dir, "data/ok.json"), "{}");
		writeFileSync(join(dir, "data/broken.json"), '{ "source": {, }');
		expect(() =>
			readDataFiles(["data/ok.json", "data/broken.json"], `${dir}/`),
		).toThrow(/^data-upkeep: data\/broken\.json isn't valid JSON: /);
	});

	it("all read, so the workflow's run can't fail on them today", () => {
		expect(() => dueOn(readDataFiles(), "2000-01-01")).not.toThrow();
	});
});

describe("the workflow", () => {
	const workflow = readFileSync(
		join(root, ".github/workflows/data-upkeep.yml"),
		"utf8",
	);

	it("runs weekly and by hand, with only issues: write and a read-only checkout", () => {
		// Mondays 01:17 UTC (09:17 in Malaysia): off the start of the hour, when GitHub is busiest.
		expect(workflow).toMatch(
			/schedule:\n(\s+# .*\n)+\s+- cron: "17 1 \* \* 1"\n/,
		);
		expect(workflow).toMatch(/\n {2}workflow_dispatch:\n/);
		expect(workflow).toMatch(
			/\npermissions:\n {2}contents: read\n {2}issues: write\n\n/,
		);
		expect(workflow.match(/write/g)).toHaveLength(1);
		expect(workflow).toContain("persist-credentials: false");
		expect(workflow).not.toContain("secrets.");
	});

	it("runs the script with the job's token, and without letting Bun install anything", () => {
		expect(workflow).toMatch(
			/\n {8}run: bun --no-install data-upkeep\.ts\n {8}env:\n {10}GH_TOKEN: \$\{\{ github\.token \}\}\n/,
		);
		expect(workflow.match(/\brun: /g)).toHaveLength(1);
	});

	it("queues a second run behind the first, never cancelling one", () => {
		expect(workflow).toMatch(
			/\nconcurrency:\n {2}group: data-upkeep\n {2}cancel-in-progress: false\n/,
		);
		expect(workflow.match(/cancel-in-progress/g)).toHaveLength(1);
	});

	it("pins its actions to the same commits as checks.yml", () => {
		const checks = readFileSync(
			join(root, ".github/workflows/checks.yml"),
			"utf8",
		);
		const uses = workflow.match(/uses: \S+/g) ?? [];
		expect(uses).toHaveLength(2);
		for (const use of uses) {
			expect(use).toMatch(/@[0-9a-f]{40}$/);
			expect(checks).toContain(use);
		}
		const bunVersions = (yml: string) =>
			[...yml.matchAll(/bun-version: (\S+)/g)].map((m) => m[1]);
		expect(bunVersions(workflow)).toHaveLength(1);
		expect(bunVersions(checks).length).toBeGreaterThan(0);
		for (const version of bunVersions(checks))
			expect(bunVersions(workflow)).toEqual([version]);
	});
});

describe("the script, with a stand-in gh on the PATH", () => {
	const bun = spawnSync("sh", ["-c", "command -v bun"], {
		encoding: "utf8",
	}).stdout.trim();

	/**
	 * Runs `bun data-upkeep.ts` against a fake gh that logs its arguments and lists `open`. `fail`
	 * makes the list or the POST exit 1 with gh's message; `noGh` leaves gh off the PATH entirely.
	 * GH_TOKEN is empty and GH_HOST bogus, so a developer's own gh login is never used.
	 */
	function runScript(
		today: string,
		open: unknown[][],
		{
			fail,
			noGh = false,
			args = [],
		}: { fail?: "list" | "post"; noGh?: boolean; args?: string[] } = {},
	) {
		const dir = mkdtempSync(join(tmpdir(), "data-upkeep-"));
		const log = join(dir, "log");
		const bin = join(dir, "bin");
		mkdirSync(bin);
		symlinkSync(bun, join(bin, "bun"));
		writeFileSync(join(dir, "pages.json"), JSON.stringify(open));
		const list =
			fail === "list"
				? `echo "HTTP 401: Bad credentials (https://api.github.com/repos/owner/repo/issues)" >&2; exit 1`
				: `cat "${dir}/pages.json"`;
		const post =
			fail === "post"
				? `echo "HTTP 403: Resource not accessible by integration" >&2; exit 1`
				: ":";
		if (!noGh) {
			writeFileSync(
				join(bin, "gh"),
				`#!/bin/sh\nprintf '%s\\0' "$@" >> "${log}"\nprintf '\\n' >> "${log}"\ncase "$*" in *--paginate*) ${list};; *POST*) ${post};; esac\n`,
			);
			chmodSync(join(bin, "gh"), 0o755);
		}
		const run = spawnSync(
			bun,
			["data-upkeep.ts", `--today=${today}`, ...args],
			{
				cwd: root,
				encoding: "utf8",
				env: {
					...process.env,
					// Only the stand-in gh (or none) and bun: never the developer's own gh.
					PATH: noGh ? bin : `${bin}:/usr/bin:/bin`,
					GH_TOKEN: "",
					GITHUB_TOKEN: "",
					GH_HOST: "gh-host.invalid",
					GH_CONFIG_DIR: dir,
					GITHUB_REPOSITORY: "owner/repo",
				},
			},
		);
		const calls = existsSync(log)
			? readFileSync(log, "utf8")
					.split("\0\n")
					.filter(Boolean)
					.map((line) => line.split("\0"))
			: [];
		return { run, calls };
	}

	it("lists every page of open issues, then posts one issue for each due file without one", () => {
		const real = readDataFiles().map(upkeepOf);
		const [dividends, cpi] = real;
		// The day every real file is due, from the files themselves.
		const day = real
			.map((u) => u.nextExpected)
			.sort()
			.at(-1) as string;
		const { run, calls } = runScript(day, [
			[issue("Something else", null)],
			[
				// A pull request carrying the marker isn't an issue for the file.
				{ ...issue("PR", marker(dividends.file)), pull_request: {} },
				issue(issueTitle(cpi), ""),
			],
		]);
		expect(run.stderr).toBe("");
		expect(run.status).toBe(0);
		const posted = real.filter((u) => u !== cpi);
		expect(posted).toHaveLength(real.length - 1);
		expect(calls).toEqual([
			[
				"api",
				"--paginate",
				"--slurp",
				"repos/owner/repo/issues?state=open&per_page=100",
			],
			...posted.map((u) => [
				"api",
				"--method",
				"POST",
				"repos/owner/repo/issues",
				"-f",
				`title=${issueTitle(u)}`,
				"-f",
				`body=${issueBody(u, day)}`,
				"--silent",
			]),
		]);
		expect(run.stdout).toContain(`opened ${posted.length} issue(s)`);
	});

	it("calls gh not at all when nothing is due", () => {
		// The day before the first real file is due.
		const first = readDataFiles()
			.map((f) => upkeepOf(f).nextExpected)
			.sort()[0];
		const before = new Date(Date.parse(`${first}T00:00:00Z`) - 86_400_000)
			.toISOString()
			.slice(0, 10);
		const { run, calls } = runScript(before, []);
		expect(run.status).toBe(0);
		expect(calls).toEqual([]);
		expect(run.stdout).toBe(`${before}: opened 0 issue(s)\n`);
	});

	/** The day every real file is due, from the files themselves. */
	const allDue = () =>
		readDataFiles()
			.map((f) => upkeepOf(f).nextExpected)
			.sort()
			.at(-1) as string;

	it("opens a reminder even when a stranger's open issue copies its title and marker", () => {
		const real = readDataFiles().map(upkeepOf);
		const { run, calls } = runScript(allDue(), [
			real.map((u) =>
				issue(issueTitle(u), issueBody(u, allDue()), "a-stranger"),
			),
		]);
		expect(run.stderr).toBe("");
		expect(run.status).toBe(0);
		expect(calls.filter((c) => c.includes("POST"))).toHaveLength(real.length);
		expect(run.stdout).toContain(`opened ${real.length} issue(s)`);
	});

	it("fails, with gh's message and the call, when listing the issues fails, and opens nothing", () => {
		const { run, calls } = runScript(allDue(), [], { fail: "list" });
		expect(run.status).not.toBe(0);
		expect(run.stderr).toContain(
			"data-upkeep: gh GET repos/owner/repo/issues?state=open&per_page=100 exited 1: HTTP 401: Bad credentials",
		);
		expect(calls).toHaveLength(1);
		expect(run.stdout).not.toContain("opened");
	});

	it("fails, with gh's message, the call and the title, when opening an issue fails", () => {
		const [first] = readDataFiles().map(upkeepOf);
		const { run, calls } = runScript(allDue(), [], { fail: "post" });
		expect(run.status).not.toBe(0);
		expect(run.stderr).toContain(
			`data-upkeep: gh POST repos/owner/repo/issues ("${issueTitle(first)}") exited 1: HTTP 403: Resource not accessible by integration`,
		);
		// It stops at the first failure: one list, one POST.
		expect(calls).toHaveLength(2);
		expect(run.stdout).not.toContain("opened");
	});

	it("fails, saying so, when gh isn't there at all", () => {
		const { run } = runScript(allDue(), [], { noGh: true });
		expect(run.status).not.toBe(0);
		expect(run.stderr).toMatch(
			/data-upkeep: gh GET repos\/owner\/repo\/issues\?state=open&per_page=100: \S/,
		);
		expect(run.stdout).not.toContain("opened");
	});

	it("refuses an argument it doesn't know, so a mistyped --dry-run opens nothing", () => {
		const { run, calls } = runScript(allDue(), [], { args: ["--dryrun"] });
		expect(run.status).not.toBe(0);
		expect(run.stderr).toContain("data-upkeep: unknown argument --dryrun");
		expect(calls).toEqual([]);
		expect(run.stdout).toBe("");
	});
});

// Data upkeep reminders (#93; spec #85 "Data upkeep"; #70). Run weekly by
// .github/workflows/data-upkeep.yml: for each projection data file whose `nextExpected` day has
// come, it opens an issue naming the file, its source and what to check, unless an issue it
// opened for that file is still open. It never fails because the calendar moved; it fails on a
// data file it can't read or a gh call that fails, so neither is skipped unnoticed.
//
//   bun data-upkeep.ts                       open the issues (needs GH_TOKEN and GITHUB_REPOSITORY)
//   bun data-upkeep.ts --dry-run             print what is due and each issue, and call nothing
//   bun data-upkeep.ts --dry-run --today=2027-03-07

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * The projection's data files (#70 D4), from the repository root: Your map's three, then the scheme
 * records What you own's projections read (#316), then DOSM's wage reference beside the Simulator's
 * salary increase (#317).
 */
export const DATA_FILES = [
	"docs/research/data/epf-dividends.json",
	"docs/research/data/dosm-cpi.json",
	"docs/research/data/epf-basic-savings-at-60.json",
	"docs/research/data/asnb-distributions.json",
	"docs/research/data/tabung-haji-profit.json",
	"docs/research/data/sspn-dividends.json",
	"docs/research/data/bnm-deposit-rates.json",
	"docs/research/data/dosm-wages.json",
] as const;

/** A data file's upkeep fields, as the issue names them. */
export interface Upkeep {
	/** The path from the repository root. */
	file: string;
	source: { publisher: string; title: string; url: string };
	coversYears: { from: number; to: number };
	checkedOn: string;
	nextExpected: string;
	nextExpectedNote: string;
}

/** A data file as read: its path and its parsed contents, not yet checked. */
export interface DataFile {
	file: string;
	data: unknown;
}

/** An open issue, as far as duplicates go: who opened it, its title and its body. */
export interface OpenIssue {
	user: { login: string } | null;
	title: string;
	body: string | null;
}

/**
 * Who opens the reminders: the workflow's GITHUB_TOKEN. No one else can take this name (a login
 * can't contain brackets), so an issue anyone else opens never silences a reminder.
 */
export const WORKFLOW_BOT = "github-actions[bot]";

/** A real calendar day written YYYY-MM-DD (2027-02-30 isn't one). */
export function isDay(value: unknown): value is string {
	return (
		typeof value === "string" &&
		/^\d{4}-\d{2}-\d{2}$/.test(value) &&
		!Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
		new Date(`${value}T00:00:00Z`).toISOString().startsWith(value)
	);
}

const text = (value: unknown) =>
	typeof value === "string" && value.trim() !== "";

/** The file's upkeep fields, or an error naming the file and the field. */
export function upkeepOf({ file, data }: DataFile): Upkeep {
	const fail = (field: string): never => {
		throw new Error(`data-upkeep: ${file} has no valid ${field}`);
	};
	const d = (data ?? {}) as Record<string, unknown>;
	const source = (d.source ?? {}) as Record<string, unknown>;
	const years = (d.coversYears ?? {}) as Record<string, unknown>;
	if (!text(source.publisher)) fail("source.publisher");
	if (!text(source.title)) fail("source.title");
	if (typeof source.url !== "string" || !/^https:\/\/\S+$/.test(source.url))
		fail("source.url");
	if (!Number.isInteger(years.from) || !Number.isInteger(years.to))
		fail("coversYears {from, to}");
	if (!isDay(d.checkedOn)) fail("checkedOn (YYYY-MM-DD)");
	if (!isDay(d.nextExpected)) fail("nextExpected (YYYY-MM-DD)");
	if (!text(d.nextExpectedNote)) fail("nextExpectedNote");
	return {
		file,
		source: {
			publisher: source.publisher as string,
			title: source.title as string,
			url: source.url as string,
		},
		coversYears: { from: years.from as number, to: years.to as number },
		checkedOn: d.checkedOn as string,
		nextExpected: d.nextExpected as string,
		nextExpectedNote: d.nextExpectedNote as string,
	};
}

/**
 * The files whose new data is due on `today` (YYYY-MM-DD): those whose `nextExpected` is today or
 * earlier. Every file is checked, due or not, and one that can't be read throws.
 */
export function dueOn(
	files: readonly DataFile[],
	today: string,
): readonly Upkeep[] {
	if (!isDay(today)) throw new Error(`data-upkeep: ${today} isn't a day`);
	return files.map(upkeepOf).filter((u) => u.nextExpected <= today);
}

/** Today in Malaysia, where the sources publish (UTC+8), as YYYY-MM-DD. */
export function malaysiaDay(now: Date): string {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kuala_Lumpur",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(now);
}

const nameOf = (file: string) => file.slice(file.lastIndexOf("/") + 1);

/** The hidden line that ties an issue to its file, whatever its title becomes. */
export const marker = (file: string) => `<!-- data-upkeep: ${file} -->`;

/** The issue's title: the same for a file until its `nextExpected` moves. */
export const issueTitle = (u: Upkeep) =>
	`Data upkeep: check ${nameOf(u.file)}, new data expected from ${u.nextExpected}`;

/**
 * True if an open issue is already this file's reminder: one the workflow opened, with the file's
 * marker or its title's start.
 */
export function alreadyOpen(u: Upkeep, open: readonly OpenIssue[]): boolean {
	const start = `Data upkeep: check ${nameOf(u.file)},`;
	return open.some(
		(issue) =>
			issue.user?.login === WORKFLOW_BOT &&
			(issue.title.startsWith(start) ||
				(issue.body ?? "").includes(marker(u.file))),
	);
}

/** The issue's body: the file, its source, what it covers, when it was checked, and what to check. */
export function issueBody(u: Upkeep, today: string): string {
	return `${marker(u.file)}
New data for \`${u.file}\` was expected from ${u.nextExpected} (its \`nextExpected\`). Today in Malaysia is ${today}.

- **Source:** ${u.source.publisher}, [${u.source.title}](${u.source.url})
- **Covers:** ${u.coversYears.from} to ${u.coversYears.to}
- **Last checked:** ${u.checkedOn}
- **What's expected:** ${u.nextExpectedNote}

## What to check

- [ ] Open the source and check for what's expected, above: a new figure, or that a published one still stands.
- [ ] If a figure is new or changed, put it in the file as published, and update \`coversYears\` if the years move. The dividend record and CPI move their 10 years together, once both are published (#70).
- [ ] Set \`checkedOn\` to the day you looked, and \`nextExpected\` to the next day new data is expected, with the reason in \`nextExpectedNote\`. Until \`nextExpected\` moves, a closed reminder opens again the next week.
- [ ] Run the unit tests: \`tests/projection-data.test.ts\` checks the file and what the projection reads from it.
- [ ] Close this issue with the pull request that updates the file.

Opened by the Data upkeep workflow (\`.github/workflows/data-upkeep.yml\`). It won't open another issue for this file while this one is open.
`;
}

/** What one run does with GitHub: list the open issues, and open one. */
export interface Tracker {
	openIssues(): readonly OpenIssue[];
	open(title: string, body: string): void;
}

/** Opens an issue for each due file that has none open, and returns the titles it opened. */
export function remind(
	files: readonly DataFile[],
	today: string,
	tracker: Tracker,
): string[] {
	const due = dueOn(files, today);
	if (due.length === 0) return [];
	const open = tracker.openIssues();
	const opened: string[] = [];
	for (const u of due) {
		if (alreadyOpen(u, open)) continue;
		const title = issueTitle(u);
		tracker.open(title, issueBody(u, today));
		opened.push(title);
	}
	return opened;
}

/** The repository's data files, read from disk. */
export function readDataFiles(
	files: readonly string[] = DATA_FILES,
	root: string = fileURLToPath(new URL(".", import.meta.url)),
): DataFile[] {
	return files.map((file) => {
		const json = readFileSync(root + file, "utf8");
		try {
			return { file, data: JSON.parse(json) };
		} catch (error) {
			throw new Error(
				`data-upkeep: ${file} isn't valid JSON: ${(error as Error).message}`,
			);
		}
	});
}

/** GitHub through the gh CLI the runner has, with the workflow's token. */
function ghTracker(repo: string): Tracker {
	/** Runs gh; on a failure, the error names the call (`what`) and gives gh's own message. */
	const gh = (what: string, args: string[]) => {
		const run = spawnSync("gh", args, { encoding: "utf8" });
		if (run.error)
			throw new Error(`data-upkeep: gh ${what}: ${run.error.message}`);
		if (run.status !== 0)
			throw new Error(
				`data-upkeep: gh ${what} exited ${run.status}: ${run.stderr.trim()}`,
			);
		return run.stdout;
	};
	return {
		openIssues() {
			const endpoint = `repos/${repo}/issues?state=open&per_page=100`;
			const pages = JSON.parse(
				gh(`GET ${endpoint}`, ["api", "--paginate", "--slurp", endpoint]),
			) as (OpenIssue & { pull_request?: unknown })[][];
			return pages.flat().filter((issue) => !issue.pull_request);
		},
		open(title, body) {
			gh(`POST repos/${repo}/issues ("${title}")`, [
				"api",
				"--method",
				"POST",
				`repos/${repo}/issues`,
				"-f",
				`title=${title}`,
				"-f",
				`body=${body}`,
				"--silent",
			]);
		},
	};
}

function main(args: string[]) {
	const unknown = args.filter(
		(a) => a !== "--dry-run" && !a.startsWith("--today="),
	);
	if (unknown.length > 0)
		throw new Error(
			`data-upkeep: unknown argument ${unknown.join(" ")} (only --dry-run and --today=YYYY-MM-DD)`,
		);
	const dryRun = args.includes("--dry-run");
	const given = args.find((a) => a.startsWith("--today="))?.slice(8);
	const today = given ?? malaysiaDay(new Date());
	const files = readDataFiles();
	if (dryRun) {
		const due = dueOn(files, today);
		console.log(`${today}: ${due.length} of ${files.length} files due`);
		for (const u of due)
			console.log(`\n# ${issueTitle(u)}\n\n${issueBody(u, today)}`);
		return;
	}
	const repo = process.env.GITHUB_REPOSITORY;
	if (!repo) throw new Error("data-upkeep: GITHUB_REPOSITORY isn't set");
	const opened = remind(files, today, ghTracker(repo));
	console.log(
		`${today}: opened ${opened.length} issue(s)${opened.map((t) => `\n- ${t}`).join("")}`,
	);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
	main(process.argv.slice(2));

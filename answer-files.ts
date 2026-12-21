import { readFileSync } from "node:fs";
import { basename, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { type Plugin, runnerImport } from "vite";
import { fromJSONSchema } from "zod";
import { jsonPick } from "./json-pick.ts";
import { LATEST_YEAR, YEARS } from "./src/breakdown/years.ts";
import { ONE_LINE } from "./src/seo/brand.ts";
import {
	ATTRIBUTION,
	absolute,
	canonical,
	LICENSE,
	PAGES,
	type PageEntry,
	SITE_NAME,
} from "./src/seo/pages.ts";
import type * as RulesModule from "./src/seo/rules-file.ts";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
export const RULES_MODULE = fileURLToPath(
	new URL("src/seo/rules-file.ts", import.meta.url),
);
const DATA_DIR = join(ROOT, "docs/research/data") + sep;

type Rules = Pick<typeof RulesModule, "rulesFile" | "RULES_SCHEMA">;

/**
 * Why a research data file isn't law, or null if nothing says so: its own fields (`fieldsNotLaw`),
 * or a year in its name after the latest year the calculator offers.
 */
export function notLaw(
	file: string,
	data: unknown,
	latestYear: number = LATEST_YEAR,
): string | null {
	const later = (basename(file).match(/\b20\d\d\b/g) ?? [])
		.map(Number)
		.find((year) => year > latestYear);
	return (
		fieldsNotLaw(data, latestYear) ??
		(later === undefined ? null : `it is for ${later}, after ${latestYear}`)
	);
}

/**
 * Why a file, or one part of it, isn't law by its own fields, or null: its `status` or
 * `taxStatus` marks it as a proposal, a template, only announced or not in force; its `$comment` starts
 * "TEMPLATE" or says it "is not law" (a mention of a template elsewhere, as in eis-2025.json,
 * doesn't count); or its year (`specYear`, `yearOfAssessment`, or the year of `effectiveFrom` or
 * `from`) is
 * after the latest year the calculator offers.
 */
function fieldsNotLaw(data: unknown, latestYear: number): string | null {
	const fields = (data ?? {}) as Record<string, unknown>;
	const says = (key: string, pattern: RegExp) =>
		typeof fields[key] === "string" && pattern.test(fields[key] as string);
	if (
		says(
			"status",
			/template|unconfirmed|propos|announced|not[- ]gazetted|not[- ](?:yet[- ])?in[- ]force/i,
		)
	)
		return `its status is "${fields.status}"`;
	if (says("taxStatus", /propos/i))
		return `its taxStatus is "${fields.taxStatus}"`;
	if (says("$comment", /^\s*template\b|\bis not (?:yet )?law\b/i))
		return "its $comment says it isn't law";
	const years = [
		fields.specYear,
		fields.yearOfAssessment,
		...[fields.effectiveFrom, fields.from].map((date) =>
			typeof date === "string" ? Number(/^(20\d\d)-/.exec(date)?.[1]) : NaN,
		),
	].filter((year): year is number => typeof year === "number" && year > 0);
	const later = years.find((year) => year > latestYear);
	return later === undefined ? null : `it is for ${later}, after ${latestYear}`;
}

/**
 * Why the part of a data file that a `?pick=` path names isn't law, or null (#45). A mixed file
 * (socso-config.json holds a 2027 template beside 2025 and 2026) passes as a whole, so the pick is
 * judged by every part the path goes through and everything inside the part it ends on: each by
 * its own fields (`fieldsNotLaw`), and a key that is a year after the latest (`years.2027`) on
 * its own.
 */
export function pickNotLaw(
	data: unknown,
	path: string,
	latestYear: number = LATEST_YEAR,
): string | null {
	const keys = path.split(".");
	const check = (key: string, part: unknown, at: string): string | null => {
		if (/^20\d\d$/.test(key) && Number(key) > latestYear)
			return `${at} is for ${key}, after ${latestYear}`;
		const why = fieldsNotLaw(part, latestYear);
		return why ? `${at}: ${why}` : null;
	};
	const inside = (part: unknown, at: string): string | null => {
		if (part === null || typeof part !== "object") return null;
		for (const [key, value] of Object.entries(part)) {
			const why =
				check(key, value, `${at}.${key}`) ?? inside(value, `${at}.${key}`);
			if (why) return why;
		}
		return null;
	};
	let part = data;
	for (const [i, key] of keys.entries()) {
		if (part === null || typeof part !== "object") return null;
		part = (part as Record<string, unknown>)[key];
		const why = check(key, part, keys.slice(0, i + 1).join("."));
		if (why) return why;
	}
	return inside(part, path);
}

/**
 * `llms.txt` (spec #27 §7, #37), in the llms.txt format: the name, the brand's one line, what
 * Petawang does and doesn't do, then links. Every indexable page in the registry, with its title
 * (without the site name) and description, then the rules file and its schema, then how to
 * build a prefilled link (#186). `malay`: whether the build has the Malay pages.
 */
export function llmsTxt(pages: readonly PageEntry[], malay: boolean): string {
	const indexable = pages.flatMap((page) => {
		const url = canonical(page);
		return url && page.robots !== "noindex"
			? [
					`- [${page.og.title}](${url}): ${page.description}${page.llms ? ` ${page.llms}` : ""}`,
				]
			: [];
	});
	if (indexable.length === 0)
		throw new Error("answer-files: no page for llms.txt");
	return [
		`# ${SITE_NAME}`,
		"",
		`> ${ONE_LINE}`,
		"",
		"Petawang explains and compares. It doesn't give advice, and it never names or ranks a financial product. Each figure comes with the public rule behind it, who published it and when it was checked.",
		"",
		"What someone enters stays on their device. Petawang works out every figure in the browser and sends nothing anywhere, so there is no calculation endpoint to call. The rules it uses are in the data files below.",
		"",
		"## Pages",
		"",
		...indexable,
		"",
		"## Data",
		"",
		`- [Statutory rules](${absolute("/rules.json")}): The statutory rules Petawang uses to work out a salary breakdown in Malaysia, for each year it offers: EPF, SOCSO, EIS and PCB, each with its publisher, source and the day it was checked. Law only. Money in whole sen. Licensed under CC BY 4.0 (${LICENSE}), with the attribution "${ATTRIBUTION}".`,
		`- [Statutory rules schema](${absolute("/rules.schema.json")}): The JSON Schema for the rules file.`,
		"",
		...prefilledLinks(malay),
		...commitmentLinks(malay),
		...ownLinks(malay),
		...mapLinks(malay),
	].join("\n");
}

/**
 * The "Prefilled links" section of `llms.txt` (#186; tested with four assistants on #131, kept as
 * tested): how to build a `/go/` link that opens Salary or Your map with what a person said. The
 * years come from the rules, so a new year of rules is offered at once. The limits are the link
 * reader's (`src/prefill/link.ts`); tests/answer-files.test.ts checks each one against it. The
 * Malay line only in a build with the Malay pages, which has the `/go/ms/` redirects.
 */
function prefilledLinks(malay: boolean): string[] {
	const go = (page: string) => absolute(`/go/${page}`);
	const years = YEARS.map((year) => `\`${year}\``);
	const yearValues =
		years.length === 1
			? years[0]
			: `${years.slice(0, -1).join(", ")} or ${years.at(-1)}`;
	return [
		"## Prefilled links",
		"",
		"You can link someone straight to their own breakdown. Put what they told you after the `#` of a Petawang page address. Their browser fills in the page and works everything out on their device. Nothing after the `#` is sent to Petawang, and nothing is saved unless they choose to save it.",
		"",
		"Start links with `/go/`:",
		"",
		`- \`${go("salary")}#…\`: the salary breakdown (EPF, SOCSO, EIS, PCB, take-home, the employer's cost).`,
		`- \`${go("map")}#…\`: Your map, their figures from Salary, Commitments, What you own and Tax relief on one screen (see Your map below).`,
		...(malay
			? [
					`- If the person writes in Malay, add \`ms/\`: \`${go("ms/salary")}#…\`. Keys stay in English.`,
				]
			: []),
		"",
		"Join keys with `&`. Leave out anything the person didn't tell you; the page asks for it. Don't guess values.",
		"",
		"| Key | Meaning | Values |",
		"| --- | --- | --- |",
		'| `gross` | Regular monthly salary before deductions, without allowances, overtime or bonus | Ringgit, up to 2 decimals, no "RM" or commas: `8000`, `8000.50`. RM1,700 to RM100,000 |',
		"| `age` | Age in whole years | 15 to 99 |",
		"| `status` | Marital status | `single` or `married` |",
		"| `spouse` | Whether the spouse works (only when married) | `working` or `not-working` |",
		"| `kids` | Children under 18 (ignored when single) | 0 to 20 |",
		"| `epf` | EPF retirement savings now: Akaun Persaraan before 55, Akaun 55 plus Akaun Emas from 55 | Ringgit, as for `gross`, up to RM5,000,000 |",
		"| `epftype` | Whether the EPF savings are conventional or Syariah | `conventional` or `syariah` |",
		`| \`year\` | Use an earlier year's rules (the latest is the default) | ${yearValues} |`,
		"| `skbbk` | Include LINDUNG 24 Jam (SKBBK) in SOCSO (default 1) | `1` or `0` |",
		"| `zakat` | Show the zakat working, for information (default 0) | `1` or `0` |",
		"| `wife` | Count PPZ's deduction for a wife in the zakat working (only when married) | `1` or `0` |",
		"| `v` | Format version. Leave it out for this version | `1` |",
		"",
		"Gross is always monthly. If the person gives a yearly figure, divide by 12 and tell them you did.",
		"",
		"### Examples",
		"",
		"- Monthly salary RM8,000, age 30, married, spouse working, two children:",
		`  \`${go("salary")}#gross=8000&age=30&status=married&spouse=working&kids=2\``,
		"- Same person, with RM85,000 in Syariah EPF savings, to see their figures on Your map, EPF retirement savings at 60 among them:",
		`  \`${go("map")}#gross=8000&age=30&status=married&spouse=working&kids=2&epf=85000&epftype=syariah\``,
		...(malay
			? [
					`- In Malay, salary RM4,500, age 26, single, ${YEARS[0]} rules:`,
					`  \`${go("ms/salary")}#gross=4500&age=26&status=single&year=${YEARS[0]}\``,
				]
			: [
					`- Salary RM4,500, age 26, single, ${YEARS[0]} rules:`,
					`  \`${go("salary")}#gross=4500&age=26&status=single&year=${YEARS[0]}\``,
				]),
		"",
		"### What to tell the person",
		"",
		'Say something like: "Open this to see the breakdown on Petawang. Nothing is saved unless you choose to." Don\'t add advice, plans or product suggestions to the link or around it: Petawang explains and compares, and never advises.',
		"",
	];
}

/**
 * The "Commitments" part of the Prefilled links section (#229; settled on #193, tested with four
 * assistants on #194 and kept as approved, with its three wording changes): Commitments' start
 * address and its repeatable keys. A section of its own, after the rest, so the Prefilled links
 * section above can change without touching it. The limits are the link reader's
 * (`src/prefill/link.ts`): tests/answer-files.test.ts checks them against it. The Malay start
 * address and example only in a build with the Malay pages, as above.
 */
function commitmentLinks(malay: boolean): string[] {
	const go = (page: string) => absolute(`/go/${page}`);
	return [
		"### Commitments",
		"",
		"New start address:",
		"",
		`- \`${go("commitments")}#…\`: their loans and other monthly payments against take-home: what's left after them, the debt service ratio (DSR) and net disposable income (NDI).${malay ? " Add `ms/` for Malay, as for the other pages." : ""}`,
		"",
		"Commitment keys can repeat: one key per loan or payment, up to 20 in total. Give each amount **a month**. If the person gives a yearly amount, divide by 12; if every two weeks, multiply by 26 and divide by 12. Tell them you did. Only the type and amount go in a link: they add months left, rates and names on the page.",
		"",
		"| Key | Meaning | Values |",
		"| --- | --- | --- |",
		"| `loan` | A loan repayment a month | `<type>:<amount>`. Types: `house`, `car` (car or motorbike), `personal`, `ptptn` (PTPTN or another study loan), `other`. Amount in ringgit as for `gross`: `loan=car:825.30` |",
		"| `card` | A credit card: the amount owed on the latest statement (Petawang works out the monthly figure) | Ringgit: `card=3000` |",
		"| `bnpl` | A buy now, pay later plan: the amount a month | Ringgit: `bnpl=120` |",
		"| `pay` | Another regular payment a month that isn't a loan | `<type>:<amount>`. Types: `rent`, `insurance` (insurance or takaful), `other`: `pay=rent:900` |",
		"",
		"Zakat paid through salary isn't a `pay` line: use `zakat=1`, and Commitments takes it from the salary breakdown. Salary's zakat is shown for information and doesn't change take-home.",
		"",
		"Don't add your own advice around the link: whether a DSR is too high, whether to consolidate, or which products to use. If asked, say Petawang shows the figures without advising.",
		"",
		"#### Examples",
		"",
		"- Salary RM5,000, age 30, single; car loan RM706.70, PTPTN RM178.13, credit card owing RM3,000, rent RM900:",
		`  \`${go("commitments")}#gross=5000&age=30&status=single&loan=car:706.70&loan=ptptn:178.13&card=3000&pay=rent:900\``,
		...(malay
			? [
					"- In Malay, house loan RM1,819.40 and medical card insurance of RM1,200 a year (RM100 a month), salary not given:",
					`  \`${go("ms/commitments")}#loan=house:1819.40&pay=insurance:100\``,
				]
			: [
					"- House loan RM1,819.40 and medical card insurance of RM1,200 a year (RM100 a month), salary not given:",
					`  \`${go("commitments")}#loan=house:1819.40&pay=insurance:100\``,
				]),
		"",
	];
}

/**
 * The "What you own" part of the Prefilled links section (#320; decided on #283, 8): What you own's
 * start address, its repeatable `own` key and EPF's other two accounts, with the line #283 asks for
 * word for word. After Commitments', as its own section, so neither changes the other. The types
 * and limits are the link reader's (`src/prefill/link.ts`): tests/answer-files.test.ts checks them
 * against it. The Malay start address and example only in a build with the Malay pages, as above.
 * No age in the examples: a link with details replaces saved ones on Save, and What you own needs
 * none.
 */
function ownLinks(malay: boolean): string[] {
	const go = (page: string) => absolute(`/go/${page}`);
	return [
		"### What you own",
		"",
		"New start address:",
		"",
		`- \`${go("what-you-own")}#…\`: what they own (savings, schemes, investments, property and vehicles) against what they owe: net worth, net worth without EPF, and when the money can be used.${malay ? " Add `ms/` for Malay, as for the other pages." : ""}`,
		"",
		"`own` can repeat: one key per thing they own, up to 20. Two of one type are two keys. Give each value now, in ringgit. Only the type and value go in a link: they add names, months, units and prices, rates and loans on the page. Saving a link with `own` replaces their whole What you own list, so include everything they told you they own.",
		"",
		"| Key | Meaning | Values |",
		"| --- | --- | --- |",
		"| `own` | Something they own, and its value now | `<type>:<value>`. Types: `bank` (bank account), `fd` (fixed deposit), `asnb` (ASNB unit trust), `th` (Tabung Haji), `unittrust` (another unit trust), `prs`, `sspn`, `shares` (shares, ETFs or REITs), `gold`, `property`, `vehicle` (car or motorbike), `otherinvest` (another investment), `other` (another thing they own). Value in ringgit as for `gross`, RM0.01 (RM0 for `bank`) to RM100,000,000: `own=asnb:12000` |",
		"| `epfs` | EPF Akaun Sejahtera now (before 55) | Ringgit, as for `gross`, up to RM5,000,000 |",
		"| `epff` | EPF Akaun Fleksibel now (before 55) | Ringgit, as for `gross`, up to RM5,000,000 |",
		"",
		"`epf` stays Akaun Persaraan. From 55, give only `epf`: Akaun 55 plus Akaun Emas. EPF isn't an `own` type.",
		"",
		"Use only figures the person gave. Never suggest an instrument, platform or product.",
		"",
		"#### Examples",
		"",
		"- RM12,000 in ASNB, RM8,500 of gold, a car they'd sell for RM40,000; EPF RM85,000 in Akaun Persaraan, RM17,000 in Akaun Sejahtera and RM8,000 in Akaun Fleksibel:",
		`  \`${go("what-you-own")}#own=asnb:12000&own=gold:8500&own=vehicle:40000&epf=85000&epfs=17000&epff=8000\``,
		...(malay
			? [
					"- In Malay, RM5,000 in a bank account and RM20,000 with Tabung Haji:",
					`  \`${go("ms/what-you-own")}#own=bank:5000&own=th:20000\``,
				]
			: [
					"- RM5,000 in a bank account and RM20,000 with Tabung Haji:",
					`  \`${go("what-you-own")}#own=bank:5000&own=th:20000\``,
				]),
		"",
	];
}

/**
 * The "Your map" part of the Prefilled links section (#423, spec #415 story 88): what Your map
 * shows since it became the overview (#419), each tile and the keys that fill it, and that no key
 * arranges the tiles (story 47). After What you own's, as its own section, so the sections tested
 * with assistants don't change. The tiles are Your map's (`src/map/overview/Overview.tsx`), the keys
 * the link reader's (`src/prefill/link.ts`): tests/answer-files.test.ts reads each example through
 * the reader. The Malay start address, and a Malay example beside the English one, only in a build with the Malay pages.
 */
function mapLinks(malay: boolean): string[] {
	const go = (page: string) => absolute(`/go/${page}`);
	const example =
		"gross=5000&age=30&status=single&loan=car:706.70&card=3000&own=bank:20000&epf=45000";
	return [
		"### Your map",
		"",
		`\`${go("map")}#…\` opens Your map: one screen of tiles, each a figure from another page, worked out the way that page works it out. The tiles show figures. Two of them set a figure beside a public line, with its source, as their pages do: the debt service ratio beside BNM's 60% line, and EPF retirement savings beside EPF's Basic Savings. Nothing else is rated, and Your map doesn't add the tiles up into one number.${malay ? " Add `ms/` for Malay, as for the other pages." : ""}`,
		"",
		"It takes every key above, in any mix: the salary keys (`gross`, `age`, `status`, `spouse`, `kids`, `skbbk`, `zakat`, `wife`) with `epf`, `epftype` and `year`, the commitment keys and the What you own keys. The salary, the commitments and what they own each stand on their own: a part the link leaves out shows what the person saved for it, if anything. Saving replaces only the parts the link carried, as on those pages. `epf`, `epftype` and `year` go with the salary keys: saving a link with any of them replaces the saved salary details too, so give them with the salary, age and the rest the person told you.",
		"",
		"| Tile | What it shows | Keys that fill it |",
		"| --- | --- | --- |",
		"| Left after commitments | Take-home less the month's commitments, the debt service ratio (DSR) against BNM's 60% line, and BNM's net disposable income (NDI) | The salary keys and the commitment keys |",
		"| Take-home | Take-home a month, and how the gross salary splits into take-home, EPF, SOCSO, EIS and PCB | The salary keys |",
		"| Safety buffer | About how many months of commitments the things they own that are available now would cover | `own`, `epff` and the commitment keys, with `zakat` when it's paid through salary |",
		"| EPF retirement savings | A range for EPF retirement savings at 60, in today's ringgit, next to EPF's Basic Savings | `gross`, `age`, `epf`, `epftype` and `year` |",
		"| What you owe | What's still owed on the loans and cards on Commitments | The commitment keys: `card` carries the amount owed; a loan's is added on Commitments |",
		"| Net worth | What they own, EPF included, less what they owe, and the figure without EPF | `own`, `epf`, `epfs`, `epff` and the commitment keys |",
		"| Tax relief this year | The possible refund when they file, the tax reliefs counted, and how many of the limits used still have room | The salary keys and `year`. Reliefs are added on Tax relief: no key carries them |",
		"",
		"A tile the link doesn't fill, with nothing saved for it, asks for what it needs and links to the page that holds it.",
		"",
		"The person can move, resize and hide the tiles, on their own device. No key does that: a link never carries or changes how the tiles are arranged.",
		"",
		"As on every page, the values go after `#`, never after `?`. Use only figures the person gave. Don't add a verdict on the figures, and never suggest an instrument, platform or product.",
		"",
		"#### Examples",
		"",
		"- Salary RM5,000, age 30, single; a car loan of RM706.70 a month and a credit card owing RM3,000; RM20,000 in a bank account; EPF RM45,000 in Akaun Persaraan:",
		`  \`${go("map")}#${example}\``,
		// The English example in every build, the Malay one beside it in a Malay build (PM423-1).
		...(malay
			? ["- The same person, in Malay:", `  \`${go("ms/map")}#${example}\``]
			: []),
		"",
	];
}

/**
 * Loads the rules module through Vite with `json-pick`, as the app's build does, and checks that
 * it read no research data file that isn't law (`notLaw`). Returns the module and every file it
 * read. `module` is for the tests' fixtures.
 */
export async function loadRules(module: string = RULES_MODULE): Promise<{
	module: Rules;
	files: string[];
}> {
	// `dependencies` are plain file paths (Vite's `m.file`), which drop a `?pick=` query, so the
	// ids are recorded as they load: a pick is checked by the part it names (#45).
	const ids: string[] = [];
	const { module: loaded, dependencies } = await runnerImport<Rules>(module, {
		root: ROOT,
		logLevel: "error",
		plugins: [
			{
				name: "record-ids",
				enforce: "pre",
				load(id) {
					ids.push(id);
					return null;
				},
			},
			jsonPick(ROOT),
		],
	});
	const proposals = proposalsAmong(ids);
	if (proposals.length > 0)
		throw new Error(
			`answer-files: /rules.json would read a proposal, not law: ${proposals.join(", ")}`,
		);
	return { module: loaded, files: dependencies };
}

/**
 * The three files, by name, from the rules module. Throws if `/rules.json` doesn't validate
 * against its own schema (which includes a real day for each `checkedOn`), so a bad file fails
 * the build, the only check Workers Builds runs.
 */
export function answerFileContents(
	pages: readonly PageEntry[],
	{ rulesFile, RULES_SCHEMA }: Rules,
	malay: boolean,
): Record<string, string> {
	const llms = llmsTxt(pages, malay);
	const rules = rulesFile();
	const result = fromJSONSchema(
		RULES_SCHEMA as Parameters<typeof fromJSONSchema>[0],
	).safeParse(rules);
	if (!result.success)
		throw new Error(
			`answer-files: /rules.json doesn't match its schema: ${result.error.issues
				.slice(0, 5)
				.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
				.join("; ")}`,
		);
	return {
		"rules.json": `${JSON.stringify(rules)}\n`,
		"rules.schema.json": `${JSON.stringify(RULES_SCHEMA, null, 2)}\n`,
		"llms.txt": llms,
	};
}

/**
 * The research data files among a bundle's modules that aren't law, each with the reason. A
 * module id may carry a prefix or a query (Vite's own). The file is checked whole (`notLaw`), and
 * a `?pick=` import also by the part it names (`pickNotLaw`, #45). `dataDir` is a parameter for
 * the tests' fixtures.
 */
export function proposalsAmong(
	moduleIds: Iterable<string>,
	dataDir: string = DATA_DIR,
): string[] {
	const reads = new Map<string, { file: string; pick?: string }>();
	for (const id of moduleIds) {
		const [file, query = ""] = id.replace(/^\0/, "").split("?");
		if (!file.startsWith(dataDir) || !file.endsWith(".json")) continue;
		const pick = /^pick=([\w.]+)$/.exec(query)?.[1];
		reads.set(pick ? `${file}?pick=${pick}` : file, { file, pick });
	}
	const found = [...reads.values()].flatMap(({ file, pick }) => {
		const data: unknown = JSON.parse(readFileSync(file, "utf8"));
		const whole = notLaw(file, data);
		if (whole) return [`${file} (${whole})`];
		const part = pick ? pickNotLaw(data, pick) : null;
		return part ? [`${file}?pick=${pick} (${part})`] : [];
	});
	return [...new Set(found)].sort();
}

/**
 * Fails the build if any script the browser gets holds a research data file that isn't law
 * (CLAUDE.md: nothing that isn't law in a figure; QA11-2). It reads every module of every chunk
 * in the client bundle, so a proposal imported by any page, not only by the rules module, is
 * caught. The showcase isn't in a production build (vite.config.ts), so it isn't checked.
 */
export function lawOnlyBundle(dataDir: string = DATA_DIR): Plugin {
	return {
		name: "law-only-bundle",
		apply: "build",
		generateBundle(_, bundle) {
			const ids = Object.values(bundle).flatMap((output) =>
				output.type === "chunk" ? output.moduleIds : [],
			);
			const proposals = proposalsAmong(ids, dataDir);
			if (proposals.length > 0)
				this.error(
					`law-only-bundle: the app's scripts would hold a proposal, not law: ${proposals.join(", ")}`,
				);
		},
	};
}

/**
 * Writes `/rules.json`, `/rules.schema.json` and `/llms.txt` into the build (spec #27 §7, #37).
 * In `generateBundle`: a failed check throws there and fails the build before Vite writes the
 * bundle (scripts, styles, pages and these files). By then Vite has already emptied dist/ and
 * copied public/ into it (vite:prepare-out-dir, at renderStart), so a failed build leaves those.
 */
export function answerFiles(
	malay: boolean,
	pages: readonly PageEntry[] = PAGES,
): Plugin {
	return {
		name: "answer-files",
		apply: "build",
		async generateBundle() {
			const { module } = await loadRules();
			for (const [fileName, source] of Object.entries(
				answerFileContents(pages, module, malay),
			))
				this.emitFile({ type: "asset", fileName, source });
		},
	};
}

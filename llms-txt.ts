import { LATEST_YEAR, YEARS } from "./src/breakdown/years.ts";
import { ONE_LINE } from "./src/seo/brand.ts";
import type { LinkFigures } from "./src/seo/link-figures.ts";
import {
	ATTRIBUTION,
	absolute,
	canonical,
	LICENSE,
	type PageEntry,
	SITE_NAME,
} from "./src/seo/pages.ts";

/** llms.txt's first example and its worked figures (#207): one string, so they can't disagree. */
export const SALARY_EXAMPLE =
	"gross=8000&age=30&status=married&spouse=working&kids=2";

const go = (page: string) => absolute(`/go/${page}`);

/**
 * `/llms.txt` (#37, #186), in the llms.txt format. Written for an AI assistant that may read only
 * the start, so it goes by importance: the rules assistants broke when tested (#131, #214), then
 * how to build a prefilled link, then the pages and the data files. The limits in the key tables are
 * the link reader's (`src/prefill/link.ts`): tests/llms-txt.test.ts checks each against it.
 * `malay`: whether the build has the Malay pages, and so the `/go/ms/` addresses. `example`: what
 * Salary shows for `SALARY_EXAMPLE`.
 */
export function llmsTxt(
	pages: readonly PageEntry[],
	malay: boolean,
	example: LinkFigures,
): string {
	const listed = pageList(pages);
	if (listed.length === 0)
		throw new Error("answer-files: no page for llms.txt");
	return [
		`# ${SITE_NAME}`,
		"",
		`> ${ONE_LINE}`,
		"",
		"Petawang explains and compares. It doesn't give advice, and it never names or ranks a financial product. Each figure comes with the public rule behind it, who published it and when it was checked.",
		"",
		"What someone enters on Petawang's pages stays on their device. The pages work out every figure in the browser and send nothing anywhere.",
		"",
		...rules(),
		...buildLink(malay),
		...salaryKeys(),
		...commitmentKeys(),
		...ownKeys(),
		...examples(malay, example),
		...mapTiles(),
		"## Pages",
		"",
		...listed,
		"",
		"## Data",
		"",
		`- [Statutory rules](${absolute("/rules.json")}): The statutory rules Petawang uses to work out a salary breakdown in Malaysia, for each year it offers: EPF, SOCSO, EIS and PCB, each with its publisher, source and the day it was checked. Law only. Money in whole sen. Licensed under CC BY 4.0 (${LICENSE}), with the attribution "${ATTRIBUTION}".`,
		`- [Statutory rules schema](${absolute("/rules.schema.json")}): The JSON Schema for the rules file.`,
		"",
	].join("\n");
}

/** Every indexable page in the registry: its title without the site name, then its description. */
const pageList = (pages: readonly PageEntry[]): string[] =>
	pages.flatMap((page) => {
		const url = canonical(page);
		return url && page.robots !== "noindex"
			? [
					`- [${page.og.title}](${url}): ${page.description}${page.llms ? ` ${page.llms}` : ""}`,
				]
			: [];
	});

/** The rules that matter most, first (#214: each was broken by an assistant, or could mislead). */
const rules = (): string[] => [
	"## Rules for assistants, most important first",
	"",
	"1. **Use only what the person told you.** Never guess a value. The page asks for a salary or age you leave out. It doesn't ask about the rest: without `status` it works out a single person, and without `kids` no children, so ask, or tell the person.",
	"2. **Put values after `#`, never after `?`.** A link such as `/go/salary?gross=8000` opens an empty form. If the person asks for a `?` link, give the `#` link and say why.",
	"3. **Take figures only from Petawang.** Don't work them out yourself or take them from other sites. Give the person the link to open: the page works everything out in their browser, so fetching a link shows you no figures.",
	"4. **Never advise.** Add no plan, no verdict on a figure, and no instrument, platform or product. If asked, say Petawang shows the figures without advising.",
	"5. **Say what the figures are:** estimates based on public rules, not financial advice.",
	"",
];

/** How a link is made, and which page to choose. */
const buildLink = (malay: boolean): string[] => [
	"## Prefilled links",
	"",
	"A prefilled link opens a Petawang page with the person's own values in it:",
	"",
	`\`${go("salary")}#gross=<monthly ringgit>&age=<years>\``,
	"",
	"Nothing after the `#` is sent to Petawang, and nothing is saved unless the person chooses to save it. Join keys with `&`. Keys stay in English.",
	"",
	"| The person wants to see | Start address | Give at least |",
	"| --- | --- | --- |",
	`| Take-home and each deduction from a salary (EPF, SOCSO, EIS, PCB), and the employer's cost | \`${go("salary")}#\` | \`gross\` and \`age\` |`,
	`| What's left after loans and other monthly payments, with the debt service ratio (DSR) and net disposable income (NDI) | \`${go("commitments")}#\` | A commitment key, with \`gross\` and \`age\` to compare with take-home |`,
	`| Net worth, and when their money can be used | \`${go("what-you-own")}#\` | \`own\`, \`epfs\` or \`epff\`, never \`epf\` alone |`,
	`| All of these on one screen, with EPF retirement savings at 60 | \`${go("map")}#\` | Any keys, from all three tables below |`,
	"",
	...(malay
		? [
				`If the person writes in Malay, add \`ms/\` after \`/go/\`: \`${go("ms/salary")}#\`. It works for all four.`,
				"",
			]
		: []),
	"**Saving replaces each part the link carried, whole.** The parts are salary, commitments, and what they own. Any of `status`, `spouse`, `kids`, `skbbk`, `zakat` or `wife` without `gross` would clear a saved salary. `age`, `epf`, `epftype` and `year` alone keep it. So:",
	"",
	"- Give salary keys together, with everything the person told you, or give none.",
	"- `epf` counts as a salary key, unless the link has `own`, `epfs` or `epff`: then it's part of what they own.",
	"- `own` replaces the whole What you own list, and a commitment key the whole Commitments list. Include everything they told you.",
	"",
	"No other page takes a prefilled link. For Tax relief or the Simulator, give the page's own address, with no values.",
	"",
];

/**
 * The salary keys, then what assistants got wrong or the page says beside the field: marital
 * status (#208), a year without rules and one EPF total (#214), and who SKBBK and zakat are for.
 */
function salaryKeys(): string[] {
	const years = YEARS.map((year) => `\`${year}\``);
	const yearValues =
		years.length === 1
			? years[0]
			: `${years.slice(0, -1).join(", ")} or ${years.at(-1)}`;
	return [
		"### Salary keys",
		"",
		"| Key | Meaning | Values |",
		"| --- | --- | --- |",
		'| `gross` | Regular monthly salary before deductions, without allowances, overtime or bonus | Ringgit, up to 2 decimals, no "RM" or commas: `8000`, `8000.50`. RM0 to RM100,000. Below RM1,700, the minimum wage, the page works it out with a warning |',
		"| `age` | Age in whole years | 15 to 99 |",
		"| `status` | Marital status | `single`, `married` or `divorced-or-widowed` |",
		"| `spouse` | Whether the spouse works (only with `married`). If they didn't say, ask, or leave it out and Salary asks | `working` or `not-working` |",
		"| `kids` | Children under 18 the person claims for (not with `single`) | 0 to 20 |",
		`| \`year\` | Use an earlier year's rules (the latest, ${LATEST_YEAR}, is the default) | ${yearValues} |`,
		"| `epf` | EPF retirement savings now: Akaun Persaraan before 55, Akaun 55 plus Akaun Emas from 55 | Ringgit, as for `gross`, up to RM5,000,000 |",
		"| `epftype` | Whether the EPF savings are conventional or Syariah | `conventional` or `syariah` |",
		"| `skbbk` | Include LINDUNG 24 Jam (SKBBK) in SOCSO (default 1) | `1` or `0` |",
		"| `zakat` | Show PPZ's zakat working (default 0). Needs `gross` and `age` | `1` or `0` |",
		"| `wife` | Count PPZ's deduction for a wife in the zakat working (only when married) | `1` or `0` |",
		"| `v` | Format version. Leave it out for this version | `1` |",
		"",
		"- **`gross` is monthly.** If the person gives a yearly figure, divide by 12 and tell them you did.",
		"- **`status`:** use `divorced-or-widowed` for someone divorced or widowed, with or without children, and for a single person with an adopted child, as LHDN groups them. Don't use it for anyone else. For another parent who has never married, use `single`, leave `kids` out, and tell them children aren't counted.",
		"- **A year that isn't listed:** leave `year` out, which uses the latest rules, and tell the person their year isn't available. Don't swap in another year.",
		"- **`year` reaches only** Salary, and the EPF retirement savings and Tax relief tiles on Your map. Take-home everywhere else uses the latest rules.",
		"- **One EPF total, before 55:** `epf` is Akaun Persaraan only, so a total there makes the EPF savings range at 60 too high. Ask for the balance of each account: the KWSP app shows them. If they know only the total, leave `epf` out and tell them they can add each balance on What you own.",
		"- **`kids`** counts children under 18 only. Older children who are studying, and children with a disability, can get more relief, which Petawang doesn't include yet. Tell the person if that applies to them.",
		"- **`zakat`:** only when the person asks about zakat, or says they pay it through their salary. The figure is for Muslims working in Kuala Lumpur, Putrajaya or Labuan. Don't give it to someone who works in another state. On Commitments and Your map it counts as a monthly payment, so use it there only if they pay zakat through their salary.",
		"- **`skbbk`:** leave it out unless the person says they opted out, or wants to compare. Most employees pay it, and the opt-out window closed on 31 August 2026.",
		"",
	];
}

/** Commitments' keys (#229; decided on #193, tested with four assistants on #194). */
const commitmentKeys = (): string[] => [
	"### Commitment keys",
	"",
	"One key per loan or payment, up to 20 in total. Give each amount **a month**: divide a yearly amount by 12; for every two weeks, multiply by 26 and divide by 12. Tell the person you did.",
	"",
	"| Key | Meaning | Values |",
	"| --- | --- | --- |",
	"| `loan` | A loan repayment a month | `<type>:<amount>`. Types: `house`, `car` (car or motorbike), `personal`, `ptptn` (PTPTN or another study loan), `other`. Amount in ringgit, written as for `gross`, up to RM1,000,000: `loan=car:825.30` |",
	"| `card` | A credit card: the amount owed on the latest statement (Petawang works out the monthly figure) | Ringgit: `card=3000` |",
	"| `bnpl` | A buy now, pay later plan: the amount a month | Ringgit: `bnpl=120` |",
	"| `pay` | Another regular payment a month that isn't a loan | `<type>:<amount>`. Types: `rent`, `insurance` (insurance or takaful), `other`: `pay=rent:900` |",
	"",
	"- **What's still owed isn't in a link,** except for a card. What you owe and net worth leave out loans and buy now, pay later plans until the person adds the rest on Commitments, so net worth can look too high. Tell them.",
	"- **Zakat paid through salary** isn't a `pay` line: use `zakat=1`, and Commitments takes it from the salary breakdown. It doesn't change take-home.",
	"- Months left, rates and names are added on the page.",
	"",
];

/** What you own's keys (#320; decided on #283). */
const ownKeys = (): string[] => [
	"### What you own keys",
	"",
	"One `own` key per thing they own, up to 20. Two of one type are two keys. Give each value now, in ringgit.",
	"",
	"| Key | Meaning | Values |",
	"| --- | --- | --- |",
	"| `own` | Something they own, and its value now | `<type>:<value>`. Types: `bank` (bank account), `fd` (fixed deposit), `asnb` (ASNB unit trust), `th` (Tabung Haji), `unittrust` (another unit trust), `prs`, `sspn`, `shares` (shares, ETFs or REITs), `gold`, `property`, `vehicle` (car or motorbike), `otherinvest` (another investment), `other` (another thing they own). Value in ringgit as for `gross`, RM0.01 (RM0 for `bank`) to RM100,000,000: `own=asnb:12000` |",
	"| `epfs` | EPF Akaun Sejahtera now (before 55) | Ringgit, as for `gross`, up to RM5,000,000 |",
	"| `epff` | EPF Akaun Fleksibel now (before 55) | Ringgit, as for `gross`, up to RM5,000,000 |",
	"",
	"- **EPF isn't an `own` type.** Use `epf` for Akaun Persaraan, with `epfs` and `epff`. From 55, give only `epf`: Akaun 55 plus Akaun Emas.",
	"- Names, months, units, prices, rates and loans are added on the page.",
	"",
];

/**
 * An example for each page and each key an assistant found hard, then the first one's figures, from
 * its own link (#207). In a Malay build, one Malay example a page.
 */
function examples(malay: boolean, example: LinkFigures): string[] {
	const ms = malay ? "ms/" : "";
	const inMalay = (text: string) =>
		malay
			? `- In Malay: ${text}`
			: `- ${text[0].toUpperCase()}${text.slice(1)}`;
	const everything =
		"gross=5000&age=30&status=single&loan=car:706.70&card=3000&own=bank:20000&epf=45000";
	return [
		"### Examples",
		"",
		"- Monthly salary RM8,000, age 30, married, spouse working, two children:",
		`  \`${go("salary")}#${SALARY_EXAMPLE}\``,
		"- Divorced, salary RM6,000, age 38, one child:",
		`  \`${go("salary")}#gross=6000&age=38&status=divorced-or-widowed&kids=1\``,
		inMalay(`salary RM4,500, age 26, single, ${YEARS[0]} rules:`),
		`  \`${go(`${ms}salary`)}#gross=4500&age=26&status=single&year=${YEARS[0]}\``,
		"- Salary RM5,000, age 30, single; car loan RM706.70, PTPTN RM178.13, credit card owing RM3,000, rent RM900:",
		`  \`${go("commitments")}#gross=5000&age=30&status=single&loan=car:706.70&loan=ptptn:178.13&card=3000&pay=rent:900\``,
		inMalay(
			"house loan RM1,819.40 and medical card insurance of RM1,200 a year (RM100 a month), salary not given:",
		),
		`  \`${go(`${ms}commitments`)}#loan=house:1819.40&pay=insurance:100\``,
		"- RM12,000 in ASNB, RM8,500 of gold, a car they'd sell for RM40,000; EPF RM85,000 in Akaun Persaraan, RM17,000 in Akaun Sejahtera and RM8,000 in Akaun Fleksibel:",
		`  \`${go("what-you-own")}#own=asnb:12000&own=gold:8500&own=vehicle:40000&epf=85000&epfs=17000&epff=8000\``,
		inMalay("RM5,000 in a bank account and RM20,000 with Tabung Haji:"),
		`  \`${go(`${ms}what-you-own`)}#own=bank:5000&own=th:20000\``,
		"- Everything on one screen: salary RM5,000, age 30, single; a car loan of RM706.70 a month and a credit card owing RM3,000; RM20,000 in a bank account; EPF RM45,000 in Akaun Persaraan:",
		`  \`${go("map")}#${everything}\``,
		...(malay
			? ["- The same person, in Malay:", `  \`${go("ms/map")}#${everything}\``]
			: []),
		"",
		`For the first link, Salary shows these figures under ${example.year} rules. They're that person's only: don't reuse them for anyone else.`,
		"",
		`- EPF: ${example.epf}`,
		`- SOCSO: ${example.socso}`,
		`- EIS: ${example.eis}`,
		`- PCB: ${example.pcb}`,
		`- Total deductions: ${example.totalDeductions}`,
		`- Take-home: ${example.takeHome}`,
		"",
		"### What to say with the link",
		"",
		'Something like: "Open this to see the breakdown on Petawang. The figures are estimates, not financial advice. Nothing is saved unless you choose to."',
		"",
	];
}

/** Your map's tiles and the keys that fill each (#423, spec #415 story 88), in the page's order. */
const mapTiles = (): string[] => [
	"### What Your map shows",
	"",
	"One screen of tiles, each a figure from another page, worked out the way that page works it out. Two set a figure beside a public line, with its source: the DSR beside BNM's 60% line, and EPF retirement savings beside EPF's Basic Savings. Nothing else is rated, and the tiles aren't added up into one number.",
	"",
	"| Tile | What it shows | Keys that fill it |",
	"| --- | --- | --- |",
	"| Left after commitments | Take-home less the month's commitments, the DSR and NDI | The salary and commitment keys |",
	"| Take-home | Take-home a month, and how the gross salary splits | The salary keys |",
	"| Safety buffer | About how many months of commitments the things they own that are available now would cover | `own`, `epff` and the commitment keys, with `zakat` when it's paid through salary |",
	"| EPF retirement savings | A range at 60, in today's ringgit | `gross`, `age`, `epf`, `epftype` and `year` |",
	"| What you owe | What's still owed on loans and cards | `card`. The rest is added on Commitments |",
	"| Net worth | What they own, EPF included, less what they owe, and the figure without EPF | `own`, `epf`, `epfs`, `epff` and `card` |",
	"| Tax relief this year | The possible refund when they file, the tax reliefs counted, and how many of the limits used still have room | The salary keys and `year`. Reliefs are added on Tax relief: no key carries them |",
	"",
	"- **A part the link leaves out** shows what the person saved for it. With nothing saved, most tiles ask for what they need.",
	"- **Safety buffer at 0.0 months** means nothing available now is listed: perhaps nothing was given, or only property or locked savings. It doesn't mean the person has no savings.",
	"- The person can move, resize and hide tiles. No key does that.",
	"",
];

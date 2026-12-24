// /llms.txt (#37), and what it shares with /rules.json, as the build writes them: the plugin's own
// output, read back as a crawler would get it.
// /rules.json and its schema are in answer-files.rules.test.ts.

import { describe, expect, it } from "vitest";
import { llmsTxt } from "../answer-files.ts";
import { LATEST_YEAR, YEARS } from "../src/breakdown/years.ts";
import { LINES_MAX } from "../src/commitments/index.ts";
import { escapeRegExp } from "../src/escape-reg-exp.ts";
import { TITLE as OVERVIEW_TITLE } from "../src/map/overview/wording.ts";
import { OWN_MAX, readLink } from "../src/prefill/link.ts";
import { ONE_LINE } from "../src/seo/brand.ts";
import { ORIGIN, PAGES, type PageEntry } from "../src/seo/pages.ts";
import { avoidedWords, unlawfulYear } from "../src/seo/wording-check.ts";
import {
	brandQuote,
	emitted,
	files,
	rules,
	schema,
} from "./answer-files-setup.ts";

describe("the plugin", () => {
	it("writes exactly the three files", () => {
		expect(Object.keys(files).sort()).toEqual([
			"llms.txt",
			"rules.json",
			"rules.schema.json",
		]);
	});

	it("fails the build rather than write an llms.txt with no page", async () => {
		await expect(
			emitted(PAGES.filter((p) => p.robots === "noindex")),
		).rejects.toThrow(/no page for llms.txt/);
	});
});

describe("/llms.txt", () => {
	const salary = PAGES.find((p) => p.id === "salary") as PageEntry;
	const page = (more: Partial<PageEntry>): PageEntry => ({
		...salary,
		...more,
	});

	it("starts with the name and the brand's one line, word for word", () => {
		const oneLine = brandQuote("**One line**");
		expect(ONE_LINE).toBe(oneLine);
		expect(files["llms.txt"]).toMatch(
			new RegExp(`^# Petawang\n\n> ${escapeRegExp(oneLine)}\n\n`),
		);
	});

	it("lists every indexable page of the registry, and the rules file and its schema with the licence", () => {
		const links = [
			...files["llms.txt"].matchAll(/^- \[([^\]]+)\]\(([^)]+)\): (.*)$/gm),
		];
		expect(links.map((m) => m[2])).toEqual([
			`${ORIGIN}/salary`,
			`${ORIGIN}/commitments`,
			`${ORIGIN}/tax-relief`,
			`${ORIGIN}/what-you-own`,
			`${ORIGIN}/simulator`,
			`${ORIGIN}/map`,
			...[
				"epf",
				"socso",
				"eis",
				"pcb",
				"reliefs",
				"ccris",
				"interest",
				"savings-and-investments",
				"check-a-firm",
				"articles",
				"about",
			].map((id) => `${ORIGIN}/${id}`),
			`${ORIGIN}/rules.json`,
			`${ORIGIN}/rules.schema.json`,
		]);
		expect(links[0].slice(1)).toEqual([
			salary.og.title,
			`${ORIGIN}/salary`,
			salary.description,
		]);
		// Commitments (#218): its own title and description.
		const commitments = PAGES.find((p) => p.id === "commitments") as PageEntry;
		expect(links[1].slice(1)).toEqual([
			"Your commitments: loans and monthly payments",
			`${ORIGIN}/commitments`,
			commitments.description,
		]);
		// Tax relief (#326, copy §16): its description for the latest year, then its sources.
		expect(links[2].slice(1)).toEqual([
			"Tax relief",
			`${ORIGIN}/tax-relief`,
			`Add up your tax reliefs for ${LATEST_YEAR} against each limit, and see an estimate of what could come back when you file. What you enter stays on your device. Sources: the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025.`,
		]);
		// What you own (#307): its own title and description.
		const whatYouOwn = PAGES.find((p) => p.id === "what-you-own") as PageEntry;
		expect(links[3].slice(1)).toEqual([
			"What you own",
			`${ORIGIN}/what-you-own`,
			whatYouOwn.description,
		]);
		// The Simulator (#317): its own title, its description, then the sources it rests on.
		const simulator = PAGES.find((p) => p.id === "simulator") as PageEntry;
		expect(links[4].slice(1)).toEqual([
			"Simulator: try a retirement age",
			`${ORIGIN}/simulator`,
			`${simulator.description} Sources: EPF's dividend record and Retirement Income Adequacy figures, DOSM's consumer price index and wage survey, and the published records of ASNB, Tabung Haji, SSPN and BNM's savings rates.`,
		]);
		// Your map (#68; the overview since #419, #423): its description, then the sources its tiles
		// rest on.
		expect(links[5].slice(1)).toEqual([
			"Your map: your money on one screen",
			`${ORIGIN}/map`,
			"See your figures from Salary, Commitments, What you own and Tax relief on one screen, as each page shows them. Everything stays on your device. Sources: BNM and PIDM (Left after commitments), EPF's dividend record and Retirement Income Adequacy figures and DOSM's consumer price index (EPF retirement savings), and the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025 (Tax relief this year).",
		]);
		// The education pages (#38), How tax relief works (#334), What is CCRIS? (#224), How loan
		// interest works (#225), Kinds of savings and investments (#308) and the About page (#39), each
		// with its own title and description.
		for (const [i, id] of [
			"epf",
			"socso",
			"eis",
			"pcb",
			"reliefs",
			"ccris",
			"interest",
			"savings-and-investments",
			"check-a-firm",
			"articles",
			"about",
		].entries()) {
			const entry = PAGES.find((p) => p.id === id) as PageEntry;
			expect(links[i + 6].slice(1)).toEqual([
				entry.og.title,
				`${ORIGIN}/${id}`,
				entry.description,
			]);
		}
		const data = links[links.length - 2];
		expect(data[3]).toContain(
			"CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)",
		);
		expect(data[3]).toContain(
			'with the attribution "Petawang, finance.alserembani.com".',
		);
		expect(files["llms.txt"]).toContain("## Pages\n");
		expect(files["llms.txt"]).toContain("## Data\n");
		expect(files["llms.txt"]).toContain("no calculation endpoint");
	});

	it("from a registry fixture: leaves out pages with no address or with noindex", () => {
		const text = llmsTxt(
			[
				page({
					id: "a",
					path: "/a",
					og: { title: "A" },
					description: "About A.",
				}),
				page({ id: "b", path: "/b", og: { title: "B" }, robots: "noindex" }),
				page({ id: "c", path: undefined, og: { title: "C" } }),
				page({
					id: "d",
					path: "/d",
					og: { title: "D" },
					description: "About D.",
				}),
			],
			true,
		);
		const section = text.split("## Pages\n\n")[1].split("\n\n")[0];
		expect(section).toBe(
			`- [A](${ORIGIN}/a): About A.\n- [D](${ORIGIN}/d): About D.`,
		);
	});

	it("fails rather than list no page", () => {
		expect(() => llmsTxt([page({ robots: "noindex" })], true)).toThrow(
			/no page/,
		);
	});
});

describe("/llms.txt: prefilled links (#186)", () => {
	// Up to Commitments' own part (#229), which its own tests below read.
	const section = (text: string) =>
		text.slice(
			text.indexOf("## Prefilled links"),
			text.indexOf("\n### Commitments"),
		);

	it("ends with the section as tested with four assistants (#131), word for word, with Your map's line and example as the overview (#423)", () => {
		expect(section(files["llms.txt"])).toBe(
			[
				"## Prefilled links",
				"",
				"You can link someone straight to their own breakdown. Put what they told you after the `#` of a Petawang page address. Their browser fills in the page and works everything out on their device. Nothing after the `#` is sent to Petawang, and nothing is saved unless they choose to save it.",
				"",
				"Start links with `/go/`:",
				"",
				`- \`${ORIGIN}/go/salary#…\`: the salary breakdown (EPF, SOCSO, EIS, PCB, take-home, the employer's cost).`,
				`- \`${ORIGIN}/go/map#…\`: Your map, their figures from Salary, Commitments, What you own and Tax relief on one screen (see Your map below).`,
				`- If the person writes in Malay, add \`ms/\`: \`${ORIGIN}/go/ms/salary#…\`. Keys stay in English.`,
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
				// The years row follows the rules: today `2025` or `2026`, as tested.
				`| \`year\` | Use an earlier year's rules (the latest is the default) | ${YEARS.slice(
					0,
					-1,
				)
					.map((y) => `\`${y}\``)
					.join(", ")} or \`${LATEST_YEAR}\` |`,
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
				`  \`${ORIGIN}/go/salary#gross=8000&age=30&status=married&spouse=working&kids=2\``,
				"- Same person, with RM85,000 in Syariah EPF savings, to see their figures on Your map, EPF retirement savings at 60 among them:",
				`  \`${ORIGIN}/go/map#gross=8000&age=30&status=married&spouse=working&kids=2&epf=85000&epftype=syariah\``,
				`- In Malay, salary RM4,500, age 26, single, ${YEARS[0]} rules:`,
				`  \`${ORIGIN}/go/ms/salary#gross=4500&age=26&status=single&year=${YEARS[0]}\``,
				"",
				"### What to tell the person",
				"",
				'Say something like: "Open this to see the breakdown on Petawang. Nothing is saved unless you choose to." Don\'t add advice, plans or product suggestions to the link or around it: Petawang explains and compares, and never advises.',
				"",
			].join("\n"),
		);
	});

	it("offers every year of rules, so a new year is offered at once", () => {
		const row = section(files["llms.txt"])
			.split("\n")
			.find((line) => line.startsWith("| `year` |")) as string;
		expect([...row.matchAll(/`(\d{4})`/g)].map((m) => Number(m[1]))).toEqual([
			...YEARS,
		]);
	});

	it("gives the limits the link reader keeps", () => {
		const usable = (hash: string) => {
			const link = readLink(hash);
			return (
				link.kind === "values" &&
				!link.notes.unusable &&
				link.notes.askedYear === null
			);
		};
		for (const [inside, outside] of [
			["gross=1700", "gross=1699.99"],
			["gross=100000", "gross=100000.01"],
			["gross=8000.50", "gross=8000.505"],
			["age=15", "age=14"],
			["age=99", "age=100"],
			["status=married&kids=20", "status=married&kids=21"],
			["epf=5000000", "epf=5000000.01"],
			...YEARS.map((year) => [`year=${year}`, `year=${YEARS[0] - 1}`]),
		])
			expect([inside, usable(inside), outside, usable(outside)]).toEqual([
				inside,
				true,
				outside,
				false,
			]);
	});

	it("examples the link reader reads whole", () => {
		const examples = [
			...section(files["llms.txt"]).matchAll(/`https?:\/\/[^#`]+#([^`]+)`/g),
		]
			.map((m) => m[1])
			.filter((hash) => hash !== "…");
		expect(examples).toHaveLength(3);
		for (const hash of examples)
			expect(readLink(hash), hash).toMatchObject({
				kind: "values",
				notes: { unusable: false, askedYear: null },
			});
	});

	it("leaves out the Malay links in a build without the Malay pages", async () => {
		const english = section((await emitted(PAGES, false))["llms.txt"]);
		expect(english).not.toMatch(/\/ms\b|Malay/);
		expect(english).toContain(
			`  \`${ORIGIN}/go/salary#gross=4500&age=26&status=single&year=${YEARS[0]}\``,
		);
	});
});

describe("/llms.txt: prefilled links for Commitments (#229)", () => {
	const section = (text: string) =>
		text.slice(
			text.indexOf("### Commitments"),
			text.indexOf("### What you own"),
		);
	const SECTION = [
		"### Commitments",
		"",
		"New start address:",
		"",
		`- \`${ORIGIN}/go/commitments#…\`: their loans and other monthly payments against take-home: what's left after them, the debt service ratio (DSR) and net disposable income (NDI). Add \`ms/\` for Malay, as for the other pages.`,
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
		`  \`${ORIGIN}/go/commitments#gross=5000&age=30&status=single&loan=car:706.70&loan=ptptn:178.13&card=3000&pay=rent:900\``,
		"- In Malay, house loan RM1,819.40 and medical card insurance of RM1,200 a year (RM100 a month), salary not given:",
		`  \`${ORIGIN}/go/ms/commitments#loan=house:1819.40&pay=insurance:100\``,
		"",
	].join("\n");

	it("holds the approved section (project files commitments-form/llms-commitments-draft.md) word for word, before What you own's (#320)", () => {
		// A blank line after it, then What you own's.
		expect(section(files["llms.txt"])).toBe(`${SECTION}\n`);
		expect(files["llms.txt"]).toContain(`${SECTION}\n### What you own\n`);
		// After the Prefilled links section's own last part, so it reads as part of it.
		expect(files["llms.txt"]).toContain("never advises.\n\n### Commitments\n");
		// The approved wording changes from the assistants' test (#194): no "draft" in its heading.
		expect(section(files["llms.txt"])).not.toMatch(/draft/i);
	});

	it("says the line limit the link reader keeps", () => {
		expect(LINES_MAX).toBe(20);
		const lines = (count: number) =>
			readLink(Array.from({ length: count }, () => "bnpl=1").join("&"));
		expect(lines(20)).toMatchObject({ notes: { unusable: false } });
		expect(lines(21)).toMatchObject({ notes: { unusable: true } });
	});

	it("gives the types and the limits the link reader keeps", () => {
		const usable = (hash: string) => {
			const link = readLink(hash);
			return (
				link.kind === "values" &&
				link.lines?.length === 1 &&
				!link.notes.unusable
			);
		};
		for (const type of ["house", "car", "personal", "ptptn", "other"])
			expect([type, usable(`loan=${type}:500`)]).toEqual([type, true]);
		for (const type of ["rent", "insurance", "other"])
			expect([type, usable(`pay=${type}:500`)]).toEqual([type, true]);
		for (const [inside, outside] of [
			["loan=car:825.30", "loan=car:825.305"],
			["card=3000", "card=RM3000"],
			["bnpl=120", "bnpl=0"],
			["pay=rent:900", "pay=zakat:900"],
			["card=0.01", "card=0"],
			["card=1000000", "card=1000000.01"],
		])
			expect([inside, usable(inside), outside, usable(outside)]).toEqual([
				inside,
				true,
				outside,
				false,
			]);
	});

	it("examples the link reader reads whole, with the lines they say", () => {
		const examples = [
			...section(files["llms.txt"]).matchAll(/`https?:\/\/[^#`]+#([^`]+)`/g),
		]
			.map((m) => m[1])
			.filter((hash) => hash !== "…");
		expect(examples).toHaveLength(2);
		const read = examples.map((hash) => readLink(hash));
		for (const link of read)
			expect(link).toMatchObject({
				kind: "values",
				notes: { unusable: false, askedYear: null },
			});
		expect(
			read.map((link) => (link.kind === "values" ? link.lines : null)),
		).toEqual([
			[
				{ kind: "car", amount: 70_670 },
				{ kind: "ptptn", amount: 17_813 },
				{ kind: "card", amount: 300_000 },
				{ kind: "rent", amount: 90_000 },
			],
			[
				{ kind: "house", amount: 181_940 },
				{ kind: "insurance", amount: 10_000 },
			],
		]);
	});

	it("leaves out the Malay address and example in a build without the Malay pages", async () => {
		const english = section((await emitted(PAGES, false))["llms.txt"]);
		expect(english).not.toMatch(/\/ms\b|ms\/|Malay/);
		expect(english).toContain(
			`  \`${ORIGIN}/go/commitments#loan=house:1819.40&pay=insurance:100\``,
		);
		expect(english).toContain(
			"- House loan RM1,819.40 and medical card insurance of RM1,200 a year (RM100 a month), salary not given:",
		);
	});
});

describe("/llms.txt: prefilled links for What you own (#320, decided on #283)", () => {
	// Up to Your map's own part (#423), which its own tests below read.
	const section = (text: string) =>
		text.slice(
			text.indexOf("### What you own"),
			text.indexOf("\n### Your map"),
		);
	const SECTION = [
		"### What you own",
		"",
		"New start address:",
		"",
		`- \`${ORIGIN}/go/what-you-own#…\`: what they own (savings, schemes, investments, property and vehicles) against what they owe: net worth, net worth without EPF, and when the money can be used. Add \`ms/\` for Malay, as for the other pages.`,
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
		`  \`${ORIGIN}/go/what-you-own#own=asnb:12000&own=gold:8500&own=vehicle:40000&epf=85000&epfs=17000&epff=8000\``,
		"- In Malay, RM5,000 in a bank account and RM20,000 with Tabung Haji:",
		`  \`${ORIGIN}/go/ms/what-you-own#own=bank:5000&own=th:20000\``,
		"",
	].join("\n");

	it("holds the section, word for word, with #283's line, before Your map's (#423)", () => {
		expect(section(files["llms.txt"])).toBe(SECTION);
		expect(files["llms.txt"]).toContain(`${SECTION}\n### Your map\n`);
		expect(SECTION).toContain(
			"\nUse only figures the person gave. Never suggest an instrument, platform or product.\n",
		);
	});

	it("says the item limit the link reader keeps", () => {
		expect(OWN_MAX).toBe(20);
		const items = (count: number) =>
			readLink(Array.from({ length: count }, () => "own=bank:1").join("&"));
		expect(items(20)).toMatchObject({ notes: { unusable: false } });
		expect(items(21)).toMatchObject({ notes: { unusable: true } });
	});

	it("gives the types and the limits the link reader keeps", () => {
		const usable = (hash: string) => {
			const link = readLink(hash);
			return (
				link.kind === "values" && link.own !== null && !link.notes.unusable
			);
		};
		const types = [
			...SECTION.slice(SECTION.indexOf("Types: `bank`")).matchAll(
				/`([a-z]+)`(?= \(|,|\.)/g,
			),
		]
			.map((m) => m[1])
			.slice(0, 13);
		expect(types).toEqual([
			"bank",
			"fd",
			"asnb",
			"th",
			"unittrust",
			"prs",
			"sspn",
			"shares",
			"gold",
			"property",
			"vehicle",
			"otherinvest",
			"other",
		]);
		for (const type of types)
			expect([type, usable(`own=${type}:500`)]).toEqual([type, true]);
		for (const [inside, outside] of [
			["own=fd:0.01", "own=fd:0"],
			["own=bank:0", "own=bank:-0.01"],
			["own=bank:100000000", "own=bank:100000000.01"],
			["own=asnb:12000", "own=epf:12000"],
			["epfs=5000000", "epfs=5000000.01"],
			["epff=0", "epff=RM10"],
		])
			expect([inside, usable(inside), outside, usable(outside)]).toEqual([
				inside,
				true,
				outside,
				false,
			]);
	});

	it("examples the link reader reads whole, with the items they say, and no details", () => {
		const examples = [
			...section(files["llms.txt"]).matchAll(/`https?:\/\/[^#`]+#([^`]+)`/g),
		]
			.map((m) => m[1])
			.filter((hash) => hash !== "…");
		expect(examples).toHaveLength(2);
		const read = examples.map((hash) => readLink(hash));
		for (const link of read)
			expect(link).toMatchObject({
				kind: "values",
				notes: { unusable: false, askedYear: null },
				lines: null,
			});
		expect(
			read.map((link) => (link.kind === "values" ? link.own : null)),
		).toEqual([
			{
				items: [
					{ kind: "asnb", value: 1_200_000 },
					{ kind: "gold", value: 850_000 },
					{ kind: "vehicle", value: 4_000_000 },
				],
				sejahtera: 1_700_000,
				fleksibel: 800_000,
			},
			{
				items: [
					{ kind: "bank", value: 500_000 },
					{ kind: "th", value: 2_000_000 },
				],
				sejahtera: null,
				fleksibel: null,
			},
		]);
		// Only epf beside them: What you own's, never details that would replace saved ones.
		expect(
			read.map((link) =>
				link.kind === "values"
					? Object.entries(link.values).filter(([, v]) => v !== null)
					: null,
			),
		).toEqual([[["savings", 8_500_000]], []]);
	});

	it("leaves out the Malay address and example in a build without the Malay pages", async () => {
		const english = section((await emitted(PAGES, false))["llms.txt"]);
		expect(english).not.toMatch(/\/ms\b|ms\/|Malay/);
		expect(english).toContain(
			`  \`${ORIGIN}/go/what-you-own#own=bank:5000&own=th:20000\``,
		);
	});
});

describe("/llms.txt: Your map as the overview (#423, spec #415 story 88)", () => {
	const section = (text: string) => text.slice(text.indexOf("### Your map"));
	const SECTION = [
		"### Your map",
		"",
		`\`${ORIGIN}/go/map#…\` opens Your map: one screen of tiles, each a figure from another page, worked out the way that page works it out. The tiles show figures. Two of them set a figure beside a public line, with its source, as their pages do: the debt service ratio beside BNM's 60% line, and EPF retirement savings beside EPF's Basic Savings. Nothing else is rated, and Your map doesn't add the tiles up into one number. Add \`ms/\` for Malay, as for the other pages.`,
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
		`  \`${ORIGIN}/go/map#gross=5000&age=30&status=single&loan=car:706.70&card=3000&own=bank:20000&epf=45000\``,
		"- The same person, in Malay:",
		`  \`${ORIGIN}/go/ms/map#gross=5000&age=30&status=single&loan=car:706.70&card=3000&own=bank:20000&epf=45000\``,
		"",
	].join("\n");

	it("ends the file with the section, word for word", () => {
		expect(section(files["llms.txt"])).toBe(SECTION);
		expect(files["llms.txt"].endsWith(SECTION)).toBe(true);
	});

	it("names Your map's seven tiles, in their usual order, by their titles on the page", () => {
		const tiles = [...SECTION.matchAll(/^\| ([^|`]+?) \| [^|]+ \| [^|]+ \|$/gm)]
			.map((m) => m[1])
			.filter((name) => name !== "Tile" && name !== "---");
		expect(tiles).toEqual(Object.values(OVERVIEW_TITLE));
	});

	it("names only keys the link reader reads, and every one it does", () => {
		const named = new Set(
			[...SECTION.matchAll(/`([a-z]+)`/g)]
				.map((m) => m[1])
				.filter((key) => !["ms"].includes(key)),
		);
		// Each changes what a link reads, beside a married salary (`wife` counts only when married).
		const base = (key: string) =>
			["gross=5000", "status=married"]
				.filter((pair) => !pair.startsWith(`${key}=`))
				.join("&");
		for (const key of named)
			expect([key, readLink(`${base(key)}&${key}=1`)]).not.toEqual([
				key,
				readLink(base(key)),
			]);
		// Every key but the commitment and What you own ones the section names by group, and `v`.
		expect([...named].sort()).toEqual(
			[
				"gross",
				"age",
				"status",
				"spouse",
				"kids",
				"skbbk",
				"zakat",
				"wife",
				"year",
				"own",
				"epf",
				"epftype",
				"card",
				"epfs",
				"epff",
			].sort(),
		);
		// No key for the arrangement: a link with one is no link at all.
		for (const key of ["layout", "order", "hidden", "size", "tiles"])
			expect(readLink(`${key}=1`).kind).toBe("none");
	});

	it("examples the link reader reads whole, with every part a tile reads", () => {
		const examples = [
			...section(files["llms.txt"]).matchAll(/`https?:\/\/[^#`]+#([^`]+)`/g),
		]
			.map((m) => m[1])
			.filter((hash) => hash !== "…");
		// The English example and, in a Malay build, the same link for /ms/map (PM423-1).
		expect(examples).toHaveLength(2);
		expect(examples[1]).toBe(examples[0]);
		const link = readLink(examples[0]);
		expect(link).toMatchObject({
			kind: "values",
			notes: { unusable: false, askedYear: null },
			values: {
				salary: 500_000,
				age: 30,
				status: "single",
				savings: 4_500_000,
			},
			lines: [
				{ kind: "car", amount: 70_670 },
				{ kind: "card", amount: 300_000 },
			],
			own: {
				items: [{ kind: "bank", value: 2_000_000 }],
				sejahtera: null,
				fleksibel: null,
			},
		});
	});

	it("leaves out the Malay address and example in a build without the Malay pages", async () => {
		const english = section((await emitted(PAGES, false))["llms.txt"]);
		expect(english).not.toMatch(/\/ms\b|ms\/|Malay/);
		expect(english).toContain(
			`  \`${ORIGIN}/go/map#gross=5000&age=30&status=single&loan=car:706.70&card=3000&own=bank:20000&epf=45000\``,
		);
	});
});

describe("both files' wording", () => {
	/** Every string value in a JSON document. */
	const strings = (value: unknown): string[] =>
		typeof value === "string"
			? [value]
			: value && typeof value === "object"
				? Object.values(value).flatMap(strings)
				: [];

	it.each([
		["llms.txt", () => [files["llms.txt"]]],
		["rules.json", () => strings(rules)],
		["rules.schema.json", () => strings(schema)],
	])("%s has no word the brand avoids and no 2027", (_, texts) => {
		for (const text of texts()) {
			expect(avoidedWords(text), text).toEqual([]);
			expect(unlawfulYear(text), text).toBe(false);
		}
	});

	it("the check finds an avoided word in the same kind of text", () => {
		expect(avoidedWords(`${files["llms.txt"]} The best rate.`)).toEqual([
			"best",
		]);
	});
});

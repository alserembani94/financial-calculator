// /llms.txt (#37, #186): what it says, and that every key, limit and example in it is one the link
// reader takes. That the build writes it is in answer-files.test.ts.

import { describe, expect, it } from "vitest";
import { llmsTxt, SALARY_EXAMPLE } from "../llms-txt.ts";
import { LATEST_YEAR, YEARS } from "../src/breakdown/years.ts";
import { escapeRegExp } from "../src/escape-reg-exp.ts";
import { TITLE as OVERVIEW_TITLE } from "../src/map/overview/wording.ts";
import { type Link, readLink } from "../src/prefill/link.ts";
import { ONE_LINE } from "../src/seo/brand.ts";
import { linkFigures } from "../src/seo/link-figures.ts";
import { ORIGIN, PAGES, type PageEntry } from "../src/seo/pages.ts";
import { brandQuote, emitted, files } from "./answer-files-setup.ts";

describe("/llms.txt", () => {
	const salary = PAGES.find((p) => p.id === "salary") as PageEntry;
	const page = (more: Partial<PageEntry>): PageEntry => ({
		...salary,
		...more,
	});

	// The whole file, so a change of wording shows in the pull request as an assistant would read it.
	it("reads as reviewed, word for word", async () => {
		await expect(files["llms.txt"]).toMatchFileSnapshot("./fixtures/llms.txt");
	});

	it("puts the rules first, then links, then the pages and data", () => {
		expect(
			[...files["llms.txt"].matchAll(/^## (.*)$/gm)].map((m) => m[1]),
		).toEqual([
			"Rules for assistants, most important first",
			"Prefilled links",
			"Pages",
			"Data",
		]);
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
			`${ORIGIN}/pay-changes`,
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
		expect(links[2].slice(1)).toEqual([
			"Your commitments: loans and monthly payments",
			`${ORIGIN}/commitments`,
			commitments.description,
		]);
		// Tax relief (#326, copy §16): its description for the latest year, then its sources.
		expect(links[3].slice(1)).toEqual([
			"Tax relief",
			`${ORIGIN}/tax-relief`,
			`Add up your tax reliefs for ${LATEST_YEAR} against each limit, and see an estimate of what could come back when you file. What you enter stays on your device. Sources: the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025.`,
		]);
		// What you own (#307): its own title and description.
		const whatYouOwn = PAGES.find((p) => p.id === "what-you-own") as PageEntry;
		expect(links[4].slice(1)).toEqual([
			"What you own",
			`${ORIGIN}/what-you-own`,
			whatYouOwn.description,
		]);
		// The Simulator (#317): its own title, its description, then the sources it rests on.
		const simulator = PAGES.find((p) => p.id === "simulator") as PageEntry;
		expect(links[5].slice(1)).toEqual([
			"Simulator: try a retirement age",
			`${ORIGIN}/simulator`,
			`${simulator.description} Sources: EPF's dividend record and Retirement Income Adequacy figures, DOSM's consumer price index and wage survey, and the published records of ASNB, Tabung Haji, SSPN and BNM's savings rates.`,
		]);
		// Your map (#68; the overview since #419, #423): its description, then the sources its tiles
		// rest on.
		expect(links[6].slice(1)).toEqual([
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
	});

	// Announcing the tool waits for the owner (#242), so a new snapshot alone mustn't let it in.
	it("doesn't mention the calculator tool", () => {
		expect(files["llms.txt"]).not.toMatch(
			/\bMCP\b|\/mcp|calculator tool|salary_breakdown|calculation endpoint/i,
		);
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
			linkFigures(SALARY_EXAMPLE),
		);
		const section = text.split("## Pages\n\n")[1].split("\n\n")[0];
		expect(section).toBe(
			`- [A](${ORIGIN}/a): About A.\n- [D](${ORIGIN}/d): About D.`,
		);
	});

	it("fails rather than list no page", () => {
		expect(() =>
			llmsTxt([page({ robots: "noindex" })], true, linkFigures(SALARY_EXAMPLE)),
		).toThrow(/no page/);
	});
});

/** One `###` part of the file, up to the next heading. */
const part = (heading: string, text = files["llms.txt"]) => {
	const at = text.indexOf(`\n### ${heading}\n`);
	expect(at, heading).toBeGreaterThan(-1);
	return text.slice(at + 1).split(/\n##+ /)[0];
};

/** The keys a part's table gives, in order. */
const keys = (heading: string) =>
	[...part(heading).matchAll(/^\| `([a-z]+)` \|/gm)].map((m) => m[1]);

const usable = (link: Link) =>
	link.kind === "values" &&
	!link.notes.unusable &&
	link.notes.askedYear === null;

describe("/llms.txt: the keys", () => {
	it("gives every key the link reader reads, once", () => {
		expect(keys("Salary keys")).toEqual([
			"gross",
			"age",
			"status",
			"spouse",
			"kids",
			"year",
			"epf",
			"epftype",
			"skbbk",
			"zakat",
			"wife",
			"v",
		]);
		expect(keys("Commitment keys")).toEqual(["loan", "card", "bnpl", "pay"]);
		expect(keys("What you own keys")).toEqual(["own", "epfs", "epff"]);
		// No key for Your map's arrangement: a link with one is no link at all (#423).
		for (const key of ["layout", "order", "hidden", "size", "tiles"])
			expect(readLink(`${key}=1`).kind).toBe("none");
	});

	it("offers every year of rules, so a new year is offered at once", () => {
		const row = part("Salary keys")
			.split("\n")
			.find((line) => line.startsWith("| `year` |")) as string;
		expect([...row.matchAll(/`(\d{4})`/g)].map((m) => Number(m[1]))).toEqual([
			...YEARS,
		]);
	});

	it("gives the types the link reader takes", () => {
		const types = (heading: string, key: string) => {
			const row = part(heading)
				.split("\n")
				.find((line) => line.startsWith(`| \`${key}\` |`)) as string;
			const listed = row
				.split("Types: ")[1]
				.split(/\. (?:Amount|Value) |: `/)[0];
			return [...listed.matchAll(/`([a-z]+)`/g)].map((m) => m[1]);
		};
		const loans = types("Commitment keys", "loan");
		const pays = types("Commitment keys", "pay");
		const owns = types("What you own keys", "own");
		expect(loans).toEqual(["house", "car", "personal", "ptptn", "other"]);
		expect(pays).toEqual(["rent", "insurance", "other"]);
		expect(owns).toEqual([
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
		for (const hash of [
			...loans.map((type) => `loan=${type}:500`),
			...pays.map((type) => `pay=${type}:500`),
			...owns.map((type) => `own=${type}:500`),
		])
			expect(usable(readLink(hash)), hash).toBe(true);
	});

	it("gives the limits the link reader keeps", () => {
		const many = (pair: string, count: number) =>
			Array.from({ length: count }, () => pair).join("&");
		for (const [inside, outside] of [
			["gross=1700", "gross=1699.99"],
			["gross=100000", "gross=100000.01"],
			["gross=8000.50", "gross=8000.505"],
			["age=15", "age=14"],
			["age=99", "age=100"],
			["status=married&kids=20", "status=married&kids=21"],
			["status=divorced-or-widowed&kids=1", "status=single&kids=1"],
			["epf=5000000", "epf=5000000.01"],
			...YEARS.map((year) => [`year=${year}`, `year=${YEARS[0] - 1}`]),
			["loan=car:825.30", "loan=car:825.305"],
			["card=3000", "card=RM3000"],
			["bnpl=120", "bnpl=0"],
			["pay=rent:900", "pay=zakat:900"],
			[many("bnpl=1", 20), many("bnpl=1", 21)],
			["own=fd:0.01", "own=fd:0"],
			["own=bank:0", "own=bank:-0.01"],
			["own=bank:100000000", "own=bank:100000000.01"],
			["own=asnb:12000", "own=epf:12000"],
			["epfs=5000000", "epfs=5000000.01"],
			["epff=0", "epff=RM10"],
			[many("own=bank:1", 20), many("own=bank:1", 21)],
		])
			expect([
				inside,
				usable(readLink(inside)),
				outside,
				usable(readLink(outside)),
			]).toEqual([inside, true, outside, false]);
	});
});

describe("/llms.txt: the examples", () => {
	/** Each example link's page and what comes after its `#`. */
	const links = (text = files["llms.txt"]) =>
		[
			...part("Examples", text).matchAll(
				/`https?:\/\/[^/]+(\/[^#`]+)#([^`]+)`/g,
			),
		].map((m) => [m[1], m[2]]);

	it("are links the reader takes whole, with every value they say", () => {
		const read = links().map(([page, hash]) => {
			const link = readLink(hash);
			expect(usable(link), hash).toBe(true);
			if (link.kind !== "values") throw new Error(hash);
			return [
				page,
				Object.fromEntries(
					Object.entries(link.values).filter(([, value]) => value !== null),
				),
				link.lines?.map(({ kind, amount }) => [kind, amount]) ?? null,
				link.own?.items?.map(({ kind, value }) => [kind, value]) ?? null,
				link.own?.sejahtera ?? null,
				link.own?.fleksibel ?? null,
			];
		});
		const five = { salary: 500_000, age: 30, status: "single" };
		const map = [
			{ ...five, savings: 4_500_000 },
			[
				["car", 70_670],
				["card", 300_000],
			],
			[["bank", 2_000_000]],
			null,
			null,
		];
		expect(read).toEqual([
			[
				"/go/salary",
				{
					salary: 800_000,
					age: 30,
					status: "married-spouse-working",
					children: 2,
				},
				null,
				null,
				null,
				null,
			],
			[
				"/go/salary",
				{
					salary: 600_000,
					age: 38,
					status: "divorced-or-widowed",
					children: 1,
				},
				null,
				null,
				null,
				null,
			],
			[
				"/go/ms/salary",
				{ salary: 450_000, age: 26, status: "single", year: YEARS[0] },
				null,
				null,
				null,
				null,
			],
			[
				"/go/commitments",
				five,
				[
					["car", 70_670],
					["ptptn", 17_813],
					["card", 300_000],
					["rent", 90_000],
				],
				null,
				null,
				null,
			],
			[
				"/go/ms/commitments",
				{},
				[
					["house", 181_940],
					["insurance", 10_000],
				],
				null,
				null,
				null,
			],
			[
				"/go/what-you-own",
				{ savings: 8_500_000 },
				null,
				[
					["asnb", 1_200_000],
					["gold", 850_000],
					["vehicle", 4_000_000],
				],
				1_700_000,
				800_000,
			],
			[
				"/go/ms/what-you-own",
				{},
				null,
				[
					["bank", 500_000],
					["th", 2_000_000],
				],
				null,
				null,
			],
			["/go/map", ...map],
			["/go/ms/map", ...map],
		]);
	});

	it("shows the figures the Salary page shows for the first one", () => {
		expect(links()[0][1]).toBe(SALARY_EXAMPLE);
		// Read off the page for this link under 2026 rules; a new year of rules changes them.
		expect(linkFigures(SALARY_EXAMPLE)).toEqual({
			year: 2026,
			epf: "RM 880.00",
			socso: "RM 74.40",
			eis: "RM 11.90",
			pcb: "RM 450.85",
			totalDeductions: "RM 1,417.15",
			takeHome: "RM 6,582.85",
		});
	});

	it("refuses to show figures for a link that's incomplete, unusable or for a year without rules", () => {
		for (const hash of [
			"gross=8000",
			"gross=8000&age=30&status=married",
			"gross=8000&age=30&status=single&kids=2",
			`gross=8000&age=30&status=single&year=${YEARS[0] - 1}`,
		])
			expect(() => linkFigures(hash), hash).toThrow(/linkFigures/);
	});

	it("are all English, with no Malay address, in a build without the Malay pages", async () => {
		const english = (await emitted(PAGES, false))["llms.txt"];
		expect(english).not.toMatch(/\/ms\b|ms\/|Malay\b/);
		expect(links(english).map(([page]) => page)).toEqual([
			"/go/salary",
			"/go/salary",
			"/go/salary",
			"/go/commitments",
			"/go/commitments",
			"/go/what-you-own",
			"/go/what-you-own",
			"/go/map",
		]);
		expect(english).toContain("- Salary RM4,500, age 26, single,");
	});
});

describe("/llms.txt: Your map (#423)", () => {
	it("names Your map's seven tiles, in their usual order, by their titles on the page", () => {
		const tiles = [
			...part("What Your map shows").matchAll(
				/^\| ([^|`]+?) \| [^|]+ \| [^|]+ \|$/gm,
			),
		]
			.map((m) => m[1])
			.filter((name) => name !== "Tile" && name !== "---");
		expect(tiles).toEqual(Object.values(OVERVIEW_TITLE));
	});
});

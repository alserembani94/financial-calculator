// /rules.json, /rules.schema.json and /llms.txt (#37), as the build writes them: the plugin's own
// output, read back as a crawler would get it.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { build, type Rollup } from "vite";
import { beforeAll, describe, expect, it } from "vitest";
import { fromJSONSchema } from "zod";
import {
	answerFileContents,
	answerFiles,
	lawOnlyBundle,
	llmsTxt,
	loadRules,
	notLaw,
	pickNotLaw,
	proposalsAmong,
	RULES_MODULE,
} from "../answer-files.ts";
import { jsonPick } from "../json-pick.ts";
import { yearFacts } from "../src/breakdown/index.ts";
import { sources } from "../src/breakdown/sources.ts";
import { LATEST_YEAR, YEARS } from "../src/breakdown/years.ts";
import { LINES_MAX } from "../src/commitments/index.ts";
import { escapeRegExp } from "../src/escape-reg-exp.ts";
import { TITLE as OVERVIEW_TITLE } from "../src/map/overview/wording.ts";
import { OWN_MAX, readLink } from "../src/prefill/link.ts";
import { TERMS } from "../src/salary/wording.ts";
import { ONE_LINE } from "../src/seo/brand.ts";
import { ORIGIN, PAGES, type PageEntry } from "../src/seo/pages.ts";
import type { RulesFile } from "../src/seo/rules-file.ts";
import { avoidedWords, unlawfulYear } from "../src/seo/wording-check.ts";
import { FOOTER } from "../src/site/wording.ts";
import golden from "./fixtures/golden.json";

const repo = join(import.meta.dirname, "..");
const dataDir = join(repo, "docs/research/data");

/** Runs the plugin's hook and returns what it would write, by file name. */
async function emitted(pages: readonly PageEntry[] = PAGES, malay = true) {
	const files: Record<string, string> = {};
	const hook = answerFiles(malay, pages).generateBundle as unknown as (
		this: unknown,
	) => Promise<void>;
	await hook.call({
		emitFile: ({ fileName, source }: { fileName: string; source: string }) => {
			files[fileName] = source;
		},
	});
	return files;
}

let files: Record<string, string>;
let rules: RulesFile;
let schema: Record<string, unknown>;
beforeAll(async () => {
	files = await emitted();
	rules = JSON.parse(files["rules.json"]);
	schema = JSON.parse(files["rules.schema.json"]);
}, 30_000);

type Scheme = keyof RulesFile["years"][string];
const schemes: Scheme[] = ["epf", "socso", "eis", "pcb"];

/** A quoted passage of docs/brand.md: the blockquote after the line that starts with `label`. */
function brandQuote(label: string): string {
	const lines = readFileSync(join(repo, "docs/brand.md"), "utf8").split("\n");
	const at = lines.findIndex((line) => line.startsWith(label));
	expect(at, label).toBeGreaterThan(-1);
	return lines[at + 1].replace(/^> /, "");
}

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

describe("/rules.json", () => {
	it("has the top level the issue names, and the years in YEARS", () => {
		expect(Object.keys(rules)).toEqual([
			"$schema",
			"name",
			"description",
			"unit",
			"license",
			"attribution",
			"notAdvice",
			"years",
		]);
		expect(rules).toMatchObject({
			$schema: `${ORIGIN}/rules.schema.json`,
			description:
				"The statutory rules Petawang uses to work out a salary breakdown in Malaysia. Law only.",
			unit: "sen",
			license: "https://creativecommons.org/licenses/by/4.0/",
			attribution: "Petawang, finance.alserembani.com",
		});
		expect(Object.keys(rules.years)).toEqual(YEARS.map(String));
		for (const year of YEARS)
			expect(Object.keys(rules.years[year]), String(year)).toEqual(schemes);
	});

	it("holds no 2027 anywhere, and no zakat", () => {
		expect(files["rules.json"]).not.toContain("2027");
		expect(files["rules.json"]).not.toMatch(/zakat|nisab/i);
	});

	it("says it isn't advice in the brand's disclaimer, word for word, as the screen does", () => {
		const disclaimer = brandQuote("**Footer disclaimer**");
		expect(disclaimer).toMatch(/^Petawang gives estimates/);
		expect(rules.notAdvice).toBe(disclaimer);
		expect(FOOTER.disclaimer).toBe(disclaimer);
	});

	it("gives each scheme the publisher, source and checked date the Salary screen shows", () => {
		const publishers = {
			epf: "EPF",
			socso: "PERKESO",
			eis: "PERKESO",
			pcb: "LHDN",
		};
		for (const year of YEARS)
			for (const scheme of schemes) {
				const { publisher, source, checkedOn } = rules.years[year][scheme];
				const shown = sources(year).find((s) => s.publisher === publisher);
				expect(publisher, `${year} ${scheme}`).toBe(publishers[scheme]);
				expect({ publisher, source, checkedOn }, `${year} ${scheme}`).toEqual({
					publisher: shown?.publisher,
					source: { title: shown?.title, url: shown?.href },
					checkedOn: shown?.checkedOn,
				});
			}
	});

	it("holds every amount as a whole number of sen; only rates are fractions", () => {
		const fractions: string[] = [];
		const walk = (value: unknown, path: string) => {
			if (typeof value === "number") {
				if (!Number.isInteger(value)) fractions.push(path);
			} else if (value && typeof value === "object")
				for (const [key, child] of Object.entries(value))
					walk(child, `${path}.${key}`);
		};
		walk(rules, "");
		const rate =
			/\.pcb\.table\.\d+\.rate$|\.epf\.aboveTable\.part[AE]\.(employee|employer)$/;
		expect(fractions.filter((path) => !rate.test(path))).toEqual([]);
		// The check would see a fraction: the PCB rates are fractions.
		expect(fractions).toContain(".years.2026.pcb.table.0.rate");
	});

	it("gives the age rules the calculator applies as numbers", () => {
		for (const year of YEARS) {
			const y = rules.years[year];
			expect(y.epf.ages).toEqual({ partEFromAge: 60, noneFromAge: 75 });
			expect(y.socso.ages).toEqual({
				secondCategoryFromAge: 60,
				secondCategoryIfJoinedFromAge: 55,
			});
			expect(y.eis.ages).toEqual({ fromAge: 18, belowAge: 60 });
		}
		expect(rules.years[2025].socso.includesLindung24Jam).toBe(false);
		expect(rules.years[2026].socso.includesLindung24Jam).toBe(true);
	});

	it("is read with no proposal file in its module graph", async () => {
		const { files: read } = await loadRules();
		// The graph is the real one: the law files are in it...
		expect(read).toContain(join(dataDir, "pcb-spec-2026.json"));
		expect(read).toContain(join(dataDir, "socso-act4-2026.json"));
		// ...the proposals aren't.
		expect(read.filter((file) => /2027/.test(file))).toEqual([]);
	});

	it("fails the build if the rules module reads a proposal, even through ?pick=", async () => {
		const fixture = join(repo, "tests/fixtures/rules-reads-proposal.ts");
		await expect(loadRules(fixture)).rejects.toThrow(
			/would read a proposal, not law: .*tax-ya2027-proposed\.json \(its status/,
		);
		// The same module without the proposal loads: the fixture fails for the proposal alone.
		await expect(loadRules(RULES_MODULE)).resolves.toBeTruthy();
	});

	it("fails the build if the rules module picks a part of a data file that isn't law (#45)", async () => {
		const fixture = join(repo, "tests/fixtures/rules-picks-2027-part.ts");
		await expect(loadRules(fixture)).rejects.toThrow(
			/would read a proposal, not law: .*socso-config\.json\?pick=years\.2027 \(years\.2027 is for 2027/,
		);
	});

	it("tells law from proposals by the data files' own fields, for every file in the folder", () => {
		const flagged = readdirSync(dataDir)
			.filter((f) => f.endsWith(".json"))
			.filter((f) =>
				notLaw(f, JSON.parse(readFileSync(join(dataDir, f), "utf8"))),
			);
		expect(flagged.sort()).toEqual([
			"pcb-spec-2027-template.json",
			"tax-ya2027-proposed.json",
		]);
	});

	it.each<[string, string, unknown]>([
		["a template status", "x.json", { status: "unconfirmed-template" }],
		["a proposed tax status", "x.json", { taxStatus: "proposed" }],
		["a $comment saying not law", "x.json", { $comment: "YA2030 is NOT law." }],
		["a spec year after the latest", "x.json", { specYear: 2027 }],
		[
			"a year of assessment after the latest",
			"x.json",
			{ yearOfAssessment: 2028 },
		],
		["a year in the name after the latest", "epf-2027-10.json", {}],
	])("calls a file not law for %s", (_, file, data) => {
		expect(notLaw(file, data, 2026)).toBeTruthy();
	});

	describe("a part picked with ?pick= (#45)", () => {
		const read = (file: string) =>
			JSON.parse(readFileSync(join(dataDir, file), "utf8")) as unknown;

		it("passes every part the app picks today, read from its source", () => {
			const picks = [
				...readFileSync(join(repo, "src/breakdown/data.ts"), "utf8").matchAll(
					/data\/([\w-]+\.json)\?pick=([\w.]+)/g,
				),
			].map(([, file, path]) => [file, path]);
			expect(picks).toHaveLength(2);
			for (const [file, path] of picks)
				expect(pickNotLaw(read(file), path), `${file} ${path}`).toBeNull();
		});

		it.each<[string, string, string, RegExp]>([
			[
				"a year key after the latest",
				"socso-config.json",
				"years.2027",
				/years\.2027 is for 2027/,
			],
			[
				"a part inside a later year's part",
				"socso-config.json",
				"years.2027.periods.0",
				/years\.2027 is for 2027/,
			],
			[
				"a part legislated but not yet in force",
				"socso-config.json",
				"years.future",
				/years\.future: its status is "legislated-not-yet-in-force"/,
			],
			[
				"a phase that starts after the latest year",
				"socso-act4-2026.json",
				"phases.1",
				/phases\.1: it is for 2028/,
			],
			[
				"Budget 2027's minimum wage, announced and from June 2027",
				"epf-config.json",
				"minimumWageFloor.periods.3",
				/minimumWageFloor\.periods\.3: its status is "announced, not gazetted/,
			],
			[
				"a template that is not in force",
				"epf-config.json",
				"government.template2027",
				/^government\.template2027\.\w+: its status is "not-in-force"/,
			],
			[
				"a part holding a later year's part",
				"socso-config.json",
				"selfEmployedActs789",
				/^selfEmployedActs789\.\w+\.2027 is for 2027/,
			],
			[
				"a part holding Budget 2027's minimum wage",
				"epf-config.json",
				"minimumWageFloor",
				/^minimumWageFloor\.\w+\.2027 is for 2027/,
			],
		])("refuses %s", (_, file, path, why) => {
			expect(pickNotLaw(read(file), path, 2026)).toMatch(why);
		});

		it.each<[string, unknown, string]>([
			["a template status", { a: { status: "unconfirmed-template" } }, "a"],
			["a proposed tax status", { a: { taxStatus: "proposed" } }, "a"],
			[
				"a $comment saying not law",
				{ a: { $comment: "TEMPLATE for 2027" } },
				"a",
			],
			["a spec year after the latest", { a: { specYear: 2027 } }, "a"],
			["a from date after the latest", { a: { from: "2027-06" } }, "a"],
			[
				"a year key after the latest, and nothing else",
				{ years: { 2027: {} } },
				"years.2027",
			],
			["a later year's part inside it", { a: { 2027: {} } }, "a"],
			[
				"an announced part inside it",
				{ a: { b: [{ status: "announced" }] } },
				"a",
			],
			[
				"a status on a part above it",
				{ a: { status: "proposed", b: {} } },
				"a.b",
			],
		])("refuses a part with %s", (_, data, path) => {
			expect(pickNotLaw(data, path, 2026)).toBeTruthy();
		});

		it("passes the same parts when they are law", () => {
			expect(
				pickNotLaw(
					{ years: { 2026: { status: "confirmed", periods: [{}] } } },
					"years.2026.periods.0",
					2026,
				),
			).toBeNull();
		});
	});

	it("calls a confirmed file for the latest year law", () => {
		expect(
			notLaw(
				"pcb-spec-2026.json",
				{ status: "confirmed", specYear: 2026 },
				2026,
			),
		).toBeNull();
	});

	it("gives each scheme its name, plain name first, as the Salary screen does", () => {
		for (const year of YEARS)
			for (const scheme of schemes)
				expect(rules.years[year][scheme].name, `${year} ${scheme}`).toBe(
					TERMS[scheme].title,
				);
		expect(rules.years[2026].epf.name).toBe("Employees Provident Fund (EPF)");
	});

	it("gives the limits the screen's wording names: the SOCSO and EIS ceilings and where EPF rounds up", () => {
		for (const year of YEARS) {
			const y = rules.years[year];
			const facts = yearFacts(year);
			expect(y.socso.ceiling, `${year} socso`).toBe(facts.socsoCeiling);
			expect(y.eis.ceiling, `${year} eis`).toBe(facts.eisCeiling);
			expect(y.epf.aboveTable.above, `${year} epf`).toBe(
				facts.epfRoundsUpAbove,
			);
			expect(y.epf.partA.at(-1)?.to, `${year} partA`).toBe(
				y.epf.aboveTable.above,
			);
			expect(y.epf.partE.at(-1)?.to, `${year} partE`).toBe(
				y.epf.aboveTable.above,
			);
		}
	});

	it("says when LINDUNG 24 Jam began and when its opt-out closed, only in a year that includes it", () => {
		expect(rules.years[2026].socso).toMatchObject({
			includesLindung24Jam: true,
			lindung24JamFrom: "2026-06-01",
			lindung24JamOptOutClosed: "2026-08-31",
		});
		expect(rules.years[2025].socso).not.toHaveProperty("lindung24JamFrom");
		expect(rules.years[2025].socso).not.toHaveProperty(
			"lindung24JamOptOutClosed",
		);
	});

	it("explains how Petawang works out EPF above the tables, and that a payslip may differ", () => {
		const method = rules.years[2026].epf.aboveTable.method;
		for (const phrase of [
			"For a wage above RM\u00a020,000.00, the Third Schedule gives each share as a rate of the wage",
			"rounds the total up to the next ringgit",
			"It doesn't say how the total is split.",
			"rounds the employee's share up to the next ringgit and gives the employer the rest",
			"employer = total − employee",
			"So a payslip may differ by up to RM\u00a01.00.",
		])
			expect(method).toContain(phrase);
	});

	it("says PCB is Petawang's estimate, spread evenly, and what LHDN's method does differently", () => {
		const method = rules.years[2026].pcb.method;
		for (const phrase of [
			"Petawang's estimate, for a salary that is the same every month.",
			"PCB for an average month = tax for the year ÷ 12, rounded down to the sen, then rounded up to the next 5 sen, as LHDN's PCB specification rounds (§E).",
			"it deducts nothing in a month when that month's figure is under RM\u00a010.00, so at the lowest bands the tax is deducted later in the year instead.",
			"Tax relief adds up the 12 months that way.",
			"works the year out again each month",
			"takes off what has already been deducted",
			"leaves out the SOCSO and EIS relief",
			"So a payslip's PCB can differ.",
		])
			expect(method).toContain(phrase);
	});
});

describe("the build's check that no script holds a proposal (QA11-2)", () => {
	const fixtures = join(repo, "tests/fixtures/bundle");
	/** Builds one fixture as the app's build would, with the check, writing nothing. */
	const bundle = (entry: string) =>
		build({
			configFile: false,
			root: repo,
			logLevel: "silent",
			plugins: [jsonPick(repo), lawOnlyBundle()],
			build: {
				write: false,
				lib: { entry: join(fixtures, entry), formats: ["es"] },
			},
		});

	it("fails a build whose script imports a proposal, by name or through ?pick=", async () => {
		for (const entry of ["imports-proposal.ts", "picks-proposal.ts"])
			await expect(bundle(entry), entry).rejects.toThrow(
				/law-only-bundle: the app's scripts would hold a proposal, not law: .*tax-ya2027-proposed\.json \(its status/,
			);
	}, 30_000);

	it("fails a build whose script picks a part of a data file that isn't law (#45)", async () => {
		await expect(bundle("picks-2027-part.ts")).rejects.toThrow(
			/law-only-bundle: the app's scripts would hold a proposal, not law: .*socso-config\.json\?pick=years\.2027 \(years\.2027 is for 2027/,
		);
	}, 30_000);

	it("lets a build that imports only law through, so the failure is the proposal's alone", async () => {
		const output = (await bundle("imports-law.ts")) as Rollup.RollupOutput[];
		const ids = output.flatMap((o) =>
			o.output.flatMap((c) => (c.type === "chunk" ? c.moduleIds : [])),
		);
		// The law file was in the checked bundle: the check ran on a data file and passed it.
		expect(ids).toContain(join(dataDir, "pcb-spec-2026.json"));
	}, 30_000);

	it("checks a module by its file, whatever query or prefix its id carries", () => {
		const proposal = join(dataDir, "tax-ya2027-proposed.json");
		for (const id of [
			proposal,
			`${proposal}?pick=rebates`,
			`\0${proposal}?commonjs-proxy`,
		])
			expect(proposalsAmong([id]), id).toEqual([
				expect.stringMatching(/tax-ya2027-proposed\.json \(its status/),
			]);
		expect(
			proposalsAmong([
				join(dataDir, "pcb-spec-2026.json"),
				`${join(dataDir, "socso-act4-2026.json")}?pick=phases.0`,
				`${join(dataDir, "socso-config.json")}?pick=years.2026.periods.2.nonEmploymentInjury.keyDates`,
				join(dataDir, "socso-config.json"),
				join(repo, "src/education/wording.ts"),
			]),
		).toEqual([]);
		// The same mixed file, picked at its 2027 part, whatever else the id carries (#45).
		const config = join(dataDir, "socso-config.json");
		for (const id of [
			`${config}?pick=years.2027`,
			`\0${config}?pick=years.2027`,
		])
			expect(proposalsAmong([config, id]), id).toEqual([
				`${config}?pick=years.2027 (years.2027 is for 2027, after 2026)`,
			]);
	});
});

describe("/rules.schema.json", () => {
	const validate = (value: unknown) => fromJSONSchema(schema).safeParse(value);
	const changed = (change: (copy: RulesFile) => void) => {
		const copy = structuredClone(rules);
		change(copy);
		return copy;
	};

	it("validates /rules.json", () => {
		const result = validate(rules);
		expect(result.error?.issues.slice(0, 3)).toBeUndefined();
		expect(schema.$id).toBe(`${ORIGIN}/rules.schema.json`);
	});

	it.each<[string, (copy: RulesFile) => void]>([
		[
			"a field the schema doesn't describe",
			(c) => Object.assign(c, { more: 1 }),
		],
		[
			"a field in a band the schema doesn't describe",
			(c) => Object.assign(c.years[2026].eis.bands[0], { total: 1 }),
		],
		[
			"ringgit instead of sen",
			(c) => {
				c.years[2026].eis.ceiling = 6000.5;
			},
		],
		[
			"no publisher",
			(c) => {
				delete (c.years[2025].pcb as Partial<(typeof c.years)[2025]["pcb"]>)
					.publisher;
			},
		],
		["another unit", (c) => Object.assign(c, { unit: "RM" })],
		["another licence", (c) => Object.assign(c, { license: "" })],
		[
			"a year that isn't four digits",
			(c) => Object.assign(c.years, { latest: c.years[2026] }),
		],
		[
			"a year with a scheme missing",
			(c) => {
				delete (c.years[2026] as Partial<(typeof c.years)[2026]>).eis;
			},
		],
		[
			"a rate above 1",
			(c) => {
				c.years[2026].pcb.table[0].rate = 30;
			},
		],
		[
			"an unknown tax category",
			(c) => Object.assign(c.years[2026].pcb.categories, { single: 4 }),
		],
		[
			"a checked date that isn't a real day",
			(c) => {
				c.years[2026].eis.checkedOn = "2026-02-29";
			},
		],
		[
			"a source that isn't https",
			(c) => {
				c.years[2026].epf.source.url = "http://x";
			},
		],
		[
			"an open band's upper limit written as text, not null",
			(c) =>
				Object.assign(c.years[2026].eis.bands.at(-1) ?? {}, { upTo: "none" }),
		],
	])("rejects %s", (_, change) => {
		expect(validate(changed(change)).success).toBe(false);
	});
});

/** The amounts found by looking `/rules.json` up by hand, as a reader would. */
function byHand(
	r: RulesFile,
	[salary, age, year, status, children, optedOut]: number[],
) {
	const y = r.years[year];
	const inBand = <B extends { above: number; upTo: number | null }>(
		bands: B[],
	) =>
		bands.find(
			(b) => b.above < salary && (b.upTo === null || salary <= b.upTo),
		);

	let epf = { employee: 0, employer: 0 };
	if (salary > y.epf.noneUpTo && age < y.epf.ages.noneFromAge) {
		const part = age < y.epf.ages.partEFromAge ? "partA" : "partE";
		const wage = Math.max(salary, y.epf.wageFloor);
		if (wage <= y.epf.aboveTable.above) {
			const row = y.epf[part].find((r) => r.from <= wage && wage <= r.to);
			epf = { employee: row?.employee ?? NaN, employer: row?.employer ?? NaN };
		} else {
			const { employee, employer } = y.epf.aboveTable[part];
			// Whole ringgit, rounded up: rates to basis points, so no step is in floating point.
			const up = (rate: number) =>
				Math.ceil((wage * Math.round(rate * 10000)) / 1_000_000) * 100;
			const total = up(employee + employer);
			epf = { employee: up(employee), employer: total - up(employee) };
		}
	}

	const socsoBand = inBand(y.socso.bands);
	const cell =
		age < y.socso.ages.secondCategoryFromAge
			? socsoBand?.firstCategory
			: socsoBand?.secondCategory;
	const socso = {
		employee:
			(cell?.employee ?? 0) -
			(optedOut === 1 && cell && "employeeLindung24Jam" in cell
				? (cell.employeeLindung24Jam ?? 0)
				: 0),
		employer: cell?.employer ?? 0,
	};

	const eisBand =
		age >= y.eis.ages.fromAge && age < y.eis.ages.belowAge
			? inBand(y.eis.bands)
			: undefined;
	const eis = {
		employee: eisBand?.employee ?? 0,
		employer: eisBand?.employer ?? 0,
	};

	const category =
		y.pcb.categories[golden.statuses[status] as keyof typeof y.pcb.categories];
	const { reliefs } = y.pcb;
	const kids = category === 1 ? 0 : children;
	const P =
		salary * 12 -
		(Math.min(epf.employee * 12, reliefs.epfUpTo) +
			reliefs.self +
			(category === 2 ? reliefs.spouse : 0) +
			reliefs.perChild * kids);
	const whole = Math.trunc(P / 100) * 100;
	const row = y.pcb.table.filter((r) => whole > r.M).at(-1);
	const tax = row
		? Math.max(
				0,
				Math.floor(((P - row.M) * Math.round(row.rate * 10000)) / 10000) +
					row.B[`category${category}` as "category1"],
			)
		: 0;
	return [
		epf.employee,
		epf.employer,
		socso.employee,
		socso.employer,
		eis.employee,
		eis.employer,
		tax,
		// The method's rounding: ÷ 12 down to the sen, up to the next 5 sen; an average month, so
		// not zeroed under RM10 (CR443-1).
		Math.ceil(Math.floor(tax / 12) / 5) * 5,
	];
}

describe("the build's check of /rules.json against its schema", () => {
	it.each<[string, (copy: RulesFile) => void]>([
		[
			"a checked date that isn't a day",
			(c) => {
				c.years[2026].epf.checkedOn = "2026-13-45";
			},
		],
		[
			"a checked date written out",
			(c) => {
				c.years[2025].pcb.checkedOn = "24 Oct 2026";
			},
		],
		[
			"a source that isn't https",
			(c) => {
				c.years[2026].socso.source.url = "http://www.perkeso.gov.my/";
			},
		],
	])("fails the build for %s", async (_, change) => {
		const { module } = await loadRules();
		const bad = structuredClone(module.rulesFile());
		change(bad as RulesFile);
		expect(() =>
			answerFileContents(PAGES, { ...module, rulesFile: () => bad }, true),
		).toThrow(/doesn't match its schema/);
		// The same path passes the real file.
		expect(() => answerFileContents(PAGES, module, true)).not.toThrow();
	});
});

describe("the golden cases, looked up in /rules.json by hand", () => {
	const cases = golden.cases as [number[], number[]][];

	it("checks the cases the issue names, with the statuses it reads", () => {
		const salaries = new Set(cases.map(([input]) => input[0]));
		for (const salary of [170000, 500000, 600001, 2000001, 10000000])
			expect(salaries.has(salary), String(salary)).toBe(true);
		expect(new Set(cases.map(([input]) => input[3])).size).toBe(
			golden.statuses.length,
		);
		expect(golden.outputs.slice(0, 8)).toEqual([
			"epfEmployee",
			"epfEmployer",
			"socsoEmployee",
			"socsoEmployer",
			"eisEmployee",
			"eisEmployer",
			"annualTax",
			"pcb",
		]);
	});

	it("give the calculator's EPF, SOCSO, EIS and PCB in every case", () => {
		const mismatches = cases.flatMap(([input, expected]) => {
			const found = byHand(rules, input);
			return found.every((v, i) => v === expected[i])
				? []
				: [`${JSON.stringify(input)}: ${found} vs ${expected.slice(0, 8)}`];
		});
		expect(mismatches.slice(0, 5)).toEqual([]);
		expect(cases.length).toBeGreaterThan(4000);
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

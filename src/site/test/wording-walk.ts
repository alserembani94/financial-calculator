// Tests only (#110): each wording module in Malay so far, beside its English one, walked whole:
// every string, and what every function returns for sample values, by path. The Malay copy test
// (src/site/malay-wording.test.ts) and a Malay screen's "no English" check read it. #111 and #112
// add their modules to `MODULES` and their functions' samples to `SAMPLES`.

import { createElement } from "react";
import {
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	LATEST_YEAR,
	type Options,
	type SourceId,
	YEARS,
} from "#/breakdown";
import * as salaryEn from "#/salary/wording";
import * as salaryMs from "#/salary/wording.ms";
import * as siteEn from "../wording";
import * as siteMs from "../wording.ms";

/** Each wording module in Malay so far, beside its English one. */
export const MODULES = {
	site: [siteEn, siteMs],
	salary: [salaryEn, salaryMs],
} as const;

// Sample values for every function, by its path, each under a label: enough to reach each wording
// branch. A function with no samples fails the walk, so a new one can't go unchecked.
const DETAILS: Record<string, Details> = {
	base: { salary: 500000, age: 30, status: "single", children: 0 },
	married: {
		salary: 500000,
		age: 30,
		status: "married-spouse-working",
		children: 2,
	},
	floor: { salary: 120000, age: 30, status: "single", children: 0 },
	high: { salary: 2500000, age: 30, status: "single", children: 0 },
	ceiling: { salary: 700000, age: 30, status: "single", children: 0 },
	lowTax: { salary: 200000, age: 30, status: "single", children: 0 },
	under18: { salary: 200000, age: 16, status: "single", children: 0 },
	age60: { salary: 700000, age: 62, status: "single", children: 0 },
	age75: { salary: 500000, age: 76, status: "single", children: 0 },
};
const OPTIONS: Record<string, Options> = {
	latest: DEFAULT_OPTIONS,
	noSkbbk: { ...DEFAULT_OPTIONS, skbbk: false },
	y2025: { ...DEFAULT_OPTIONS, year: 2025 },
};
const CASES = Object.entries(DETAILS).flatMap(([d, details]) =>
	Object.entries(OPTIONS).map(
		([o, options]) =>
			[`${d}-${o}`, breakdown(details, options), options] as const,
	),
);
const byCase = (args: (b: (typeof CASES)[number]) => unknown[]) =>
	Object.fromEntries(CASES.map((c) => [c[0], args(c)]));
const STATUSES = Object.keys(salaryEn.STATUS_LABEL) as Array<
	keyof typeof salaryEn.STATUS_LABEL
>;
const SOURCE_IDS: SourceId[] = ["epf", "perkeso", "lhdn", "ppz"];
const link = (text: string) => createElement("a", { href: "/x" }, text);

export const SAMPLES: Record<string, Record<string, unknown[]>> = {
	"site.FOOTER.line": {
		four: [[link("a"), link("b"), link("c"), link("d")]],
		two: [[link("a"), link("b")]],
	},
	"site.CONTROLS.increase": { field: ["Field"] },
	"site.CONTROLS.decrease": { field: ["Field"] },
	"site.CONTROLS.underShare": { share: ["0.1%"] },
	"site.REACT_ARIA.@react-aria/numberfield.increase": {
		field: [{ fieldLabel: "Field" }],
	},
	"site.REACT_ARIA.@react-aria/numberfield.decrease": {
		field: [{ fieldLabel: "Field" }],
	},
	"site.sourceTitle": Object.fromEntries(
		SOURCE_IDS.flatMap((id) => YEARS.map((y) => [`${id}-${y}`, [id, y]])),
	),
	"site.sourcePublisher": Object.fromEntries(
		SOURCE_IDS.map((id) => [id, [id]]),
	),
	"salary.salaryError": {
		required: [["salary-required"]],
		below: [["salary-below-minimum"]],
		over: [["salary-over-max"]],
	},
	"salary.ageError": {
		required: [["age-required"]],
		range: [["age-out-of-range"]],
	},
	"salary.outOfDate": {
		both: [true, true],
		salary: [true, false],
		age: [false, true],
	},
	"salary.summary": Object.fromEntries(
		STATUSES.flatMap((s) =>
			[0, 1, 2].map((n) => [`${s}-${n}`, [500000, 30, s, n]]),
		),
	),
	"salary.percent": { share: [426820, 500000] },
	"salary.takeHomeSecondLine": Object.fromEntries(
		STATUSES.flatMap((s) =>
			[0, 1, 2].flatMap((n) =>
				Object.entries(OPTIONS).map(([o, options]) => [
					`${s}-${n}-${o}`,
					[s, n, options],
				]),
			),
		),
	),
	"salary.yearButton": { year: [2026] },
	"salary.yearHelp": {
		latest: [LATEST_YEAR],
		next: [LATEST_YEAR + 1],
	},
	"salary.epfBasis": byCase(([, b, o]) => [b, o.year]),
	"salary.socsoBasis": byCase(([, b, o]) => [b, o]),
	"salary.eisBasis": byCase(([, b, o]) => [b, o.year]),
	"salary.pcbBasis": byCase(([, b]) => [b]),
	"salary.notes": byCase(([, b, o]) => [b, o, LATEST_YEAR + 1]),
	"salary.zakatNoneBasis": { none: [1000000, 2000000, 2026] },
	"salary.DETAILS.savedOn": { day: ["2026-06-05"] },
	"salary.BREAKDOWN.share": { share: [426820, 500000] },
	"salary.BREAKDOWN.employer.intoEpf": { epf: [120000, 55000, 65000] },
	"salary.BREAKDOWN.employer.totalCost": { cost: [573450] },
	"salary.BREAKDOWN.working.rules": { year: [2025] },
	"salary.BREAKDOWN.working.epfRounding": { gap: [100] },
	"salary.EMPTY.explanation": { year: [2026] },
	"salary.SALARY_CARD.body": { epf: [110000] },
};

const isElement = (value: object) => "$$typeof" in value;
/** A note's id (`notes`): a key the screen reads, not words. */
export const isId = (path: string) => /^salary\.notes\(.*\.id$/.test(path);

/** Every string in a module, by its path: in objects and arrays, and in what functions return. */
export function strings(module: object, root: string): Map<string, string> {
	const out = new Map<string, string>();
	const walk = (value: unknown, path: string, samplePath: string) => {
		if (typeof value === "string") out.set(path, value);
		else if (typeof value === "function") {
			const samples = SAMPLES[samplePath];
			if (!samples) throw new Error(`No samples for ${samplePath}`);
			for (const [label, args] of Object.entries(samples))
				walk(value(...args), `${path}(${label})`, `${samplePath}()`);
		} else if (Array.isArray(value))
			value.forEach((v, i) => {
				walk(v, `${path}[${i}]`, samplePath);
			});
		else if (value !== null && typeof value === "object" && !isElement(value))
			for (const [key, inner] of Object.entries(value))
				walk(inner, `${path}.${key}`, `${samplePath}.${key}`);
	};
	walk(module, root, root);
	return out;
}

export const pairs = Object.entries(MODULES).map(
	([name, [en, ms]]) => [name, strings(en, name), strings(ms, name)] as const,
);

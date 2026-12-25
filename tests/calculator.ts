// The one place the tests choose what to test: the app's calculator in src/breakdown.
// The scheme tests call its rules directly. The breakdown tests describe a case in one object
// (the research script's shape); `breakdown` below maps it onto the app's interface,
// breakdown(details, options), and back to the figures the tests compare.

import {
	breakdown as appBreakdown,
	type MaritalStatus,
	type OtherPay,
	type Year,
} from "../src/breakdown";
import {
	annualTax,
	type Contribution,
	eis,
	epf,
	reliefs,
	socso,
	zakatAnnual,
} from "../src/breakdown/rules";

export interface BreakdownInput {
	salary: number;
	otherPay?: readonly OtherPay[];
	age: number;
	year: Year;
	status?: MaritalStatus;
	/** Children under 18. Ignored for "single". */
	children?: number;
	/** Opted out of LINDUNG 24 Jam (SKBBK). Has no effect in 2025. */
	skbbkOptedOut?: boolean;
	/** Adds the zakat working (information only, never deducted). */
	zakat?: { wifeDeduction?: boolean };
}

export interface Breakdown {
	epf: Contribution;
	socso: Contribution;
	eis: Contribution;
	annualTax: number;
	pcb: number;
	takeHome: number;
	employerCost: number;
	intoEpf: number;
	zakat?: {
		annual: number;
		monthly: number;
		leftAfterZakat: number;
		rebate: number;
		notRefunded: number;
	};
}

function breakdown(input: BreakdownInput): Breakdown {
	const r = appBreakdown(
		{
			salary: input.salary,
			otherPay: input.otherPay ?? [],
			age: input.age,
			status: input.status ?? "single",
			children: input.children ?? 0,
		},
		{
			year: input.year,
			skbbk: !input.skbbkOptedOut,
			zakat: input.zakat !== undefined,
			wifeDeduction: input.zakat?.wifeDeduction ?? false,
		},
	);
	const pair = (c: Contribution) => ({
		employee: c.employee,
		employer: c.employer,
	});
	return {
		epf: pair(r.epf),
		socso: pair(r.socso),
		eis: pair(r.eis),
		annualTax: r.pcb.annualTax,
		pcb: r.pcb.amount,
		takeHome: r.takeHome,
		employerCost: r.employerCost,
		intoEpf: r.intoEpf,
		...(r.zakat
			? {
					zakat: {
						annual: r.zakat.annual,
						monthly: r.zakat.monthly,
						leftAfterZakat: r.zakat.leftAfterZakat,
						rebate: r.zakat.rebate,
						notRefunded: r.zakat.notRefunded,
					},
				}
			: {}),
	};
}

export const calculator = {
	epf,
	socso,
	eis,
	reliefs,
	annualTax,
	zakatAnnual,
	breakdown,
};

export { rm } from "../src/breakdown/money";
export type { MaritalStatus, Year };

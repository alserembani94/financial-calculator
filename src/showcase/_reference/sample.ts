// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// Sample figures for the showcase only. The breakdown and zakat figures come from the
// reference implementation in tests/reference (RM 5,000, age 28, single, 2026 rules).
// The savings, commitments and projection figures are made up to show the design.

const money = new Intl.NumberFormat("en-MY", {
	style: "currency",
	currency: "MYR",
});
const wholeMoney = new Intl.NumberFormat("en-MY", {
	style: "currency",
	currency: "MYR",
	maximumFractionDigits: 0,
});

/** "RM 4,268.20": prefix, no-break space, thousands commas, two decimals. */
export const rm = (n: number) => money.format(n);
/** "RM 390,000": for projections and benchmarks, where sen are false precision. */
export const rm0 = (n: number) => wholeMoney.format(n);
export const pct = (n: number) => `${Number(n.toFixed(1))}%`;

export const gross = 5000;

export type Scheme = "epf" | "socso" | "eis" | "pcb";

export const deductions: {
	id: Scheme;
	name: string;
	short: string;
	basis: string;
	amount: number;
}[] = [
	{
		id: "epf",
		name: "Employees Provident Fund (EPF)",
		short: "EPF",
		basis: "11% of RM 5,000.00",
		amount: 550,
	},
	{
		id: "socso",
		name: "Social security (SOCSO)",
		short: "SOCSO",
		basis: "From PERKESO's table, including LINDUNG 24 Jam",
		amount: 61.9,
	},
	{
		id: "eis",
		name: "Employment Insurance (EIS)",
		short: "EIS",
		basis: "From PERKESO's EIS table",
		amount: 9.9,
	},
	{
		id: "pcb",
		name: "Income tax (PCB)",
		short: "PCB",
		basis: "Your yearly tax of RM 1,320.00, spread over 12 months",
		amount: 110,
	},
];

export const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0);
export const takeHome = gross - totalDeductions;

export const employer = [
	{ name: "EPF", you: 550, employer: 650 },
	{ name: "SOCSO", you: 61.9, employer: 86.65 },
	{ name: "EIS", you: 9.9, employer: 9.9 },
];
export const employerCost =
	gross + employer.reduce((sum, r) => sum + r.employer, 0);

export const zakat = { annual: 1035, monthly: 86.25, leftAfter: 4181.95 };

export const commitments = [
	{ name: "Education loan", detail: "Until March 2031", amount: 250 },
	{ name: "Car loan", detail: "Until August 2030", amount: 780 },
	{ name: "Phone instalment", detail: "Until June 2027", amount: 120 },
];
export const totalCommitments = commitments.reduce(
	(sum, c) => sum + c.amount,
	0,
);
export const dsr = (totalCommitments / takeHome) * 100;

export const epfBalance = 24500;
export const epfBasicAt30 = 26300;
export const emergencySavings = 3200;

/** EPF projection in today's ringgit, three dividend scenarios. */
export const projection = [
	{ age: 30, low: 24500, mid: 24500, high: 24500, basic: 26300 },
	{ age: 35, low: 102400, mid: 105600, high: 108200, basic: 48000 },
	{ age: 40, low: 190000, mid: 201100, high: 210500, basic: 74000 },
	{ age: 45, low: 288500, mid: 313400, high: 335200, basic: 108000 },
	{ age: 50, low: 398800, mid: 445100, high: 486800, basic: 150000 },
	{ age: 55, low: 522400, mid: 599400, high: 670800, basic: 205000 },
	{ age: 60, low: 660600, mid: 779600, high: 893700, basic: 270000 },
];

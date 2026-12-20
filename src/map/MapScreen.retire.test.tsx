// Your map's EPF retirement savings tile (#421), in English: every expected word typed from spec
// #415, the owner's Q18 and Your map's copy (#64), never imported from the wording modules.

import { vi } from "vitest";
import { mapRetireCases } from "./test/retire-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

const basic = (line: string) =>
	`EPF sets Basic Savings as the amount for a basic retirement: ${line}`;

mapRetireCases({
	prefix: "",
	title: "EPF retirement savings",
	unit: "at 60",
	about: {
		under55:
			"Akaun Persaraan only, at the median dividend, in today's ringgit.",
		from55:
			"Akaun 55 and Akaun Emas only, at the median dividend, in today's ringgit.",
	},
	range: (low, high) =>
		`Between ${low} and ${high}, from the lowest to the highest dividend.`,
	signal: {
		above: "Above EPF's Basic Savings at 60 in all three scenarios",
		below: "Below EPF's Basic Savings at 60 in all three scenarios",
		depends: "Above or below EPF's Basic Savings at 60, depending on dividends",
	},
	basic: {
		y2026: basic("RM 270,000 at 60 in 2026, rising to RM 390,000 by 2030."),
		y2029: basic("RM 360,000 at 60 in 2029, rising to RM 390,000 by 2030."),
		y2030: basic("RM 390,000 at 60 in 2030."),
		y2031: basic("RM 390,000 at 60, EPF's latest published figure, for 2030."),
	},
	source: (year) =>
		`Source: EPF, Retirement Income Adequacy, ${year}. Checked 5 November 2026.`,
	estimate:
		"This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ.",
	curve: (age, now, at60, basic) =>
		`Your EPF retirement savings from ${now} now, at ${age}, to about ${at60} at 60 at the median dividend. The dashed line is EPF's Basic Savings at 60, ${basic}.`,
	allAccounts: {
		higher:
			"What you own counts every EPF account, so its EPF figure is higher.",
		different:
			"What you own counts every EPF account, at the retirement age it uses, so its EPF figure is different.",
	},
	noSalary:
		"Add your salary to see where your EPF retirement savings could be at 60.",
	promptEpf: "Add your EPF savings on What you own to see this.",
	sixtyOrOver: {
		from60:
			"No projection from 60: EPF's tiers are measured at 60. From 60 you pay no EPF and your employer pays 4%.",
		from75:
			"No projection from 60: EPF's tiers are measured at 60. From 75 no EPF is paid.",
	},
	see: {
		simulator: "See the Simulator",
		whatYouOwn: "See What you own",
		salary: "See Salary",
	},
	simulatorYourMap:
		/^EPF's benchmarks are set against EPF retirement savings, as on Your map: Akaun Persaraan only, on EPF's own assumptions\. At 60 that's between RM [\d,]+ and RM [\d,]+\.$/,
	field: "Akaun Persaraan now",
	dividends: "Dividends for",
});

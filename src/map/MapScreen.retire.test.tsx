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
	to: "to",
	about: {
		under55:
			"Akaun Persaraan only, from EPF's lowest to highest dividend for conventional savings, in today's ringgit.",
		from55:
			"Akaun 55 and Akaun Emas only, from EPF's lowest to highest dividend for conventional savings, in today's ringgit.",
		syariah:
			"Akaun Persaraan only, from EPF's lowest to highest dividend for Syariah savings, in today's ringgit.",
	},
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
	estimateShort: "This is an estimate, not a prediction.",
	assumptions: {
		conventional:
			"Assumes your salary of RM 5,000.00 a month rises only with prices; EPF's 2026 contribution rates, 75% to Akaun Persaraan until 55, then all to Akaun Emas; dividends of 5.20% to 6.90%, EPF's lowest and highest for conventional savings, 2016 to 2025; prices rising 1.8% a year, DOSM's average, 2016 to 2025. Source: EPF, Dividend rates, 2016 to 2025. Checked 7 December 2026. Source: DOSM, Consumer Price Index, 2016 to 2025. Checked 7 December 2026.",
		syariah:
			"Assumes your salary of RM 5,000.00 a month rises only with prices; EPF's 2026 contribution rates, 75% to Akaun Persaraan until 55, then all to Akaun Emas; dividends of 4.75% to 6.40%, EPF's lowest and highest for Syariah savings, 2017 to 2025; prices rising 1.8% a year, DOSM's average, 2016 to 2025. Source: EPF, Dividend rates for Syariah savings, 2017 to 2025. Checked 7 December 2026. Source: DOSM, Consumer Price Index, 2016 to 2025. Checked 7 December 2026.",
	},
	curve: (age, now, at60, basic) =>
		`Your EPF retirement savings from ${now} now, at ${age}, to about ${at60} at 60 at the median dividend. The dashed line is EPF's Basic Savings at 60, ${basic}.`,
	allAccounts:
		"What you own shows a different EPF figure: it counts every EPF account and uses the retirement age and entries there.",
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

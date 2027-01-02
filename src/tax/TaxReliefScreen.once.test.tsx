// Zakat paid once on Tax relief (#656), in English. The cases are ./test/once-cases.tsx.

import { vi } from "vitest";
import { onceCases } from "./test/once-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

onceCases({
	path: "/tax-relief",
	add: "Add a relief",
	save: "Save",
	saveChanges: "Save changes",
	amount: (year) => `Paid in ${year}`,
	errorKind: "Please choose what kind",
	errorEmpty: "Please enter the amount",
	zakat: "Zakat",
	zakatQuestion: "How is it paid?",
	zakatPayroll: "Through my employer (from my salary or Form TP1)",
	tile: "Zakat paid once",
	hint: "Such as fitrah, savings or EPF withdrawal zakat",
	regular:
		"Do you pay this every month or year? Add it in Commitments instead.",
	which: "Which kind of zakat?",
	kinds: [
		"Fitrah",
		"Savings (wang simpanan)",
		"Gold (emas)",
		"Shares and investments (saham)",
		"Digital assets (aset digital)",
		"Business (perniagaan)",
		"EPF withdrawal (KWSP)",
		"Arrears (qadha)",
		"ASNB Class B zakat",
		"Other zakat",
	],
	asnbHint:
		"Use the year on the receipt. ASB's zakat for 2026 was taken on 1 January 2027, so it counts in 2027.",
	kwsp: "KWSP gives a receipt for zakat it takes from your Simpanan Shariah dividend, but we found no official statement that it lowers your tax, so it isn't counted here.",
	tabungHaji:
		"Tabung Haji pays zakat before sharing its profit. We found no official statement that you can claim it, so it isn't counted here.",
	cardRow:
		'EPF withdrawal (KWSP) Through my employer (from my salary or Form TP1) Added under "Paid in 2026" RM 600.00',
	otherHint:
		"Such as silver, crops or livestock. Sedekah, wakaf, fidyah and kaffarah aren't zakat, so they don't go here.",
});

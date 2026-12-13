// The picker notes' registers (#309): each at the final address the source check found
// (what-you-own-source-check.md §11 and row 21), typed here, never one that redirects; and each the
// same register as the guide's "Where to check" for its kind.

import { describe, expect, it } from "vitest";
import { KIND_SOURCES } from "#/guides/savings-kinds";
import { KINDS } from "./index";
import { REGISTERS } from "./registers";

const FINAL = [
	"https://www.bnm.gov.my/directories/",
	"https://www.ppa.my/prs-fund/list-of-schemes-funds/prs-providers/",
	"https://www.sc.com.my/investment-checker",
	"https://www.sc.com.my/investor-alert-list",
];
/** The addresses that now redirect to the first two. */
const REDIRECTING = [
	"https://www.bnm.gov.my/list-of-regulatees",
	"https://www.ppa.my/prs-providers/",
];

describe("the picker notes' registers (#309)", () => {
	it("are the kinds copy §9 gives a check line, each at its final address in both languages", () => {
		expect(
			Object.fromEntries(
				KINDS.flatMap((kind) => {
					const register = REGISTERS[kind];
					return register ? [[kind, register.href]] : [];
				}),
			),
		).toEqual({
			bank: { en: FINAL[0], ms: FINAL[0] },
			prs: { en: FINAL[1], ms: FINAL[1] },
			unittrust: { en: FINAL[2], ms: FINAL[2] },
			shares: { en: FINAL[2], ms: FINAL[2] },
			otherinvest: { en: FINAL[3], ms: FINAL[3] },
		});
		for (const register of Object.values(REGISTERS))
			for (const href of Object.values(register?.href ?? {})) {
				expect(FINAL).toContain(href);
				expect(REDIRECTING).not.toContain(href);
			}
	});

	it("are the guide's own registers for the same kinds", () => {
		for (const [kind, register] of Object.entries(REGISTERS))
			expect(KIND_SOURCES[kind as keyof typeof KIND_SOURCES].check).toBe(
				register,
			);
	});
});

// The picker notes' registers (#309): each at the final address the source check found
// (what-you-own-source-check.md §11 and row 21), typed here, never one that redirects; exactly the
// guide's "Where to check" registers, kind for kind (CR309-2); and each with its words in both
// languages, so a note never shows a register without its line (CR309-5).

import { describe, expect, it } from "vitest";
import { KIND_SOURCES } from "#/guides/savings-kinds";
import type { KindWords } from "#/guides/wording";
import * as guideEn from "#/guides/wording";
import * as guideMs from "#/guides/wording.ms";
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
	it("are the kinds the guide gives a check line, each at its final address in both languages", () => {
		expect(
			Object.fromEntries(
				KINDS.flatMap((kind) => {
					const register = REGISTERS[kind];
					return register ? [[kind, register.href]] : [];
				}),
			),
		).toEqual({
			bank: { en: FINAL[0], ms: FINAL[0] },
			fd: { en: FINAL[0], ms: FINAL[0] },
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

	it("are exactly the guide's own registers, kind for kind, both ways", () => {
		const guide = Object.fromEntries(
			Object.entries(KIND_SOURCES).flatMap(([kind, { check }]) =>
				check ? [[kind, check]] : [],
			),
		);
		expect(REGISTERS).toEqual(guide);
		for (const [kind, register] of Object.entries(guide))
			expect(REGISTERS[kind as keyof typeof REGISTERS]).toBe(register);
	});

	it("each have the guide's check line in both languages, and no kind without one has a line", () => {
		for (const kind of KINDS)
			for (const { SAVINGS } of [guideEn, guideMs]) {
				const { check }: KindWords = SAVINGS.kinds[kind];
				if (REGISTERS[kind]) {
					expect(check?.text, `${kind}`).toBeTruthy();
					expect(check?.link, `${kind}`).toBeTruthy();
				} else expect(check, `${kind}`).toBeUndefined();
			}
	});
});

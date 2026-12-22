// What a relief's form holds, checks and saves (#498), without the form: the screen's tests cover
// how it's shown.

import { describe, expect, it } from "vitest";
import {
	asksFirst,
	donationLimit,
	firstWrong,
	openingRelief,
	type ReliefTyped,
	reliefEntry,
	reliefProblems,
	spouseNote,
} from "./relief-form";
import { type Relief, reliefsFor } from "./reliefs";
import type { PaidEntry } from "./storage";

const RELIEFS = reliefsFor(2026);
const relief = (matches: (each: Relief) => boolean) => {
	const found = RELIEFS.find(matches);
	if (!found) throw new Error("No such relief in 2026");
	return found;
};
const donations = relief(({ id }) => id === "donations");
const withKinds = relief(({ kinds }) => kinds.length > 0);
const yes = relief(({ input }) => input === "yesNo");

const check = (each: Relief, part: Partial<ReliefTyped> = {}) => {
	const typed = { ...openingRelief(each, undefined), ...part };
	return {
		wrong: firstWrong(reliefProblems(each, typed)),
		entry: reliefEntry(each, typed),
	};
};

describe("a relief's form on Tax relief (#498)", () => {
	it("never asks both a donation's choice and a kind", () => {
		for (const { input, kinds, choices } of RELIEFS)
			expect(input === "donation" ? kinds : choices).toEqual([]);
	});

	it("asks a donation's choice, then the amount", () => {
		const donation = donations.choices[0].id;
		expect(asksFirst(donations)).toBe("donation");
		expect(check(donations).wrong).toBe("donation");
		expect(check(donations, { donation }).wrong).toBe("amount");
		expect(check(donations, { donation, amount: 100, name: " A " })).toEqual({
			wrong: undefined,
			entry: { amount: 100, name: "A", donation },
		});
	});

	it("asks a relief's kind, then the amount", () => {
		const kind = withKinds.kinds[0].id;
		expect(asksFirst(withKinds)).toBe("kind");
		expect(check(withKinds).wrong).toBe("kind");
		expect(check(withKinds, { kind, amount: 100 }).entry).toEqual({
			amount: 100,
			name: "",
			kind,
		});
	});

	it("asks again a kind the relief no longer has", () => {
		const entry = {
			id: 1,
			relief: withKinds.id,
			amount: 100,
			name: "",
			kind: "gone",
		} as unknown as PaidEntry;
		expect(openingRelief(withKinds, entry)).toMatchObject({
			amount: 100,
			kind: null,
		});
	});

	it("saves a yes as the year's fixed amount, with nothing to type", () => {
		expect(asksFirst(yes)).toBeNull();
		expect(check(yes)).toEqual({
			wrong: undefined,
			entry: { amount: yes.cap, name: "" },
		});
	});

	it("says what Salary's spouse relief means for alimony and a disabled spouse", () => {
		const alimony = relief(({ id }) => id === "alimony");
		const disabledSpouse = relief(({ id }) => id === "disabledSpouse");
		expect(spouseNote(alimony, null)).toBeNull();
		expect(spouseNote(alimony, 0)).toBeNull();
		expect(spouseNote(alimony, 400_000)).toBe("shares-limit");
		expect(spouseNote(disabledSpouse, 0)).toBe("not-applied");
		expect(spouseNote(disabledSpouse, 400_000)).toBeNull();
		expect(spouseNote(donations, 0)).toBeNull();
	});

	it("rounds a donation's limit down to the sen", () => {
		expect(donationLimit(1_234_567, 1_000)).toBe(123_456);
	});
});

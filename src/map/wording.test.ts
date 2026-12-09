// The chart's tier labels in short form (#64 W4), at the edges of "k" and "m", and in Malay (#112);
// the Malay Basic Savings line's three wordings (QA112-2).

import { describe, expect, it } from "vitest";
import { formatRinggit } from "#/design-system";
import {
	basicSavingsFor,
	LAST_PUBLISHED_BASIC_SAVINGS,
} from "#/projection/data";
import { CHART } from "./wording";
import * as ms from "./wording.ms";

const rm = (ringgit: number) => Math.round(ringgit * 100);

describe("CHART.tiers: short forms", () => {
	it.each([
		[270_000, "Basic RM 270k"],
		[999_000, "Basic RM 999k"],
		[999_950, "Basic RM 1m"],
		[999_999.99, "Basic RM 1m"],
		[1_000_000, "Basic RM 1m"],
		[1_300_000, "Basic RM 1.3m"],
		[1_250_000, "Basic RM 1.25m"],
	])("RM%d reads %s", (ringgit, label) => {
		expect(CHART.tiers.basic(rm(ringgit))).toBe(label);
	});
});

describe("CHART.tiers in Malay: ribu and juta, at the same edges (#112)", () => {
	it.each([
		[270_000, "Asas RM 270 ribu"],
		[999_000, "Asas RM 999 ribu"],
		[999_950, "Asas RM 1 juta"],
		[999_999.99, "Asas RM 1 juta"],
		[1_000_000, "Asas RM 1 juta"],
		[1_300_000, "Asas RM 1.3 juta"],
		[1_250_000, "Asas RM 1.25 juta"],
	])("RM%d reads %s", (ringgit, label) => {
		// No-break spaces inside the amount, so only the space after the name can wrap.
		expect(ms.CHART.tiers.basic(rm(ringgit))).toBe(
			label.replace(/ (?=\d|ribu|juta)/g, "\u00a0"),
		);
	});
});

describe("basicSavingsLine in Malay: each of its three wordings (#112, QA112-2)", () => {
	const last = LAST_PUBLISHED_BASIC_SAVINGS;
	const whole = (sen: number) => formatRinggit(sen, { whole: true });
	const lead =
		"KWSP menetapkan Simpanan Asas sebagai jumlah untuk persaraan asas";

	it("says when the figure is KWSP's latest published one, after its last year", () => {
		const basic = basicSavingsFor(last.year + 1);
		expect(basic.latestPublished).toBe(true);
		expect(ms.basicSavingsLine(basic, last)).toBe(
			`${lead}: ${whole(basic.amount)} pada umur 60, iaitu angka terbaharu yang diterbitkan oleh KWSP, bagi tahun ${basic.year}.`,
		);
	});

	it("says what it rises to before the last year, and nothing more in it", () => {
		const first = basicSavingsFor(2026);
		expect(ms.basicSavingsLine(first, last)).toBe(
			`${lead}: ${whole(first.amount)} pada umur 60 bagi tahun 2026, dan meningkat kepada ${whole(last.amount)} menjelang ${last.year}.`,
		);
		expect(ms.basicSavingsLine(last, last)).toBe(
			`${lead}: ${whole(last.amount)} pada umur 60 bagi tahun ${last.year}.`,
		);
	});
});

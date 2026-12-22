// The Malay Basic Savings line's three wordings (#112).

import { describe, expect, it } from "vitest";
import { formatRinggit } from "#/design-system";
import {
	basicSavingsFor,
	LAST_PUBLISHED_BASIC_SAVINGS,
} from "#/projection/data";
import * as ms from "./wording.ms";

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

// The chart's tier labels in short form (#64 W4), at the edges of "k" and "m".

import { describe, expect, it } from "vitest";
import { CHART } from "./wording";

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

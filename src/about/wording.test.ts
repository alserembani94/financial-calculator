// The golden-case count in /about's words is the defined count, whatever it is: a typed number
// would pass the page's own test only while it happens to match the fixture (#39).

import { describe, expect, it, vi } from "vitest";

vi.mock("./golden", () => ({ GOLDEN_CASES: 12345 }));

describe("the golden-case sentence", () => {
	it("says the count it's given, written as people read it", async () => {
		const { ABOUT_TEXT } = await import("./wording");
		expect(ABOUT_TEXT.how.checked).toContain(
			"checked against 12,345 worked cases",
		);
	});
});

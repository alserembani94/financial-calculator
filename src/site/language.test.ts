import { describe, expect, it } from "vitest";
import { formatDate, LOCALE } from "./language";

describe("formatDate", () => {
	it("writes a day out in English as the pages always have", () => {
		expect(formatDate("2026-12-07", "en")).toBe("7 December 2026");
		expect(formatDate("2026-06-01", "en")).toBe("1 June 2026");
		expect(formatDate("2025-10-01", "en")).toBe("1 October 2025");
		expect(formatDate("2024-02-29", "en")).toBe("29 February 2024");
	});

	it("writes the same day in Malay with Malay month names", () => {
		expect(formatDate("2026-12-07", "ms")).toBe("7 Disember 2026");
		expect(formatDate("2026-08-31", "ms")).toBe("31 Ogos 2026");
	});

	// The three formatters it replaced used en-GB. en-MY must read the same on every day, or the
	// switch to the page language's code would change what the English pages show.
	it("reads exactly as the en-GB formatters it replaced, on every day from 2024 to 2030", () => {
		const enGb = new Intl.DateTimeFormat("en-GB", {
			day: "numeric",
			month: "long",
			year: "numeric",
			timeZone: "UTC",
		});
		const differ: string[] = [];
		for (
			let t = Date.UTC(2024, 0, 1);
			t <= Date.UTC(2030, 11, 31);
			t += 864e5
		) {
			const iso = new Date(t).toISOString().slice(0, 10);
			if (formatDate(iso, "en") !== enGb.format(new Date(t))) differ.push(iso);
		}
		expect(differ).toEqual([]);
	});

	// Node reads TZ again when it changes, so each zone is the device's for the call.
	it.each(["Pacific/Pago_Pago", "Pacific/Kiritimati", "Asia/Kuala_Lumpur"])(
		"keeps the calendar day on a device in %s",
		(zone) => {
			const before = process.env.TZ;
			process.env.TZ = zone;
			try {
				expect(formatDate("2026-01-01", "en")).toBe("1 January 2026");
				expect(formatDate("2026-12-31", "en")).toBe("31 December 2026");
			} finally {
				if (before === undefined) delete process.env.TZ;
				else process.env.TZ = before;
			}
		},
	);

	it("uses the page codes the setup decided (#81)", () => {
		expect(LOCALE).toEqual({ en: "en-MY", ms: "ms-MY" });
	});
});

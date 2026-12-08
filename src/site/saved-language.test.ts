// The saved language (#109): one key in local storage, written by the switch, read only by `/`'s
// script through `homeAddress`, which falls back to English for anything but a Malay choice.

import { afterEach, describe, expect, it, vi } from "vitest";
import { pageHref } from "./language";
import { homeAddress, LANGUAGE_KEY, saveLanguage } from "./saved-language";

afterEach(() => {
	localStorage.clear();
	vi.restoreAllMocks();
});

describe("homeAddress", () => {
	it("sends a saved Malay choice to the Malay Salary page", () => {
		expect(homeAddress(() => "ms")).toBe("/ms/salary");
		expect(homeAddress(() => "ms")).toBe(pageHref("ms", "/salary"));
	});

	it.each([
		["nothing saved", null],
		["English", "en"],
		["an empty value", ""],
		["another case", "MS"],
		["a locale code", "ms-MY"],
		["spaces", " ms"],
		["JSON", '"ms"'],
		["a path", "/ms/salary"],
		["a site elsewhere", "//evil.example"],
		["a script", "javascript:alert(1)"],
	])("sends %s to the English Salary page", (_, saved) => {
		expect(homeAddress(() => saved)).toBe("/salary");
		expect(homeAddress(() => saved)).toBe(pageHref("en", "/salary"));
	});

	it("sends a person to English when storage throws", () => {
		expect(
			homeAddress(() => {
				throw new DOMException("blocked", "SecurityError");
			}),
		).toBe("/salary");
	});

	it("reads storage once", () => {
		const read = vi.fn(() => "ms");
		homeAddress(read);
		expect(read).toHaveBeenCalledTimes(1);
	});
});

describe("saveLanguage", () => {
	it("keeps the choice under one key, named like the site's others", () => {
		expect(LANGUAGE_KEY).toBe("petawang-language");
		saveLanguage("ms");
		expect({ ...localStorage }).toEqual({ [LANGUAGE_KEY]: "ms" });
		saveLanguage("en");
		expect({ ...localStorage }).toEqual({ [LANGUAGE_KEY]: "en" });
		// What it saves, `/` reads.
		expect(homeAddress(() => localStorage.getItem(LANGUAGE_KEY))).toBe(
			"/salary",
		);
		saveLanguage("ms");
		expect(homeAddress(() => localStorage.getItem(LANGUAGE_KEY))).toBe(
			"/ms/salary",
		);
	});

	it("throws nothing when storage is blocked or full", () => {
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new DOMException("full", "QuotaExceededError");
		});
		expect(() => saveLanguage("ms")).not.toThrow();
		const storage = {
			setItem: () => {
				throw new Error("blocked");
			},
		};
		expect(() => saveLanguage("en", storage)).not.toThrow();
	});
});

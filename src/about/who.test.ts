// "Who's behind it" (./who.ts) stays written, in English and in Malay (#39, #111): /about falls back
// to a placeholder notice when a language's words are missing, and nothing else fails.

import { describe, expect, it } from "vitest";
import { isWritten, WHO } from "./who";

/** The page languages the owner writes "Who's behind it" in (#111). */
const LANGS = ["en", "ms"] as const;

describe("who's behind Petawang (#39, #111)", () => {
	it("the owner has supplied 'Who's behind it'", () => {
		expect(
			WHO,
			"src/about/who.ts: the owner's words for /about's \"Who's behind it\" and a contact route",
		).not.toBeNull();
		if (!WHO) return;
		// A contact route that isn't a form: an address to write to, or a page to read.
		expect(WHO.contact.href).toMatch(
			/^(mailto:[^\s@]+@[^\s@]+|https:\/\/[^\s/]+\.[^\s/]+)/,
		);
		expect(WHO.contact.text).toSatisfy(isWritten);
		if (WHO.profile)
			expect(WHO.profile.href).toMatch(/^https:\/\/[^\s/]+\.[^\s/]+/);
		if (WHO.publisher) expect(WHO.publisher.name.trim()).toSatisfy(isWritten);
	});

	it.each(LANGS)("the owner has written 'Who's behind it' in %s", (lang) => {
		if (!WHO) return expect.fail("src/about/who.ts: WHO is null");
		const paragraphs = WHO.paragraphs[lang];
		expect(
			paragraphs.length,
			`src/about/who.ts: the owner's paragraphs in "${lang}"`,
		).toBeGreaterThan(0);
		for (const p of paragraphs) expect(p).toSatisfy(isWritten);
		if (WHO.profile)
			expect(
				WHO.profile.text[lang],
				`src/about/who.ts: the profile link's words in "${lang}"`,
			).toSatisfy(isWritten);
		// The publisher names only what the page says, in each language.
		if (WHO.publisher)
			expect(paragraphs.join(" ")).toContain(WHO.publisher.name.trim());
	});
});

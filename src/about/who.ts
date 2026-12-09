// Who's behind Petawang (#39): the one place the owner fills in. It imports nothing, so the build
// config can read it too (src/seo/pages.ts builds every page's `publisher` from it). The words are
// in each page language, each written by the owner (#111): nothing here is translated for them.

/** Something the owner writes in each page language ("en" | "ms", as `Lang` in src/site/language.ts). */
export interface InEachLanguage<T> {
	en: T;
	ms: T;
}

/**
 * Whether the owner has written `text`: it has a letter in it, so spaces or zero-width characters
 * don't count. /about (WhoSection) and the merge gate (./merge-gate.test.ts) both use it.
 */
export const isWritten = (text: string) => /\p{L}/u.test(text);

/** The owner's "Who's behind it", as /about shows it and the JSON-LD names it. */
export interface Who {
	/**
	 * The section's paragraphs, in the owner's own words in each language, as they are to be
	 * published. A language with none shows the placeholder notice on its page.
	 */
	paragraphs: InEachLanguage<readonly string[]>;
	/**
	 * A way to get in touch that isn't a form: `mailto:` an address, or an `https://` page. The
	 * type allows no other scheme, so `tsc` rejects one in every build. `text` is the link's
	 * words, after "Get in touch: ".
	 */
	contact: { text: string; href: `mailto:${string}` | `https://${string}` };
	/**
	 * Optional: a public page about the owner, such as a GitHub profile. /about links it, and the
	 * JSON-LD gives it as the publisher's `sameAs`. `text` is the link's words, in each language.
	 */
	profile?: { text: InEachLanguage<string>; href: `https://${string}` };
	/**
	 * Who every page's JSON-LD names as `publisher`: the owner's choice, an `Organization` or a
	 * `Person`, by a name the paragraphs above use. `null` names no one: the publisher stays the
	 * "Petawang" organisation, with `/about` as its address. The name appears in each language's
	 * paragraphs.
	 */
	publisher: { type: "Organization" | "Person"; name: string } | null;
}

/**
 * Not supplied yet: the owner hasn't said who's behind Petawang, or how to get in touch. While it
 * is `null`, /about shows a placeholder notice in this section, the JSON-LD's publisher is the
 * "Petawang" organisation, and the merge-gate test fails (src/about/merge-gate.test.ts), so the
 * pull request can't merge until it's filled in. The gate also needs every language's paragraphs
 * and profile words. Write nothing here that the owner didn't: the Malay is the owner's to write,
 * not a translation of the English (#111).
 */
export const WHO: Who | null = {
	paragraphs: {
		en: [
			"Petawang is made and kept up by Atif Aiman.",
			"It isn't backed by a bank, an insurer or any other financial company. It carries no ads and no referral links, and no product pays for anything on it.",
			"If a figure looks wrong, or a rule has changed, please get in touch.",
		],
		ms: [
			"Petawang dibangunkan dan dijaga oleh Atif Aiman.",
			"Petawang tidak disokong oleh mana-\u2060mana bank, syarikat insurans atau syarikat kewangan lain. Tiada iklan, tiada pautan rujukan, dan tiada produk yang membayar untuk apa-\u2060apa di sini.",
			"Jika ada angka yang nampak salah, atau peraturan yang sudah berubah, sila hubungi saya.",
		],
	},
	contact: { text: "admin@atifaiman.dev", href: "mailto:admin@atifaiman.dev" },
	profile: {
		text: { en: "Atif Aiman on GitHub", ms: "Atif Aiman di GitHub" },
		href: "https://github.com/alserembani94",
	},
	publisher: { type: "Person", name: "Atif Aiman" },
};

// Who's behind Petawang (#39): the one place the owner fills in. It imports nothing, so the build
// config can read it too (src/seo/pages.ts builds every page's `publisher` from it).

/** The owner's "Who's behind it", as /about shows it and the JSON-LD names it. */
export interface Who {
	/** The section's paragraphs, in the owner's own words, as they are to be published. */
	paragraphs: readonly string[];
	/**
	 * A way to get in touch that isn't a form: `mailto:` an address, or an `https://` page. The
	 * type allows no other scheme, so `tsc` rejects one in every build. `text` is the link's
	 * words, after "Get in touch: ".
	 */
	contact: { text: string; href: `mailto:${string}` | `https://${string}` };
	/**
	 * Optional: a public page about the owner, such as a GitHub profile. /about links it, and the
	 * JSON-LD gives it as the publisher's `sameAs`. `text` is the link's words.
	 */
	profile?: { text: string; href: `https://${string}` };
	/**
	 * Who every page's JSON-LD names as `publisher`: the owner's choice, an `Organization` or a
	 * `Person`, by a name the paragraphs above use. `null` names no one: the publisher stays the
	 * "Petawang" organisation, with `/about` as its address.
	 */
	publisher: { type: "Organization" | "Person"; name: string } | null;
}

/**
 * Not supplied yet: the owner hasn't said who's behind Petawang, or how to get in touch. While it
 * is `null`, /about shows a placeholder notice in this section, the JSON-LD's publisher is the
 * "Petawang" organisation, and the merge-gate test fails (src/about/merge-gate.test.ts), so the
 * pull request can't merge until it's filled in. Write nothing here that the owner didn't.
 */
export const WHO: Who | null = {
	paragraphs: [
		"Petawang is made and kept up by Atif Aiman.",
		"It isn't backed by a bank, an insurer or any other financial company. It carries no ads and no referral links, and no product pays for anything on it.",
		"If a figure looks wrong, or a rule has changed, please get in touch.",
	],
	contact: { text: "admin@atifaiman.dev", href: "mailto:admin@atifaiman.dev" },
	profile: {
		text: "Atif Aiman on GitHub",
		href: "https://github.com/alserembani94",
	},
	publisher: { type: "Person", name: "Atif Aiman" },
};

import dns from "node:dns";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SatoriNode } from "satori";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	type Box,
	cardPng,
	cardSvg,
	HEIGHT,
	SQUARE,
	TEXT_BOXES,
	TOKENS,
	WIDTH,
} from "../og-cards.ts";
import { LATEST_YEAR } from "../src/breakdown/years.ts";
import {
	type Card,
	cardFor,
	DEFAULT_CARD,
	MALAY_DEFAULT_CARD,
	MALAY_TAGLINE,
	malayTwins,
	PAGES,
} from "../src/seo/pages.ts";

/**
 * Every card a build makes: each page's own, and the site default, in English, and the Malay
 * twins' with the Malay default (#113), as a build with the Malay pages makes them.
 */
const CARDS: Array<[string, Card]> = [
	...[...PAGES, ...malayTwins()]
		.filter((p) => ![DEFAULT_CARD, MALAY_DEFAULT_CARD].includes(cardFor(p)))
		.map((p) => [p.id, cardFor(p)] as [string, Card]),
	["default", DEFAULT_CARD],
	["ms-default", MALAY_DEFAULT_CARD],
];

/** Cards at the registry's limits (24 and 60 characters), in wide letters. */
const AT_LIMITS: Array<[string, Card]> = [
	[
		"wide lower case",
		{
			name: "Mmmmmmmmmm mmmmmmmmm mmm",
			line: "Mmmm mmmm mmmm mmmm mmmm mmmm mmmm mmmm mmmm mmmm mmmm mmmm.",
			rules: `Using ${LATEST_YEAR} rules.`,
			alt: "x",
		},
	],
	[
		"wide capitals",
		{
			name: "WWWWWWWWWW WWWWWWWWW WWW",
			line: "WWWW WWWW WWWW WWWW WWWW WWWW WWWW WWWW WWWW WWWW WWWW WWWW.",
			rules: `Using ${LATEST_YEAR} rules.`,
			alt: "x",
		},
	],
];

/** The laid-out elements of a card, by satori's own layout. */
async function layout(card: Card): Promise<Map<string, SatoriNode>> {
	const nodes = new Map<string, SatoriNode>();
	await cardSvg(card, (node) => {
		if (node.key !== undefined && node.key !== null)
			nodes.set(String(node.key), node);
	});
	return nodes;
}

const inside = (node: SatoriNode, box: Box) =>
	node.left >= box.left &&
	node.top >= box.top &&
	node.left + node.width <= box.right &&
	node.top + node.height <= box.bottom;

/** The box each piece of text must stay in. */
const BOX_FOR: Record<string, Box> = {
	wordmark: TEXT_BOXES.left,
	tagline: TEXT_BOXES.left,
	name: TEXT_BOXES.right,
	line: TEXT_BOXES.right,
	rules: TEXT_BOXES.right,
};

describe("the card tokens", () => {
	const css = readFileSync(
		join(import.meta.dirname, "../src/styles.css"),
		"utf8",
	);
	/** A custom property's value in one block of the stylesheet. */
	const value = (block: string, name: string) =>
		block.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
	// The first :root block: the raw palette.
	const palette = css.slice(
		css.indexOf(":root {"),
		css.indexOf("}", css.indexOf(":root {")),
	);
	const resolve = (block: string, role: string) => {
		const ref = value(block, `app-${role}`)?.match(/^var\(--([\w-]+)\)$/)?.[1];
		return ref && value(palette, ref);
	};
	const blocks = {
		"data-theme": css.slice(css.indexOf(':root[data-theme="dark"] {')),
		"prefers-color-scheme": css.slice(
			css.indexOf("@media screen and (prefers-color-scheme: dark)"),
			css.indexOf(':root[data-theme="dark"] {'),
		),
	};

	it.each(Object.entries(blocks))(
		"match the dark theme's roles in src/styles.css (%s)",
		(_, block) => {
			// Both blocks found (the dark mapping is screen-only since #427), each holding the roles.
			expect(block.length).toBeGreaterThan(0);
			const fromCss = Object.fromEntries(
				Object.keys(TOKENS).map((role) => [role, resolve(block, role)]),
			);
			expect(fromCss).toEqual(TOKENS);
		},
	);

	it("are what spec #27 §5.1 names", () => {
		expect(TOKENS).toMatchObject({
			"surface-screen": "#0e1a20",
			"surface-accent": "#123b3b",
			"content-primary": "#eef2f1",
			"content-secondary": "#b8c3c5",
			"brand-contour": "#e0a649",
		});
	});
});

describe.each(CARDS)("the %s card", (_, card) => {
	it("is a 1200×630 PNG under 300 KB", async () => {
		const png = await cardPng(card);
		expect(png.subarray(0, 8)).toEqual(
			Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		);
		expect(png.subarray(12, 16).toString("latin1")).toBe("IHDR");
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
		expect(png.length).toBeLessThan(300 * 1024);
	});

	it("keeps the mark in the centred square, and every text in its box", async () => {
		const nodes = await layout(card);
		const mark = nodes.get("mark") as SatoriNode;
		expect(inside(mark, SQUARE)).toBe(true);
		expect(SQUARE).toEqual({ left: 285, top: 0, right: 915, bottom: 630 });
		for (const [key, box] of Object.entries(BOX_FOR))
			if (nodes.has(key))
				expect(inside(nodes.get(key) as SatoriNode, box), key).toBe(true);
	});

	it("shows its text from the registry: a sentence-case name, no figure and no address", async () => {
		const nodes = await layout(card);
		const shown = (key: string) => nodes.get(key)?.textContent;
		expect(shown("wordmark")).toBe("petawang");
		expect(shown("tagline")).toBe(card.tagline ?? "Your money, mapped.");
		expect(shown("name")).toBe(card.name);
		expect(shown("line")).toBe(card.line);
		expect(shown("rules")).toBe(card.rules);
		// Sentence case as far as a test can tell: a capital first and not all capitals. A title-case
		// name ("Salary Calculator") or one with an acronym ("EPF rates") can't be told apart from
		// sentence case without a word list, so that part is left to review (CR6-5).
		if (card.name) {
			expect(card.name[0]).toBe(card.name[0].toUpperCase());
			expect(card.name).not.toBe(card.name.toUpperCase());
			expect(nodes.get("name")?.props.style.textTransform).toBeUndefined();
		}
		// The one number on a card is the year in "Using 2026 rules.", besides the retirement age in
		// Your map's line ("by 60", #68, "pada umur 60" in Malay): an age that never changes, not a
		// figure that dates.
		const texts = [...nodes.values()].flatMap((n) => n.textContent ?? []);
		for (const text of texts.filter((t) => t !== card.rules)) {
			expect(text.replace(/\b(?:by|pada umur) 60\b/, "by the age")).not.toMatch(
				/\d/,
			);
			expect(text).not.toMatch(/\/|https?:|www\.|\.com|@/i);
		}
		if (card.rules)
			expect(card.rules).toBe(
				card.tagline === MALAY_TAGLINE
					? `Menggunakan peraturan tahun ${LATEST_YEAR}.`
					: `Using ${LATEST_YEAR} rules.`,
			);
	});
});

describe("the headline", () => {
	it("is 60 px on the Salary card, and on the default card, whose line is the brand's 70 characters", async () => {
		for (const card of [DEFAULT_CARD, CARDS[0][1]]) {
			const line = (await layout(card)).get("line") as SatoriNode;
			expect(line.props.style.fontSize).toBe(60);
			expect(inside(line, TEXT_BOXES.right)).toBe(true);
		}
		expect(DEFAULT_CARD.line).toHaveLength(70);
		expect(DEFAULT_CARD.name).toBeUndefined();
	});

	it.each(AT_LIMITS)(
		"fits its box at the registry's limits (%s), set smaller if it must be",
		async (_, card) => {
			const nodes = await layout(card);
			for (const [key, box] of Object.entries(BOX_FOR))
				expect(inside(nodes.get(key) as SatoriNode, box), key).toBe(true);
			expect(card.line).toHaveLength(60);
			expect(card.name).toHaveLength(24);
		},
	);

	it("fails the build rather than let text leave its box", async () => {
		// The check above would catch this card: it overflows at every size.
		await expect(
			cardSvg({ line: "Mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm", alt: "x" }),
		).rejects.toThrow(/doesn't fit/);
		await expect(
			cardSvg({ line: "See where ".repeat(30), alt: "x" }),
		).rejects.toThrow(/doesn't fit/);
	});
});

describe("the generator", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	it("fails the build on a character the fonts lack, rather than draw an empty box (QA6-1)", async () => {
		for (const [line, missing] of [
			["Pay day 😀", "😀"],
			["工资", "工资"],
			["Salary → take-home", "→"],
		])
			await expect(cardSvg({ line, alt: "x" }), line).rejects.toThrow(
				`og-cards: the card's fonts have no glyph for "${missing}"`,
			);
		// The tagline too, which a Malay card sets (#113); and the no-break hyphen the Malay pages
		// once joined doubled words with, which the fonts lack, so card text keeps a plain one.
		await expect(
			cardSvg({ line: "Plain.", alt: "x", tagline: "Peta → wang" }),
		).rejects.toThrow('og-cards: the card\'s fonts have no glyph for "→"');
		await expect(
			cardSvg({ line: "Lain\u2011lain.", alt: "x" }),
		).rejects.toThrow("og-cards: the card's fonts have no glyph");
		// The name and the rules line are checked too, not only the headline.
		await expect(
			cardSvg({ name: "Gaji → bersih", line: "Plain.", alt: "x" }),
		).rejects.toThrow(/no glyph for "→".*Gaji → bersih/);
	});

	it("makes no network request: it renders the cards and the icons with fetch, http, https, sockets and DNS stubbed to throw", async () => {
		// It draws every card, about 4 of the default 5 seconds on a slow GitHub machine.
		const refuse = () => {
			throw new Error("network request");
		};
		const stubs = [
			vi.spyOn(http, "request").mockImplementation(refuse),
			vi.spyOn(http, "get").mockImplementation(refuse),
			vi.spyOn(https, "request").mockImplementation(refuse),
			vi.spyOn(https, "get").mockImplementation(refuse),
			vi.spyOn(net, "connect").mockImplementation(refuse),
			vi.spyOn(net, "createConnection").mockImplementation(refuse),
			vi.spyOn(net.Socket.prototype, "connect").mockImplementation(refuse),
			vi.spyOn(dns, "lookup").mockImplementation(refuse),
			vi.spyOn(dns.promises, "lookup").mockImplementation(refuse),
		];
		const fetch = vi.fn(refuse);
		vi.stubGlobal("fetch", fetch);
		// og-cards.ts is evaluated again, under the stubs, so nothing it does on loading escapes
		// them. satori and resvg are outside Vitest's module graph: Node keeps the copy an earlier
		// test loaded, and the stubs cover them only where they reach the network through these
		// shared objects at call time (CR6-4).
		vi.resetModules();
		const fresh = await import("../og-cards.ts");
		for (const [, card] of [...CARDS, ...AT_LIMITS]) {
			const png = await fresh.cardPng(card);
			expect(png.readUInt32BE(16)).toBe(WIDTH);
			expect(png.readUInt32BE(20)).toBe(HEIGHT);
		}
		// The icons and the manifest too (#34), through the same resvg pipeline.
		const icons = await import("../icons.ts");
		const out = mkdtempSync(join(tmpdir(), "icons-offline-"));
		try {
			await icons.writeIcons(out);
			expect(readdirSync(out)).toHaveLength(7);
		} finally {
			rmSync(out, { recursive: true });
		}
		// A character the fonts lack takes satori's path for loading more fonts, the one that
		// would fetch: it ends in og-cards' loader, which throws, with nothing requested (SEC6-1).
		await expect(
			fresh.cardPng({ line: "Pay day 😀 → 工资", alt: "x" }),
		).rejects.toThrow(/og-cards: the card's fonts have no glyph/);
		expect(fetch).not.toHaveBeenCalled();
		for (const stub of stubs) expect(stub).not.toHaveBeenCalled();
		// The stubs are live: a request would have thrown.
		expect(() => globalThis.fetch("https://example.com")).toThrow(
			"network request",
		);
		expect(() => https.get("https://example.com")).toThrow("network request");
		expect(() => new net.Socket().connect(443, "example.com")).toThrow(
			"network request",
		);
		expect(() => dns.lookup("example.com", () => {})).toThrow(
			"network request",
		);
		expect(() => dns.promises.lookup("example.com")).toThrow("network request");
	}, 30_000);
});

describe("svgPng", () => {
	it("draws with no system fonts, so the build machine's fonts can't change a card or an icon", async () => {
		const options: unknown[] = [];
		vi.resetModules();
		vi.doMock("@resvg/resvg-js", async (original) => {
			const real = await original<typeof import("@resvg/resvg-js")>();
			class Resvg extends real.Resvg {
				constructor(...args: ConstructorParameters<typeof real.Resvg>) {
					options.push(args[1]);
					super(...args);
				}
			}
			return { ...real, Resvg };
		});
		try {
			const { svgPng } = await import("../og-cards.ts");
			const png = await svgPng(
				'<svg xmlns="http://www.w3.org/2000/svg" width="3" height="2"/>',
			);
			// The real renderer drew it, at the SVG's own size.
			expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([3, 2]);
			expect(options).toEqual([{ font: { loadSystemFonts: false } }]);
		} finally {
			vi.doUnmock("@resvg/resvg-js");
			vi.resetModules();
		}
	});
});

describe("the build's packages and colours", () => {
	it("keeps the card generator's packages in devDependencies, out of the app (M9)", () => {
		const pkg = JSON.parse(
			readFileSync(join(import.meta.dirname, "../package.json"), "utf8"),
		);
		for (const name of [
			"satori",
			"@resvg/resvg-js",
			"@fontsource/fraunces",
			"@fontsource/inter",
		]) {
			expect(pkg.devDependencies, name).toHaveProperty([name]);
			expect(pkg.dependencies, name).not.toHaveProperty([name]);
		}
	});

	it("names every colour by its role: no hex outside TOKENS in og-cards.ts (M15)", () => {
		// Comments stripped, so an issue number such as #100 isn't taken for a colour.
		const source = readFileSync(
			join(import.meta.dirname, "../og-cards.ts"),
			"utf8",
		).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
		const start = source.indexOf("export const TOKENS = {");
		const end = source.indexOf("} as const;", start);
		expect(start).toBeGreaterThan(0);
		expect(end).toBeGreaterThan(start);
		const hex = /#[0-9a-f]{3,8}\b/gi;
		expect(source.slice(start, end).match(hex)).toHaveLength(
			Object.keys(TOKENS).length,
		);
		expect((source.slice(0, start) + source.slice(end)).match(hex)).toBeNull();
	});
});

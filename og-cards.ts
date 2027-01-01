// Share cards (spec #27 §5): one 1200×630 PNG per page, drawn at build time from the brand
// geometry, the dark theme's role tokens and the registry's text. Build only: nothing here
// reaches the app's bundle, and nothing is fetched (`loadAdditionalAsset` only ever throws).

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { ReactElement } from "react";
import type { Font, SatoriNode } from "satori";
import { MARK, rings } from "./src/design-system/brand/geometry.ts";
import type { Card } from "./src/seo/pages.ts";

export const WIDTH = 1200;
export const HEIGHT = 630;

/**
 * The dark theme's values for the roles a card uses, from `:root[data-theme="dark"]` in
 * src/styles.css. `og-cards.test.ts` fails if they drift. The mark's own two roles are here too,
 * so it is drawn in its dark colours.
 */
export const TOKENS = {
	"surface-screen": "#0e1a20", // ink-950
	"surface-accent": "#123b3b", // teal-950
	"content-primary": "#eef2f1", // ink-50
	"content-secondary": "#b8c3c5", // ink-200
	"brand-contour": "#e0a649", // ochre-300
	"interactive-primary": "#5fcfc8", // teal-300
	"on-interactive": "#0e1a20", // ink-950
} as const;

/** A box on the card, in pixels from its top left. */
export interface Box {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

const PANEL = 440;
/** The mark: 112 px, inside the centred 630×630 square so a square crop keeps it. */
export const MARK_BOX: Box = { left: 296, top: 64, right: 408, bottom: 176 };
/** The centred square a square crop keeps (spec #27 §5.1). */
export const SQUARE: Box = {
	left: (WIDTH - HEIGHT) / 2,
	top: 0,
	right: (WIDTH + HEIGHT) / 2,
	bottom: HEIGHT,
};
/** Where each piece of text must stay: the left panel's and the right panel's padding boxes. */
export const TEXT_BOXES = {
	left: { left: 64, top: 64, right: PANEL - 64, bottom: HEIGHT - 64 },
	right: { left: PANEL + 80, top: 80, right: WIDTH - 80, bottom: HEIGHT - 80 },
} satisfies Record<string, Box>;

const require = createRequire(import.meta.url);
const font = (
	pkg: string,
	file: string,
	name: string,
	weight: 400 | 600,
	style: "normal" | "italic",
): Font => ({
	name,
	weight,
	style,
	data: readFileSync(require.resolve(`@fontsource/${pkg}/files/${file}`)),
});
let fonts: Font[] | undefined;
/** Fraunces 600 and 400 italic, Inter 400 and 600: static files, in the one format Fontsource 6 ships. */
const loadFonts = () => {
	fonts ??= [
		font(
			"fraunces",
			"fraunces-latin-600-normal.woff2",
			"Fraunces",
			600,
			"normal",
		),
		font(
			"fraunces",
			"fraunces-latin-400-italic.woff2",
			"Fraunces",
			400,
			"italic",
		),
		font("inter", "inter-latin-400-normal.woff2", "Inter", 400, "normal"),
		font("inter", "inter-latin-600-normal.woff2", "Inter", 600, "normal"),
	];
	return fonts;
};

/**
 * An element for satori, without JSX. A lone string child stays a string, as in JSX, so satori
 * reports it as the element's `textContent`.
 */
const h = (
	type: string,
	{ key = null, ...props }: Record<string, unknown>,
	...children: Array<ReactElement | string>
): ReactElement => ({
	type,
	key: key as string | null,
	props: {
		...props,
		children: typeof children[0] === "string" ? children[0] : children,
	},
});

/** Text that keeps its own size, so the reported box is where the text really is. */
const text = (key: string, style: Record<string, unknown>, value: string) =>
	h(
		"div",
		{ key, style: { flexShrink: 0, alignSelf: "flex-start", ...style } },
		value,
	);

const size = (box: Box) => ({
	width: box.right - box.left,
	height: box.bottom - box.top,
});

/** The card's layout: variant E, the split panel in dark (spec #27 §5.1). */
function card(
	{ name, line, rules, tagline = TAGLINE }: Card,
	lineSize: number,
): ReactElement {
	const accent = TOKENS["surface-accent"];
	const markSize = size(MARK_BOX).width;
	return h(
		"div",
		{
			style: {
				display: "flex",
				width: WIDTH,
				height: HEIGHT,
				backgroundColor: TOKENS["surface-screen"],
			},
		},
		h(
			"div",
			{
				style: {
					display: "flex",
					position: "relative",
					width: PANEL,
					height: HEIGHT,
					flexShrink: 0,
					overflow: "hidden",
					backgroundColor: accent,
				},
			},
			// The rings, at twice the app's scale, around the mark's dot.
			h(
				"svg",
				{
					width: PANEL,
					height: HEIGHT,
					viewBox: `0 0 ${PANEL / 2} ${HEIGHT / 2}`,
					style: { position: "absolute", left: 0, top: 0 },
				},
				...rings(
					9,
					(MARK_BOX.left + (MARK.dot.cx / MARK.size) * markSize) / 2,
					(MARK_BOX.top + (MARK.dot.cy / MARK.size) * markSize) / 2,
				).map((d) =>
					h("path", {
						d,
						fill: "none",
						stroke: TOKENS["brand-contour"],
						strokeWidth: 1.25,
						strokeOpacity: 0.8,
					}),
				),
			),
			// Fades the rings out before they reach the wordmark and tagline.
			h("div", {
				style: {
					position: "absolute",
					left: 0,
					top: 0,
					width: PANEL,
					height: HEIGHT,
					backgroundImage: `linear-gradient(to bottom, ${accent}00 30%, ${accent} 62%)`,
				},
			}),
			h(
				"svg",
				{
					key: "mark",
					width: markSize,
					height: markSize,
					viewBox: `0 0 ${MARK.size} ${MARK.size}`,
					style: {
						position: "absolute",
						left: MARK_BOX.left,
						top: MARK_BOX.top,
					},
				},
				h("rect", {
					width: MARK.size,
					height: MARK.size,
					rx: MARK.radius,
					fill: TOKENS["interactive-primary"],
				}),
				...MARK.rings.map(({ d, opacity }) =>
					h("path", {
						d,
						fill: "none",
						stroke: TOKENS["on-interactive"],
						strokeWidth: MARK.ringWidth,
						opacity,
					}),
				),
				h("circle", { ...MARK.dot, fill: TOKENS["on-interactive"] }),
			),
			h(
				"div",
				{
					style: {
						position: "absolute",
						left: TEXT_BOXES.left.left,
						bottom: HEIGHT - TEXT_BOXES.left.bottom,
						width: size(TEXT_BOXES.left).width,
						display: "flex",
						flexDirection: "column",
						gap: 12,
					},
				},
				text(
					"wordmark",
					{
						fontFamily: "Fraunces",
						fontWeight: 600,
						fontSize: 64,
						lineHeight: 1,
						color: TOKENS["content-primary"],
					},
					"petawang",
				),
				text(
					"tagline",
					{
						fontFamily: "Fraunces",
						fontStyle: "italic",
						fontWeight: 400,
						fontSize: 28,
						lineHeight: 1.25,
						color: TOKENS["content-secondary"],
					},
					tagline,
				),
			),
		),
		h(
			"div",
			{
				style: {
					display: "flex",
					flexDirection: "column",
					justifyContent: "center",
					gap: 32,
					position: "absolute",
					left: TEXT_BOXES.right.left,
					top: TEXT_BOXES.right.top,
					...size(TEXT_BOXES.right),
				},
			},
			...(name
				? [
						text(
							"name",
							{
								fontFamily: "Inter",
								fontWeight: 600,
								fontSize: 26,
								lineHeight: 1.2,
								color: TOKENS["content-secondary"],
							},
							name,
						),
					]
				: []),
			text(
				"line",
				{
					fontFamily: "Fraunces",
					fontWeight: 600,
					fontSize: lineSize,
					lineHeight: 1.1,
					letterSpacing: -lineSize / 40,
					color: TOKENS["content-primary"],
				},
				line,
			),
			...(rules
				? [
						text(
							"rules",
							{
								fontFamily: "Inter",
								fontWeight: 400,
								fontSize: 26,
								lineHeight: 1.2,
								color: TOKENS["content-secondary"],
							},
							rules,
						),
					]
				: []),
		),
	);
}

/** The tagline under the wordmark on an English card; a Malay card has its own (`Card.tagline`). */
export const TAGLINE = "Your money, mapped.";

/** The headline's size: 60 px, or smaller when a long line would leave its box. */
export const LINE_SIZES = [60, 54, 48, 42] as const;

/** Whether a laid-out element stays inside its panel's text box (the mark has its own rule). */
function fits(node: SatoriNode): boolean {
	const box = ["wordmark", "tagline"].includes(String(node.key))
		? TEXT_BOXES.left
		: TEXT_BOXES.right;
	return (
		node.textContent === undefined ||
		(node.left >= box.left &&
			node.top >= box.top &&
			node.left + node.width <= box.right &&
			node.top + node.height <= box.bottom)
	);
}

/**
 * The card as SVG, from satori, with the headline at the largest size in `LINE_SIZES` that
 * keeps every piece of text in its box. Throws if none does. `onNode` sees each element's
 * laid-out box in the card returned, for the tests.
 */
export async function cardSvg(
	content: Card,
	onNode?: (node: SatoriNode) => void,
): Promise<string> {
	// Loaded here, not at the top: Vite bundles its config with this file in it, and would
	// otherwise load satori and resvg for `vite dev` and `vite preview` too (CR6-3).
	const { default: satori } = await import("satori");
	for (const lineSize of LINE_SIZES) {
		const nodes: SatoriNode[] = [];
		const svg = await satori(card(content, lineSize), {
			width: WIDTH,
			height: HEIGHT,
			fonts: loadFonts(),
			// Set on purpose, though #33 says to leave it unset (QA6-1): unset, satori draws a
			// character the fonts lack as an empty box. Set, satori calls it with each such
			// character before layout, and this fails the build instead. It never fetches.
			loadAdditionalAsset: (code, segment) =>
				Promise.reject(
					new Error(
						`og-cards: the card's fonts have no glyph for "${segment}" (${code}), in: ${[content.name, content.line, content.rules, content.tagline].filter(Boolean).join(" / ")}`,
					),
				),
			onNodeDetected: (node) => nodes.push(node),
		});
		if (nodes.every(fits)) {
			if (onNode) nodes.forEach(onNode);
			return svg;
		}
	}
	throw new Error(`og-cards: the card's text doesn't fit: ${content.line}`);
}

/** An SVG drawn as a PNG at its own size, with no system fonts: the cards' and the icons' (#34). */
export async function svgPng(svg: string): Promise<Buffer> {
	const { Resvg } = await import("@resvg/resvg-js");
	return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
}

/** The card as a PNG. */
export async function cardPng(content: Card): Promise<Buffer> {
	return svgPng(await cardSvg(content));
}

// Icons and the web app manifest (spec #27 §6.3, #34): drawn at build time from the mark's
// geometry by the share cards' resvg pipeline, so a refined mark refines every icon with no other
// change. Build only, like og-cards.ts: nothing here reaches the app's bundle, and nothing is
// fetched.

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { TOKENS as DARK, svgPng } from "./og-cards.ts";
import { MARK } from "./src/design-system/brand/geometry.ts";
import { SITE_NAME } from "./src/seo/pages.ts";

/**
 * The light theme's values for the mark's two roles and the screen, from the first `:root` role
 * block in src/styles.css. `icons.test.ts` fails if they drift. The dark values are og-cards'
 * `TOKENS`.
 */
export const LIGHT = {
	"interactive-primary": "#0a6b6c", // teal-700
	"on-interactive": "#ffffff", // white
	"surface-screen": "#f8f6f1", // paper-50
} as const;

/**
 * The side of a full-bleed icon's canvas, in the mark's units (it is 32), centred on the mark's
 * centre. A mask may cut everything outside the centred circle of 80% of the canvas: radius 14.4
 * here. The outer ring, stroke included, reaches 11.9 from the centre, so it stays inside with
 * room to spare, and iOS's own rounded corners don't crowd it.
 */
const BLEED_VIEW = 36;

/**
 * The PNG icons. Full-bleed ones fill the canvas with the mark's tile colour, with no corners of
 * their own: iOS and the launchers that use maskable icons cut their own shape, and iOS fills
 * transparency with black.
 */
const PNGS = [
	{ file: "apple-touch-icon.png", size: 180, bleed: true },
	{ file: "icon-192.png", size: 192, bleed: false, purpose: "any" },
	{ file: "icon-512.png", size: 512, bleed: false, purpose: "any" },
	{
		file: "icon-512-maskable.png",
		size: 512,
		bleed: true,
		purpose: "maskable",
	},
] as const;

/** Every file `writeIcons` writes, so the build can check that public/ holds none of them. */
export const ICON_FILES = [
	"favicon.svg",
	"favicon.ico",
	...PNGS.map((png) => png.file),
	"manifest.webmanifest",
] as const;

/** The mark's rings and dot, in the light theme's colours, with a class for each role. */
const markInside = () =>
	[
		...MARK.rings.map(
			({ d, opacity }) =>
				`<path class="ring" d="${d}" fill="none" stroke="${LIGHT["on-interactive"]}" stroke-width="${MARK.ringWidth}" opacity="${opacity}"/>`,
		),
		`<circle class="dot" cx="${MARK.dot.cx}" cy="${MARK.dot.cy}" r="${MARK.dot.r}" fill="${LIGHT["on-interactive"]}"/>`,
	].join("");

/** The whole mark in its own box: the rounded square, then the rings and dot. */
const markShapes = () =>
	`<rect class="square" width="${MARK.size}" height="${MARK.size}" rx="${MARK.radius}" fill="${LIGHT["interactive-primary"]}"/>${markInside()}`;

/**
 * `favicon.svg`: the mark, light by attribute, dark by a `prefers-color-scheme` rule. A browser
 * that ignores or blocks the rule still shows the light mark.
 */
export function faviconSvg(): string {
	const dark = `.square{fill:${DARK["interactive-primary"]}}.ring{stroke:${DARK["on-interactive"]}}.dot{fill:${DARK["on-interactive"]}}`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK.size} ${MARK.size}"><style>@media (prefers-color-scheme: dark){${dark}}</style>${markShapes()}</svg>\n`;
}

/**
 * An icon as SVG, `size` pixels square: the mark alone, or full-bleed: the canvas filled with the
 * tile colour, square cornered, and the rings and dot centred on it.
 */
export function iconSvg(size: number, bleed: boolean): string {
	const view = bleed ? BLEED_VIEW : MARK.size;
	const at = (MARK.size - view) / 2;
	return [
		`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${at} ${at} ${view} ${view}">`,
		bleed
			? `<rect x="${at}" y="${at}" width="${view}" height="${view}" fill="${LIGHT["interactive-primary"]}"/>${markInside()}`
			: markShapes(),
		"</svg>",
	].join("");
}

/**
 * An ICO file holding each PNG as it is ("PNG in ICO"): a 6-byte header, a 16-byte entry per
 * image, then the images. Each entry's size is read from its PNG's IHDR chunk.
 */
export function ico(pngs: readonly Buffer[]): Buffer {
	const head = Buffer.alloc(6 + 16 * pngs.length);
	head.writeUInt16LE(1, 2); // type: icon
	head.writeUInt16LE(pngs.length, 4);
	let offset = head.length;
	pngs.forEach((png, i) => {
		const at = 6 + 16 * i;
		// Width and height, from IHDR; 0 would mean 256, and these are all under it.
		head.writeUInt8(png.readUInt32BE(16), at);
		head.writeUInt8(png.readUInt32BE(20), at + 1);
		head.writeUInt16LE(1, at + 4); // colour planes
		head.writeUInt16LE(32, at + 6); // bits per pixel
		head.writeUInt32LE(png.length, at + 8);
		head.writeUInt32LE(offset, at + 12);
		offset += png.length;
	});
	return Buffer.concat([head, ...pngs]);
}

/** `manifest.webmanifest` (spec #27 §6.3). Not a PWA: no service worker, no offline use. */
export function manifest(): string {
	const data = {
		name: SITE_NAME,
		short_name: SITE_NAME,
		// The Salary page, not `/`, which redirects (spec #27 §12).
		start_url: "/salary",
		display: "standalone",
		background_color: LIGHT["surface-screen"],
		theme_color: LIGHT["surface-screen"],
		icons: PNGS.flatMap((png) =>
			"purpose" in png
				? [
						{
							src: `/${png.file}`,
							sizes: `${png.size}x${png.size}`,
							type: "image/png",
							purpose: png.purpose,
						},
					]
				: [],
		),
	};
	return `${JSON.stringify(data, null, 2)}\n`;
}

/**
 * Writes the icons and the manifest (`ICON_FILES`) to `dir`, replacing any from an earlier build.
 * A same-named file in public/ is caught before this, in the plugin's `generateBundle`.
 */
export async function writeIcons(dir: string): Promise<void> {
	const write = (file: string, data: string | Buffer) =>
		writeFileSync(join(dir, file), data);
	write("favicon.svg", faviconSvg());
	write(
		"favicon.ico",
		ico(
			await Promise.all(
				[16, 32, 48].map((size) => svgPng(iconSvg(size, false))),
			),
		),
	);
	for (const { file, size, bleed } of PNGS)
		write(file, await svgPng(iconSvg(size, bleed)));
	write("manifest.webmanifest", manifest());
}

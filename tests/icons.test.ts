import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
	faviconSvg,
	ICON_FILES,
	ico,
	iconSvg,
	LIGHT,
	manifest,
	writeIcons,
} from "../icons.ts";
import { TOKENS as DARK } from "../og-cards.ts";
import { MARK } from "../src/design-system/brand/geometry.ts";
import { PAGES } from "../src/seo/pages.ts";

/** Every file the build writes for #34, with its size: written out, so a dropped one fails. */
const PNGS = {
	"apple-touch-icon.png": 180,
	"icon-192.png": 192,
	"icon-512.png": 512,
	"icon-512-maskable.png": 512,
};

const size = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)];
const isPng = (data: Buffer) =>
	data
		.subarray(0, 8)
		.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

/** A PNG's RGBA pixels, decoded by resvg from the file's own bytes. */
function pixels(png: Buffer): Buffer {
	const [w, h] = size(png);
	return Buffer.from(
		new Resvg(
			`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><image width="${w}" height="${h}" href="data:image/png;base64,${png.toString("base64")}"/></svg>`,
		).render().pixels.buffer,
	);
}

/** An ICO file's entries, read from its header. */
function icoEntries(file: Buffer) {
	expect([file.readUInt16LE(0), file.readUInt16LE(2)]).toEqual([0, 1]);
	return Array.from({ length: file.readUInt16LE(4) }, (_, i) => {
		const at = 6 + 16 * i;
		const length = file.readUInt32LE(at + 8);
		const offset = file.readUInt32LE(at + 12);
		return {
			width: file[at],
			height: file[at + 1],
			planes: file.readUInt16LE(at + 4),
			bits: file.readUInt16LE(at + 6),
			offset,
			length,
			image: file.subarray(offset, offset + length),
		};
	});
}

let dir: string;
const read = (file: string) => readFileSync(join(dir, file));

beforeAll(async () => {
	dir = mkdtempSync(join(tmpdir(), "icons-"));
	await writeIcons(dir);
});
afterAll(() => rmSync(dir, { recursive: true }));

describe("the build's icons", () => {
	it("are exactly the issue's files, the ones the build checks public/ for", () => {
		const files = [
			"favicon.ico",
			"favicon.svg",
			"manifest.webmanifest",
			...Object.keys(PNGS),
		].sort();
		expect(readdirSync(dir).sort()).toEqual(files);
		expect([...ICON_FILES].sort()).toEqual(files);
	});

	it.each(Object.entries(PNGS))("%s is a %i px square PNG", (file, px) => {
		const png = read(file);
		expect(isPng(png)).toBe(true);
		expect(size(png)).toEqual([px, px]);
	});

	it("favicon.ico holds 16, 32 and 48 px PNGs, each at its stated size, end to end", () => {
		const file = read("favicon.ico");
		const entries = icoEntries(file);
		expect(entries.map((e) => [e.width, e.height])).toEqual([
			[16, 16],
			[32, 32],
			[48, 48],
		]);
		let next = 6 + 16 * entries.length;
		for (const e of entries) {
			expect([e.planes, e.bits]).toEqual([1, 32]);
			expect(isPng(e.image)).toBe(true);
			expect(size(e.image)).toEqual([e.width, e.height]);
			// Each image straight after the one before, the last one ending the file.
			expect(e.offset).toBe(next);
			next += e.length;
		}
		expect(next).toBe(file.length);
	});

	it("ico() writes the header the ICO format sets out, each size from its PNG's IHDR", () => {
		// Just enough of a PNG: the signature, then IHDR's length, type, width and height.
		const png = (w: number, h: number, tail: string) => {
			const ihdr = Buffer.alloc(16);
			ihdr.write("IHDR", 4);
			ihdr.writeUInt32BE(w, 8);
			ihdr.writeUInt32BE(h, 12);
			return Buffer.concat([
				Buffer.from("89504e470d0a1a0a", "hex"),
				ihdr,
				Buffer.from(tail),
			]);
		};
		const a = png(16, 17, "aa"); // 26 bytes: 0x1a
		const b = png(48, 48, "bbbb"); // 28 bytes: 0x1c
		expect(ico([a, b]).toString("hex")).toBe(
			[
				"000001000200",
				"10110000010020001a000000" + "26000000", // after the header: 6 + 2 × 16
				"30300000010020001c000000" + "40000000", // 38 + 26
				a.toString("hex"),
				b.toString("hex"),
			].join(""),
		);
	});

	it("the maskable icon is full-bleed, with the rings and dot inside the centred 80% circle", () => {
		const png = read("icon-512-maskable.png");
		const rgba = pixels(png);
		// The decoder is exact: it gives the pixels resvg drew.
		expect(
			rgba.equals(Buffer.from(new Resvg(iconSvg(512, true)).render().pixels)),
		).toBe(true);
		const tile = [10, 107, 108, 255]; // LIGHT["interactive-primary"], opaque
		const safe = 0.4 * 512;
		let outside = 0;
		/** Pixels outside the circle that aren't the tile: one expect for all 262,144, not one each (that alone took ~4 s on CI). */
		const offTile: string[] = [];
		/** How far the rings reach from the centre: anything not the tile colour. */
		let reach = 0;
		for (let y = 0; y < 512; y++)
			for (let x = 0; x < 512; x++) {
				const at = (y * 512 + x) * 4;
				const isTile = tile.every((v, i) => rgba[at + i] === v);
				// Each pixel's centre, from the canvas's centre.
				const r = Math.hypot(x + 0.5 - 256, y + 0.5 - 256);
				if (r > safe) {
					outside++;
					if (!isTile) offTile.push(`${x},${y}`);
				} else if (!isTile) reach = Math.max(reach, r);
			}
		expect(outside).toBeGreaterThan(0);
		expect(offTile).toEqual([]);
		// The mark is there and fills the circle well: the outer ring reaches past 3/4 of it.
		expect(reach).toBeGreaterThan(0.75 * safe);
		expect(reach).toBeLessThan(safe);
		// The dot, white, at the centre.
		const centre = (256 * 512 + 256) * 4;
		expect([...rgba.subarray(centre, centre + 4)]).toEqual([
			255, 255, 255, 255,
		]);
	});

	it("the any-purpose icons are the mark alone, edge to edge, with its rounded corners clear", () => {
		for (const file of ["icon-192.png", "icon-512.png"]) {
			const rgba = pixels(read(file));
			const px = size(read(file))[0];
			const pixel = (x: number, y: number) => {
				const at = (y * px + x) * 4;
				return [...rgba.subarray(at, at + 4)];
			};
			expect(pixel(0, 0), file).toEqual([0, 0, 0, 0]);
			expect(pixel(px / 2, 2), file).toEqual([10, 107, 108, 255]);
		}
	});

	it("the apple touch and maskable icons are opaque and square cornered: the platform cuts the shape, and iOS fills transparency with black", () => {
		for (const file of ["apple-touch-icon.png", "icon-512-maskable.png"]) {
			const rgba = pixels(read(file));
			const px = size(read(file))[0];
			for (let i = 3; i < rgba.length; i += 4) expect(rgba[i], file).toBe(255);
			for (const [x, y] of [
				[0, 0],
				[px - 1, 0],
				[0, px - 1],
				[px - 1, px - 1],
			]) {
				const at = (y * px + x) * 4;
				expect([...rgba.subarray(at, at + 4)], `${file} ${x},${y}`).toEqual([
					10, 107, 108, 255,
				]);
			}
		}
	});
});

describe("the icons' drawing", () => {
	it("comes from the geometry module, so a refined mark refines every icon", async () => {
		// A different mark, as a refinement would give: every drawing follows it.
		const REFINED = {
			...MARK,
			radius: 7,
			rings: [{ d: "M8 16a8 8 0 1 0 16 0a8 8 0 1 0-16 0z", opacity: 0.6 }],
			ringWidth: 2,
			dot: { cx: 16, cy: 16, r: 3 },
		};
		vi.resetModules();
		vi.doMock("../src/design-system/brand/geometry.ts", async (original) => ({
			...(await original()),
			MARK: REFINED,
		}));
		try {
			const fresh = await import("../icons.ts");
			// The full-bleed icons have no rounded square of their own.
			for (const [svg, rounded] of [
				[fresh.faviconSvg(), true],
				[fresh.iconSvg(512, true), false],
				[fresh.iconSvg(16, false), true],
			] as const) {
				expect(svg.includes(`rx="7"`)).toBe(rounded);
				expect(svg).toContain(
					`d="${REFINED.rings[0].d}" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.6"`,
				);
				expect(svg).toContain(`cx="16" cy="16" r="3"`);
				for (const ring of MARK.rings) expect(svg).not.toContain(ring.d);
			}
		} finally {
			vi.doUnmock("../src/design-system/brand/geometry.ts");
			vi.resetModules();
		}
	});

	it("favicon.svg is light by attribute and dark by a prefers-color-scheme rule in the dark theme's colours", () => {
		const svg = read("favicon.svg").toString();
		expect(svg).toBe(faviconSvg());
		expect(svg).toContain(
			`<style>@media (prefers-color-scheme: dark){.square{fill:${DARK["interactive-primary"]}}.ring{stroke:${DARK["on-interactive"]}}.dot{fill:${DARK["on-interactive"]}}}</style>`,
		);
		expect(svg).toContain(
			`class="square" width="32" height="32" rx="9" fill="${LIGHT["interactive-primary"]}"`,
		);
		expect(svg.match(/class="ring"[^>]*stroke="#ffffff"/g)).toHaveLength(2);
		expect(svg).toMatch(/class="dot"[^>]*fill="#ffffff"/);
		// Nothing that could run or load anything: only these elements, no event handler.
		const elements = [...svg.matchAll(/<\s*([^\s/>!?]+)/g)].map((m) => m[1]);
		expect(new Set(elements)).toEqual(
			new Set(["svg", "style", "rect", "path", "circle"]),
		);
		const attributes = [...svg.matchAll(/\s([^\s=<>"']+)\s*=/g)].map(
			(m) => m[1],
		);
		expect(attributes.length).toBeGreaterThan(10);
		expect(attributes.filter((a) => /^on/i.test(a))).toEqual([]);
		expect(svg).not.toMatch(/<script|href=|url\(|@import/i);
	});

	it("uses the light theme's role values from src/styles.css", () => {
		const css = readFileSync(
			join(import.meta.dirname, "../src/styles.css"),
			"utf8",
		);
		const value = (block: string, name: string) =>
			block.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
		const first = css.indexOf(":root {");
		const palette = css.slice(first, css.indexOf("}", first));
		const second = css.indexOf(":root {", first + 1);
		// The dark mapping is for screens only (#427): the light block ends where it starts.
		const dark = css.indexOf("@media screen and (prefers-color-scheme: dark)");
		expect(dark).toBeGreaterThan(second);
		const light = css.slice(second, dark);
		const resolved = Object.fromEntries(
			Object.keys(LIGHT).map((role) => {
				const ref = value(light, `app-${role}`)?.match(
					/^var\(--([\w-]+)\)$/,
				)?.[1];
				return [role, ref && value(palette, ref)];
			}),
		);
		expect(resolved).toEqual(LIGHT);
		// The screen colour is the spec's manifest and light theme-colour, paper-50.
		expect(LIGHT["surface-screen"]).toBe("#f8f6f1");
	});
});

describe("the manifest", () => {
	it("is the spec's, its icons the files written at their stated sizes", () => {
		const text = read("manifest.webmanifest").toString();
		expect(text).toBe(manifest());
		const data = JSON.parse(text);
		expect(data).toEqual({
			name: "Petawang",
			short_name: "Petawang",
			start_url: "/salary",
			display: "standalone",
			background_color: "#f8f6f1",
			theme_color: "#f8f6f1",
			icons: [
				{
					src: "/icon-192.png",
					sizes: "192x192",
					type: "image/png",
					purpose: "any",
				},
				{
					src: "/icon-512.png",
					sizes: "512x512",
					type: "image/png",
					purpose: "any",
				},
				{
					src: "/icon-512-maskable.png",
					sizes: "512x512",
					type: "image/png",
					purpose: "maskable",
				},
			],
		});
		for (const icon of data.icons) {
			const png = read(icon.src.slice(1));
			expect(size(png).join("x"), icon.src).toBe(icon.sizes);
		}
	});

	it("starts at an indexable page in the registry, not at / (spec #27 §12)", () => {
		const start = JSON.parse(manifest()).start_url;
		expect(PAGES.some((p) => p.path === start && p.robots === undefined)).toBe(
			true,
		);
	});
});

describe("writing", () => {
	it("replaces the files of an earlier build in the same folder", async () => {
		const before = readdirSync(dir).map((file) => [file, read(file)] as const);
		await writeIcons(dir);
		for (const [file, data] of before)
			expect(read(file).equals(data), file).toBe(true);
	});
});

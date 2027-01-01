// Helpers for driving Your map (/map) in a real browser: what it reads from storage, a browser
// that won't keep it, its tiles, and what the stress run measures on the page.

import { expect, type Page } from "@playwright/test";
import { YEARS } from "../src/breakdown/years";
import { SALARY_KEY, THEME_KEY, WHAT_YOU_OWN_KEY } from "./page";

/** Ringgit to sen, as the app stores and passes money. */
export const rm = (ringgit: number) => Math.round(ringgit * 100);

/** The day as the app writes it: an ISO date in local time (`today()` in src/salary/storage.ts). */
const isoToday = (d = new Date()) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * The stored record (`src/salary/storage.ts`) as Salary saves it: RM5,000 at 30, single, both
 * options on, saved today, with `more` over the top. Amounts in sen. The one builder of the
 * record for every spec, so a change to its shape is made here.
 */
export const savedRecord = (more: Record<string, unknown> = {}) =>
	JSON.stringify({
		salary: rm(5000),
		age: 30,
		status: "single",
		children: 0,
		skbbk: true,
		zakat: true,
		wifeDeduction: false,
		savedOn: isoToday(),
		...more,
	});

export interface MapCase {
	/** Monthly salary in ringgit. */
	salary: number;
	age: number;
	/** EPF retirement savings now in ringgit; left out, none is saved. */
	savings?: number;
	/** The age band it was entered for: by default the one the age is in. */
	band?: "under-55" | "55-to-59";
	enteredOn?: string;
	savingsType?: "conventional" | "syariah";
}

/** The stored record for a case, as Salary and Your map save it. */
export const mapRecord = (c: MapCase) =>
	savedRecord({
		salary: rm(c.salary),
		age: c.age,
		savingsNow:
			c.savings === undefined
				? null
				: {
						amount: rm(c.savings),
						band: c.band ?? (c.age >= 55 ? "55-to-59" : "under-55"),
						enteredOn: c.enteredOn ?? isoToday(),
					},
		savingsType: c.savingsType ?? "conventional",
	});

/** Puts a case's record in storage before the app reads it, on every load. */
export const seed = (page: Page, c: MapCase) =>
	page.addInitScript(
		([key, value]) => localStorage.setItem(key, value),
		[SALARY_KEY, mapRecord(c)],
	);

/**
 * A browser with site data blocked: touching `localStorage` throws, as in Chrome with cookies
 * blocked (QA5-1). The theme can't be read then; use the context's `colorScheme`.
 */
export const blockStorage = (page: Page) =>
	page.addInitScript(() => {
		Object.defineProperty(window, "localStorage", {
			get() {
				throw new DOMException("Storage is blocked", "SecurityError");
			},
		});
	});

export const COMMITMENTS_KEY = "petawang-commitments";
const TAX_KEY = "petawang-tax";
export const LAYOUT_KEY = "petawang-map-layout";

/** This month as What you own and Commitments keep it: "2026-12". */
const MONTH = isoToday().slice(0, 7);

/** What `seedTiles` saves; whatever is left out isn't saved. Amounts in sen. */
export interface Saved {
	/** RM 5,000 at 30, or this. */
	salary?: number;
	/** Commitments' lines, each dated to `month` unless it says. */
	lines?: Record<string, unknown>[];
	/** What you own's items. */
	items?: Record<string, unknown>[];
	/**
	 * Tax relief's entries, kept in every year the app has: the one it opens on depends on the day, and
	 * from January it can be the year before (#641).
	 */
	tax?: Record<string, unknown>[];
	/** The kept arrangement of the tiles. */
	layout?: object;
	theme?: "light" | "dark";
	/** The month everything is entered in: this one, or the one the test's clock is set to. */
	month?: string;
}

let seeds = 0;
/**
 * Saves what Your map's tiles read before the app does, once: a later load keeps what the page has
 * since saved. Called again, it replaces everything at the next load.
 */
export const seedTiles = (page: Page, saved: Saved = {}) => {
	const { month = MONTH, salary = rm(5000) } = saved;
	const numbered = (list: Record<string, unknown>[], more: object) =>
		list.map((each, i) => ({ id: i + 1, name: "", ...more, ...each }));
	const tax = saved.tax && numbered(saved.tax, {});
	const record = {
		[SALARY_KEY]: savedRecord({ salary, zakat: false }),
		[COMMITMENTS_KEY]:
			saved.lines &&
			JSON.stringify({ lines: numbered(saved.lines, { enteredIn: month }) }),
		[WHAT_YOU_OWN_KEY]:
			saved.items &&
			JSON.stringify({
				version: 5,
				items: numbered(saved.items, { asAt: month }),
			}),
		[TAX_KEY]:
			tax &&
			JSON.stringify({
				version: 1,
				years: Object.fromEntries(
					YEARS.map((year) => [year, { entries: tax }]),
				),
			}),
		[LAYOUT_KEY]: saved.layout && JSON.stringify(saved.layout),
		[THEME_KEY]: saved.theme,
	};
	seeds += 1;
	return page.addInitScript(
		([once, entries]) => {
			if (sessionStorage.getItem(once)) return;
			localStorage.clear();
			sessionStorage.setItem(once, "1");
			// What was left out arrives as null, not undefined.
			for (const [key, value] of entries)
				if (value) localStorage.setItem(key, value);
		},
		[`seeded-${seeds}`, Object.entries(record)] as const,
	);
};

/** A car loan and rent on RM 5,000 at 30: RM 2,113.37 left. */
export const SOME = [
	{ kind: "car", amount: 115_483 },
	{ kind: "rent", amount: 100_000 },
];
/** Loans of three kinds owing RM 220,000.00, the card's statement amount among it. */
export const OWING = [
	{ kind: "house", amount: 185_000, owed: 18_000_000 },
	{ kind: "car", amount: 105_000, owed: 3_850_000 },
	{ kind: "card", amount: 150_000 },
];
/**
 * What you own, RM 535,000.00: a bank account of RM 5,000.00 and EPF's Fleksibel of RM 6,000.00
 * available now; the rest of EPF, a fixed deposit and a house that aren't.
 */
export const OWNED = [
	{ kind: "bank", value: 500_000 },
	{
		kind: "epf",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
		enteredOn: `${MONTH}-01`,
	},
	{ kind: "fd", value: 1_000_000 },
	{ kind: "property", value: 46_000_000 },
];
/** Every relief type the page takes, each part used: the most marks the tax tile can show. */
export const EVERY_RELIEF = [
	"medical",
	"parentsMedical",
	"educationSelf",
	"lifestyle",
	"sports",
	"childcare",
	"lifeInsurance",
	"educationMedicalInsurance",
	"sspn",
	"prsDeferredAnnuity",
	"voluntaryEpf",
	"supportingEquipment",
	"breastfeeding",
	"evChargingCompost",
	"tourismAdmission",
	"alimony",
].map((relief) => ({ relief, amount: 50_000 }));

export const grid = (page: Page) => page.locator("ul:has(> li[data-tile])");
export const tile = (page: Page, id: string) =>
	page.locator(`li[data-tile="${id}"]`);

/** Opens Your map and waits until its grid is measured and drawn in the app's own fonts. */
export async function openMap(page: Page, prefix: "" | "/ms" = "") {
	await page.goto(`${prefix}/map`);
	await page.getByRole("contentinfo").waitFor();
	await expect(grid(page)).toHaveAttribute("data-columns", /^[1-4]$/);
	await page.evaluate(() => document.fonts.ready);
}

/** The tiles in the page's order (Tab's), and in the order they're seen (row, then column). */
export const orders = (page: Page) =>
	grid(page).evaluate((ul) => {
		const tiles = [
			...ul.querySelectorAll<HTMLElement>(":scope > li[data-tile]"),
		];
		const seen = tiles
			.map((li) => ({ id: li.dataset.tile, box: li.getBoundingClientRect() }))
			.sort(
				(a, b) =>
					Math.round(a.box.top) - Math.round(b.box.top) ||
					a.box.left - b.box.left,
			)
			.map((t) => t.id);
		return { dom: tiles.map((li) => li.dataset.tile), seen };
	});

/**
 * Your map's tiles (#419, #424): text that runs out of its own tile, a tile's card that scrolls
 * sideways, a button (the ⋯ menu while arranging) out of its tile, and any sideways scroll of the
 * page, measured on each text node's own boxes. Each as `tile: "its first 30 characters"`.
 */
export const outOfTiles = (page: Page) =>
	page.evaluate(() => {
		const out: string[] = [];
		const root = document.documentElement;
		if (root.scrollWidth > root.clientWidth)
			out.push(
				`page scrolls sideways by ${root.scrollWidth - root.clientWidth}px`,
			);
		for (const tile of document.querySelectorAll<HTMLElement>(
			"li[data-tile]",
		)) {
			const box = tile.getBoundingClientRect();
			const walker = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
			for (let n = walker.nextNode(); n; n = walker.nextNode()) {
				if (!n.textContent?.trim()) continue;
				const range = document.createRange();
				range.selectNodeContents(n);
				for (const r of range.getClientRects())
					if (
						r.width > 0 &&
						(r.left < box.left - 0.5 ||
							r.right > box.right + 0.5 ||
							r.bottom > box.bottom + 0.5)
					)
						out.push(`${tile.dataset.tile}: "${n.textContent.slice(0, 30)}"`);
			}
			const inner = tile.querySelector<HTMLElement>("[data-tile-variant]");
			if (inner && inner.scrollWidth > inner.clientWidth)
				out.push(
					`${tile.dataset.tile} scrolls by ${inner.scrollWidth - inner.clientWidth}px`,
				);
			for (const control of tile.querySelectorAll<HTMLElement>("button")) {
				const b = control.getBoundingClientRect();
				if (
					b.left < box.left - 0.5 ||
					b.right > box.right + 0.5 ||
					b.bottom > box.bottom + 0.5
				)
					out.push(`${tile.dataset.tile}: a button out of its tile`);
			}
		}
		return out;
	});

/** What the stress run reads from /map. */
export interface MapMeasure {
	/** px the page scrolls sideways: scrollWidth - clientWidth. */
	sideways: number;
	/** Each element or run of text that sits past the card it's in, with how far. */
	pastCard: string[];
	/** How many tier labels the chart drew, so a check over none can't pass by accident. */
	tierLabels: number;
	/** Tier labels drawn over one another. */
	overlapping: string[];
	/**
	 * Tier labels whose text comes within `PLOT_MARGIN` px of the plot's right edge, the age-60
	 * line, or past it (QA112-1): the card's edge is further out, so `pastCard` misses them.
	 */
	pastPlot: string[];
	/** Each tier label's text, its line count and its room before the plot's right edge, in px. */
	tierRoom: { text: string; lines: number; room: number }[];
	/** Amounts laid out over more than one line. */
	split: string[];
	/** The savings field's value when it's wider than the box showing it (PM88-4, #104). */
	fieldClipped: string | null;
	/**
	 * The savings field's value with what it takes and has, in px: `text`, the value's own width;
	 * `box`, the field's box inside its border, the room it would have with no padding (#104).
	 */
	field: { value: string; text: number; box: number } | null;
}

/**
 * Measures /map as it stands. Runs in the page through `page.evaluate`, so it's self-contained.
 * Every element and every run of text in each card is checked against that card's box, all four
 * sides, so the chart's tier labels, 55 label, axis labels, end dots and age reader are too.
 * Screen-reader-only text (the chart's table) is skipped: it's clipped to 1px on purpose.
 */
export function measureMap(): MapMeasure {
	const TOLERANCE = 0.5;
	// CI's Chromium sets text 2 to 3px wider than a local run (#112 QC), so a label must end this
	// far inside the plot here to stay inside it there. English's tightest is 6.7px (320px, 200%).
	const PLOT_MARGIN = 3;
	const name = (el: Element) =>
		`${el.tagName.toLowerCase()}${el.hasAttribute("data-tier-label") ? "[data-tier-label]" : ""} "${(el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40)}"`;
	const past = (r: DOMRect, c: DOMRect) =>
		Math.max(
			c.left - r.left,
			r.right - c.right,
			c.top - r.top,
			r.bottom - c.bottom,
		);
	// Hidden for all but screen readers: `.sr-only`, or React Aria's inline clip (the age reader's
	// input, 1px and clipped, sits about 97px off its thumb).
	const hidden = (el: Element) => {
		for (
			let n: Element | null = el;
			n && n !== document.body;
			n = n.parentElement
		) {
			if (n.matches(".sr-only, [hidden]")) return true;
			const style = getComputedStyle(n);
			if (
				style.clipPath === "inset(50%)" ||
				style.clip === "rect(0px, 0px, 0px, 0px)"
			)
				return true;
		}
		return false;
	};

	const pastCard: string[] = [];
	for (const card of document.querySelectorAll(
		'main [class*="rounded-card"]',
	)) {
		const c = card.getBoundingClientRect();
		for (const el of card.querySelectorAll("*")) {
			if (hidden(el)) continue;
			const r = el.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			const by = past(r, c);
			if (by > TOLERANCE)
				pastCard.push(`${name(el)} by ${Math.round(by * 10) / 10}px`);
		}
		const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
		for (let n = walker.nextNode(); n; n = walker.nextNode()) {
			const parent = n.parentElement;
			if (!parent || hidden(parent) || !n.textContent?.trim()) continue;
			const range = document.createRange();
			range.selectNodeContents(n);
			const r = range.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			const by = past(r, c);
			if (by > TOLERANCE)
				pastCard.push(
					`text "${n.textContent.trim().slice(0, 40)}" by ${Math.round(by * 10) / 10}px`,
				);
		}
	}

	const labels = [...document.querySelectorAll("[data-tier-label]")].map(
		(l) => ({
			text: (l.textContent ?? "").trim(),
			r: l.getBoundingClientRect(),
		}),
	);

	// The labels' text, line by line, against the plot they label: the box a label is placed in
	// (the chart's image, the size of the plot), whose right edge is the age-60 line.
	const pastPlot: string[] = [];
	const tierRoom: MapMeasure["tierRoom"] = [];
	for (const l of document.querySelectorAll("[data-tier-label]")) {
		const plot = (l.parentElement as Element).getBoundingClientRect();
		const range = document.createRange();
		range.selectNodeContents(l);
		const rects = [...range.getClientRects()].filter((r) => r.width > 0);
		const right = Math.max(...rects.map((r) => r.right));
		const lines = new Set(rects.map((r) => Math.round(r.top))).size;
		const text = (l.textContent ?? "").replace(/\s+/g, " ").trim();
		const room = Math.round((plot.right - right) * 10) / 10;
		tierRoom.push({ text, lines, room });
		if (room < PLOT_MARGIN)
			pastPlot.push(`"${text}" ends ${room}px before the plot's right edge`);
	}
	const overlapping: string[] = [];
	for (let i = 0; i < labels.length; i++)
		for (let j = i + 1; j < labels.length; j++) {
			const [a, b] = [labels[i].r, labels[j].r];
			if (
				a.left < b.right &&
				b.left < a.right &&
				a.top < b.bottom - TOLERANCE &&
				b.top < a.bottom - TOLERANCE
			)
				overlapping.push(`${labels[i].text} / ${labels[j].text}`);
		}

	// "RM 691,000", "RM 5,000,000.00", "RM 270k": an amount on two lines is misread.
	const split: string[] = [];
	const walker = document.createTreeWalker(
		document.querySelector("main") as Element,
		NodeFilter.SHOW_TEXT,
	);
	for (let n = walker.nextNode(); n; n = walker.nextNode()) {
		const parent = n.parentElement;
		if (!parent || hidden(parent)) continue;
		for (const m of (n.textContent ?? "").matchAll(
			/RM[\s ]?[\d,]+(?:\.\d+)?(?:[km]|\s(?:ribu|juta))?/g,
		)) {
			const range = document.createRange();
			range.setStart(n, m.index);
			range.setEnd(n, m.index + m[0].length);
			const rects = [...range.getClientRects()].filter((r) => r.width > 0);
			const tops = new Set(rects.map((r) => Math.round(r.top + r.height / 2)));
			const middles = [...tops].sort((x, y) => x - y);
			let lines = middles.length ? 1 : 0;
			for (let i = 1; i < middles.length; i++)
				if (middles[i] - middles[i - 1] > rects[0].height / 2) lines++;
			if (lines > 1) split.push(m[0].replace(/\s/g, " "));
		}
	}

	const field = document.querySelector<HTMLInputElement>(
		"main input[inputmode]",
	);
	const fieldClipped =
		field?.value && field.scrollWidth > field.clientWidth
			? `"${field.value}" needs ${field.scrollWidth}px, shows ${field.clientWidth}px`
			: null;
	// The value's width, set in the field's own font and figures on one line.
	const textWidth = (input: HTMLInputElement) => {
		const style = getComputedStyle(input);
		const span = document.createElement("span");
		span.textContent = input.value;
		span.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
		span.style.font = style.font;
		span.style.fontFeatureSettings = style.fontFeatureSettings;
		span.style.fontVariantNumeric = style.fontVariantNumeric;
		span.style.letterSpacing = style.letterSpacing;
		document.body.append(span);
		const width = span.getBoundingClientRect().width;
		span.remove();
		return Math.round(width * 10) / 10;
	};

	const scroller = document.scrollingElement as HTMLElement;
	return {
		sideways: scroller.scrollWidth - scroller.clientWidth,
		pastCard,
		tierLabels: labels.length,
		overlapping,
		pastPlot,
		tierRoom,
		split,
		fieldClipped,
		field: field?.value
			? {
					value: field.value,
					text: textWidth(field),
					box: (field.parentElement as HTMLElement).clientWidth,
				}
			: null,
	};
}

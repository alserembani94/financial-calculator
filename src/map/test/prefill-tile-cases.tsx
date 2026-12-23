// Tests only (#423): every tile of Your map's overview from a prefilled link, on the whole page, in
// one language. MapScreen.prefill-tiles.test.tsx runs it in English and
// MapScreen.prefill-tiles.ms.test.tsx in Malay, each with every expected word typed from #180's
// band copy, never imported from a wording module. A link's figures are checked against the same
// values saved: Save writes them, and every tile then shows what it showed from the link, so a tile
// that read only what's saved, or only the link, fails here.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { commitmentsStorageKey } from "#/commitments/storage";
import { mapLayoutStorageKey } from "#/map/overview/saved-layout";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { describeInEnglish, inEnglish } from "#/site/test/in-english";
import { taxStorageKey } from "#/tax/storage";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";

/** The words a language's run expects, typed from the band's copy (#180). */
export interface PrefillTileWords {
	/** The language's address prefix: "" or "/ms". */
	prefix: string;
	/** The band's title, its region's name. */
	band: string;
	save: string;
	replace: string;
	discard: string;
	/** Discard's focused confirmation with saved details showing: its two sentences. */
	discarded: readonly [string, string];
	/** Checks the page's text holds nothing in the other language. */
	oneLanguage: (page: string) => void;
	/** The EPF tile's prompt for Akaun Persaraan at 0.00 beside EPF's other accounts (CR423-5). */
	noPersaraan: string;
}

/** Each tile's English name, for the test names only (CR423-6). */
const TILE_NAME: Record<string, string> = {
	left: "Left after commitments",
	takehome: "Take-home",
	buffer: "Safety buffer",
	retire: "EPF retirement savings",
	owe: "What you owe",
	networth: "Net worth",
	tax: "Tax relief this year",
};

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("\u2060", "").trim();

/**
 * Each tile's figures as the page marks them: the tile, the figure's `data-figure` and the
 * attribute holding the number. Every tile has one at least, so a tile that falls back to a prompt
 * loses its figure here.
 */
const FIGURES = [
	["left", "left-after", "data-sen"],
	["left", "take-home", "data-sen"],
	["left", "dsr", "data-basis-points"],
	["left", "ndi", "data-sen"],
	["takehome", "take-home", "data-sen"],
	["buffer", "months", "data-tenths"],
	["buffer", "available", "data-sen"],
	["buffer", "available", "data-commitments"],
	["retire", "retire", "data-sen"],
	["retire", "retire", "data-now"],
	["retire", "retire", "data-rules-year"],
	["owe", "owe", "data-sen"],
	["networth", "net-worth", "data-sen"],
	["networth", "without-epf", "data-sen"],
	["tax", "refund", "data-sen"],
	["tax", "reliefs", "data-sen"],
] as const;

/** Every tile's figures, by `tile.figure.attribute`; null where the tile shows none. */
const figures = () =>
	Object.fromEntries(
		FIGURES.map(([tile, figure, attribute]) => [
			`${tile}.${figure}.${attribute}`,
			document
				.querySelector(`[data-tile="${tile}"] [data-figure="${figure}"]`)
				?.getAttribute(attribute) ?? null,
		]),
	);
/** Each tile's variant: a prompt has no figure of its own. */
const variants = () =>
	Object.fromEntries(
		[...document.querySelectorAll<HTMLElement>("[data-tile]")].map((tile) => [
			tile.dataset.tile,
			tile
				.querySelector("[data-tile-variant]")
				?.getAttribute("data-tile-variant"),
		]),
	);
/** The tiles in the grid's order, as drawn. */
const order = () =>
	[...document.querySelectorAll<HTMLElement>("[data-tile]")].map(
		(tile) => tile.dataset.tile,
	);
const kept = (key: string) => localStorage.getItem(key);

/** RM 5,000.00, 30, single, a car loan of RM 706.70, a card owing RM 3,000.00. */
const SALARY = "gross=5000&age=30&status=single";
const LINES = "loan=car:706.70&card=3000";
/** A bank account, ASNB and EPF's three accounts. */
const OWN = "own=bank:20000&own=asnb:12000&epf=45000&epfs=9000&epff=3000";
/** A link with every part a tile reads. */
const EVERY = `${SALARY}&${LINES}&${OWN}`;

/** Another person's figures, saved: every one different from the link's. */
function saveOther() {
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 800_000,
			age: 40,
			status: "married-spouse-working",
			children: 2,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-01",
		}),
	);
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: [
				{
					id: 1,
					kind: "card",
					amount: 500_000,
					name: "",
					enteredIn: "2026-12",
				},
			],
		}),
	);
}

/** A kept layout: Tax relief hidden and Net worth first, in both kinds. */
const LAYOUT = JSON.stringify({
	version: 1,
	desktop: {
		order: [
			{ id: "networth", w: 1, h: 1 },
			{ id: "left", w: 2, h: 2 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 2, h: 1 },
			{ id: "owe", w: 1, h: 1 },
		],
		hidden: ["tax"],
	},
	phone: {
		order: [
			{ id: "networth", w: 1, h: 1 },
			{ id: "left", w: 2, h: 2 },
			{ id: "takehome", w: 2, h: 1 },
			{ id: "buffer", w: 1, h: 1 },
			{ id: "retire", w: 1, h: 1 },
			{ id: "owe", w: 1, h: 1 },
		],
		hidden: ["tax"],
	},
});

export function mapPrefillTileCases(W: PrefillTileWords) {
	const behaviour = inEnglish(`${W.prefix}/map`);
	const behaviours = describeInEnglish(`${W.prefix}/map`);
	const path = `${W.prefix}/map`;
	const band = () => screen.queryByRole("region", { name: W.band });
	const button = (name: string) => screen.getByRole("button", { name });

	async function visit(at: string) {
		const router = getRouter(createMemoryHistory({ initialEntries: [at] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		return view;
	}

	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-07T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	describe("Your map's tiles from a prefilled link (#423, story 45)", () => {
		it("a link with every part: each of the seven tiles shows its figure from the link, under the band, and nothing is saved", async () => {
			const { container } = await visit(`${path}#${EVERY}`);
			expect(band()).not.toBeNull();
			// No tile asks for anything: the link fills them all.
			expect(variants()).toEqual({
				left: "hero",
				takehome: "plain",
				buffer: "plain",
				retire: "plain",
				owe: "plain",
				networth: "plain",
				tax: "plain",
			});
			// Worked out here from the link (RM 5,000.00 at 30, single: take-home RM 4,268.20; a card
			// owing RM 3,000.00 is RM 150.00 a month): figures no saved record holds.
			expect(figures()).toMatchObject({
				"left.left-after.data-sen": String(426_820 - 70_670 - 15_000),
				"takehome.take-home.data-sen": "426820",
				"buffer.available.data-commitments": String(70_670 + 15_000),
				"retire.retire.data-now": "4500000",
				"owe.owe.data-sen": "300000",
				// RM 32,000.00 and EPF's RM 57,000.00, less the card.
				"networth.net-worth.data-sen": String(8_900_000 - 300_000),
				"networth.without-epf.data-sen": String(3_200_000 - 300_000),
			});
			for (const [key, value] of Object.entries(figures()))
				expect([key, value]).not.toEqual([key, null]);
			// Nothing written to the device before Save (SEC182-2), the layout included.
			for (const key of [
				salaryStorageKey,
				commitmentsStorageKey,
				whatYouOwnStorageKey,
				taxStorageKey,
				mapLayoutStorageKey,
			])
				expect([key, kept(key)]).toEqual([key, null]);
			W.oneLanguage(norm(document.body.textContent ?? ""));
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"Save: every tile shows the same figures from what's saved now, with no band, on this visit and the next",
			async () => {
				await visit(`${path}#${EVERY}`);
				const fromLink = figures();
				await userEvent.setup().click(button(W.save));
				expect(band()).toBeNull();
				expect(figures()).toEqual(fromLink);
				cleanup();
				await visit(path);
				expect(band()).toBeNull();
				expect(figures()).toEqual(fromLink);
			},
		);

		behaviour(
			"over saved figures: the link's on every tile, then Discard shows what's saved again, as a visit without the link does",
			async () => {
				saveOther();
				await visit(path);
				const fromSaved = figures();
				cleanup();
				await visit(`${path}#${EVERY}`);
				const fromLink = figures();
				for (const [key, value] of Object.entries(fromLink))
					if (value !== null && !key.endsWith("data-rules-year"))
						expect([key, value]).not.toEqual([key, fromSaved[key]]);
				expect(screen.getByRole("button", { name: W.replace })).not.toBeNull();
				await userEvent.setup().click(button(W.discard));
				for (const sentence of W.discarded)
					expect(document.activeElement?.textContent).toContain(sentence);
				expect(figures()).toEqual(fromSaved);
			},
		);

		behaviour.each([
			["salary only", SALARY, ["left", "takehome", "tax"]],
			// A card owing RM 3,000.00 and nothing owned: a net worth below zero, as What you own shows.
			["commitments only", LINES, ["buffer", "owe", "networth"]],
			["What you own only", OWN, ["networth"]],
		])(
			"a link of %s: the tiles it fills show its figures; the others ask for theirs as they do with nothing saved",
			async (_, link, filled) => {
				await visit(`${path}#${link}`);
				expect(band()).not.toBeNull();
				const shown = figures();
				const withFigure = new Set(
					FIGURES.filter(
						([tile, figure, attribute]) =>
							shown[`${tile}.${figure}.${attribute}`] !== null,
					).map(([tile]) => tile),
				);
				expect([...withFigure].sort()).toEqual([...filled].sort());
			},
		);

		behaviour(
			"a link without EPF over EPF saved on What you own: the EPF tile projects from the saved EPF, as Net worth counts it and as Save then shows it (CR423-1)",
			async () => {
				await visit(`${path}#gross=8000&age=40&epf=200000`);
				await userEvent.setup().click(button(W.save));
				cleanup();
				await visit(`${path}#${SALARY}`);
				expect(band()).not.toBeNull();
				const fromLink = figures();
				expect(variants().retire).toBe("plain");
				expect(fromLink["retire.retire.data-now"]).toBe("20000000");
				await userEvent.setup().click(button(W.replace));
				expect(figures()).toEqual(fromLink);
			},
		);

		behaviour(
			"a link whose age is past 55, over EPF saved under 55: the EPF tile shows What you own's EPF at the link's age, as Save then keeps it (CR423-1, RE423-1)",
			async () => {
				// Saved at 40: Akaun Persaraan RM 200,000, Sejahtera RM 30,000, Fleksibel RM 10,000.
				await visit(
					`${path}#gross=8000&age=40&epf=200000&epfs=30000&epff=10000`,
				);
				await userEvent.setup().click(button(W.save));
				cleanup();
				await visit(`${path}#gross=5000&age=57&status=single`);
				expect(band()).not.toBeNull();
				const fromLink = figures();
				// From 55 the three accounts are Akaun 55 and Akaun Emas together, as What you own shows them.
				expect(fromLink["retire.retire.data-now"]).toBe("24000000");
				await userEvent.setup().click(button(W.replace));
				expect(figures()["retire.retire.data-now"]).toBe("24000000");
			},
		);

		it("a link of EPF's other accounts only, with no Akaun Persaraan kept: the EPF tile asks for Akaun Persaraan, not a projection from RM 0, and so after Save (CR423-5)", async () => {
			const persaraan = () =>
				document
					.querySelector('[data-tile="retire"]')
					?.textContent?.includes(W.noPersaraan);
			await visit(`${path}#gross=8000&age=40&epfs=3000`);
			expect(band()).not.toBeNull();
			expect(variants().retire).toBe("prompt");
			expect(persaraan()).toBe(true);
			// The prompt opens What you own's EPF form, where Akaun Persaraan is entered (RE423-3).
			expect(
				document
					.querySelector('[data-tile="retire"] a[href]')
					?.getAttribute("href"),
			).toMatch(/\/what-you-own#edit-epf$/);
			// Net worth still counts the account the link gave.
			expect(variants().networth).toBe("plain");
			await userEvent.setup().click(button(W.save));
			expect(variants().retire).toBe("prompt");
			expect(persaraan()).toBe(true);
		});

		behaviour(
			"a link of EPF's other accounts only, over Akaun Persaraan kept on What you own: the EPF tile projects from the kept Akaun Persaraan (CR423-5)",
			async () => {
				await visit(`${path}#gross=8000&age=40&epf=200000`);
				await userEvent.setup().click(button(W.save));
				cleanup();
				await visit(`${path}#gross=8000&age=40&epfs=3000`);
				expect(band()).not.toBeNull();
				expect(variants().retire).toBe("plain");
				expect(figures()["retire.retire.data-now"]).toBe("20000000");
			},
		);
	});

	behaviours(
		"Your map's link keys (#423, story 46): each one llms.txt gives feeds the tile it did on the old page",
		() => {
			const BASE = "gross=5000&age=30";
			const read = async (link: string) => {
				await visit(`${path}#${link}`);
				const shown = figures();
				cleanup();
				dropUnsaved();
				sessionStorage.clear();
				return shown;
			};

			// Each case named by its key and the tile it reads, since a key can feed more than one (CR423-6).
			it.each(
				(
					[
						["age", BASE, "gross=5000", "takehome.take-home.data-sen"],
						["gross", "gross=6000&age=30", BASE, "takehome.take-home.data-sen"],
						[
							"status and spouse",
							`${BASE}&status=married&spouse=not-working`,
							BASE,
							"takehome.take-home.data-sen",
						],
						[
							"kids",
							`${BASE}&status=married&spouse=working&kids=3`,
							`${BASE}&status=married&spouse=working`,
							"takehome.take-home.data-sen",
						],
						["skbbk", `${BASE}&skbbk=0`, BASE, "takehome.take-home.data-sen"],
						[
							"zakat",
							`${BASE}&zakat=1&loan=car:500`,
							`${BASE}&loan=car:500`,
							"left.left-after.data-sen",
						],
						[
							"wife",
							`${BASE}&status=married&spouse=working&zakat=1&wife=1&loan=car:500`,
							`${BASE}&status=married&spouse=working&zakat=1&loan=car:500`,
							"left.left-after.data-sen",
						],
						["epf", `${BASE}&epf=45000`, BASE, "retire.retire.data-now"],
						[
							"epftype",
							`${BASE}&epf=45000&epftype=syariah`,
							`${BASE}&epf=45000`,
							"retire.retire.data-sen",
						],
						[
							"year",
							`${BASE}&epf=45000&year=2025`,
							`${BASE}&epf=45000`,
							"retire.retire.data-rules-year",
						],
						[
							"loan",
							`${BASE}&loan=house:1000`,
							BASE,
							"left.dsr.data-basis-points",
						],
						["card", `${BASE}&card=3000`, BASE, "owe.owe.data-sen"],
						[
							"bnpl",
							`${BASE}&bnpl=120&loan=car:500`,
							`${BASE}&loan=car:500`,
							"left.left-after.data-sen",
						],
						[
							"pay",
							`${BASE}&pay=rent:900&loan=car:500`,
							`${BASE}&loan=car:500`,
							"left.left-after.data-sen",
						],
						[
							"own",
							`${BASE}&own=bank:5000&loan=car:500`,
							`${BASE}&loan=car:500`,
							"buffer.months.data-tenths",
						],
						[
							"epfs",
							`own=bank:5000&epf=45000&epfs=9000`,
							`own=bank:5000&epf=45000`,
							"networth.net-worth.data-sen",
						],
						[
							"epff",
							`own=bank:5000&epf=45000&epff=3000`,
							`own=bank:5000&epf=45000`,
							"networth.net-worth.data-sen",
						],
						// Akaun Fleksibel is available now, and zakat through salary a commitment, as llms.txt's
						// Safety buffer row says (CR423-2).
						[
							"epff",
							`${BASE}&loan=car:500&epff=3000`,
							`${BASE}&loan=car:500`,
							"buffer.available.data-sen",
						],
						[
							"zakat",
							`${BASE}&loan=car:500&own=bank:5000&zakat=1`,
							`${BASE}&loan=car:500&own=bank:5000`,
							"buffer.available.data-commitments",
						],
					] as const
				).map(
					([key, withKey, without, figure]) =>
						[
							`${key} (${TILE_NAME[figure.split(".")[0]]})`,
							withKey,
							without,
							figure,
						] as const,
				),
			)("%s", async (_, withKey, without, figure) => {
				const a = (await read(withKey))[figure];
				const b = (await read(without))[figure];
				expect(a).not.toBeNull();
				expect(a).not.toBe(b);
			});

			it("v=1 is this version: the same figures as without it", async () => {
				expect(await read(`${EVERY}&v=1`)).toEqual(await read(EVERY));
			});

			it("the old page's example link (llms.txt): every tile it can fill shows the link's figures", async () => {
				await visit(
					`${path}#gross=8000&age=30&status=married&spouse=working&kids=2&epf=85000&epftype=syariah`,
				);
				expect(band()).not.toBeNull();
				expect(figures()).toMatchObject({
					"retire.retire.data-now": "8500000",
					"networth.net-worth.data-sen": "8500000",
				});
				for (const id of ["left", "takehome", "retire", "networth", "tax"])
					expect([id, variants()[id]]).not.toEqual([id, "prompt"]);
			});
		},
	);

	behaviours(
		"A link never reads or changes the tile arrangement (#423, story 47)",
		() => {
			it("a link with layout-like keys draws the kept layout as it is, and Save and Discard leave it kept as it was", async () => {
				saveOther();
				localStorage.setItem(mapLayoutStorageKey, LAYOUT);
				await visit(path);
				const kept = order();
				expect(kept).not.toContain("tax");
				expect(kept[0]).toBe("networth");
				cleanup();
				// Keys no Petawang link has: ignored whole, never read as a layout.
				await visit(
					`${path}#${SALARY}&layout=default&hidden=&order=tax,left&tiles=tax&reset=1`,
				);
				expect(band()).not.toBeNull();
				expect(order()).toEqual(kept);
				await userEvent.setup().click(button(W.replace));
				expect(order()).toEqual(kept);
				expect(localStorage.getItem(mapLayoutStorageKey)).toBe(LAYOUT);
				cleanup();
				await visit(`${path}#gross=9000&age=50`);
				await userEvent.setup().click(button(W.discard));
				expect(order()).toEqual(kept);
				expect(localStorage.getItem(mapLayoutStorageKey)).toBe(LAYOUT);
			});

			it("a link of layout-like keys alone is no link: no band, and the usual order", async () => {
				saveOther();
				await visit(`${path}#layout=1&order=tax&hidden=left`);
				expect(band()).toBeNull();
				expect(order()[0]).toBe("left");
				expect(order()).toContain("tax");
				expect(localStorage.getItem(mapLayoutStorageKey)).toBeNull();
			});
		},
	);
}

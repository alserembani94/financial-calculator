// Tests only (#319, #420): Your map's Net worth tile (the net worth card until #420) and the link to
// the Simulator, on the whole page in one language. MapScreen.net-worth.test.tsx runs it in English
// and .net-worth.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/what-you-own-copy.md §14, spec #415 and the overview's copy, never imported from
// the wording modules, so a change of words fails here first. The tile's figures are checked
// against What you own's own hero, rendered from the same storage: the card's checks, moved onto
// the tile.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
	act,
	cleanup,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import { commitmentsStorageKey } from "#/commitments/storage";
import { getRouter } from "#/router";
import { clearSaved } from "#/salary/shared/test/clear-saved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { simulatorStorageKey } from "#/simulator/storage";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";

/** The words a language's run expects, typed from the copy. */
export interface MapNetWorthWords {
	/** The language's address prefix: "" or "/ms". */
	prefix: string;
	/** The tile's title. */
	heading: string;
	/** Copy §14's "Without EPF: {amount}". */
	withoutEpf: (amount: string) => string;
	/** Story 35: no benchmark, so no signal. */
	noBenchmark: string;
	/** What you own's sentence below zero. */
	negative: string;
	/** The own-versus-owe picture's two names, and its text alternative. */
	bar: { own: string; owe: string };
	ownOwe: (own: string, owe: string) => string;
	/** The prompt's line with nothing entered on What you own. */
	prompt: string;
	/** "See What you own", at the tile's foot. */
	link: string;
	simulator: string;
	/** Your map's measure card's name, the working's button and the EPF field's label. */
	measure: string;
	working: string;
	field: string;
	/** "Clear saved details", and the prefill band's Discard. */
	clear: string;
	discard: string;
	/** Your map's empty state's heading. */
	empty: string;
	/**
	 * Your map's intro. The clause the card added after it (copy §29, owner question 4 (a)) went with
	 * the card (#420): the tile says it has no benchmark itself.
	 */
	intro: string;
}

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("⁠", "").trim();
/** A node's text as it reads, each part apart from the next. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const part of copy.querySelectorAll("p, li, div, h1, h2, h3, a"))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
const follows = (a: Node, b: Node) =>
	Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

/** Sets the device's clock, Date only: timers and typing keep real time. */
const clock = (iso: string) => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date(`${iso}T09:00:00`));
};

const salary = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-12-01",
			...more,
		}),
	);
const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 5, items }),
	);
const owing = (lines: Partial<Line>[]) =>
	JSON.stringify({
		lines: lines.map((line, i) => ({
			id: i + 1,
			name: "",
			enteredIn: "2026-12",
			...line,
		})),
	});
const commitments = (lines: Partial<Line>[]) =>
	localStorage.setItem(commitmentsStorageKey, owing(lines));
/** Another tab's change to storage, as the browser tells this one. */
const fromOtherTab = (key: string, value: string | null) =>
	act(() => {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, value);
		window.dispatchEvent(new StorageEvent("storage", { key }));
	});

/** EPF under 55 by account: RM 45,000.00, RM 9,000.00 and RM 6,000.00. */
const EPF = {
	id: 1,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
	enteredOn: "2026-12-01",
};
/**
 * EPF (RM 60,000.00), a bank account (RM 12,500.50) and half a house of RM 460,000.01, which
 * counts for RM 230,000.01, half a sen up: RM 302,500.51 owned.
 */
const ITEMS = [
	EPF,
	{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 1_250_050 },
	{
		id: 3,
		kind: "property",
		name: "",
		asAt: "2026-12",
		value: 46_000_001,
		share: 5_000,
	},
];
/**
 * A house loan with RM 100,000.00 owed and a card of RM 6,200.00 (RM 106,200.00 owed); a personal
 * loan with no amount owed, not counted; rent, which owes nothing; and a car loan whose last month
 * was November, owing nothing more.
 */
const LINES: Partial<Line>[] = [
	{ kind: "house", amount: 185_000, owed: 10_000_000 },
	{ kind: "card", amount: 620_000 },
	{ kind: "personal", amount: 42_000 },
	{ kind: "rent", amount: 150_000 },
	{
		kind: "car",
		amount: 90_000,
		owed: 5_000_000,
		monthsLeft: 2,
		enteredIn: "2026-10",
	},
];
/** Simulator settings far from its defaults: Your map never reads them. */
const SIMULATOR = JSON.stringify({
	version: 2,
	retire: 50,
	raise: 1_000,
	inflation: 500,
	compare: 100_000_000,
	off: [],
});

export function mapNetWorthCases(W: MapNetWorthWords) {
	const path = `${W.prefix}/map`;
	/** The Net worth tile, while it shows figures: null while it's a prompt, or with no grid. */
	const card = () => {
		const tile = document.querySelector<HTMLElement>('[data-tile="networth"]');
		return tile?.querySelector('[data-tile-variant="plain"]') ? tile : null;
	};
	/** The Net worth tile as a prompt, with nothing entered on What you own. */
	const prompt = () =>
		document
			.querySelector<HTMLElement>('[data-tile="networth"]')
			?.querySelector<HTMLElement>('[data-tile-variant="prompt"]') ?? null;
	/** The own-versus-owe list's name (What you own's sentence), its spaces as one space. */
	const picture = (tile: HTMLElement | null) =>
		norm(
			tile
				?.querySelector('[data-picture="own-owe"] ul')
				?.getAttribute("aria-label") ?? "",
		);
	/**
	 * The tile's text as it reads: the title, figure, lines, the picture's names with their amounts
	 * (CR420-1) and "See …". "Without EPF" only when it differs from the figure (PM420-6).
	 */
	const tileText = (figures: {
		net: string;
		withoutEpf?: string;
		own: string;
		owe: string;
	}) =>
		`${W.heading} ${figures.net}${
			figures.withoutEpf ? ` ${W.withoutEpf(figures.withoutEpf)}` : ""
		}${figures.net.startsWith("-") ? ` ${W.negative}` : ""} ${W.noBenchmark} ${
			W.bar.own
		} ${figures.own} ${W.bar.owe} ${figures.owe} ${W.link} →`;
	/** The intro under the h1, as it reads. */
	const intro = () =>
		read(screen.getByRole("heading", { level: 1 }).nextElementSibling ?? null);
	const simulatorLink = () => screen.queryByRole("link", { name: W.simulator });
	const figure = (name: string) =>
		card()?.querySelector(`[data-figure="${name}"]`) ?? null;
	const dsr = () =>
		document
			.querySelector('[data-figure="dsr"]')
			?.getAttribute("data-basis-points");
	const ndi = () =>
		document.querySelector('[data-figure="ndi"]')?.getAttribute("data-sen");

	async function visit(at: string) {
		const router = getRouter(createMemoryHistory({ initialEntries: [at] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		return view;
	}
	/** What you own's hero, as that page shows it from the same storage: its two figures, in sen. */
	async function hero() {
		const { unmount } = await visit(`${W.prefix}/what-you-own`);
		const sen = (name: string) =>
			document
				.querySelector(`main [data-figure="${name}"]`)
				?.getAttribute("data-sen");
		const shown = { net: sen("net-worth"), withoutEpf: sen("without-epf") };
		unmount();
		return shown;
	}

	beforeEach(() => clock("2026-12-07"));
	afterEach(() => {
		vi.useRealTimers();
		clear();
		localStorage.clear();
		// A link's details left showing stay in this tab's sessionStorage.
		sessionStorage.clear();
	});

	describe("Your map: the Net worth tile (#420; the net worth card, #319, copy §14)", () => {
		it("shows What you own's net worth and Without EPF, to the sen, with the loans from Commitments, own against owe, no benchmark, and links to What you own", async () => {
			salary();
			own(ITEMS);
			commitments(LINES);
			const expected = await hero();
			// RM 302,500.51 owned, RM 106,200.00 owed; RM 60,000.00 of it EPF.
			expect(expected).toEqual({ net: "19630051", withoutEpf: "13630051" });
			const { container } = await visit(path);
			const shown = card() as HTMLElement;
			expect(shown).not.toBeNull();
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe(expected.net);
			expect(figure("without-epf")?.getAttribute("data-sen")).toBe(
				expected.withoutEpf,
			);
			expect(read(shown)).toBe(
				tileText({
					net: "RM 196,300.51",
					withoutEpf: "RM 136,300.51",
					own: "RM 302,500.51",
					owe: "RM 106,200.00",
				}),
			);
			// The title is the tile's heading, its link to What you own, described by "See What you own".
			const title = within(shown).getByRole("link", {
				name: W.heading,
				description: W.link,
			});
			expect(title).toHaveAttribute("href", `${W.prefix}/what-you-own`);
			expect(title.closest("h2")).not.toBeNull();
			// Own against owe: both amounts on screen (in the text above), the list named by What you
			// own's own sentence; no image standing in for the figures (CR420-1).
			expect(picture(shown)).toBe(W.ownOwe("RM 302,500.51", "RM 106,200.00"));
			expect(shown.querySelector('[role="img"]')).toBeNull();
			// No signal: net worth has no published benchmark, and the tile says so (story 35). The
			// intro's clause went with the card.
			expect(shown.querySelector('[data-slot="signal"]')).toBeNull();
			expect(intro()).toBe(W.intro);
			// One of the overview's tiles, in the grid, before the projection and the Simulator's link.
			const grid = shown.closest("ul") as HTMLElement;
			expect(grid.getAttribute("aria-label")).not.toBeNull();
			const measure = screen.getByRole("region", { name: W.measure });
			expect(follows(shown, measure)).toBe(true);
			expect(follows(shown, simulatorLink() as HTMLElement)).toBe(true);
			// With the working open: happy-dom doesn't hide a closed panel's links.
			await userEvent
				.setup()
				.click(screen.getByRole("button", { name: W.working }));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("below zero, as What you own shows it: a minus sign, and no colour; with no EPF, no Without EPF line repeating the figure", async () => {
			salary();
			own([
				{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 1_250_050 },
			]);
			commitments([{ kind: "house", amount: 185_000, owed: 10_000_000 }]);
			const expected = await hero();
			await visit(path);
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe(expected.net);
			expect(expected.net).toBe("-8749950");
			expect(figure("without-epf")).toBeNull();
			expect(read(card())).toBe(
				tileText({
					net: "-RM 87,499.50",
					own: "RM 12,500.50",
					owe: "RM 100,000.00",
				}),
			);
		});

		it("Without EPF below zero: the minus stays with RM in the line (RE419-2)", async () => {
			salary();
			own([EPF]);
			commitments([{ kind: "house", amount: 185_000, owed: 10_000_000 }]);
			const expected = await hero();
			await visit(path);
			expect(expected).toEqual({ net: "-4000000", withoutEpf: "-10000000" });
			expect(figure("without-epf")?.getAttribute("data-sen")).toBe(
				expected.withoutEpf,
			);
			expect(read(card())).toBe(
				tileText({
					net: "-RM 40,000.00",
					withoutEpf: "-RM 100,000.00",
					own: "RM 60,000.00",
					owe: "RM 100,000.00",
				}),
			);
			// A word joiner after the minus.
			expect(figure("without-epf")?.textContent).toContain("-\u2060RM");
		});

		it("one sen below zero is below zero: What you own's sentence shows (QA420-2)", async () => {
			salary();
			own([{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 10_000 }]);
			commitments([{ kind: "house", amount: 185_000, owed: 10_001 }]);
			const expected = await hero();
			await visit(path);
			expect(expected.net).toBe("-1");
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe("-1");
			expect(read(card())).toBe(
				tileText({ net: "-RM 0.01", own: "RM 100.00", owe: "RM 100.01" }),
			);
			expect(read(card())).toContain(W.negative);
		});

		it("loans owed with nothing on What you own: the net worth below zero, as What you own shows it, not a prompt (PM420-2)", async () => {
			for (const withSalary of [true, false]) {
				if (withSalary) salary();
				commitments(LINES);
				const expected = await hero();
				expect(expected.net).toBe("-10620000");
				await visit(path);
				expect(prompt()).toBeNull();
				expect(figure("net-worth")?.getAttribute("data-sen")).toBe(
					expected.net,
				);
				expect(read(card())).toBe(
					tileText({
						net: "-RM 106,200.00",
						own: "RM 0.00",
						owe: "RM 106,200.00",
					}),
				);
				cleanup();
				localStorage.clear();
			}
		});

		it("a prompt when nothing is entered on What you own and nothing is owed: a salary, or Commitments with nothing owed, or both", async () => {
			const nothingOwed: Partial<Line>[] = [
				{ kind: "personal", amount: 42_000 },
				{ kind: "rent", amount: 150_000 },
			];
			for (const setUp of [
				() => salary(),
				() => {
					salary();
					commitments(nothingOwed);
				},
				() => commitments(nothingOwed),
			]) {
				setUp();
				const { unmount } = await visit(path);
				expect(card()).toBeNull();
				const shown = prompt() as HTMLElement;
				expect(read(shown)).toBe(`${W.heading} ${W.prompt} ${W.link} →`);
				expect(shown.querySelector("[data-figure]")).toBeNull();
				expect(within(shown).getByRole("link")).toHaveAttribute(
					"href",
					`${W.prefix}/what-you-own`,
				);
				expect(intro()).toBe(W.intro);
				unmount();
				localStorage.clear();
			}
			// Nothing saved at all: the welcome block, no tile.
			await visit(path);
			expect(document.querySelector('[data-tile="networth"]')).toBeNull();
		});

		it("EPF entered at 0.00 in every account is something entered: the card shows RM 0.00", async () => {
			salary();
			own([{ ...EPF, epf: { persaraan: 0, sejahtera: 0, fleksibel: 0 } }]);
			await visit(path);
			// Without EPF would repeat RM 0.00, so it isn't shown (PM420-6).
			expect(read(card())).toBe(
				tileText({ net: "RM 0.00", own: "RM 0.00", owe: "RM 0.00" }),
			);
			expect(picture(card())).toBe(W.ownOwe("RM 0.00", "RM 0.00"));
		});

		it("without a salary too: net worth doesn't need one (#276, 4)", async () => {
			own(ITEMS);
			commitments(LINES);
			const expected = await hero();
			await visit(path);
			// Something is saved, so the overview shows, not the welcome block (#419), with no field.
			expect(
				screen.queryByRole("heading", { name: W.empty, level: 2 }),
			).toBeNull();
			expect(screen.queryByRole("textbox", { name: W.field })).toBeNull();
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe(expected.net);
			// No projection to try other figures for.
			expect(simulatorLink()).toBeNull();
		});

		it("from 60 too, with the Simulator's link", async () => {
			salary({ age: 62 });
			own(ITEMS);
			await visit(path);
			expect(card()).not.toBeNull();
			expect(simulatorLink()).not.toBeNull();
		});

		it("appears once Akaun Persaraan is typed here, the figure What you own's EPF, and follows it", async () => {
			salary();
			const { unmount } = await visit(path);
			expect(card()).toBeNull();
			const user = userEvent.setup();
			await user.type(screen.getByRole("textbox", { name: W.field }), "45000");
			await waitFor(() =>
				expect(figure("net-worth")?.getAttribute("data-sen")).toBe("4500000"),
			);
			expect(figure("without-epf")?.getAttribute("data-sen")).toBe("0");
			expect(intro()).toBe(W.intro);
			unmount();
			expect(await hero()).toEqual({ net: "4500000", withoutEpf: "0" });
		});

		it("follows What you own and Commitments changed in another tab", async () => {
			salary();
			own(ITEMS);
			await visit(path);
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe("30250051");
			await fromOtherTab(commitmentsStorageKey, owing(LINES));
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe("19630051");
			await fromOtherTab(
				whatYouOwnStorageKey,
				JSON.stringify({ version: 5, items: [EPF] }),
			);
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe("-4620000");
			expect(figure("without-epf")?.getAttribute("data-sen")).toBe("-10620000");
			// What you own emptied: the loans still owed give a net worth below zero (PM420-2) ...
			await fromOtherTab(whatYouOwnStorageKey, null);
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe("-10620000");
			// ... and with Commitments gone too, the prompt.
			await fromOtherTab(commitmentsStorageKey, null);
			expect(card()).toBeNull();
			expect(prompt()).not.toBeNull();
			expect(intro()).toBe(W.intro);
		});

		it("hidden again once Akaun Persaraan is emptied here, when EPF held nothing else", async () => {
			salary();
			await visit(path);
			const user = userEvent.setup();
			const field = screen.getByRole("textbox", { name: W.field });
			await user.type(field, "45000");
			await waitFor(() =>
				expect(figure("net-worth")?.getAttribute("data-sen")).toBe("4500000"),
			);
			await user.clear(field);
			await waitFor(() => expect(card()).toBeNull());
			expect(prompt()).not.toBeNull();
			expect(intro()).toBe(W.intro);
		});

		it("a Commitments change in another tab leaves a link's lines, and the card's figure, as they were (#229)", async () => {
			salary();
			own(ITEMS);
			commitments([]);
			await visit(`${path}#gross=8000&age=40&card=6200`);
			const before = {
				net: figure("net-worth")?.getAttribute("data-sen"),
				dsr: dsr(),
				ndi: ndi(),
			};
			expect(before.net).toBe(String(30_250_051 - 620_000));
			expect(before.dsr).toBeDefined();
			await fromOtherTab(commitmentsStorageKey, owing(LINES));
			expect({
				net: figure("net-worth")?.getAttribute("data-sen"),
				dsr: dsr(),
				ndi: ndi(),
			}).toEqual(before);
			expect(screen.getByRole("button", { name: W.discard })).toBeVisible();
		});

		it.each([
			["saved details", ""],
			["a link's details only, unsaved", "#gross=8000&age=40"],
		])("the DSR and NDI cards follow Commitments changed in another tab, with %s showing", async (_, hash) => {
			salary();
			own(ITEMS);
			commitments([{ kind: "car", amount: 115_483 }]);
			// What a fresh visit shows with the house loan and the card, the other tab's list.
			commitments(LINES);
			const fresh = await visit(`${path}${hash}`);
			const expected = { dsr: dsr(), ndi: ndi() };
			fresh.unmount();
			commitments([{ kind: "car", amount: 115_483 }]);
			await visit(`${path}${hash}`);
			expect(dsr()).not.toBe(expected.dsr);
			await fromOtherTab(commitmentsStorageKey, owing(LINES));
			expect({ dsr: dsr(), ndi: ndi() }).toEqual(expected);
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe("19630051");
			if (hash)
				expect(screen.getByRole("button", { name: W.discard })).toBeVisible();
		});

		it("while a link's details show, follows Your map's figure saved to Salary's record by another tab (an older build), as What you own does", async () => {
			salary();
			own(ITEMS);
			await visit(`${path}#gross=8000&age=40`);
			expect(figure("net-worth")?.getAttribute("data-sen")).toBe("30250051");
			// An older build's Your map saves RM 50,000.00 to Salary's record only.
			const record = JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}");
			await fromOtherTab(
				salaryStorageKey,
				JSON.stringify({
					...record,
					savingsNow: {
						amount: 5_000_000,
						band: "under-55",
						enteredOn: "2026-12-07",
					},
				}),
			);
			const shown = figure("net-worth")?.getAttribute("data-sen");
			expect(shown).toBe(String(30_250_051 + 500_000));
			expect(screen.getByRole("button", { name: W.discard })).toBeVisible();
			cleanup();
			expect((await hero()).net).toBe(shown);
		});

		it("no figure once Clear saved details has cleared What you own", async () => {
			salary();
			own(ITEMS);
			await visit(path);
			expect(card()).not.toBeNull();
			await clearSaved(userEvent.setup(), W.clear);
			await waitFor(() => expect(card()).toBeNull());
		});

		it("while a link's unsaved details show: What you own's list as saved, with the link's commitments, as What you own shows them (#229)", async () => {
			salary();
			own(ITEMS);
			commitments([]);
			// The link's card owes RM 6,200.00; its house loan gives no amount owed.
			const first = await visit(
				`${path}#gross=8000&age=40&loan=house:1850&card=6200`,
			);
			expect(screen.getByRole("button", { name: W.discard })).toBeVisible();
			const shown = figure("net-worth")?.getAttribute("data-sen");
			expect(shown).toBe(String(30_250_051 - 620_000));
			first.unmount();
			// What you own, in the same tab while the link's lines show, gives the same figure.
			expect((await hero()).net).toBe(shown);
			await visit(path);
			await userEvent
				.setup()
				.click(screen.getByRole("button", { name: W.discard }));
			await waitFor(() =>
				expect(figure("net-worth")?.getAttribute("data-sen")).toBe("30250051"),
			);
		});
	});

	describe("Your map: Try your own figures in the Simulator (#319; decision #280, 1)", () => {
		it("links to the Simulator after the projection and its working, under the overview's DSR (#419)", async () => {
			salary({
				savingsNow: {
					amount: 4_500_000,
					band: "under-55",
					enteredOn: "2026-12-01",
				},
			});
			commitments([{ kind: "car", amount: 115_483 }]);
			await visit(path);
			const link = simulatorLink() as HTMLElement;
			expect(link).toHaveAttribute("href", `${W.prefix}/simulator`);
			const working = screen.getByRole("button", { name: W.working });
			expect(follows(working, link)).toBe(true);
			const dsr = document.querySelector('[data-figure="dsr"]') as Element;
			expect(follows(dsr, link)).toBe(true);
		});

		it("Your map's projection and benchmark stay as they are, whatever What you own and the Simulator hold", async () => {
			const SAVINGS = {
				savingsNow: {
					amount: 4_500_000,
					band: "under-55",
					enteredOn: "2026-12-01",
				},
			};
			salary(SAVINGS);
			const before = await visit(path);
			const measure = () =>
				read(screen.getByRole("region", { name: W.measure }));
			/** The working's panel, opened. */
			const openWorking = async () => {
				const button = screen.getByRole("button", { name: W.working });
				await userEvent.setup().click(button);
				return read(
					document.getElementById(button.getAttribute("aria-controls") ?? ""),
				);
			};
			const alone = measure();
			expect(alone).toMatch(/RM/);
			const working = await openWorking();
			expect(working).not.toBe("");
			before.unmount();
			localStorage.clear();

			salary(SAVINGS);
			own([
				// The same Akaun Persaraan, with the other accounts, voluntary contributions and an own
				// rate: Your map counts Akaun Persaraan on EPF's own assumptions only.
				{
					...EPF,
					monthly: 50_000,
					route: "topup",
					ownRate: 800,
					salaryCopy: SAVINGS.savingsNow,
				},
				...ITEMS.slice(1),
			]);
			commitments(LINES);
			localStorage.setItem(simulatorStorageKey, SIMULATOR);
			await visit(path);
			expect(card()).not.toBeNull();
			expect(measure()).toBe(alone);
			expect(await openWorking()).toBe(working);
		});
	});
}

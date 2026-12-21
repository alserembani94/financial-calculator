// Your map's overview (#419, spec #415 "Testing Decisions", seam 2): the page rendered in the app,
// through the router, from saved Salary and Commitments records. Every expected word is typed
// here from the spec, CONTEXT.md and Commitments' copy, never imported from a wording module, so a
// change of wording fails a test. Figure checks carried over from #228's DSR and NDI cards: the
// tile shows the same figures Commitments does (RM 5,000 at 30, single: take-home RM 4,268.20).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { clearCommitments, saveCommitments } from "#/commitments/storage";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clearSaved } from "#/salary/shared/test/clear-saved";
import { clear, salaryStorageKey } from "#/salary/storage";

vi.mock("#/devtools", () => ({ default: () => null }));

const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-01",
			...more,
		}),
	);
const lines = (...each: Record<string, unknown>[]) =>
	localStorage.setItem(
		"petawang-commitments",
		JSON.stringify({
			lines: each.map((line, i) => ({
				id: i + 1,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
		}),
	);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-07T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	dropUnsaved();
	localStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3, span"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

const tile = (id: string) =>
	document.querySelector<HTMLElement>(`[data-tile="${id}"]`);
const figure = (id: string, name: string) =>
	tile(id)?.querySelector(`[data-figure="${name}"]`);
const sen = (id: string, name: string) =>
	figure(id, name)?.getAttribute("data-sen") ?? null;
const dsrBasisPoints = () =>
	figure("left", "dsr")?.getAttribute("data-basis-points") ?? null;
/** The picture inside `node` whose text alternative reads `name` (white space as one space). */
const img = (node: HTMLElement, name: string | RegExp) =>
	[...node.querySelectorAll<HTMLElement>('[role="img"]')].find((el) => {
		const label = norm(el.getAttribute("aria-label") ?? "");
		return typeof name === "string" ? label === name : name.test(label);
	});
const grid = () => screen.queryByRole("list", { name: "Overview" });

const TITLES = [
	"Left after commitments",
	"Take-home",
	"Safety buffer",
	"EPF retirement savings",
	"What you owe",
	"Net worth",
	"Tax relief this year",
];

describe("Your map's overview: nothing saved (story 39)", () => {
	it("shows the welcome block and the list of what will appear, and no grid", async () => {
		const { container } = await visit("/map");
		const welcome = screen.getByRole("region", {
			name: "Nothing on your map yet",
		});
		expect(text(welcome)).toBe(
			`Nothing on your map yet Your map brings together what you add on each page. Start with Salary. What will appear here ${TITLES.join(" ")} Add your salary`,
		);
		expect(
			within(welcome).getByRole("list", { name: "What will appear here" }),
		).toBeInTheDocument();
		expect(
			within(welcome).getByRole("link", { name: "Add your salary" }),
		).toHaveAttribute("href", "/salary");
		expect(grid()).toBeNull();
		expect(container.querySelector("[data-tile]")).toBeNull();
		// No "About you" without details.
		expect(screen.queryByText(/^About you/)).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		["an empty Commitments list", () => lines()],
		["Tax relief's answers", () => localStorage.setItem("petawang-tax", "{}")],
		["a salary that isn't valid", () => saved({ salary: 100 })],
		// CR419-1: What you own's list alone, with no salary.
		[
			"What you own's list",
			() =>
				localStorage.setItem(
					"petawang-what-you-own",
					JSON.stringify({
						version: 5,
						items: [
							{
								id: 1,
								kind: "bank",
								name: "",
								asAt: "2026-12",
								value: 500_000,
							},
						],
					}),
				),
		],
	])("with %s saved, the grid shows instead", async (_, keep) => {
		keep();
		await visit("/map");
		expect(grid()).not.toBeNull();
		expect(
			screen.queryByRole("region", { name: "Nothing on your map yet" }),
		).toBeNull();
	});
});

describe("Your map's overview: the grid (#419)", () => {
	it("holds the seven tiles in the default order, each a heading linking to its page", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 });
		const { container } = await visit("/map");
		const items = [
			...(grid() as HTMLElement).querySelectorAll<HTMLElement>(":scope > li"),
		];
		expect(items.map((li) => li.dataset.tile)).toEqual([
			"left",
			"takehome",
			"buffer",
			"retire",
			"owe",
			"networth",
			"tax",
		]);
		const links = items.map((li) =>
			within(li).getByRole("heading", { level: 2 }).querySelector("a"),
		);
		expect(links.map((a) => a?.textContent)).toEqual(TITLES);
		expect(links.map((a) => a?.getAttribute("href"))).toEqual([
			"/commitments",
			"/salary",
			"/what-you-own",
			"/what-you-own#edit-epf",
			"/commitments",
			"/what-you-own",
			"/tax-relief",
		]);
		// Each link is described by its "See …" line (hidden below 12rem; the title still opens it).
		expect(
			screen.getByRole("link", { name: "Left after commitments" }),
		).toHaveAccessibleDescription("See Commitments");
		expect(
			screen.getByRole("link", { name: "Take-home" }),
		).toHaveAccessibleDescription("See Salary");
		expect(
			screen.getByRole("link", { name: "Tax relief this year" }),
		).toHaveAccessibleDescription("See Tax relief");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("places each tile for 1, 2, 3 and 4 columns: layout A, phone at 2 columns or fewer", async () => {
		saved();
		await visit("/map");
		const at = (id: string) => {
			const style = (tile(id) as HTMLElement).style;
			return [1, 2, 3, 4].map(
				(n) =>
					`${style.getPropertyValue(`--bento-col-${n}`)} | ${style.getPropertyValue(`--bento-row-${n}`)}`,
			);
		};
		expect(at("left")).toEqual([
			"1 / span 1 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
		]);
		// Desktop 2x1 retire floats to the third row; phone 1x1 fills beside buffer.
		expect(at("retire")).toEqual([
			"1 / span 1 | 5 / span 1",
			"2 / span 1 | 4 / span 1",
			"1 / span 2 | 4 / span 1",
			"1 / span 2 | 3 / span 1",
		]);
		// Phone: tax 2x1 last; desktop: tax 1x1 at the end of the third row.
		expect(at("tax")).toEqual([
			"1 / span 1 | 8 / span 1",
			"1 / span 2 | 6 / span 1",
			"3 / span 1 | 4 / span 1",
			"4 / span 1 | 3 / span 1",
		]);
	});

	it("says About you: age, family status, children and the rules year", async () => {
		saved({ age: 41, status: "married-spouse-working", children: 2 });
		await visit("/map");
		expect(
			screen.getByText(
				"About you: age 41 · Married, spouse works · 2 children · 2026 rules",
			),
		).toBeInTheDocument();
	});

	it.each([
		[0, "no children"],
		[1, "1 child"],
	])("About you with %i children: %s", async (children, words) => {
		saved({ children });
		await visit("/map");
		expect(
			screen.getByText(`About you: age 30 · Single · ${words} · 2026 rules`),
		).toBeInTheDocument();
	});
});

describe("Your map's overview: Left after commitments (stories 8 to 16)", () => {
	it("shows what's left, Commitments' split, the DSR against BNM's line with PIDM's band unlabelled, the sources and the NDI line", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 }, { kind: "rent", amount: 100_000 });
		await visit("/map");
		const left = tile("left") as HTMLElement;
		expect(left.querySelector("[data-tile-variant]")).toHaveAttribute(
			"data-tile-variant",
			"hero",
		);
		// Take-home RM 4,268.20 less RM 1,154.83 of loans and RM 1,000.00 rent.
		expect(sen("left", "left-after")).toBe(String(426_820 - 215_483));
		expect(sen("left", "dsr")).toBeNull();
		expect(dsrBasisPoints()).toBe("2706");
		expect(sen("left", "ndi")).toBe("311337");
		expect(text(left)).toBe(
			[
				"Left after commitments",
				"RM 2,113.37 a month",
				"From RM 4,268.20 take-home, after RM 2,154.83 of commitments",
				"Commitments Left",
				"Debt service ratio (DSR)",
				"27.06%",
				"Below BNM's 60% high-DSR line",
				"27.06% BNM 60%",
				"Sources: BNM, PIDM",
				"BNM's net disposable income (NDI), loans and credit only: RM 3,113.37 a month",
				"See Commitments →",
			].join(" "),
		);
		// The split bar names every figure, as Commitments' bar does.
		expect(
			img(
				left,
				"Of RM 4,268.20 take-home: loans and credit RM 1,154.83 (27.06%), other monthly payments RM 1,000.00 (23.43%), left after these RM 2,113.37 (49.51%).",
			),
		).toBeTruthy();
		// The scale: BNM's 60% tick, PIDM's 30% to 40% shaded, named only in the text alternative.
		const scale = img(
			left,
			"27.06% of your take-home goes to loans and credit. BNM 60%. PIDM 30% to 40%.",
		) as HTMLElement;
		const band = scale.querySelector("[data-band]") as HTMLElement;
		expect([band.style.left, band.style.right]).toEqual(["30%", "60%"]);
		expect(text(scale)).not.toContain("PIDM");
		// Commitments' own hero line: no CIMB bands, no other lender's lines, anywhere.
		expect(document.body.textContent).not.toMatch(/CIMB|70%|40% to 60%/);
		// No pair note: NDI isn't under RM 1,000.
		expect(text(left)).not.toContain("the pair BNM's analysis flags");
	});

	it("above BNM's 60% with NDI under RM 1,000: the concern side and BNM's pair note, in Commitments' words", async () => {
		saved({ salary: 300_000 });
		lines({ kind: "house", amount: 180_000 });
		await visit("/map");
		const left = text(tile("left"));
		expect(left).toContain("Above BNM's 60% high-DSR line");
		expect(left).toContain(
			"Under RM 1,000 with a DSR above 60%, the pair BNM's analysis flags",
		);
		expect(Number(dsrBasisPoints())).toBeGreaterThan(6000);
		expect(Number(sen("left", "ndi"))).toBeLessThan(100_000);
	});

	it("NDI under RM 1,000 with a DSR not above 60%: no pair note (it applies only to both)", async () => {
		saved({ salary: 170_000 });
		lines({ kind: "car", amount: 60_000 });
		await visit("/map");
		expect(Number(dsrBasisPoints())).toBeLessThanOrEqual(6000);
		expect(Number(sen("left", "ndi"))).toBeLessThan(100_000);
		expect(text(tile("left"))).not.toContain("the pair BNM's analysis flags");
	});

	it("commitments above take-home: what's left below zero, and by how much, as Commitments says it", async () => {
		saved({ salary: 200_000 });
		lines({ kind: "house", amount: 250_000 });
		await visit("/map");
		const takeHome = Number(sen("left", "take-home"));
		expect(sen("left", "left-after")).toBe(String(takeHome - 250_000));
		expect(sen("left", "over")).toBe(String(250_000 - takeHome));
		expect(text(tile("left"))).toMatch(
			/Your commitments are RM [\d,.]+ a month more than your take-home\./,
		);
	});

	it("saved-but-empty Commitments counts as RM 0: DSR 0%, NDI all of take-home (story 42)", async () => {
		saved();
		lines();
		await visit("/map");
		expect(sen("left", "left-after")).toBe("426820");
		expect(dsrBasisPoints()).toBe("0");
		expect(text(tile("left"))).toContain("0.00% Below BNM's 60% high-DSR line");
		expect(sen("left", "ndi")).toBe("426820");
		expect(text(tile("left"))).not.toContain("Add commitments");
	});

	it("payments only: no loans and credit, so a DSR of 0%", async () => {
		saved();
		lines({ kind: "rent", amount: 100_000 });
		await visit("/map");
		expect(sen("left", "left-after")).toBe("326820");
		expect(dsrBasisPoints()).toBe("0");
		// The split draws the payments as commitments (QA419-4, Q10): RM 1,000.00 against RM 3,268.20.
		const parts = [
			...(tile("left") as HTMLElement).querySelectorAll<HTMLElement>(
				"[data-part]",
			),
		].map((part) => [part.dataset.part, part.style.flexGrow]);
		expect(parts).toEqual([
			["Commitments", "100000"],
			["Left", "326820"],
		]);
	});

	it("payments only, above take-home: what's left below zero and by how much, not a prompt for loans", async () => {
		// Rent alone more than take-home: the over line in Commitments' words (HERO.over), which
		// counts every commitment, not its loans-and-credit sentence, and no DSR prompt.
		saved();
		lines({ kind: "rent", amount: 500_000 });
		await visit("/map");
		expect(sen("left", "left-after")).toBe("-73180");
		expect(sen("left", "over")).toBe("73180");
		expect(dsrBasisPoints()).toBe("0");
		const left = text(tile("left"));
		expect(left).toContain(
			"Your commitments are RM 731.80 a month more than your take-home.",
		);
		expect(left).not.toContain("Your loans and credit are");
		expect(left).not.toContain("Add a loan or card");
		expect(left).not.toContain("Add commitments");
		expect(tile("left")?.querySelector("[data-tile-variant]")).toHaveAttribute(
			"data-tile-variant",
			"hero",
		);
	});

	it("with Salary only: take-home and 'Add commitments to see what's left' (story 41)", async () => {
		saved();
		await visit("/map");
		const left = tile("left") as HTMLElement;
		expect(text(left)).toBe(
			"Left after commitments RM 4,268.20 a month Take-home, before commitments Add commitments to see what's left. See Commitments →",
		);
		expect(sen("left", "take-home")).toBe("426820");
		expect(figure("left", "dsr")).toBeFalsy();
		expect(left.querySelector("[data-tile-variant]")).toHaveAttribute(
			"data-tile-variant",
			"hero",
		);
	});

	it("with Commitments only: a hero asking for the salary, leading to Salary", async () => {
		lines({ kind: "car", amount: 115_483 });
		await visit("/map");
		expect(text(tile("left"))).toBe(
			"Left after commitments Add your salary and age to see what's left after commitments. See Salary →",
		);
		expect(
			screen.getByRole("link", { name: "Left after commitments" }),
		).toHaveAttribute("href", "/salary");
		expect(text(tile("takehome"))).toBe(
			"Take-home Add your salary and age to see your take-home. See Salary →",
		);
		// Still the hero (story 16; owner Q2), not a dashed prompt (CR419-2).
		const hero = (tile("left") as HTMLElement).querySelector(
			"[data-tile-variant]",
		) as HTMLElement;
		expect(hero).toHaveAttribute("data-tile-variant", "hero");
		expect(hero.className).not.toContain("border-dashed");
		expect(hero.className).toContain("bg-surface-accent");
	});

	it("a link with a salary and no age: asks for the salary and age (CR419-10)", async () => {
		await visit("/map#gross=5000&epf=45000");
		expect(text(tile("left"))).toBe(
			"Left after commitments Add your salary and age to see what's left after commitments. See Salary →",
		);
	});

	it("an empty list kept only in this tab, as storage refuses, counts as RM 0: a DSR of 0% (QA419-4, Q9)", async () => {
		saved();
		const setItem = localStorage.setItem.bind(localStorage);
		const refuse = vi
			.spyOn(localStorage, "setItem")
			.mockImplementation((key: string, value: string) => {
				if (key === "petawang-commitments")
					throw new DOMException("Full", "QuotaExceededError");
				setItem(key, value);
			});
		try {
			expect(saveCommitments([])).toBe(false);
			expect(localStorage.getItem("petawang-commitments")).toBeNull();
			await visit("/map");
			expect(dsrBasisPoints()).toBe("0");
			expect(text(tile("left"))).not.toContain("Add commitments");
		} finally {
			refuse.mockRestore();
			clearCommitments();
		}
	});

	it("at 60 and over too: the tile doesn't depend on age", async () => {
		saved({ age: 62 });
		lines({ kind: "car", amount: 115_483 });
		await visit("/map");
		// From 60 EPF is 4%, so take-home is more: the DSR is Commitments' sum on it.
		const takeHome = Number(sen("left", "take-home"));
		expect(takeHome).toBeGreaterThan(426_820);
		expect(dsrBasisPoints()).toBe(
			String(Math.round((115_483 * 10_000) / takeHome)),
		);
	});

	it("follows a link's unsaved details, then the saved salary after Discard (#229)", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 });
		await visit("/map#gross=8000&age=40&epf=45000");
		// RM 8,000 at 40, single: take-home RM 6,519.50 (PCB rounded up to 5 sen, #443).
		expect(dsrBasisPoints()).toBe("1771");
		expect(sen("takehome", "take-home")).toBe("651950");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Discard" }));
		await waitFor(() => expect(dsrBasisPoints()).toBe("2706"));
		expect(sen("takehome", "take-home")).toBe("426820");
	});

	it("after Save of a link's details: the figures from the salary just saved (CR228-4)", async () => {
		lines({ kind: "car", amount: 115_483 });
		await visit("/map#gross=8000&age=40&epf=45000");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Save as my details" }));
		await screen.findByText("Saved as your details on this device");
		expect(dsrBasisPoints()).toBe("1771");
		expect(sen("left", "ndi")).toBe(String(651_950 - 115_483));
	});

	it("Save of a link's commitments with none saved before: still counted, now saved", async () => {
		saved();
		await visit("/map#loan=car:1154.83");
		expect(dsrBasisPoints()).toBe("2706");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: /^Save/ }));
		await waitFor(() =>
			expect(localStorage.getItem("petawang-commitments")).not.toBeNull(),
		);
		await waitFor(() => expect(dsrBasisPoints()).toBe("2706"));
		expect(text(tile("left"))).not.toContain("Add commitments");
	});

	it("a link's commitments with no saved ones: counted, unsaved", async () => {
		saved();
		await visit("/map#loan=car:1154.83");
		expect(dsrBasisPoints()).toBe("2706");
	});

	it("follows another tab: an empty Commitments list saved there counts as RM 0, a DSR of 0%", async () => {
		saved();
		await visit("/map");
		expect(figure("left", "dsr")).toBeFalsy();
		await act(async () => {
			lines();
			window.dispatchEvent(
				new StorageEvent("storage", { key: "petawang-commitments" }),
			);
		});
		await waitFor(() => expect(dsrBasisPoints()).toBe("0"));
	});

	it("follows another tab: Tax relief saved there brings the grid in place of the welcome block", async () => {
		await visit("/map");
		expect(grid()).toBeNull();
		await act(async () => {
			localStorage.setItem("petawang-tax", "{}");
			window.dispatchEvent(
				new StorageEvent("storage", { key: "petawang-tax" }),
			);
		});
		await waitFor(() => expect(grid()).not.toBeNull());
	});

	it("Clear saved details: the welcome block in place of the grid", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 });
		await visit("/map");
		expect(grid()).not.toBeNull();
		await clearSaved(userEvent.setup());
		await waitFor(() => expect(grid()).toBeNull());
		expect(
			screen.getByRole("region", { name: "Nothing on your map yet" }),
		).toBeInTheDocument();
	});
});

describe("Your map's overview: Take-home (stories 20 to 22)", () => {
	it("shows Salary's take-home a month, the gross, the strip and the BreakdownBar for a large tile", async () => {
		saved();
		await visit("/map");
		const takehome = tile("takehome") as HTMLElement;
		expect(takehome.querySelector("[data-tile-variant]")).toHaveAttribute(
			"data-tile-variant",
			"plain",
		);
		expect(sen("takehome", "take-home")).toBe("426820");
		expect(sen("takehome", "gross")).toBe("500000");
		expect(text(takehome)).toMatch(
			/^Take-home RM 4,268\.20 a month From RM 5,000\.00 gross /,
		);
		// The strip's text alternative gives every part, with Salary's names.
		expect(
			img(
				takehome,
				"Of RM 5,000.00 gross: Take-home RM 4,268.20, EPF RM 550.00, SOCSO RM 61.90, EIS RM 9.90, PCB RM 110.00.",
			),
		).toBeTruthy();
		// The large tile's picture is Salary's BreakdownBar (shown from tile-lg by CSS).
		const breakdown = takehome.querySelector(
			'[data-picture="breakdown"]',
		) as HTMLElement;
		expect(breakdown.className).toContain("@tile-lg/tile:block");
		expect(text(breakdown)).toMatch(
			/^Take-home RM 4,268\.20 · 85\.4% EPF RM 550\.00/,
		);
		// PCB, SOCSO, EIS, employer's cost and zakat details stay on Salary.
		expect(text(takehome)).not.toMatch(/employer|zakat/i);
	});
});

describe("Your map's overview: prompt tiles (story 40, 44)", () => {
	it("with Salary only, the four tiles with nothing to show: a dashed prompt, a short line and the page that fills them (#420's three among them); Tax relief this year shows what it can (#422)", async () => {
		saved();
		await visit("/map");
		const prompts = {
			buffer: [
				"Safety buffer Add commitments to see how many months what's available now covers. See Commitments →",
				"/commitments",
			],
			retire: [
				"EPF retirement savings Add your EPF savings on What you own to see this. See What you own →",
				"/what-you-own#edit-epf",
			],
			owe: [
				"What you owe Add your loans on Commitments to see this. See Commitments →",
				"/commitments",
			],
			networth: [
				"Net worth Add what you own to see this. See What you own →",
				"/what-you-own",
			],
		};
		for (const [id, [words, href]] of Object.entries(prompts)) {
			const each = tile(id) as HTMLElement;
			expect(text(each)).toBe(words);
			expect(each.querySelector("[data-tile-variant]")).toHaveAttribute(
				"data-tile-variant",
				"prompt",
			);
			expect(within(each).getByRole("link")).toHaveAttribute("href", href);
		}
		// Salary alone gives Tax relief this year a refund to show, from Salary's own reliefs, and it
		// names what's missing (#422; decision #406, 3): not a prompt.
		expect(text(tile("tax"))).toMatch(
			/^Tax relief this year RM \S+ Possible refund when you file for 2026\. .* No reliefs added on Tax relief for 2026 yet\. See Tax relief →$/,
		);
		expect(tile("tax")?.querySelector("[data-tile-variant]")).toHaveAttribute(
			"data-tile-variant",
			"plain",
		);
	});

	it("no advice, scores, product names or lending suggestions anywhere on the overview (ADR-0001)", async () => {
		saved({ salary: 300_000 });
		lines({ kind: "house", amount: 180_000 });
		await visit("/map");
		const words = text(grid());
		expect(words).not.toMatch(
			/\byou should\b|\bscore\b|\brating\b|\bborrow\b|\bapply\b|\brecommend|\bbest\b|\bhealthy\b|\bon track\b|\bloan room\b/i,
		);
	});
});

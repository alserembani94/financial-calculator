// BentoGrid (#419): a list of tiles, placed at every column count by custom properties, and drawn
// in the order they're seen at the grid's column count (QA419-3). happy-dom applies no container
// queries: the column count is given through the grid's tracks and a stand-in ResizeObserver.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, screen, within } from "@testing-library/react";
import { Wallet } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import {
	type BentoColumns,
	BentoGrid,
	type BentoItem,
	type BentoPlace,
	bentoReadingOrder,
} from "./BentoGrid";
import { Tile } from "./Tile";

const at = (row: number, col: number, w: number, h: number): BentoPlace => ({
	row,
	col,
	w,
	h,
});

describe("BentoGrid", () => {
	it("is a list of its tiles in order, each placed at every column count with custom properties", async () => {
		const { container } = renderInApp(
			<BentoGrid
				aria-label="Overview"
				items={[
					{
						id: "a",
						at: {
							1: at(0, 0, 1, 2),
							2: at(0, 0, 2, 2),
							3: at(0, 0, 2, 2),
							4: at(0, 0, 2, 2),
						},
						children: <Tile title="A" icon={Wallet} href="/a" />,
					},
					{
						id: "b",
						at: {
							1: at(2, 0, 1, 1),
							2: at(2, 1, 1, 1),
							3: at(0, 2, 1, 1),
							4: at(0, 3, 1, 1),
						},
						children: <Tile title="B" icon={Wallet} href="/b" />,
					},
				]}
			/>,
		);
		const list = screen.getByRole("list", { name: "Overview" });
		const items = within(list).getAllByRole("listitem");
		expect(items.map((li) => li.dataset.tile)).toEqual(["a", "b"]);
		const vars = (li: HTMLElement) =>
			[1, 2, 3, 4].map(
				(n) =>
					`${li.style.getPropertyValue(`--bento-col-${n}`)} | ${li.style.getPropertyValue(`--bento-row-${n}`)}`,
			);
		expect(vars(items[0])).toEqual([
			"1 / span 1 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
		]);
		expect(vars(items[1])).toEqual([
			"1 / span 1 | 3 / span 1",
			"2 / span 1 | 3 / span 1",
			"3 / span 1 | 1 / span 1",
			"4 / span 1 | 1 / span 1",
		]);
		// Each count's place is picked by the grid's own width.
		for (const n of [2, 3, 4])
			expect(items[0].className).toContain(
				`@bento-${n}/bento:[grid-column:var(--bento-col-${n})]`,
			);
		expect(items[0].className).toContain("[grid-column:var(--bento-col-1)]");
		expect(list.className).toContain("grid-cols-1");
		expect(list.className).toContain("@bento-2/bento:grid-cols-2");
		expect(list.className).toContain("@bento-3/bento:grid-cols-3");
		expect(list.className).toContain("@bento-4/bento:grid-cols-4");
		expect(list.parentElement?.className).toContain("@container/bento");
		expect(await axe(container)).toHaveNoViolations();
	});
});

/** Layout A at 3 columns lets "c" float up beside "a": seen before "b". */
const FLOATS: BentoItem[] = [
	{
		id: "a",
		at: {
			1: at(0, 0, 1, 2),
			2: at(0, 0, 2, 2),
			3: at(0, 0, 2, 2),
			4: at(0, 0, 2, 2),
		},
		children: <Tile title="A" icon={Wallet} href="/a" />,
	},
	{
		id: "b",
		at: {
			1: at(2, 0, 1, 1),
			2: at(2, 0, 2, 1),
			3: at(2, 0, 2, 1),
			4: at(0, 2, 2, 1),
		},
		children: <Tile title="B" icon={Wallet} href="/b" />,
	},
	{
		id: "c",
		at: {
			1: at(3, 0, 1, 1),
			2: at(3, 0, 1, 1),
			3: at(0, 2, 1, 1),
			4: at(1, 2, 1, 1),
		},
		children: <Tile title="C" icon={Wallet} href="/c" />,
	},
];

describe("BentoGrid's reading order", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("orders by row, then column, at each count; ties keep their order", () => {
		const ids = (cols: BentoColumns) =>
			bentoReadingOrder(FLOATS, cols).map((item) => item.id);
		expect(ids(1)).toEqual(["a", "b", "c"]);
		expect(ids(2)).toEqual(["a", "b", "c"]);
		expect(ids(3)).toEqual(["a", "c", "b"]);
		expect(ids(4)).toEqual(["a", "b", "c"]);
		const same = FLOATS.map((item) => ({ ...item, at: FLOATS[0].at }));
		expect(bentoReadingOrder(same, 3).map((item) => item.id)).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("draws the tiles in the order they're seen at its measured column count, and says the count", () => {
		const observers: (() => void)[] = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(private callback: () => void) {}
				observe() {
					observers.push(this.callback);
				}
				disconnect() {}
				unobserve() {}
			},
		);
		const counts: BentoColumns[] = [];
		renderInApp(
			<BentoGrid
				aria-label="Overview"
				items={FLOATS}
				onColumns={(cols) => counts.push(cols)}
			/>,
		);
		const list = screen.getByRole("list", { name: "Overview" });
		const order = () =>
			within(list)
				.getAllByRole("listitem")
				.map((li) => li.dataset.tile);
		// Before it's measured: the items' own order.
		expect(order()).toEqual(["a", "b", "c"]);
		expect(list).not.toHaveAttribute("data-columns");
		const resize = (tracks: string) => {
			list.style.gridTemplateColumns = tracks;
			act(() => {
				for (const callback of observers) callback();
			});
		};
		resize("100px 100px 100px");
		expect(order()).toEqual(["a", "c", "b"]);
		expect(list).toHaveAttribute("data-columns", "3");
		// Focus follows: the links in the order they're seen.
		expect(
			within(list)
				.getAllByRole("link")
				.map((a) => a.textContent),
		).toEqual(["A", "C", "B"]);
		resize("100px 100px 100px 100px");
		expect(order()).toEqual(["a", "b", "c"]);
		resize("100px 100px");
		expect(order()).toEqual(["a", "b", "c"]);
		expect(counts).toEqual([3, 4, 2]);
	});
});

describe("BentoGrid while a tile is dragged (#425)", () => {
	afterEach(() => vi.unstubAllGlobals());

	const measured = (ui: Parameters<typeof renderInApp>[0]) => {
		const observers: (() => void)[] = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(private callback: () => void) {}
				observe() {
					observers.push(this.callback);
				}
				disconnect() {}
				unobserve() {}
			},
		);
		const view = renderInApp(ui);
		const list = screen.getByRole("list", { name: "Overview" });
		const resize = (tracks: string) => {
			list.style.gridTemplateColumns = tracks;
			act(() => {
				for (const callback of observers) callback();
			});
		};
		return { ...view, list, resize };
	};

	it("the spot: drawn first, under the tiles, hidden from screen readers, at the measured count only; nothing before it's measured", () => {
		const spot = { at: at(1, 2, 1, 1), children: <span>Drops here</span> };
		const { list, resize } = measured(
			<BentoGrid aria-label="Overview" items={FLOATS} spot={spot} />,
		);
		expect(list.querySelector("[data-drop-spot]")).toBeNull();
		resize("100px 100px 100px");
		const drawn = list.querySelector("[data-drop-spot]") as HTMLElement;
		expect(list.firstElementChild).toBe(drawn);
		expect(drawn).toHaveAttribute("aria-hidden", "true");
		expect(drawn).not.toHaveAttribute("data-tile");
		expect(within(list).getAllByRole("listitem")).toHaveLength(3);
		expect(drawn.style.getPropertyValue("--bento-col-3")).toBe("3 / span 1");
		expect(drawn.style.getPropertyValue("--bento-row-3")).toBe("2 / span 1");
		// Not drawn at any other count, so it never adds a track there.
		for (const other of ["1", "2", "4"])
			expect(drawn.style.getPropertyValue(`--bento-display-${other}`)).toBe(
				"none",
			);
	});

	it('order "given": the DOM keeps the items\' order, placement still follows `at`', () => {
		const { list, resize } = measured(
			<BentoGrid aria-label="Overview" items={FLOATS} order="given" />,
		);
		resize("100px 100px 100px");
		expect(
			within(list)
				.getAllByRole("listitem")
				.map((li) => li.dataset.tile),
		).toEqual(["a", "b", "c"]);
	});
});

describe("BentoGrid printed (#427)", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("isn't measured again while printing: the screen's count and order are what print", () => {
		const observers: (() => void)[] = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(private callback: () => void) {}
				observe() {
					observers.push(this.callback);
				}
				disconnect() {}
				unobserve() {}
			},
		);
		let printing = false;
		const screenMedia = window.matchMedia.bind(window);
		vi.stubGlobal("matchMedia", (query: string) =>
			query === "print"
				? {
						media: query,
						get matches() {
							return printing;
						},
						addEventListener() {},
						removeEventListener() {},
					}
				: screenMedia(query),
		);
		const counts: BentoColumns[] = [];
		renderInApp(
			<BentoGrid
				aria-label="Overview"
				items={FLOATS}
				onColumns={(cols) => counts.push(cols)}
			/>,
		);
		const list = screen.getByRole("list", { name: "Overview" });
		const order = () =>
			within(list)
				.getAllByRole("listitem")
				.map((li) => li.dataset.tile);
		const resize = (tracks: string) => {
			list.style.gridTemplateColumns = tracks;
			act(() => {
				for (const callback of observers) callback();
			});
		};
		resize("100px 100px 100px");
		expect(order()).toEqual(["a", "c", "b"]);
		// The printed page's two columns (styles.css, "Print") aren't taken for the screen's.
		printing = true;
		resize("100px 100px");
		expect(list).toHaveAttribute("data-columns", "3");
		expect(order()).toEqual(["a", "c", "b"]);
		// Back on screen, it's measured again.
		printing = false;
		resize("100px 100px");
		expect(list).toHaveAttribute("data-columns", "2");
		expect(counts).toEqual([3, 2]);
	});
});

describe("the bento and tile steps (tokens)", () => {
	// Pinned against spec #415 and the owner's decision on #411's columns (3 from an 840px screen, 4
	// from 1160px): bento-3 and bento-4 are the grid's width on Your map's page at those screens
	// (QA419-4, Q16). The e2e pins what each step does where Your map reaches it.
	it("are the spec's widths, in rem", () => {
		const css = readFileSync(
			join(import.meta.dirname, "../../styles.css"),
			"utf8",
		);
		const token = (name: string) =>
			css.match(new RegExp(`--container-${name}:\\s*([^;]+);`))?.[1];
		expect(
			[
				"bento-2",
				"bento-3",
				"bento-4",
				"tile-link",
				"tile-sm",
				"tile-md",
				"tile-lg",
			].map(token),
		).toEqual([
			"18rem",
			"49.5rem",
			"68rem",
			"12rem",
			"16rem",
			"24rem",
			"28rem",
		]);
	});
});

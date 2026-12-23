// Tests only (#424): arranging Your map's tiles on the whole page, in one language. The English run
// is MapScreen.arrange.test.tsx and the Malay one MapScreen.arrange.ms.test.tsx, each with every
// expected word typed from the issue and the copy, never imported from the wording modules, so a
// change of words fails here first. What's checked is what a person or a screen reader gets: the
// buttons, the menu, where each tile is drawn (the DOM order, which Tab follows), what's announced,
// where focus is, and the kept layout.
//
// happy-dom draws no grid, so the grid's column count is given the way the browser gives it: its
// computed tracks, read when a stand-in ResizeObserver calls back.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { commitmentsStorageKey } from "#/commitments/storage";
import { mapLayoutStorageKey } from "#/map/overview/saved-layout";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";

/** The words a language's run expects, typed from the copy. */
export interface ArrangeWords {
	prefix: string;
	overview: string;
	titles: {
		left: string;
		takehome: string;
		buffer: string;
		retire: string;
		owe: string;
		networth: string;
		tax: string;
	};
	start: string;
	done: string;
	reset: string;
	help: string;
	hiddenHeading: string;
	noneHidden: string;
	addBack: (title: string) => string;
	options: (title: string) => string;
	earlier: string;
	later: string;
	size: string;
	sizes: {
		small: string;
		wide: string;
		large: string;
		full: string;
		tall: string;
	};
	hide: string;
	where: (title: string, row: number, col: number, size: string) => string;
	picked: (title: string) => string;
	dropped: (title: string) => string;
	layoutChanged: (title: string) => string;
	cancelled: (title: string) => string;
	hidden: (title: string) => string;
	shown: (title: string) => string;
	edge: {
		left: (title: string) => string;
		right: (title: string) => string;
		up: (title: string) => string;
		down: (title: string) => string;
	};
	allHidden: string;
	/** BNM's 60% line's label on the DSR scale. */
	dsrMarker: string;
	notKept: string;
	resetSaid: string;
	clear: string;
}

const salary = () =>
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
		}),
	);

const kept = () =>
	JSON.parse(localStorage.getItem(mapLayoutStorageKey) ?? "null") as {
		version: number;
		desktop: {
			order: { id: string; w: number; h: number }[];
			hidden: string[];
		};
		phone: { order: { id: string; w: number; h: number }[]; hidden: string[] };
	} | null;

export function mapArrangeCases(W: ArrangeWords) {
	const behaviour = inEnglish(`${W.prefix}/map`);
	const path = `${W.prefix}/map`;
	let observers: ((entries: unknown[]) => void)[] = [];

	beforeEach(() => {
		observers = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(private callback: (entries: unknown[]) => void) {}
				observe() {
					observers.push(this.callback);
				}
				disconnect() {}
				unobserve() {}
			},
		);
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-07T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		clear();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	const grid = () => screen.getByRole("list", { name: W.overview });
	/** The grid as the browser would size it: `cols` tracks. */
	const columns = (cols: number) => {
		grid().style.gridTemplateColumns = Array(cols).fill("100px").join(" ");
		act(() => {
			for (const callback of observers) callback([]);
		});
	};
	/** The tiles in DOM order, which Tab follows. */
	const order = () =>
		[...grid().querySelectorAll<HTMLElement>(":scope > li")]
			.filter((li) => getComputedStyle(li).display !== "none")
			.map((li) => li.dataset.tile);
	const status = () =>
		document.querySelector<HTMLElement>('[role="status"][data-arrange-status]');
	const titleButton = (title: string) =>
		screen.getByRole("button", { name: new RegExp(`^${title},`) });

	async function visit(at = path, cols = 4) {
		const router = getRouter(createMemoryHistory({ initialEntries: [at] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		columns(cols);
		return view;
	}
	async function arrange(user: ReturnType<typeof userEvent.setup>) {
		await user.click(screen.getByRole("button", { name: W.start }));
	}
	async function menu(
		user: ReturnType<typeof userEvent.setup>,
		title: string,
		item: string,
		role: "menuitem" | "menuitemradio" = "menuitem",
	) {
		await user.click(screen.getByRole("button", { name: W.options(title) }));
		await user.click(screen.getByRole(role, { name: item }));
	}

	// Layout A at 4 columns: le le ta ta / le le bu ow / re re ne tx, in reading order.
	const A4 = ["left", "takehome", "buffer", "owe", "retire", "networth", "tax"];

	describe("Your map: arranging tiles (#424)", () => {
		behaviour(
			"read mode: Arrange tiles over the grid, tiles are links, no menus, no status",
			async () => {
				salary();
				await visit();
				expect(
					screen.getByRole("button", { name: W.start }),
				).toBeInTheDocument();
				expect(within(grid()).getAllByRole("link")).toHaveLength(7);
				expect(
					screen.queryByRole("button", { name: W.options(W.titles.tax) }),
				).toBeNull();
				expect(status()).toBeNull();
				expect(order()).toEqual(A4);
			},
		);

		it("Arrange tiles: Done in its place with focus kept, the help, Hidden tiles, a title button and a menu on each tile, nothing to open", async () => {
			const user = userEvent.setup();
			salary();
			const { container } = await visit();
			await arrange(user);
			const done = screen.getByRole("button", { name: W.done });
			expect(done).toHaveFocus();
			expect(screen.getByRole("button", { name: W.reset })).toBeInTheDocument();
			expect(screen.getByText(W.help)).toBeInTheDocument();
			const tray = screen.getByRole("region", { name: W.hiddenHeading });
			expect(within(tray).getByText(W.noneHidden)).toBeInTheDocument();
			expect(within(grid()).queryAllByRole("link")).toEqual([]);
			const net = titleButton(W.titles.networth);
			expect(net).toHaveAccessibleName(
				W.where(W.titles.networth, 3, 3, W.sizes.small.toLowerCase()),
			);
			expect(net).toHaveAccessibleDescription(W.help);
			expect(net).toHaveAttribute("aria-pressed", "false");
			for (const title of Object.values(W.titles))
				expect(
					screen.getByRole("button", { name: W.options(title) }),
				).toBeInTheDocument();
			// Nothing dimmed: no tile has an opacity or filter class while arranging.
			for (const card of grid().querySelectorAll("[data-tile-variant]"))
				expect(card.className).not.toMatch(
					/opacity-|grayscale|brightness|saturate/,
				);
			expect(status()).toHaveTextContent("");
			expect(await axe(container)).toHaveNoViolations();
			await user.click(done);
			expect(screen.getByRole("button", { name: W.start })).toHaveFocus();
			expect(within(grid()).getAllByRole("link")).toHaveLength(7);
		});

		behaviour(
			"the menu: Move later and Move earlier, said, drawn in the new order, kept for desktop only",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				await menu(user, W.titles.buffer, W.later);
				// Safety buffer after EPF: le le ta ta / le le re re / bu ow ne tx.
				expect(order()).toEqual([
					"left",
					"takehome",
					"retire",
					"buffer",
					"owe",
					"networth",
					"tax",
				]);
				expect(status()).toHaveTextContent(
					W.where(W.titles.buffer, 3, 1, W.sizes.small.toLowerCase()),
				);
				// Focus back on the tile's menu button, in its new place.
				await waitFor(() =>
					expect(
						screen.getByRole("button", { name: W.options(W.titles.buffer) }),
					).toHaveFocus(),
				);
				expect(kept()?.desktop.order.map((i) => i.id)).toEqual([
					"left",
					"takehome",
					"retire",
					"buffer",
					"owe",
					"networth",
					"tax",
				]);
				expect(kept()?.phone.order.map((i) => i.id)).toEqual([
					"left",
					"takehome",
					"buffer",
					"retire",
					"owe",
					"networth",
					"tax",
				]);
				await menu(user, W.titles.buffer, W.earlier);
				expect(order()).toEqual(A4);
				// Back to the usual order: not kept.
				expect(kept()).toBeNull();
				// The first tile can't go earlier.
				await user.click(
					screen.getByRole("button", { name: W.options(W.titles.left) }),
				);
				expect(
					screen.getByRole("menuitem", { name: W.earlier }),
				).toHaveAttribute("aria-disabled", "true");
			},
		);

		it("the menu's sizes: each with a tick on the current one; a new size is said and kept", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			await user.click(
				screen.getByRole("button", { name: W.options(W.titles.left) }),
			);
			const sizes = screen.getByRole("group", { name: W.size });
			expect(
				within(sizes)
					.getAllByRole("menuitemradio")
					.map((item) => [item.textContent, item.getAttribute("aria-checked")]),
			).toEqual([
				[W.sizes.wide, "false"],
				[W.sizes.large, "true"],
				[W.sizes.full, "false"],
			]);
			await user.click(
				screen.getByRole("menuitemradio", { name: W.sizes.full }),
			);
			expect(status()).toHaveTextContent(
				W.where(W.titles.left, 1, 1, W.sizes.full.toLowerCase()),
			);
			expect(kept()?.desktop.order[0]).toEqual({ id: "left", w: 4, h: 1 });
			// Shown 3 wide on 3 columns, still "Full width", and the tile says it has one row.
			columns(3);
			expect(
				document.querySelector('[data-tile="left"] [data-rows]'),
			).toHaveAttribute("data-rows", "1");
			await user.click(
				screen.getByRole("button", { name: W.options(W.titles.left) }),
			);
			expect(
				screen.getByRole("menuitemradio", { name: W.sizes.full }),
			).toHaveAttribute("aria-checked", "true");
		});

		it("Hide: out of the grid into Hidden tiles, said, focus on its Add back; Add back puts it at the end", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			await menu(user, W.titles.networth, W.hide);
			expect(order()).not.toContain("networth");
			expect(status()).toHaveTextContent(W.hidden(W.titles.networth));
			const tray = screen.getByRole("region", { name: W.hiddenHeading });
			const addBack = within(tray).getByRole("button", {
				name: W.addBack(W.titles.networth),
			});
			await waitFor(() => expect(addBack).toHaveFocus());
			expect(kept()?.desktop.hidden).toEqual(["networth"]);
			expect(kept()?.phone.hidden).toEqual([]);
			await user.click(addBack);
			expect(order().at(-1)).toBe("networth");
			expect(status()).toHaveTextContent(
				`${W.shown(W.titles.networth)} ${W.where(W.titles.networth, 3, 4, W.sizes.small.toLowerCase())}`,
			);
			expect(titleButton(W.titles.networth)).toHaveFocus();
			expect(within(tray).getByText(W.noneHidden)).toBeInTheDocument();
		});

		behaviour("hiding Left after commitments leaves no hero", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			await menu(user, W.titles.left, W.hide);
			expect(document.querySelector('[data-tile-variant="hero"]')).toBeNull();
			expect(order()[0]).toBe("takehome");
		});

		it("Back to the usual order: at once, said, and nothing kept", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			await menu(user, W.titles.tax, W.hide);
			await menu(user, W.titles.owe, W.sizes.wide, "menuitemradio");
			expect(kept()).not.toBeNull();
			const reset = screen.getByRole("button", { name: W.reset });
			await user.click(reset);
			expect(order()).toEqual(A4);
			expect(status()).toHaveTextContent(W.resetSaid);
			expect(reset).toHaveFocus();
			expect(kept()).toBeNull();
		});

		it("the keyboard: Space picks up, arrows move with focus on the tile, Space puts down, Escape puts back", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			const buffer = () => titleButton(W.titles.buffer);
			buffer().focus();
			await user.keyboard(" ");
			expect(buffer()).toHaveAttribute("aria-pressed", "true");
			expect(status()).toHaveTextContent(W.picked(W.titles.buffer));
			await user.keyboard("{ArrowRight}");
			expect(order().indexOf("buffer")).toBe(3);
			expect(buffer()).toHaveFocus();
			expect(status()).toHaveTextContent(
				W.where(W.titles.buffer, 3, 1, W.sizes.small.toLowerCase()),
			);
			await user.keyboard("{ArrowUp}");
			expect(buffer()).toHaveFocus();
			await user.keyboard(" ");
			expect(buffer()).toHaveAttribute("aria-pressed", "false");
			expect(status()).toHaveTextContent(W.dropped(W.titles.buffer));
			const afterDrop = order();
			// Picked up again, moved, and Escape: back where it was, said.
			await user.keyboard(" ");
			await user.keyboard("{ArrowDown}");
			expect(order()).not.toEqual(afterDrop);
			await user.keyboard("{Escape}");
			expect(order()).toEqual(afterDrop);
			expect(buffer()).toHaveFocus();
			expect(buffer()).toHaveAttribute("aria-pressed", "false");
			expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
			// Arrows do nothing to a tile that isn't picked up.
			await user.keyboard("{ArrowRight}");
			expect(order()).toEqual(afterDrop);
		});

		it("a tile picked up on 2 columns isn't moved by the arrows once the grid has 4: the desktop layout stays (CR424-1)", async () => {
			const user = userEvent.setup();
			salary();
			await visit(path, 2);
			await arrange(user);
			titleButton(W.titles.owe).focus();
			await user.keyboard(" ");
			expect(titleButton(W.titles.owe)).toHaveAttribute("aria-pressed", "true");
			columns(4);
			expect(titleButton(W.titles.owe)).toHaveAttribute(
				"aria-pressed",
				"false",
			);
			// Put down, and said (QA424-1).
			expect(status()).toHaveTextContent(W.layoutChanged(W.titles.owe));
			titleButton(W.titles.owe).focus();
			await user.keyboard("{ArrowRight}");
			expect(kept()).toBeNull();
			expect(order()).toEqual(A4);
			// Escape has nothing to put back, so it never says it did.
			await user.keyboard("{Escape}");
			expect(status()).toHaveTextContent(W.layoutChanged(W.titles.owe));
			expect(kept()).toBeNull();
			// Back on 2 columns, the tile is still put down: the arrows move nothing.
			columns(2);
			expect(titleButton(W.titles.owe)).toHaveAttribute(
				"aria-pressed",
				"false",
			);
			titleButton(W.titles.owe).focus();
			await user.keyboard("{ArrowRight}");
			expect(kept()).toBeNull();
		});

		behaviour(
			"a tile picked up and moved on 4 columns, then 2: its move stays in the desktop layout, the phone's is untouched, and Escape claims nothing (QA424-1)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				titleButton(W.titles.buffer).focus();
				await user.keyboard(" ");
				await user.keyboard("{ArrowRight}");
				const desktop = kept()?.desktop;
				expect(desktop?.order.map((i) => i.id)).not.toEqual(A4);
				columns(2);
				expect(status()).toHaveTextContent(W.layoutChanged(W.titles.buffer));
				titleButton(W.titles.buffer).focus();
				await user.keyboard("{ArrowRight}");
				await user.keyboard("{Escape}");
				expect(status()).toHaveTextContent(W.layoutChanged(W.titles.buffer));
				expect(kept()?.desktop).toEqual(desktop);
				expect(kept()?.phone.order.map((i) => i.id)).toEqual([
					"left",
					"takehome",
					"buffer",
					"retire",
					"owe",
					"networth",
					"tax",
				]);
			},
		);

		behaviour(
			"the arrows move only the tile picked up, not the one focus moved to (M23)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				titleButton(W.titles.buffer).focus();
				await user.keyboard(" ");
				titleButton(W.titles.networth).focus();
				await user.keyboard("{ArrowLeft}");
				expect(order()).toEqual(A4);
				expect(kept()).toBeNull();
			},
		);

		behaviour(
			"another tab's arranging is read again, so a change here keeps it (CR424-2)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				// Another tab hides Tax relief on phones.
				const phone = [
					{ id: "left", w: 2, h: 2 },
					{ id: "takehome", w: 2, h: 1 },
					{ id: "buffer", w: 1, h: 1 },
					{ id: "retire", w: 1, h: 1 },
					{ id: "owe", w: 1, h: 1 },
					{ id: "networth", w: 1, h: 1 },
				];
				const desktop = [
					{ id: "left", w: 2, h: 2 },
					{ id: "takehome", w: 2, h: 1 },
					{ id: "buffer", w: 1, h: 1 },
					{ id: "retire", w: 2, h: 1 },
					{ id: "owe", w: 1, h: 1 },
					{ id: "networth", w: 1, h: 1 },
					{ id: "tax", w: 1, h: 1 },
				];
				localStorage.setItem(
					mapLayoutStorageKey,
					JSON.stringify({
						version: 1,
						desktop: { order: desktop, hidden: [] },
						phone: { order: phone, hidden: ["tax"] },
					}),
				);
				act(() => {
					window.dispatchEvent(
						new StorageEvent("storage", { key: mapLayoutStorageKey }),
					);
				});
				await menu(user, W.titles.buffer, W.later);
				expect(kept()?.phone.hidden).toEqual(["tax"]);
				expect(kept()?.desktop.order.map((i) => i.id)).toEqual([
					"left",
					"takehome",
					"retire",
					"buffer",
					"owe",
					"networth",
					"tax",
				]);
			},
		);

		behaviour(
			"phone and desktop are arranged apart: hidden on phone only, still drawn on 4 columns",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit(path, 2);
				await arrange(user);
				// Phone sizes: Take-home has no Large.
				await user.click(
					screen.getByRole("button", { name: W.options(W.titles.takehome) }),
				);
				expect(
					screen.queryByRole("menuitemradio", { name: W.sizes.large }),
				).toBeNull();
				await user.keyboard("{Escape}");
				await menu(user, W.titles.owe, W.hide);
				expect(order()).not.toContain("owe");
				expect(kept()?.phone.hidden).toEqual(["owe"]);
				expect(kept()?.desktop.hidden).toEqual([]);
				columns(4);
				expect(order()).toContain("owe");
				expect(
					within(
						screen.getByRole("region", { name: W.hiddenHeading }),
					).getByText(W.noneHidden),
				).toBeInTheDocument();
				columns(1);
				expect(order()).not.toContain("owe");
			},
		);

		behaviour(
			"on 2 columns: Add back in the phone's usual size, Move later off on the last tile, Back to the usual order to the phone's (A4, A5, A6)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit(path, 2);
				await arrange(user);
				await menu(user, W.titles.tax, W.hide);
				await user.click(
					screen.getByRole("button", { name: W.addBack(W.titles.tax) }),
				);
				expect(kept()).toBeNull();
				await user.click(
					screen.getByRole("button", { name: W.options(W.titles.tax) }),
				);
				expect(screen.getByRole("menuitem", { name: W.later })).toHaveAttribute(
					"aria-disabled",
					"true",
				);
				await user.keyboard("{Escape}");
				await menu(user, W.titles.retire, W.sizes.wide, "menuitemradio");
				expect(kept()?.phone.order.find((i) => i.id === "retire")).toEqual({
					id: "retire",
					w: 2,
					h: 1,
				});
				await user.click(screen.getByRole("button", { name: W.reset }));
				expect(kept()).toBeNull();
			},
		);

		it("1 column: only Small and Tall", async () => {
			const user = userEvent.setup();
			salary();
			await visit(path, 1);
			await arrange(user);
			await user.click(
				screen.getByRole("button", { name: W.options(W.titles.left) }),
			);
			expect(
				within(screen.getByRole("group", { name: W.size }))
					.getAllByRole("menuitemradio")
					.map((item) => item.textContent),
			).toEqual([W.sizes.small, W.sizes.tall]);
		});

		behaviour(
			"the kept layout is drawn on the next visit, and a prefilled link leaves it as it is",
			async () => {
				const user = userEvent.setup();
				salary();
				const first = await visit();
				await arrange(user);
				await menu(user, W.titles.tax, W.hide);
				const before = localStorage.getItem(mapLayoutStorageKey);
				first.unmount();
				await visit(`${path}#gross=6000&age=31`);
				expect(order()).not.toContain("tax");
				expect(localStorage.getItem(mapLayoutStorageKey)).toBe(before);
			},
		);

		it("an arrow at an edge is said, and said again on a second press (CR424-4)", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			titleButton(W.titles.left).focus();
			await user.keyboard(" ");
			await user.keyboard("{ArrowLeft}");
			expect(status()).toHaveTextContent(W.edge.left(W.titles.left));
			const first = status()?.firstElementChild;
			await user.keyboard("{ArrowLeft}");
			expect(status()).toHaveTextContent(W.edge.left(W.titles.left));
			// Drawn anew, so a screen reader says it again.
			expect(status()?.firstElementChild).not.toBe(first);
			await user.keyboard("{ArrowUp}");
			expect(status()).toHaveTextContent(W.edge.up(W.titles.left));
			expect(order()).toEqual(A4);
			expect(kept()).toBeNull();
			// The last tile: later and lower.
			await user.keyboard(" ");
			titleButton(W.titles.tax).focus();
			await user.keyboard(" ");
			await user.keyboard("{ArrowRight}");
			expect(status()).toHaveTextContent(W.edge.right(W.titles.tax));
			await user.keyboard("{ArrowDown}");
			expect(status()).toHaveTextContent(W.edge.down(W.titles.tax));
			expect(order()).toEqual(A4);
		});

		behaviour(
			"picking up another tile puts the first down, and says both (CR424-8)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				titleButton(W.titles.buffer).focus();
				await user.keyboard(" ");
				await user.keyboard("{ArrowRight}");
				const moved = order();
				titleButton(W.titles.networth).focus();
				await user.keyboard(" ");
				expect(status()).toHaveTextContent(
					`${W.dropped(W.titles.buffer)} ${W.picked(W.titles.networth)}`,
				);
				expect(titleButton(W.titles.buffer)).toHaveAttribute(
					"aria-pressed",
					"false",
				);
				expect(titleButton(W.titles.networth)).toHaveAttribute(
					"aria-pressed",
					"true",
				);
				expect(order()).toEqual(moved);
			},
		);

		behaviour(
			"Add back says where the tile landed, also when it fills a gap higher up (QA424-6)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				// Without What you owe, Net worth and Tax relief: le le ta ta / le le bu __ / re re.
				// What you owe comes back last in the order, and is drawn in the gap, before EPF.
				for (const title of [W.titles.owe, W.titles.networth, W.titles.tax])
					await menu(user, title, W.hide);
				await user.click(
					screen.getByRole("button", { name: W.addBack(W.titles.owe) }),
				);
				expect(order()).toEqual([
					"left",
					"takehome",
					"buffer",
					"owe",
					"retire",
				]);
				expect(status()).toHaveTextContent(
					`${W.shown(W.titles.owe)} ${W.where(W.titles.owe, 2, 4, W.sizes.small.toLowerCase())}`,
				);
			},
		);

		it("every tile hidden: read mode says so and how to bring them back, per layout (PM424-1)", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			for (const title of Object.values(W.titles))
				await menu(user, title, W.hide);
			expect(order()).toEqual([]);
			expect(screen.queryByText(W.allHidden)).toBeNull();
			await user.click(screen.getByRole("button", { name: W.done }));
			expect(screen.getByText(W.allHidden)).toBeInTheDocument();
			// The phone layout still shows its tiles: nothing to say there.
			columns(2);
			expect(screen.queryByText(W.allHidden)).toBeNull();
			columns(4);
			expect(screen.getByText(W.allHidden)).toBeInTheDocument();
		});

		behaviour(
			"Hidden tiles lists only the hidden tiles of the layout shown (A8)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit(path, 2);
				await arrange(user);
				await menu(user, W.titles.owe, W.hide);
				columns(4);
				await menu(user, W.titles.tax, W.hide);
				const tray = () =>
					screen.getByRole("region", { name: W.hiddenHeading });
				const listed = () =>
					within(tray())
						.queryAllByRole("button")
						.map((b) => b.textContent);
				expect(listed()).toEqual([W.addBack(W.titles.tax)]);
				columns(2);
				expect(listed()).toEqual([W.addBack(W.titles.owe)]);
				expect(kept()?.phone.hidden).toEqual(["owe"]);
				expect(kept()?.desktop.hidden).toEqual(["tax"]);
			},
		);

		behaviour(
			"Back to the usual order on 2 columns resets the phone layout only, never the desktop's (A7)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				await menu(user, W.titles.buffer, W.later);
				const desktop = kept()?.desktop;
				columns(2);
				await menu(user, W.titles.tax, W.hide);
				expect(kept()?.phone.hidden).toEqual(["tax"]);
				await user.click(screen.getByRole("button", { name: W.reset }));
				expect(status()).toHaveTextContent(W.resetSaid);
				expect(kept()?.phone).toEqual({
					order: [
						{ id: "left", w: 2, h: 2 },
						{ id: "takehome", w: 2, h: 1 },
						{ id: "buffer", w: 1, h: 1 },
						{ id: "retire", w: 1, h: 1 },
						{ id: "owe", w: 1, h: 1 },
						{ id: "networth", w: 1, h: 1 },
						{ id: "tax", w: 2, h: 1 },
					],
					hidden: [],
				});
				expect(kept()?.desktop).toEqual(desktop);
			},
		);

		behaviour(
			"the ⋯ button sits at the bottom end on phones and the top end on wider grids (A7/A8 of CR)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit(path, 2);
				await arrange(user);
				const at = () =>
					screen
						.getByRole("button", { name: W.options(W.titles.tax) })
						.closest("[data-action-at]")
						?.getAttribute("data-action-at");
				expect(at()).toBe("bottom");
				const opens = async () => {
					await user.click(
						screen.getByRole("button", { name: W.options(W.titles.tax) }),
					);
					const placement = screen
						.getByRole("menu")
						.closest("[data-placement]")
						?.getAttribute("data-placement");
					await user.keyboard("{Escape}");
					return placement;
				};
				expect(await opens()).toBe("top");
				columns(4);
				expect(at()).toBe("top");
				expect(await opens()).toBe("bottom");
				columns(1);
				expect(at()).toBe("bottom");
			},
		);

		behaviour(
			"Left after commitments at its one-row size keeps the DSR scale with BNM's 60% line (CR424-5)",
			async () => {
				const user = userEvent.setup();
				salary();
				// A car loan, so the tile has a DSR to draw.
				localStorage.setItem(
					commitmentsStorageKey,
					JSON.stringify({
						lines: [
							{
								id: 1,
								kind: "car",
								amount: 115_483,
								name: "",
								enteredIn: "2026-12",
							},
						],
					}),
				);
				await visit();
				await arrange(user);
				await menu(user, W.titles.left, W.sizes.wide, "menuitemradio");
				const left = document.querySelector(
					'[data-tile="left"]',
				) as HTMLElement;
				expect(left.querySelector("[data-rows]")).toHaveAttribute(
					"data-rows",
					"1",
				);
				const scale = left.querySelector(
					'[data-picture="scale"]',
				) as HTMLElement;
				// Nothing hides it at any size: no hidden class, plain or by a variant.
				expect(scale.className).not.toMatch(/(^|[\s:])hidden\b/);
				expect(scale).toHaveTextContent(W.dsrMarker);
			},
		);

		it("a change that can't be kept (storage full) says so, once, and shows a line under the help (CR424-7)", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			const real = localStorage;
			// Full for this key only: everything else reads and writes as usual.
			vi.stubGlobal("localStorage", {
				getItem: (key: string) => real.getItem(key),
				setItem: (key: string, value: string) => {
					if (key === mapLayoutStorageKey)
						throw new DOMException("Full", "QuotaExceededError");
					real.setItem(key, value);
				},
				removeItem: (key: string) => real.removeItem(key),
				key: (i: number) => real.key(i),
				clear: () => real.clear(),
				get length() {
					return real.length;
				},
			});
			try {
				await menu(user, W.titles.buffer, W.later);
				expect(status()).toHaveTextContent(
					`${W.where(W.titles.buffer, 3, 1, W.sizes.small.toLowerCase())} ${W.notKept}`,
				);
				expect(screen.getByText(W.notKept)).toBeInTheDocument();
				await menu(user, W.titles.buffer, W.earlier);
				// The usual order isn't written (the key is removed), so it's kept again.
				expect(status()).toHaveTextContent(
					W.where(W.titles.buffer, 2, 3, W.sizes.small.toLowerCase()),
				);
				expect(status()?.textContent).not.toContain(W.notKept);
				await menu(user, W.titles.buffer, W.later);
				expect(status()).toHaveTextContent(W.notKept);
				await menu(user, W.titles.owe, W.later);
				// Said once per stretch of changes not kept; the line stays.
				expect(status()?.textContent).not.toContain(W.notKept);
				expect(screen.getByText(W.notKept)).toBeInTheDocument();
			} finally {
				vi.stubGlobal("localStorage", real);
			}
		});

		behaviour(
			"another tab's change while a tile is picked: the pick is put down, so Escape never writes the old order over it (RE424-1)",
			async () => {
				const user = userEvent.setup();
				salary();
				await visit();
				await arrange(user);
				titleButton(W.titles.buffer).focus();
				await user.keyboard(" ");
				await user.keyboard("{ArrowRight}");
				// Another tab hides Tax relief on desktop; a clear() elsewhere sends a null key.
				const desktop = [
					{ id: "left", w: 2, h: 2 },
					{ id: "takehome", w: 2, h: 1 },
					{ id: "buffer", w: 1, h: 1 },
					{ id: "retire", w: 2, h: 1 },
					{ id: "owe", w: 1, h: 1 },
					{ id: "networth", w: 1, h: 1 },
				];
				const other = {
					version: 1,
					desktop: { order: desktop, hidden: ["tax"] },
					phone: kept()?.phone,
				};
				localStorage.setItem(mapLayoutStorageKey, JSON.stringify(other));
				act(() => {
					window.dispatchEvent(new StorageEvent("storage", { key: null }));
				});
				expect(titleButton(W.titles.buffer)).toHaveAttribute(
					"aria-pressed",
					"false",
				);
				expect(order()).not.toContain("tax");
				titleButton(W.titles.buffer).focus();
				await user.keyboard("{Escape}");
				await user.keyboard("{ArrowLeft}");
				expect(kept()?.desktop).toEqual(other.desktop);
			},
		);

		behaviour("Clear saved details removes the layout", async () => {
			const user = userEvent.setup();
			salary();
			await visit();
			await arrange(user);
			await menu(user, W.titles.tax, W.hide);
			expect(kept()).not.toBeNull();
			await user.click(screen.getByRole("button", { name: W.done }));
			await user.click(screen.getByRole("button", { name: W.clear }));
			await user.click(
				screen.getAllByRole("button", { name: W.clear }).at(-1) as HTMLElement,
			);
			expect(localStorage.getItem(mapLayoutStorageKey)).toBeNull();
		});
	});
}

// Tests only (#426): pressing and holding Your map's tiles with a finger, in one language, run by
// MapScreen.hold.test.tsx and MapScreen.hold.ms.test.tsx. The hold is React Aria's useLongPress
// (half a second), and a finger that moves or is lifted before it picks nothing up.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { mapLayoutStorageKey } from "#/map/overview/saved-layout";
import {
	BUFFER_BOX,
	BUFFER_LAST,
	boxed,
	type DragWords,
	dragSetup,
	finger,
	held,
	holdOn,
	kept,
	rightAfterHold,
	salary,
	startClock,
	stopClock,
	touchMoveTaken,
} from "./drag-setup";

export function mapHoldCases(W: DragWords) {
	describe("Your map: press and hold to drag, with a finger (#426)", () => {
		const {
			behaviour,
			grid,
			columns,
			order,
			status,
			tile,
			card,
			titleButton,
			spot,
			tray,
			visit,
			arrange,
			redraw,
		} = dragSetup(W);

		// Layout A on 2 columns: le le / le le / ta ta / bu re / ow ne / tx tx, 100px a cell.
		const P2 = [
			"left",
			"takehome",
			"buffer",
			"retire",
			"owe",
			"networth",
			"tax",
		];
		/** The phone grid as the browser would draw it: 2 columns and 6 rows of 100px, no gaps. */
		const phone = () => {
			grid().style.gridTemplateColumns = "100px 100px";
			grid().style.gridTemplateRows = Array(6).fill("100px").join(" ");
			redraw();
		};
		/** Safety buffer's box in layout A on 2 columns: row 4, column 1. */
		const BUFFER_PHONE = { left: 0, top: 300, width: 100, height: 100 };
		/** Safety buffer let go with its corner on row 5, column 2. */
		const BUFFER_PHONE_AFTER = [
			"left",
			"takehome",
			"retire",
			"owe",
			"networth",
			"buffer",
			"tax",
		];

		it("on a phone, held still for half a second, the tile is picked up: said, pressed and lifted; it follows the finger, the drop spot shows, and let go it's put down there: said, focus on it, kept", async () => {
			salary();
			const { container } = await visit(2);
			phone();
			await arrange();
			boxed(tile("buffer") as Element, BUFFER_PHONE);
			stopClock();
			finger(card("buffer"), "pointerdown", 10, 310);
			// Not yet, even most of the half second in: nothing said, nothing pressed, the page free
			// to scroll. The half second is what lets a slow swipe scroll (QA426-4).
			await held(490);
			expect(status()).toHaveTextContent("");
			expect(touchMoveTaken(card("buffer"))).toBe(false);
			await holdOn();
			startClock();
			expect(status()).toHaveTextContent(W.holding(W.titles.buffer));
			expect(status()).not.toHaveTextContent("Escape");
			expect(titleButton(W.titles.buffer)).toHaveAttribute(
				"aria-pressed",
				"true",
			);
			// Lifted: above the others, and it alone no longer pans the page.
			expect(tile("buffer")?.style.zIndex).toBe("30");
			expect(tile("buffer")?.style.touchAction).toBe("none");
			expect(tile("owe")?.style.touchAction).toBe("");
			expect(document.documentElement).toHaveAttribute("data-tile-drag", "");
			// Held, the finger moves the tile, not the page.
			expect(touchMoveTaken(card("buffer"))).toBe(true);
			// Its top-left corner over row 5, column 2.
			finger(window, "pointermove", 110, 410);
			expect(status()).toHaveTextContent(
				W.where(W.titles.buffer, 5, 2, W.small),
			);
			expect(spot()).toHaveTextContent(W.spot);
			expect(spot()?.style.getPropertyValue("--bento-col-2")).toBe(
				"2 / span 1",
			);
			expect(spot()?.style.getPropertyValue("--bento-row-2")).toBe(
				"5 / span 1",
			);
			expect(kept()).toBeNull();
			expect(await axe(container)).toHaveNoViolations();
			finger(window, "pointerup", 110, 410);
			expect(spot()).toBeNull();
			expect(status()).toHaveTextContent(
				`${W.dropped(W.titles.buffer)} ${W.where(W.titles.buffer, 5, 2, W.small)}`,
			);
			expect(order()).toEqual(BUFFER_PHONE_AFTER);
			expect(kept()?.phone.order.map((i) => i.id)).toEqual(BUFFER_PHONE_AFTER);
			// The desktop layout is its own: still the usual order.
			expect(kept()?.desktop.order.map((i) => i.id)).toEqual(P2);
			await waitFor(() => expect(titleButton(W.titles.buffer)).toHaveFocus());
			expect(titleButton(W.titles.buffer)).toHaveAttribute(
				"aria-pressed",
				"false",
			);
			// Let go, it pans the page again, and the page's touchmoves are the browser's.
			expect(tile("buffer")?.style.touchAction).toBe("");
			expect(tile("buffer")?.style.transform).toBe("");
			expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
			expect(touchMoveTaken(card("buffer"))).toBe(false);
		});

		behaviour(
			"a swipe isn't a hold: a finger that moves first, is lifted first (a tap), or is taken by the browser for a scroll picks nothing up",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_PHONE);
				// Moved 11px before the hold: a scroll.
				finger(card("buffer"), "pointerdown", 10, 310);
				finger(window, "pointermove", 10, 299);
				expect(touchMoveTaken(card("buffer"))).toBe(false);
				await holdOn();
				// A tap: lifted before the hold.
				finger(card("buffer"), "pointerdown", 10, 310);
				finger(window, "pointerup", 10, 310);
				await holdOn();
				// The browser scrolls the page with it.
				finger(card("buffer"), "pointerdown", 10, 310);
				finger(window, "pointercancel", 10, 310);
				await holdOn();
				expect(status()).toHaveTextContent("");
				expect(spot()).toBeNull();
				expect(tile("buffer")?.style.touchAction).toBe("");
				finger(window, "pointermove", 110, 410);
				finger(window, "pointerup", 110, 410);
				expect(kept()).toBeNull();
				expect(order()).toEqual(P2);
				// A few pixels of a still hand is still a hold.
				finger(card("buffer"), "pointerdown", 10, 310);
				finger(window, "pointermove", 14, 316);
				await holdOn();
				expect(status()).toHaveTextContent(W.holding(W.titles.buffer));
			},
		);

		behaviour(
			"held and let go without moving: put down where it was, nothing changed; the click a release can make doesn't pick it up for the keyboard",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_PHONE);
				const title = titleButton(W.titles.buffer);
				finger(title, "pointerdown", 10, 310);
				await holdOn();
				// Another finger, down and up elsewhere, lets nothing go.
				const other = new PointerEvent("pointerup", {
					bubbles: true,
					pointerId: 8,
					pointerType: "touch",
					clientX: 150,
					clientY: 150,
				});
				act(() => {
					window.dispatchEvent(other);
				});
				expect(status()).toHaveTextContent(W.holding(W.titles.buffer));
				finger(window, "pointerup", 10, 310);
				act(() => title.click());
				expect(status()).toHaveTextContent(
					`${W.dropped(W.titles.buffer)} ${W.where(W.titles.buffer, 4, 1, W.small)}`,
				);
				expect(title).toHaveAttribute("aria-pressed", "false");
				expect(order()).toEqual(P2);
				expect(kept()).toBeNull();
				// A tap on the title still picks it up for the keyboard, as before.
				finger(title, "pointerdown", 10, 310);
				finger(window, "pointerup", 10, 310);
				act(() => title.click());
				expect(title).toHaveAttribute("aria-pressed", "true");
			},
		);

		behaviour(
			"a finger lifted, or taken by the browser, in the moment between the hold and its drawing: put down, or cancelled with nothing kept, and the next hold still picks up (CR426-1)",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_PHONE);
				rightAfterHold("pointerup", 10, 310);
				finger(card("buffer"), "pointerdown", 10, 310);
				await holdOn();
				expect(status()).toHaveTextContent(
					`${W.dropped(W.titles.buffer)} ${W.where(W.titles.buffer, 4, 1, W.small)}`,
				);
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
				expect(tile("buffer")?.style.touchAction).toBe("");
				expect(tile("buffer")?.style.zIndex).toBe("");
				rightAfterHold("pointercancel", 10, 310);
				finger(card("buffer"), "pointerdown", 10, 310);
				await holdOn();
				expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
				expect(tile("buffer")?.style.touchAction).toBe("");
				// Nothing stuck: the next hold picks its tile up.
				finger(card("owe"), "pointerdown", 10, 410);
				await holdOn();
				expect(status()).toHaveTextContent(W.holding(W.titles.owe));
				finger(window, "pointerup", 10, 410);
				expect(kept()).toBeNull();
				expect(order()).toEqual(P2);
			},
		);

		behaviour(
			"a second finger down while the first waits for its hold (a pinch, say): neither picks anything up (CR426-2)",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				stopClock();
				finger(card("buffer"), "pointerdown", 10, 310);
				await held(400);
				const down = new PointerEvent("pointerdown", {
					bubbles: true,
					cancelable: true,
					pointerId: 9,
					pointerType: "touch",
					clientX: 10,
					clientY: 410,
					button: 0,
					width: 20,
					height: 20,
					isPrimary: false,
				});
				act(() => {
					card("owe").dispatchEvent(down);
				});
				await holdOn();
				expect(status()).toHaveTextContent("");
				expect(spot()).toBeNull();
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
			},
		);

		behaviour(
			"the page hidden, or the window left, while a finger waits for its hold: nothing is picked up when the half second comes (CR426-3)",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				finger(card("buffer"), "pointerdown", 10, 310);
				act(() => {
					window.dispatchEvent(new Event("blur"));
				});
				await holdOn();
				expect(status()).toHaveTextContent("");
				finger(window, "pointerup", 10, 310);
				finger(card("buffer"), "pointerdown", 10, 310);
				Object.defineProperty(document, "visibilityState", {
					configurable: true,
					get: () => "hidden",
				});
				try {
					act(() => {
						document.dispatchEvent(new Event("visibilitychange"));
					});
					await holdOn();
				} finally {
					// The document's own getter again.
					Reflect.deleteProperty(document, "visibilityState");
				}
				expect(status()).toHaveTextContent("");
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
			},
		);

		behaviour(
			"held, then the browser takes the finger (pointercancel) or Escape is pressed: back where it was, said, nothing kept",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_PHONE);
				finger(card("buffer"), "pointerdown", 10, 310);
				await holdOn();
				finger(window, "pointermove", 110, 410);
				expect(spot()).not.toBeNull();
				finger(window, "pointercancel", 110, 410);
				expect(spot()).toBeNull();
				expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
				expect(tile("buffer")?.style.touchAction).toBe("");
				finger(window, "pointerup", 110, 410);
				expect(kept()).toBeNull();
				finger(card("buffer"), "pointerdown", 10, 310);
				await holdOn();
				finger(window, "pointermove", 110, 410);
				await userEvent.setup().keyboard("{Escape}");
				expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
				finger(window, "pointerup", 110, 410);
				expect(kept()).toBeNull();
				expect(order()).toEqual(P2);
			},
		);

		behaviour(
			"a hold on a phone onto Hidden tiles hides the tile; a hidden tile's chip held and dragged out comes back where it's let go",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				boxed(tray(), { left: 0, top: -200, width: 200, height: 100 });
				boxed(tile("networth") as Element, {
					left: 100,
					top: 400,
					width: 100,
					height: 100,
				});
				finger(card("networth"), "pointerdown", 110, 410);
				await holdOn();
				finger(window, "pointermove", 50, -150);
				expect(status()).toHaveTextContent(W.overHidden(W.titles.networth));
				finger(window, "pointerup", 50, -150);
				expect(status()).toHaveTextContent(W.hidden(W.titles.networth));
				expect(kept()?.phone.hidden).toEqual(["networth"]);
				expect(kept()?.desktop.hidden).toEqual([]);
				await waitFor(() =>
					expect(
						within(tray()).getByRole("button", {
							name: W.addBack(W.titles.networth),
						}),
					).toHaveFocus(),
				);
				boxed(tray(), { left: 0, top: -200, width: 200, height: 100 });
				const chip = tray().querySelector('[data-hidden-chip="networth"]');
				finger(chip as Element, "pointerdown", 50, -150);
				// Not before the hold: a swipe over Hidden tiles scrolls.
				expect(touchMoveTaken(chip as Element)).toBe(false);
				await holdOn();
				expect(status()).toHaveTextContent(W.holding(W.titles.networth));
				expect(touchMoveTaken(chip as Element)).toBe(true);
				// Held 24px from its corner: the corner onto row 1, column 1.
				finger(window, "pointermove", 30, 30);
				expect(status()).toHaveTextContent(
					W.where(W.titles.networth, 1, 1, W.small),
				);
				finger(window, "pointerup", 30, 30);
				expect(status()).toHaveTextContent(
					`${W.shown(W.titles.networth)} ${W.where(W.titles.networth, 1, 1, W.small)}`,
				);
				expect(kept()?.phone.hidden).toEqual([]);
				expect(kept()?.phone.order[0]?.id).toBe("networth");
				expect((chip as HTMLElement).style.touchAction).toBe("");
			},
		);

		behaviour(
			"a hold on a tile's ⋯ button opens nothing to drag; Done, a width change or another tab before the hold comes leaves nothing picked up",
			async () => {
				salary();
				await visit(2);
				phone();
				const user = await arrange();
				const menu = grid().querySelector('[data-tile-menu="owe"]') as Element;
				finger(menu, "pointerdown", 10, 410);
				await holdOn();
				finger(window, "pointerup", 10, 410);
				expect(status()?.textContent).not.toContain(W.titles.owe);
				// Another tab's arranging while the finger waits.
				boxed(tile("buffer") as Element, BUFFER_PHONE);
				finger(card("buffer"), "pointerdown", 10, 310);
				act(() => {
					window.dispatchEvent(
						new StorageEvent("storage", { key: mapLayoutStorageKey }),
					);
				});
				await holdOn();
				finger(window, "pointerup", 10, 310);
				expect(status()?.textContent ?? "").not.toContain(W.titles.buffer);
				// The grid goes to 4 columns while it waits.
				finger(card("buffer"), "pointerdown", 10, 310);
				columns(4);
				await holdOn();
				finger(window, "pointerup", 10, 310);
				expect(status()?.textContent ?? "").not.toContain(W.titles.buffer);
				// Done while it waits.
				phone();
				finger(card("buffer"), "pointerdown", 10, 310);
				const done = document.querySelector<HTMLElement>(
					"[data-arrange-toggle]",
				);
				done?.focus();
				await user.keyboard("{Enter}");
				await holdOn();
				finger(window, "pointerup", 10, 310);
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
				expect(kept()).toBeNull();
			},
		);

		behaviour(
			"held under Hidden tiles as it sticks to the top: not taken there until the tile has been out from under it and back; on a phone it lists no chips while a tile is held",
			async () => {
				salary();
				localStorage.setItem(
					mapLayoutStorageKey,
					JSON.stringify({
						version: 1,
						desktop: { order: [], hidden: [] },
						phone: {
							order: [
								{ id: "left", w: 2, h: 2 },
								{ id: "takehome", w: 2, h: 1 },
								{ id: "buffer", w: 1, h: 1 },
								{ id: "retire", w: 1, h: 1 },
								{ id: "owe", w: 1, h: 1 },
								{ id: "tax", w: 2, h: 1 },
							],
							hidden: ["networth"],
						},
					}),
				);
				await visit(2);
				phone();
				await arrange();
				expect(
					within(tray()).getByRole("button", {
						name: W.addBack(W.titles.networth),
					}),
				).toBeInTheDocument();
				// Hidden tiles over the finger, as once it's stuck at the top.
				boxed(tray(), { left: 0, top: 250, width: 200, height: 100 });
				boxed(tile("buffer") as Element, BUFFER_PHONE);
				finger(card("buffer"), "pointerdown", 10, 310);
				await holdOn();
				expect(status()).toHaveTextContent(W.holding(W.titles.buffer));
				// No chips while it's held: Add back comes back once it's let go.
				expect(
					within(tray()).queryByRole("button", {
						name: W.addBack(W.titles.networth),
					}),
				).toBeNull();
				expect(within(tray()).getByText(W.dropToHide)).toBeInTheDocument();
				finger(window, "pointermove", 30, 320);
				expect(status()).not.toHaveTextContent(W.overHidden(W.titles.buffer));
				expect(tray()).not.toHaveAttribute("data-drop-over");
				// Out from under it, then back: now it takes the tile.
				finger(window, "pointermove", 30, 420);
				finger(window, "pointermove", 30, 300);
				expect(status()).toHaveTextContent(W.overHidden(W.titles.buffer));
				finger(window, "pointerup", 30, 300);
				expect(status()).toHaveTextContent(W.hidden(W.titles.buffer));
				expect(kept()?.phone.hidden).toEqual(["networth", "buffer"]);
				expect(
					within(tray()).getByRole("button", {
						name: W.addBack(W.titles.networth),
					}),
				).toBeInTheDocument();
			},
		);

		behaviour(
			"held on a wider grid (a tablet): picked up and put down as on a phone, in the desktop layout",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				finger(card("buffer"), "pointerdown", 210, 110);
				await holdOn();
				expect(status()).toHaveTextContent(W.holding(W.titles.buffer));
				finger(window, "pointermove", 310, 210);
				finger(window, "pointerup", 310, 210);
				expect(kept()?.desktop.order.map((i) => i.id)).toEqual(BUFFER_LAST);
			},
		);

		it("a finger held on a tablet's corner handle changes the size, and what's said names the finger, not Escape (QA426-5)", async () => {
			salary();
			await visit();
			await arrange();
			boxed(tile("takehome") as Element, {
				left: 200,
				top: 0,
				width: 200,
				height: 100,
			});
			const handle = grid().querySelector('[data-resize-handle="takehome"]');
			finger(handle as Element, "pointerdown", 390, 90);
			await holdOn();
			expect(status()).toHaveTextContent(W.holdResizing(W.titles.takehome));
			expect(status()).not.toHaveTextContent("Escape");
			finger(window, "pointermove", 300, 90);
			expect(status()).toHaveTextContent(
				W.where(W.titles.takehome, 1, 3, W.small),
			);
			finger(window, "pointerup", 300, 90);
			expect(status()).toHaveTextContent(
				`${W.resized(W.titles.takehome)} ${W.where(W.titles.takehome, 1, 3, W.small)}`,
			);
		});

		behaviour(
			"on a phone, a tile held while focus is on an Add back (Hidden tiles lists no chips then): focus goes to the held tile's title, not the page (CR426-6)",
			async () => {
				salary();
				await visit(2);
				phone();
				await arrange();
				boxed(tray(), { left: 0, top: -200, width: 200, height: 100 });
				boxed(tile("networth") as Element, {
					left: 100,
					top: 400,
					width: 100,
					height: 100,
				});
				finger(card("networth"), "pointerdown", 110, 410);
				await holdOn();
				finger(window, "pointermove", 50, -150);
				finger(window, "pointerup", 50, -150);
				const addBack = within(tray()).getByRole("button", {
					name: W.addBack(W.titles.networth),
				});
				await waitFor(() => expect(addBack).toHaveFocus());
				boxed(tile("buffer") as Element, BUFFER_PHONE);
				finger(card("buffer"), "pointerdown", 10, 310);
				await holdOn();
				expect(status()).toHaveTextContent(W.holding(W.titles.buffer));
				expect(addBack).not.toBeInTheDocument();
				expect(titleButton(W.titles.buffer)).toHaveFocus();
				finger(window, "pointerup", 10, 310);
			},
		);

		it("the touch help line shows where there's a touch screen, and not otherwise", async () => {
			salary();
			const coarse = vi.spyOn(window, "matchMedia");
			coarse.mockImplementation(
				(query: string) =>
					({
						matches: query === "(any-pointer: coarse)",
						media: query,
						onchange: null,
						addEventListener: () => {},
						removeEventListener: () => {},
						addListener: () => {},
						removeListener: () => {},
						dispatchEvent: () => false,
					}) as MediaQueryList,
			);
			const view = await visit(2);
			phone();
			await arrange();
			expect(screen.getByText(W.holdHelp)).toBeInTheDocument();
			// A hidden tile's chip shows it can be held.
			view.unmount();
			coarse.mockRestore();
			await visit(2);
			phone();
			await arrange();
			expect(screen.queryByText(W.holdHelp)).toBeNull();
		});

		behaviour(
			"on the desktop layout, a touch screen alone shows the touch help line, not the mouse's; with a mouse or trackpad too, both (QA426-7)",
			async () => {
				salary();
				const media = (fine: boolean) =>
					vi.spyOn(window, "matchMedia").mockImplementation(
						(query: string) =>
							({
								matches:
									query === "(any-pointer: coarse)" ||
									(fine && query === "(any-pointer: fine)"),
								media: query,
								onchange: null,
								addEventListener: () => {},
								removeEventListener: () => {},
								addListener: () => {},
								removeListener: () => {},
								dispatchEvent: () => false,
							}) as MediaQueryList,
					);
				let spy = media(false);
				const view = await visit();
				await arrange();
				expect(screen.getByText(W.holdHelp)).toBeInTheDocument();
				expect(screen.queryByText(W.dragHelp)).toBeNull();
				view.unmount();
				spy.mockRestore();
				spy = media(true);
				await visit();
				await arrange();
				expect(screen.getByText(W.holdHelp)).toBeInTheDocument();
				expect(screen.getByText(W.dragHelp)).toBeInTheDocument();
				spy.mockRestore();
			},
		);
	});
}

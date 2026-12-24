// Tests only (#425): dragging Your map's tiles with a mouse on the whole page, in one language, run
// by MapScreen.drag.test.tsx and MapScreen.drag.ms.test.tsx. What's checked is what a person or a
// screen reader gets: what's said as a tile is picked up, moves, is put down, hidden, brought back
// or resized; where it lands (the engine's moveTo for the cell under its top-left corner) and that
// the drop spot shows that place; focus; the kept layout; and no mouse drag on phone layouts. What
// stops a drag early is in drag-stop-cases.tsx.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { mapLayoutStorageKey } from "#/map/overview/saved-layout";
import {
	A4,
	BUFFER_BOX,
	BUFFER_LAST,
	boxed,
	type DragWords,
	dragSetup,
	finger,
	holdOn,
	kept,
	pointer,
	salary,
} from "./drag-setup";

export function mapDragCases(W: DragWords) {
	describe("Your map: dragging tiles with a mouse (#425)", () => {
		const {
			behaviour,
			grid,
			order,
			status,
			tile,
			card,
			titleButton,
			spot,
			tray,
			visit,
			arrange,
		} = dragSetup(W);

		it("a tile dragged: said as it's picked up and as it moves, the drop spot where it will land, put down there, said, focus on it, kept", async () => {
			salary();
			const { container } = await visit();
			await arrange();
			expect(screen.getByText(W.dragHelp)).toBeInTheDocument();
			// Safety buffer at row 2, column 3, held 10px in from its corner.
			boxed(tile("buffer") as Element, BUFFER_BOX);
			pointer(card("buffer"), "pointerdown", 210, 110);
			// A few pixels is still a click.
			pointer(window, "pointermove", 212, 111);
			expect(status()).toHaveTextContent("");
			pointer(window, "pointermove", 250, 150);
			expect(status()).toHaveTextContent(W.dragging(W.titles.buffer));
			expect(titleButton(W.titles.buffer)).toHaveAttribute(
				"aria-pressed",
				"true",
			);
			// The top-left corner over row 3, column 4.
			pointer(window, "pointermove", 310, 210);
			expect(status()).toHaveTextContent(
				W.where(W.titles.buffer, 3, 4, W.small),
			);
			// The drop spot is where it lands, out of what's read, in words for who sees it.
			expect(spot()).toHaveAttribute("aria-hidden", "true");
			expect(spot()).toHaveTextContent(W.spot);
			expect(spot()?.style.getPropertyValue("--bento-col-4")).toBe(
				"4 / span 1",
			);
			expect(spot()?.style.getPropertyValue("--bento-row-4")).toBe(
				"3 / span 1",
			);
			expect(tile("buffer")?.style.getPropertyValue("--bento-col-4")).toBe(
				"4 / span 1",
			);
			// Mid-drag the DOM keeps its order, and nothing is kept yet.
			expect(order()).toEqual(A4);
			expect(kept()).toBeNull();
			expect(await axe(container)).toHaveNoViolations();
			pointer(window, "pointerup", 310, 210);
			expect(spot()).toBeNull();
			expect(status()).toHaveTextContent(
				`${W.dropped(W.titles.buffer)} ${W.where(W.titles.buffer, 3, 4, W.small)}`,
			);
			expect(order()).toEqual(BUFFER_LAST);
			expect(kept()?.desktop.order.map((i) => i.id)).toEqual(BUFFER_LAST);
			expect(kept()?.phone.order.map((i) => i.id)).toEqual([
				"left",
				"takehome",
				"buffer",
				"retire",
				"owe",
				"networth",
				"tax",
			]);
			await waitFor(() => expect(titleButton(W.titles.buffer)).toHaveFocus());
			expect(titleButton(W.titles.buffer)).toHaveAttribute(
				"aria-pressed",
				"false",
			);
			expect(tile("buffer")?.style.transform).toBe("");
		});

		it("onto Hidden tiles: said, the tile shown there in place of under it, let go to hide it; dragged out, it comes back where it's let go; taken back over Hidden tiles, it stays hidden", async () => {
			salary();
			await visit();
			await arrange();
			// Hidden tiles above the grid.
			boxed(tray(), { left: 0, top: -200, width: 400, height: 100 });
			pointer(card("networth"), "pointerdown", 10, 10);
			pointer(window, "pointermove", 40, 40);
			expect(within(tray()).getByText(W.dropToHide)).toBeInTheDocument();
			pointer(window, "pointermove", 50, -150);
			expect(status()).toHaveTextContent(W.overHidden(W.titles.networth));
			// Said once on the way in, not again at each move over it.
			const said = status()?.firstElementChild;
			pointer(window, "pointermove", 60, -140);
			expect(status()?.firstElementChild).toBe(said);
			expect(tray()).toHaveAttribute("data-drop-over", "");
			expect(tile("networth")?.style.visibility).toBe("hidden");
			expect(spot()).toBeNull();
			expect(
				tray().querySelector('[data-hidden-ghost="networth"]'),
			).toHaveTextContent(W.titles.networth);
			pointer(window, "pointerup", 50, -150);
			expect(status()).toHaveTextContent(W.hidden(W.titles.networth));
			expect(kept()?.desktop.hidden).toEqual(["networth"]);
			const addBack = within(tray()).getByRole("button", {
				name: W.addBack(W.titles.networth),
			});
			await waitFor(() => expect(addBack).toHaveFocus());
			// Another tile dragged: what's hidden stays listed (on a phone it isn't, #426).
			pointer(card("owe"), "pointerdown", 10, 10);
			pointer(window, "pointermove", 40, 40);
			expect(spot()).not.toBeNull();
			expect(
				within(tray()).getByRole("button", {
					name: W.addBack(W.titles.networth),
				}),
			).toBeInTheDocument();
			await userEvent.setup().keyboard("{Escape}");
			pointer(window, "pointerup", 40, 40);
			// Out again, held 24px from its corner, onto the grid's first cell.
			boxed(tray(), { left: 0, top: -200, width: 400, height: 100 });
			const chip = tray().querySelector('[data-hidden-chip="networth"]');
			expect(chip).not.toBeNull();
			pointer(chip as Element, "pointerdown", 50, -150);
			pointer(window, "pointermove", 30, 30);
			expect(status()).toHaveTextContent(
				W.where(W.titles.networth, 1, 1, W.small),
			);
			expect(spot()?.style.getPropertyValue("--bento-col-4")).toBe(
				"1 / span 1",
			);
			pointer(window, "pointerup", 30, 30);
			expect(status()).toHaveTextContent(
				`${W.shown(W.titles.networth)} ${W.where(W.titles.networth, 1, 1, W.small)}`,
			);
			expect(order()[0]).toBe("networth");
			expect(kept()?.desktop.hidden).toEqual([]);
			await waitFor(() => expect(titleButton(W.titles.networth)).toHaveFocus());
			// Hidden again by dragging, then out and back over Hidden tiles: still hidden.
			pointer(card("networth"), "pointerdown", 10, 10);
			pointer(window, "pointermove", 50, -150);
			pointer(window, "pointerup", 50, -150);
			boxed(tray(), { left: 0, top: -200, width: 400, height: 100 });
			const again = tray().querySelector('[data-hidden-chip="networth"]');
			pointer(again as Element, "pointerdown", 50, -150);
			pointer(window, "pointermove", 130, 130);
			expect(spot()).not.toBeNull();
			pointer(window, "pointermove", 60, -160);
			expect(spot()).toBeNull();
			// Back over Hidden tiles: the grid as it was, without it.
			expect(tile("networth")).toBeNull();
			pointer(window, "pointerup", 60, -160);
			expect(status()).toHaveTextContent(W.stillHidden(W.titles.networth));
			expect(kept()?.desktop.hidden).toEqual(["networth"]);
			expect(tile("networth")).toBeNull();
			// Escape while a hidden tile is out: it stays hidden, focus on its Add back.
			titleButton(W.titles.left).focus();
			const chip3 = tray().querySelector('[data-hidden-chip="networth"]');
			pointer(chip3 as Element, "pointerdown", 50, -150);
			pointer(window, "pointermove", 130, 130);
			expect(spot()).not.toBeNull();
			await userEvent.setup().keyboard("{Escape}");
			pointer(window, "pointerup", 130, 130);
			expect(status()).toHaveTextContent(W.stillHidden(W.titles.networth));
			expect(kept()?.desktop.hidden).toEqual(["networth"]);
			await waitFor(() =>
				expect(
					within(tray()).getByRole("button", {
						name: W.addBack(W.titles.networth),
					}),
				).toHaveFocus(),
			);
		});

		it("the corner handle: snaps to the allowed sizes only, said as it changes and when let go, kept; Escape puts the size back", async () => {
			salary();
			await visit();
			await arrange();
			// Take-home, 2x1 at 4 columns: 200 by 100.
			boxed(tile("takehome") as Element, {
				left: 200,
				top: 0,
				width: 200,
				height: 100,
			});
			const handle = grid().querySelector('[data-resize-handle="takehome"]');
			expect(handle).toHaveAttribute("aria-hidden", "true");
			pointer(handle as Element, "pointerdown", 390, 90);
			pointer(window, "pointermove", 380, 90);
			expect(status()).toHaveTextContent(W.resizing(W.titles.takehome));
			// Narrower by most of a column: Small.
			pointer(window, "pointermove", 300, 90);
			expect(status()).toHaveTextContent(
				W.where(W.titles.takehome, 1, 3, W.small),
			);
			// Far up and left: still Small, the least it can be (no 0x0, no 1x2).
			pointer(window, "pointermove", -500, -500);
			pointer(window, "pointerup", -500, -500);
			expect(status()).toHaveTextContent(
				`${W.resized(W.titles.takehome)} ${W.where(W.titles.takehome, 1, 3, W.small)}`,
			);
			expect(kept()?.desktop.order.find((i) => i.id === "takehome")).toEqual({
				id: "takehome",
				w: 1,
				h: 1,
			});
			await waitFor(() => expect(titleButton(W.titles.takehome)).toHaveFocus());
			// Far down and right: Large (2x2), never Full width, which Take-home doesn't have.
			boxed(tile("takehome") as Element, {
				left: 200,
				top: 0,
				width: 100,
				height: 100,
			});
			const handle2 = grid().querySelector('[data-resize-handle="takehome"]');
			pointer(handle2 as Element, "pointerdown", 290, 90);
			pointer(window, "pointermove", 900, 900);
			pointer(window, "pointerup", 900, 900);
			expect(kept()?.desktop.order.find((i) => i.id === "takehome")).toEqual({
				id: "takehome",
				w: 2,
				h: 2,
			});
			// The page scrolled down 100px while the corner is held and the pointer went up 100px on
			// screen: the same place on the page, so the size stays (Large).
			boxed(tile("takehome") as Element, {
				left: 200,
				top: 0,
				width: 200,
				height: 200,
			});
			const held = grid().querySelector('[data-resize-handle="takehome"]');
			pointer(held as Element, "pointerdown", 390, 190);
			pointer(window, "pointermove", 395, 190);
			act(() => {
				window.scrollTo(0, 100);
			});
			expect(window.scrollY).toBe(100);
			const moved = new PointerEvent("pointermove", {
				bubbles: true,
				clientX: 400,
				clientY: 90,
				pointerId: 1,
				pointerType: "mouse",
			});
			Object.defineProperty(moved, "pageX", { value: 400 });
			Object.defineProperty(moved, "pageY", { value: 190 });
			act(() => {
				window.dispatchEvent(moved);
			});
			pointer(window, "pointerup", 395, 90);
			act(() => {
				window.scrollTo(0, 0);
			});
			expect(kept()?.desktop.order.find((i) => i.id === "takehome")).toEqual({
				id: "takehome",
				w: 2,
				h: 2,
			});
			// Escape mid-way: the size it had.
			const before = localStorage.getItem(mapLayoutStorageKey);
			boxed(tile("takehome") as Element, {
				left: 200,
				top: 0,
				width: 200,
				height: 200,
			});
			const handle3 = grid().querySelector('[data-resize-handle="takehome"]');
			pointer(handle3 as Element, "pointerdown", 390, 190);
			pointer(window, "pointermove", 250, 50);
			const user = userEvent.setup();
			await user.keyboard("{Escape}");
			pointer(window, "pointerup", 250, 50);
			// A size change, said as one (PM425-3).
			expect(status()).toHaveTextContent(W.resizeCancelled(W.titles.takehome));
			expect(localStorage.getItem(mapLayoutStorageKey)).toBe(before);
		});

		behaviour(
			"a click on a title without moving still picks it up; the click that ends a drag doesn't",
			async () => {
				salary();
				await visit();
				await arrange();
				const title = titleButton(W.titles.buffer);
				const user = userEvent.setup();
				await user.click(title);
				expect(title).toHaveAttribute("aria-pressed", "true");
				await user.click(title);
				expect(title).toHaveAttribute("aria-pressed", "false");
				pointer(title, "pointerdown", 10, 10);
				pointer(window, "pointermove", 40, 40);
				pointer(window, "pointerup", 40, 40);
				act(() => {
					title.dispatchEvent(new MouseEvent("click", { bubbles: true }));
				});
				expect(status()).toHaveTextContent(W.dropped(W.titles.buffer));
				expect(titleButton(W.titles.buffer)).toHaveAttribute(
					"aria-pressed",
					"false",
				);
			},
		);

		behaviour(
			"on 2 columns (phones, #426): no handles, no help for the mouse, no chips to drag; a mouse drag moves nothing",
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
				const before = localStorage.getItem(mapLayoutStorageKey);
				await visit(2);
				await arrange();
				expect(
					within(tray()).getByRole("button", {
						name: W.addBack(W.titles.networth),
					}),
				).toBeInTheDocument();
				// A finger holds the chip out (#426); a mouse doesn't drag it here.
				const chip = tray().querySelector('[data-hidden-chip="networth"]');
				expect(chip?.className).not.toContain("cursor-grab");
				expect(grid().querySelector("[data-resize-handle]")).toBeNull();
				expect(screen.queryByText(W.dragHelp)).toBeNull();
				pointer(card("owe"), "pointerdown", 10, 10);
				pointer(window, "pointermove", 160, 160);
				expect(spot()).toBeNull();
				pointer(window, "pointerup", 160, 160);
				pointer(chip as Element, "pointerdown", 10, 10);
				pointer(window, "pointermove", 160, 160);
				expect(spot()).toBeNull();
				pointer(window, "pointerup", 160, 160);
				expect(localStorage.getItem(mapLayoutStorageKey)).toBe(before);
				expect(status()).toHaveTextContent("");
			},
		);

		behaviour(
			"held anywhere on the tile: the place follows the tile's top-left corner, not the pointer",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				// Held near its bottom-right corner; the corner it lands by is 90px up and left of the pointer.
				pointer(card("buffer"), "pointerdown", 290, 190);
				pointer(window, "pointermove", 250, 230);
				// The corner over row 3, column 1 (the pointer is over row 3, column 1's far corner).
				pointer(window, "pointermove", 90, 290);
				expect(status()).toHaveTextContent(
					W.where(W.titles.buffer, 3, 1, W.small),
				);
				pointer(window, "pointerup", 90, 290);
				// le le ta ta / le le re re / bu ow ne tx.
				expect(order()).toEqual([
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
			"a finger doesn't drag on wider grids without its hold (#426): a swipe straight away moves nothing",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				finger(card("buffer"), "pointerdown", 210, 110);
				finger(window, "pointermove", 310, 210);
				expect(spot()).toBeNull();
				await holdOn();
				expect(spot()).toBeNull();
				expect(status()).toHaveTextContent("");
				finger(window, "pointerup", 310, 210);
				expect(kept()).toBeNull();
				expect(order()).toEqual(A4);
			},
		);

		behaviour(
			"dragging the tile that's picked up with the keyboard says only that it's picked up: it isn't put down first (QA425-7, RE425-3)",
			async () => {
				salary();
				await visit();
				await arrange();
				const user = userEvent.setup();
				await user.click(titleButton(W.titles.buffer));
				expect(titleButton(W.titles.buffer)).toHaveAttribute(
					"aria-pressed",
					"true",
				);
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 220, 120);
				expect(status()).toHaveTextContent(W.dragging(W.titles.buffer));
				expect(status()).not.toHaveTextContent(W.dropped(W.titles.buffer));
				act(() => {
					window.dispatchEvent(
						new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
					);
				});
				pointer(window, "pointerup", 220, 120);
			},
		);

		behaviour(
			"a drag ended away from where it began makes no click: the next click on a title still picks it up",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				pointer(window, "pointerup", 310, 210);
				expect(status()).toHaveTextContent(W.dropped(W.titles.buffer));
				await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
				await userEvent.setup().click(titleButton(W.titles.owe));
				expect(titleButton(W.titles.owe)).toHaveAttribute(
					"aria-pressed",
					"true",
				);
			},
		);

		behaviour(
			"a tile picked up with the keyboard is put down when another is dragged",
			async () => {
				salary();
				await visit();
				await arrange();
				const user = userEvent.setup();
				await user.click(titleButton(W.titles.owe));
				expect(titleButton(W.titles.owe)).toHaveAttribute(
					"aria-pressed",
					"true",
				);
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				// Started, but not yet over another cell: what starting it says.
				pointer(window, "pointermove", 220, 120);
				// Said, as picking up another with the keyboard says it (QA425-7).
				expect(status()).toHaveTextContent(
					`${W.dropped(W.titles.owe)} ${W.dragging(W.titles.buffer)}`,
				);
				pointer(window, "pointermove", 310, 210);
				expect(titleButton(W.titles.owe)).toHaveAttribute(
					"aria-pressed",
					"false",
				);
				pointer(window, "pointerup", 310, 210);
				expect(titleButton(W.titles.owe)).toHaveAttribute(
					"aria-pressed",
					"false",
				);
			},
		);

		behaviour("let go where it started: nothing to keep", async () => {
			salary();
			await visit();
			await arrange();
			boxed(tile("buffer") as Element, BUFFER_BOX);
			pointer(card("buffer"), "pointerdown", 210, 110);
			pointer(window, "pointermove", 310, 210);
			pointer(window, "pointermove", 212, 112);
			// Once the spot is back where it started (within 120ms of the last place).
			await waitFor(() =>
				expect(spot()?.style.getPropertyValue("--bento-row-4")).toBe(
					"2 / span 1",
				),
			);
			pointer(window, "pointerup", 212, 112);
			expect(status()).toHaveTextContent(W.dropped(W.titles.buffer));
			expect(kept()).toBeNull();
		});

		behaviour(
			"a click on a title on a wider grid puts focus on it, so the arrow keys move the tile it picked up (CR425-1)",
			async () => {
				salary();
				await visit();
				await arrange();
				const user = userEvent.setup();
				await user.click(titleButton(W.titles.buffer));
				expect(titleButton(W.titles.buffer)).toHaveAttribute(
					"aria-pressed",
					"true",
				);
				expect(titleButton(W.titles.buffer)).toHaveFocus();
				await user.keyboard("{ArrowRight}");
				expect(status()).toHaveTextContent(
					W.where(W.titles.buffer, 3, 1, W.small),
				);
			},
		);

		behaviour(
			"the drop spot doesn't flicker: cells come from the grid as it was when the drag began, the cell it's at wins near a boundary, and a new place waits 120ms after the last (QA425-2)",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				// Top-left corner on row 3, column 4.
				pointer(window, "pointermove", 310, 210);
				const rowOf = () => spot()?.style.getPropertyValue("--bento-row-4");
				expect(rowOf()).toBe("3 / span 1");
				await new Promise((r) => setTimeout(r, 150));
				// The preview's rows grow (row 2 is now 300px): the same pointer still means row 3, since
				// the cells are the ones drawn when the drag began.
				grid().style.gridTemplateRows = "100px 300px 100px";
				pointer(window, "pointermove", 311, 211);
				await new Promise((r) => setTimeout(r, 150));
				expect(rowOf()).toBe("3 / span 1");
				grid().style.gridTemplateRows = "100px 100px 100px";
				// The corner 1px nearer row 2 than row 3 (row 2 starts at 100, row 3 at 200): still row 3,
				// and a hand's 1px tremor there changes nothing and says nothing.
				pointer(window, "pointermove", 310, 159);
				await new Promise((r) => setTimeout(r, 150));
				const said = status()?.firstElementChild;
				for (const y of [160, 158, 160, 158, 160, 158]) {
					pointer(window, "pointermove", 310, y);
					await new Promise((r) => setTimeout(r, 20));
				}
				await new Promise((r) => setTimeout(r, 150));
				expect(rowOf()).toBe("3 / span 1");
				expect(status()?.firstElementChild).toBe(said);
				// Clearly nearer row 2: it goes there.
				pointer(window, "pointermove", 310, 130);
				expect(rowOf()).toBe("2 / span 1");
				// Straight on to row 1 within 120ms: that waits, then shows without another move. (The
				// pointer stays out of the window's top 48px, where auto-scroll would move it on.)
				pointer(window, "pointermove", 310, 50);
				expect(rowOf()).toBe("2 / span 1");
				await waitFor(() => expect(rowOf()).toBe("1 / span 1"));
				// Let go before a waiting place shows: it lands where "Drops here" is, row 1.
				pointer(window, "pointermove", 310, 210);
				expect(rowOf()).toBe("1 / span 1");
				pointer(window, "pointerup", 310, 210);
				expect(status()).toHaveTextContent(W.dropped(W.titles.buffer));
				expect(
					kept()
						?.desktop.order.map((i) => i.id)
						.indexOf("buffer"),
				).toBeLessThan(BUFFER_LAST.indexOf("buffer"));
				expect(kept()?.desktop.order.map((i) => i.id)).not.toEqual(BUFFER_LAST);
			},
		);

		behaviour(
			"over Hidden tiles the grid is as it was at the start, with the tile's place empty, and the tile shows on Hidden tiles' \"Let go here\" line, with no new row (PM425-4, QA425-6)",
			async () => {
				salary();
				await visit();
				await arrange();
				const placeOf = (id: string) => [
					tile(id)?.style.getPropertyValue("--bento-row-4"),
					tile(id)?.style.getPropertyValue("--bento-col-4"),
				];
				const others = A4.filter((id) => id !== "buffer");
				const before = others.map(placeOf);
				boxed(tray(), { left: 0, top: -200, width: 400, height: 100 });
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				// On its way, the others moved for it.
				expect(others.map(placeOf)).not.toEqual(before);
				const items = tray().querySelectorAll("li").length;
				pointer(window, "pointermove", 50, -150);
				expect(status()).toHaveTextContent(W.overHidden(W.titles.buffer));
				expect(others.map(placeOf)).toEqual(before);
				// The ghost is on the "Let go here…" line, in its place: no new chip row.
				expect(tray().querySelectorAll("li").length).toBe(items);
				expect(
					tray().querySelector(
						'[data-drop-to-hide] [data-hidden-ghost="buffer"]',
					),
				).toHaveTextContent(W.titles.buffer);
				pointer(window, "pointerup", 50, -150);
				expect(kept()?.desktop.hidden).toEqual(["buffer"]);
			},
		);

		behaviour(
			"only the main button drags: a right-button press neither drags nor takes focus (QA425-5)",
			async () => {
				salary();
				await visit();
				await arrange();
				const done = document.querySelector<HTMLElement>(
					"[data-arrange-toggle]",
				);
				done?.focus();
				const title = titleButton(W.titles.buffer);
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(title, "pointerdown", 210, 110, "mouse", 2);
				pointer(window, "pointermove", 310, 210, "mouse", 2);
				pointer(window, "pointerup", 310, 210, "mouse", 2);
				expect(spot()).toBeNull();
				expect(title).not.toHaveFocus();
				expect(kept()).toBeNull();
			},
		);

		behaviour(
			"while a drag is live the page has no scroll anchoring (data-tile-drag on <html>; QA425-1)",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
				pointer(window, "pointermove", 310, 210);
				expect(document.documentElement).toHaveAttribute("data-tile-drag", "");
				pointer(window, "pointerup", 310, 210);
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
			},
		);

		behaviour(
			"while arranging, the page is clipped sideways (data-arranging on <html>), so nothing dragged or sliding widens it; not before, nor after Done (QA426-1)",
			async () => {
				salary();
				await visit();
				expect(document.documentElement).not.toHaveAttribute("data-arranging");
				const user = await arrange();
				expect(document.documentElement).toHaveAttribute("data-arranging", "");
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				pointer(window, "pointerup", 310, 210);
				expect(document.documentElement).toHaveAttribute("data-arranging", "");
				await user.click(
					document.querySelector<HTMLElement>(
						"[data-arrange-toggle]",
					) as HTMLElement,
				);
				expect(document.documentElement).not.toHaveAttribute("data-arranging");
			},
		);

		behaviour("a drag isn't started from a tile's ⋯ button", async () => {
			salary();
			await visit();
			await arrange();
			const menu = grid().querySelector('[data-tile-menu="owe"]') as Element;
			pointer(menu, "pointerdown", 10, 10);
			pointer(window, "pointermove", 160, 160);
			pointer(window, "pointerup", 160, 160);
			expect(spot()).toBeNull();
			expect(kept()).toBeNull();
			expect(status()?.textContent).not.toContain(W.titles.owe);
		});
	});
}

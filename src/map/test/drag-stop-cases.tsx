// Tests only (#425): a mouse drag on Your map that stops before it's let go, in one language, run by
// MapScreen.drag.test.tsx and MapScreen.drag.ms.test.tsx: by Escape, by another tab, by the browser
// or by leaving. The tile goes back, the page says so, and letting go later keeps nothing.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { mapLayoutStorageKey } from "#/map/overview/saved-layout";
import {
	A4,
	BUFFER_BOX,
	BUFFER_LAST,
	boxed,
	type DragWords,
	dragSetup,
	kept,
	pointer,
	salary,
} from "./drag-setup";

export function mapDragStopCases(W: DragWords) {
	describe("Your map: a mouse drag that stops early (#425)", () => {
		const {
			behaviour,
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
		} = dragSetup(W);

		it("Escape mid-drag: back where it was, said, nothing kept; letting go after changes nothing", async () => {
			salary();
			await visit();
			await arrange();
			boxed(tile("buffer") as Element, BUFFER_BOX);
			pointer(card("buffer"), "pointerdown", 210, 110);
			pointer(window, "pointermove", 310, 210);
			expect(spot()).not.toBeNull();
			const user = userEvent.setup();
			await user.keyboard("{Escape}");
			expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
			expect(spot()).toBeNull();
			pointer(window, "pointermove", 200, 10);
			pointer(window, "pointerup", 200, 10);
			expect(order()).toEqual(A4);
			expect(kept()).toBeNull();
			expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
			await waitFor(() => expect(titleButton(W.titles.buffer)).toHaveFocus());
			// Nothing left of the drag's own movement: it's drawn in its place again.
			expect(tile("buffer")?.style.transform).toBe("");
		});

		it("the grid going to 2 columns mid-drag stops it: said, nothing changed in either layout, letting go after does nothing", async () => {
			salary();
			await visit();
			await arrange();
			boxed(tile("buffer") as Element, BUFFER_BOX);
			pointer(card("buffer"), "pointerdown", 210, 110);
			pointer(window, "pointermove", 310, 210);
			expect(spot()).not.toBeNull();
			columns(2);
			expect(status()).toHaveTextContent(W.dragStopped(W.titles.buffer));
			expect(spot()).toBeNull();
			pointer(window, "pointermove", 150, 150);
			pointer(window, "pointerup", 150, 150);
			expect(kept()).toBeNull();
			expect(status()).toHaveTextContent(W.dragStopped(W.titles.buffer));
			expect(tile("buffer")?.style.transform).toBe("");
			await waitFor(() => expect(titleButton(W.titles.buffer)).toHaveFocus());
		});

		it("another tab's arranging mid-drag stops it: said, and letting go writes nothing over that tab's", async () => {
			salary();
			await visit();
			await arrange();
			boxed(tile("buffer") as Element, BUFFER_BOX);
			pointer(card("buffer"), "pointerdown", 210, 110);
			pointer(window, "pointermove", 310, 210);
			const theirs = JSON.stringify({
				version: 1,
				desktop: {
					order: [
						{ id: "tax", w: 1, h: 1 },
						{ id: "left", w: 2, h: 2 },
					],
					hidden: [],
				},
				phone: { order: [], hidden: [] },
			});
			localStorage.setItem(mapLayoutStorageKey, theirs);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: mapLayoutStorageKey }),
				);
			});
			expect(spot()).toBeNull();
			// Not "back where it was": that tab's tiles show now, and why is said (CR425-5).
			expect(status()).toHaveTextContent(W.otherTab(W.titles.buffer));
			pointer(window, "pointerup", 310, 210);
			expect(localStorage.getItem(mapLayoutStorageKey)).toBe(theirs);
		});

		behaviour(
			"the browser taking the pointer mid-drag (pointercancel: a pen's pan, a native drag) puts the tile back: nothing kept, said (CR425-2)",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				expect(spot()).not.toBeNull();
				// As a browser sends it: at what was pressed, bubbling to the window.
				pointer(card("buffer"), "pointercancel", 310, 210);
				expect(spot()).toBeNull();
				expect(kept()).toBeNull();
				expect(order()).toEqual(A4);
				expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
			},
		);

		behaviour(
			"the window losing focus mid-drag puts the tile back; letting go later changes nothing (CR425-2)",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				act(() => {
					window.dispatchEvent(new Event("blur"));
				});
				expect(spot()).toBeNull();
				expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
				pointer(window, "pointermove", 320, 220);
				pointer(window, "pointerup", 320, 220);
				expect(kept()).toBeNull();
				expect(order()).toEqual(A4);
			},
		);

		behaviour(
			"the page going out of view mid-drag (another tab or app in front) puts the tile back; coming back into view doesn't (CR425-2, RE425-1)",
			async () => {
				salary();
				await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				const view = (state: "visible" | "hidden") =>
					act(() => {
						Object.defineProperty(document, "visibilityState", {
							value: state,
							configurable: true,
						});
						document.dispatchEvent(new Event("visibilitychange"));
					});
				try {
					// Back into view (or a change that isn't to hidden): the drag goes on.
					view("visible");
					expect(spot()).not.toBeNull();
					view("hidden");
					expect(spot()).toBeNull();
					expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
					expect(document.documentElement).not.toHaveAttribute(
						"data-tile-drag",
					);
					pointer(window, "pointermove", 320, 220);
					pointer(window, "pointerup", 320, 220);
					expect(kept()).toBeNull();
					expect(order()).toEqual(A4);
				} finally {
					view("visible");
				}
			},
		);

		behaviour(
			"leaving the page mid-drag (the mouse's back button) keeps nothing: letting go on the next page writes no layout (RE425-4)",
			async () => {
				salary();
				const view = await visit();
				await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				expect(spot()).not.toBeNull();
				view.unmount();
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
				// Nor is the next page left clipped sideways, as only arranging is (QA426-1, RE426-1).
				expect(document.documentElement).not.toHaveAttribute("data-arranging");
				pointer(window, "pointermove", 320, 220);
				pointer(window, "pointerup", 320, 220);
				expect(kept()).toBeNull();
			},
		);

		behaviour(
			"Escape mid-drag, then let go on the title it was grabbed by: the click that makes isn't a pick (CR425-3)",
			async () => {
				salary();
				await visit();
				await arrange();
				const title = titleButton(W.titles.buffer);
				pointer(title, "pointerdown", 10, 10);
				pointer(window, "pointermove", 60, 60);
				await userEvent.setup().keyboard("{Escape}");
				expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
				pointer(window, "pointermove", 10, 10);
				pointer(window, "pointerup", 10, 10);
				act(() => {
					title.dispatchEvent(new MouseEvent("click", { bubbles: true }));
				});
				expect(titleButton(W.titles.buffer)).toHaveAttribute(
					"aria-pressed",
					"false",
				);
				expect(status()).toHaveTextContent(W.cancelled(W.titles.buffer));
			},
		);

		behaviour("a key other than Escape mid-drag doesn't stop it", async () => {
			salary();
			await visit();
			await arrange();
			boxed(tile("buffer") as Element, BUFFER_BOX);
			pointer(card("buffer"), "pointerdown", 210, 110);
			pointer(window, "pointermove", 310, 210);
			await userEvent.setup().keyboard("{Shift}");
			expect(spot()).not.toBeNull();
			pointer(window, "pointerup", 310, 210);
			expect(kept()?.desktop.order.map((i) => i.id)).toEqual(BUFFER_LAST);
		});

		behaviour(
			"another tab's change mid-drag: focus goes to the tile where that tab put it, or its Add back if that tab hid it (CR425-5)",
			async () => {
				salary();
				await visit();
				await arrange();
				const theirs = (hidden: boolean) =>
					JSON.stringify({
						version: 1,
						desktop: {
							order: [
								{ id: "left", w: 2, h: 2 },
								...(hidden ? [] : [{ id: "buffer", w: 1, h: 1 }]),
							],
							hidden: hidden ? ["buffer"] : [],
						},
						phone: { order: [], hidden: [] },
					});
				const otherTab = (value: string) => {
					localStorage.setItem(mapLayoutStorageKey, value);
					act(() => {
						window.dispatchEvent(
							new StorageEvent("storage", { key: mapLayoutStorageKey }),
						);
					});
				};
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				otherTab(theirs(false));
				expect(status()).toHaveTextContent(W.otherTab(W.titles.buffer));
				pointer(window, "pointerup", 310, 210);
				await waitFor(() => expect(titleButton(W.titles.buffer)).toHaveFocus());
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				otherTab(theirs(true));
				expect(status()).toHaveTextContent(W.otherTab(W.titles.buffer));
				pointer(window, "pointerup", 310, 210);
				await waitFor(() =>
					expect(
						within(tray()).getByRole("button", {
							name: W.addBack(W.titles.buffer),
						}),
					).toHaveFocus(),
				);
			},
		);

		behaviour(
			"Done or Back to the usual order from the keyboard mid-drag stops it: letting go after writes nothing (CR425-11)",
			async () => {
				salary();
				await visit();
				const user = await arrange();
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				const reset = screen.getByRole("button", {
					name: new RegExp(W.resetName),
				});
				reset.focus();
				await user.keyboard("{Enter}");
				expect(spot()).toBeNull();
				// Stopped silently: what's said is the reset's, and focus stays on the button (RE425-2).
				expect(status()).not.toHaveTextContent(W.cancelled(W.titles.buffer));
				expect(reset).toHaveFocus();
				pointer(window, "pointerup", 310, 210);
				expect(kept()?.desktop.order.map((i) => i.id)).not.toEqual(BUFFER_LAST);
				const resetKept = localStorage.getItem(mapLayoutStorageKey);
				boxed(tile("buffer") as Element, BUFFER_BOX);
				pointer(card("buffer"), "pointerdown", 210, 110);
				pointer(window, "pointermove", 310, 210);
				expect(spot()).not.toBeNull();
				const done = document.querySelector<HTMLElement>(
					"[data-arrange-toggle]",
				);
				done?.focus();
				await user.keyboard("{Enter}");
				expect(document.body).not.toHaveTextContent(
					W.cancelled(W.titles.buffer),
				);
				expect(done).toHaveFocus();
				pointer(window, "pointerup", 310, 210);
				expect(localStorage.getItem(mapLayoutStorageKey)).toBe(resetKept);
				expect(document.documentElement).not.toHaveAttribute("data-tile-drag");
			},
		);
	});
}

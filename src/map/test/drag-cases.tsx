// Tests only (#425): dragging Your map's tiles with a mouse on the whole page, in one language. The
// English run is MapScreen.drag.test.tsx and the Malay one MapScreen.drag.ms.test.tsx, each with
// every expected word typed from the issue and the copy, never imported from the wording modules.
// What's checked is what a person or a screen reader gets: what's said as a tile is picked up,
// moves, is put down, hidden, brought back, resized or put back with Escape; where it lands (the
// engine's moveTo for the cell under its top-left corner) and that the drop spot shows that place;
// focus; the kept layout; and no mouse drag on phone layouts. A finger presses and holds first
// (#426): the hold is React Aria's useLongPress, timed for real (half a second), and a finger
// that moves or is lifted before it picks nothing up.
//
// happy-dom draws no grid: the grid's tracks are given as the browser gives them (its computed
// `grid-template-*`, 100px a track, no gaps), boxes are at 0,0 unless a test gives one, and the
// pointer's events carry pageX/pageY as a browser's do (useMove reads them).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { mapLayoutStorageKey } from "#/map/overview/saved-layout";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";

/** The words a language's run expects, typed from the copy. */
export interface DragWords {
	prefix: string;
	overview: string;
	titles: {
		left: string;
		takehome: string;
		buffer: string;
		networth: string;
		owe: string;
	};
	start: string;
	hiddenHeading: string;
	addBack: (title: string) => string;
	dragHelp: string;
	spot: string;
	dropToHide: string;
	where: (title: string, row: number, col: number, size: string) => string;
	small: string;
	dragging: (title: string) => string;
	/** Picked up by a finger's press and hold (#426). */
	holding: (title: string) => string;
	/** The touch screen's help line (#426). */
	holdHelp: string;
	dropped: (title: string) => string;
	cancelled: (title: string) => string;
	overHidden: (title: string) => string;
	hidden: (title: string) => string;
	shown: (title: string) => string;
	stillHidden: (title: string) => string;
	resizing: (title: string) => string;
	holdResizing: (title: string) => string;
	resized: (title: string) => string;
	dragStopped: (title: string) => string;
	resizeCancelled: (title: string) => string;
	otherTab: (title: string) => string;
	/** "Back to the usual order", the reset button's name. */
	resetName: string;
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
		desktop: {
			order: { id: string; w: number; h: number }[];
			hidden: string[];
		};
		phone: { order: { id: string; w: number; h: number }[]; hidden: string[] };
	} | null;

/** A box for an element that happy-dom gives none. */
const boxed = (
	el: Element,
	box: { left: number; top: number; width: number; height: number },
) => {
	el.getBoundingClientRect = () =>
		({
			...box,
			x: box.left,
			y: box.top,
			right: box.left + box.width,
			bottom: box.top + box.height,
			toJSON: () => box,
		}) as DOMRect;
};

/** A mouse event as a browser sends it: page coordinates too (no scroll here). */
function pointer(
	target: EventTarget,
	type: string,
	x: number,
	y: number,
	pointerType = "mouse",
	button = 0,
) {
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: x,
		clientY: y,
		pointerId: 1,
		button,
		pointerType,
		isPrimary: true,
	});
	Object.defineProperty(event, "pageX", { value: x });
	Object.defineProperty(event, "pageY", { value: y });
	act(() => {
		target.dispatchEvent(event);
	});
}

/** A finger's pointer event: a contact area (React Aria takes a 0x0 one for a screen reader's). */
function finger(target: EventTarget, type: string, x: number, y: number) {
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		clientX: x,
		clientY: y,
		pointerId: 7,
		button: type === "pointermove" ? -1 : 0,
		pointerType: "touch",
		isPrimary: true,
		width: 20,
		height: 20,
	});
	Object.defineProperty(event, "pageX", { value: x });
	Object.defineProperty(event, "pageY", { value: y });
	act(() => {
		target.dispatchEvent(event);
	});
}

/**
 * A finger's event sent just after the hold's own timer has run, before React has drawn the drag
 * or run its effects: React Aria's long press sends a pointercancel of its own just before it
 * calls back, and this goes in the moment after (CR426-1).
 */
function rightAfterHold(
	type: "pointerup" | "pointercancel",
	x: number,
	y: number,
) {
	const late = (e: Event) => {
		if ((e as PointerEvent).pointerType !== "") return;
		window.removeEventListener("pointercancel", late, true);
		queueMicrotask(() => {
			const event = new PointerEvent(type, {
				bubbles: true,
				pointerId: 7,
				pointerType: "touch",
				clientX: x,
				clientY: y,
				button: 0,
			});
			Object.defineProperty(event, "pageX", { value: x });
			Object.defineProperty(event, "pageY", { value: y });
			window.dispatchEvent(event);
		});
	};
	window.addEventListener("pointercancel", late, true);
}

/** Whether time stands still until `held` moves it on (`stopClock`). */
let stopped = false;
/**
 * Stops the clock, so a hold lasts exactly as long as `held` says. A real 440 ms wait took over
 * half a second on a busy CI runner, and the tile was picked up before the test looked (#508).
 */
const stopClock = () => {
	vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
	stopped = true;
};
/** Time runs again; the date stays the test's own. */
const startClock = () => {
	const now = Date.now();
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(now);
	stopped = false;
};
const held = (ms: number) =>
	act(async () => {
		if (stopped) await vi.advanceTimersByTimeAsync(ms);
		else await new Promise<void>((done) => setTimeout(done, ms));
	});
/** Holds as a person does: React Aria's long press is half a second. */
const holdOn = () => held(560);

/** A touchmove from where the finger went down: true if the page took it from the browser. */
function touchMoveTaken(target: EventTarget) {
	const event = new Event("touchmove", { bubbles: true, cancelable: true });
	act(() => {
		target.dispatchEvent(event);
	});
	return event.defaultPrevented;
}

export function mapDragCases(W: DragWords) {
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
		stopped = false;
		vi.useRealTimers();
		vi.unstubAllGlobals();
		clear();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	const grid = () => screen.getByRole("list", { name: W.overview });
	/** The grid as the browser would draw it: `cols` columns and 3 rows of 100px, no gaps. */
	const columns = (cols: number) => {
		grid().style.gridTemplateColumns = Array(cols).fill("100px").join(" ");
		grid().style.gridTemplateRows = "100px 100px 100px";
		act(() => {
			for (const callback of observers) callback([]);
		});
	};
	const order = () =>
		[...grid().querySelectorAll<HTMLElement>(":scope > li[data-tile]")]
			.filter((li) => getComputedStyle(li).display !== "none")
			.map((li) => li.dataset.tile);
	const status = () =>
		document.querySelector<HTMLElement>('[role="status"][data-arrange-status]');
	const tile = (id: string) =>
		grid().querySelector<HTMLElement>(`:scope > li[data-tile="${id}"]`);
	const card = (id: string) =>
		tile(id)?.querySelector("[data-tile-variant]") as HTMLElement;
	const titleButton = (title: string) =>
		screen.getByRole("button", { name: new RegExp(`^${title},`) });
	const spot = () => grid().querySelector<HTMLElement>("li[data-drop-spot]");
	const tray = () => screen.getByRole("region", { name: W.hiddenHeading });

	async function visit(cols = 4) {
		const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		columns(cols);
		return view;
	}
	async function arrange() {
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: W.start }));
		return user;
	}

	// Layout A at 4 columns: le le ta ta / le le bu ow / re re ne tx, in reading order.
	const A4 = ["left", "takehome", "buffer", "owe", "retire", "networth", "tax"];
	/** Safety buffer's box in layout A at 4 columns of 100px: row 2, column 3. */
	const BUFFER_BOX = { left: 200, top: 100, width: 100, height: 100 };
	// Safety buffer held at its top-left corner and let go with that corner on row 3, column 4:
	// le le ta ta / le le re re / ow ne tx bu (the engine's moveTo for that cell).
	const BUFFER_LAST = [
		"left",
		"takehome",
		"retire",
		"owe",
		"networth",
		"tax",
		"buffer",
	];

	describe("Your map: dragging tiles with a mouse (#425)", () => {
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

	// Layout A on 2 columns: le le / le le / ta ta / bu re / ow ne / tx tx, 100px a cell.
	const P2 = ["left", "takehome", "buffer", "retire", "owe", "networth", "tax"];
	/** The phone grid as the browser would draw it: 2 columns and 6 rows of 100px, no gaps. */
	const phone = () => {
		grid().style.gridTemplateColumns = "100px 100px";
		grid().style.gridTemplateRows = Array(6).fill("100px").join(" ");
		act(() => {
			for (const callback of observers) callback([]);
		});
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

	describe("Your map: press and hold to drag, with a finger (#426)", () => {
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

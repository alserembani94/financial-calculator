// Tests only: Your map's grid, a mouse and a finger, for the drag tests (#425, #426). `dragSetup`
// also stands in for the page's size observer, sets the date, and clears what a test saved.
//
// happy-dom draws no grid: the grid's tracks are given as the browser gives them (its computed
// `grid-template-*`, 100px a track, no gaps), boxes are at 0,0 unless a test gives one, and the
// pointer's events carry pageX/pageY as a browser's do (useMove reads them).

import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, vi } from "vitest";
import { mapLayoutStorageKey } from "#/map/overview/saved-layout";
import { dropUnsaved } from "#/prefill/unsaved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";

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

export const salary = () =>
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

export const kept = () =>
	JSON.parse(localStorage.getItem(mapLayoutStorageKey) ?? "null") as {
		desktop: {
			order: { id: string; w: number; h: number }[];
			hidden: string[];
		};
		phone: { order: { id: string; w: number; h: number }[]; hidden: string[] };
	} | null;

/** A box for an element that happy-dom gives none. */
export const boxed = (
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
export function pointer(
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
export function finger(
	target: EventTarget,
	type: string,
	x: number,
	y: number,
) {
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
export function rightAfterHold(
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
export const stopClock = () => {
	vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
	stopped = true;
};
/** Time runs again; the date stays the test's own. */
export const startClock = () => {
	const now = Date.now();
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(now);
	stopped = false;
};
export const held = (ms: number) =>
	act(async () => {
		if (stopped) await vi.advanceTimersByTimeAsync(ms);
		else await new Promise<void>((done) => setTimeout(done, ms));
	});
/** Holds as a person does: React Aria's long press is half a second. */
export const holdOn = () => held(560);

/** A touchmove from where the finger went down: true if the page took it from the browser. */
export function touchMoveTaken(target: EventTarget) {
	const event = new Event("touchmove", { bubbles: true, cancelable: true });
	act(() => {
		target.dispatchEvent(event);
	});
	return event.defaultPrevented;
}

// Layout A at 4 columns: le le ta ta / le le bu ow / re re ne tx, in reading order.
export const A4 = [
	"left",
	"takehome",
	"buffer",
	"owe",
	"retire",
	"networth",
	"tax",
];
/** Safety buffer's box in layout A at 4 columns of 100px: row 2, column 3. */
export const BUFFER_BOX = { left: 200, top: 100, width: 100, height: 100 };
// Safety buffer held at its top-left corner and let go with that corner on row 3, column 4:
// le le ta ta / le le re re / ow ne tx bu (the engine's moveTo for that cell).
export const BUFFER_LAST = [
	"left",
	"takehome",
	"retire",
	"owe",
	"networth",
	"tax",
	"buffer",
];

/** The page's own parts in the language of `W`. Call it once in a
 * `describe`: its size observer and its clean-up then belong to that group's tests alone. */
export function dragSetup(W: DragWords) {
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

	/** Tells the page its grid changed size, as the browser would. */
	const redraw = () =>
		act(() => {
			for (const callback of observers) callback([]);
		});
	const grid = () => screen.getByRole("list", { name: W.overview });
	/** The grid as the browser would draw it: `cols` columns and 3 rows of 100px, no gaps. */
	const columns = (cols: number) => {
		grid().style.gridTemplateColumns = Array(cols).fill("100px").join(" ");
		grid().style.gridTemplateRows = "100px 100px 100px";
		redraw();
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
		const view = await openPage(path);
		columns(cols);
		return view;
	}
	async function arrange() {
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: W.start }));
		return user;
	}

	return {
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
	};
}

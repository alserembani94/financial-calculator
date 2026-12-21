// Dragging Your map's tiles with a mouse (#425), in English: every expected word typed from the
// issue and the copy. The Malay twin is MapScreen.drag.ms.test.tsx; the cases are
// ./test/drag-cases.tsx.

import { vi } from "vitest";
import { mapDragCases } from "./test/drag-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapDragCases({
	prefix: "",
	overview: "Overview",
	titles: {
		left: "Left after commitments",
		takehome: "Take-home",
		buffer: "Safety buffer",
		networth: "Net worth",
		owe: "What you owe",
	},
	start: "Arrange tiles",
	hiddenHeading: "Hidden tiles",
	addBack: (title) => `Add back ${title}`,
	dragHelp:
		"With a mouse: drag a tile to move it, drag its corner to change its size, or drag it onto Hidden tiles to hide it. Drag it out again to bring it back.",
	spot: "Drops here",
	dropToHide: "Let go here to hide the tile.",
	where: (title, row, col, size) =>
		`${title}, row ${row} column ${col}, size ${size}.`,
	small: "small",
	dragging: (title) =>
		`${title} picked up. Let go to put it down, or press Escape to put it back.`,
	holding: (title) =>
		`${title} picked up. Move your finger to move it, and let go to put it down.`,
	holdHelp:
		"On a touch screen: press and hold a tile to pick it up, then move your finger to move it, or let go over Hidden tiles to hide it. Press and hold a hidden tile and drag it out to bring it back.",
	dropped: (title) => `${title} put down.`,
	cancelled: (title) => `Move cancelled. ${title} is back where it was.`,
	overHidden: (title) => `Let go to hide ${title}.`,
	hidden: (title) => `${title} hidden. It's in Hidden tiles.`,
	shown: (title) => `${title} added back.`,
	stillHidden: (title) => `${title} stays hidden.`,
	resizing: (title) =>
		`Changing the size of ${title}. Let go to keep it, or press Escape to put it back.`,
	holdResizing: (title) =>
		`Changing the size of ${title}. Move your finger to change it, and let go to keep it.`,
	resized: (title) => `${title} resized.`,
	dragStopped: (title) =>
		`${title} is back where it was, because the screen's width changed the layout.`,
	resizeCancelled: (title) =>
		`Size change cancelled. ${title} keeps the size it had.`,
	resetName: "Back to the usual order",
	otherTab: (title) =>
		`Moving ${title} stopped, because the tiles were changed in another tab. They're shown as that tab left them.`,
});

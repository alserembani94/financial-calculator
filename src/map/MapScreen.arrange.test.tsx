// Arranging Your map's tiles (#424), in English: every expected word typed from the issue and the
// copy. The Malay twin is MapScreen.arrange.ms.test.tsx; the cases are ./test/arrange-cases.tsx.

import { vi } from "vitest";
import { mapArrangeCases } from "./test/arrange-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapArrangeCases({
	prefix: "",
	overview: "Overview",
	titles: {
		left: "Left after commitments",
		takehome: "Take-home",
		buffer: "Safety buffer",
		retire: "EPF retirement savings",
		owe: "What you owe",
		networth: "Net worth",
		tax: "Tax relief this year",
	},
	start: "Arrange tiles",
	done: "Done",
	reset: "Back to the usual order",
	help: "Space picks a tile up. The arrow keys move it, Space puts it down, and Escape puts it back. Each tile's options button moves it, changes its size or hides it.",
	hiddenHeading: "Hidden tiles",
	noneHidden: "No hidden tiles. A tile you hide waits here.",
	addBack: (title) => `Add back ${title}`,
	options: (title) => `Options for ${title}`,
	earlier: "Move earlier",
	later: "Move later",
	size: "Size",
	sizes: {
		small: "Small",
		wide: "Wide",
		large: "Large",
		full: "Full width",
		tall: "Tall",
	},
	hide: "Hide",
	where: (title, row, col, size) =>
		`${title}, row ${row} column ${col}, size ${size}.`,
	picked: (title) =>
		`${title} picked up. The arrow keys move it, Space puts it down, Escape puts it back.`,
	dropped: (title) => `${title} put down.`,
	layoutChanged: (title) =>
		`${title} put down, because the screen's width changed the layout. Press Space to pick it up again.`,
	cancelled: (title) => `Move cancelled. ${title} is back where it was.`,
	hidden: (title) => `${title} hidden. It's in Hidden tiles.`,
	shown: (title) => `${title} added back.`,
	edge: {
		left: (title) => `${title} can't move any earlier.`,
		right: (title) => `${title} can't move any later.`,
		up: (title) => `${title} can't move any higher.`,
		down: (title) => `${title} can't move any lower.`,
	},
	dsrMarker: "BNM 60%",
	allHidden: "Every tile is hidden. Choose Arrange tiles to add them back.",
	notKept:
		"This arrangement can't be kept on this device, so it will be gone when you close the page.",
	resetSaid: "Tiles are back in the usual order.",
	clear: "Clear saved details",
});

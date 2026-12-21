// Arranging Your map's tiles (#424; spec #415 "Arrange mode UI", stories 48 to 75): the buttons,
// the Hidden tiles area, each tile's options menu, the keyboard help and what's announced in the
// page's `role="status"`. Every string has its Malay in ./arrange-wording.ms.ts, written from the
// meaning (brand.md's Malay voice), for the Malay specialist's pass.

/** The buttons over the grid. "Arrange tiles" becomes "Done" in place, so focus stays on it. */
export const ARRANGE = {
	start: "Arrange tiles",
	done: "Done",
	reset: "Back to the usual order",
	/** The title button's description while arranging: the keyboard, and the menu for everything. */
	/** Under the help once a change couldn't be kept (storage full or blocked), and said with it. */
	notKept:
		"This arrangement can't be kept on this device, so it will be gone when you close the page.",
	help: "Space picks a tile up. The arrow keys move it, Space puts it down, and Escape puts it back. Each tile's options button moves it, changes its size or hides it.",
} as const;

/** The Hidden tiles area, above the grid in arrange mode (stories 59, 61). */
export const HIDDEN = {
	heading: "Hidden tiles",
	none: "No hidden tiles. A tile you hide waits here.",
	/** The button's words; the tile's title follows, for screen readers only. */
	addBack: "Add back",
	/** In place of the grid, outside arrange mode, when every tile is hidden. */
	all: "Every tile is hidden. Choose Arrange tiles to add them back.",
} as const;

/** The ⋯ menu on each tile (stories 56, 57). */
export const MENU = {
	options: (title: string) => `Options for ${title}`,
	earlier: "Move earlier",
	later: "Move later",
	size: "Size",
	hide: "Hide",
} as const;

/** A size's name, as shown at the column count: in the menu and, lowercase, in announcements. */
export const SIZE_NAMES = {
	"1x1": "Small",
	"2x1": "Wide",
	"2x2": "Large",
	"1x2": "Tall",
	full: "Full width",
} as const;

/** What the `role="status"` says after each change (story 69). Positions count from 1. */
export const SAID = {
	where: (title: string, row: number, col: number, size: string) =>
		`${title}, row ${row} column ${col}, size ${size}.`,
	picked: (title: string) =>
		`${title} picked up. The arrow keys move it, Space puts it down, Escape puts it back.`,
	dropped: (title: string) => `${title} put down.`,
	/** A tile was picked up when the screen's width changed the layout shown (phone or wider). */
	layoutChanged: (title: string) =>
		`${title} put down, because the screen's width changed the layout. Press Space to pick it up again.`,
	cancelled: (title: string) =>
		`Move cancelled. ${title} is back where it was.`,
	hidden: (title: string) => `${title} hidden. It's in Hidden tiles.`,
	/** The tile's place follows: added at the end, it can land in a gap higher up (QA424-6). */
	shown: (title: string) => `${title} added back.`,
	/** An arrow key that can't move the picked tile any further that way (CR424-4). */
	edge: {
		left: (title: string) => `${title} can't move any earlier.`,
		right: (title: string) => `${title} can't move any later.`,
		up: (title: string) => `${title} can't move any higher.`,
		down: (title: string) => `${title} can't move any lower.`,
	},
	reset: "Tiles are back in the usual order.",
} as const;

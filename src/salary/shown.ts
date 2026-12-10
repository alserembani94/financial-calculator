import { type Loaded, load } from "./storage";

/**
 * The Details and Options a page shows: today, what's saved on this device (or, with storage
 * blocked, this tab's copy). Salary, Your map and the header's "Add details" / "Edit details" read
 * them here, never through `load`, so unsaved details from a prefilled link (#181) can come first
 * in one place and every page agrees on what's shown.
 *
 * Storage's own save functions read what's saved when they write, whatever is shown.
 */
export function shownDetails(): Loaded {
	return load();
}

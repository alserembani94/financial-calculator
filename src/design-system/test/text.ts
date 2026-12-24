// Tests only: a page's text as a person reads it, or as a screen reader does. One copy for every
// test: the copies in each file had come to differ in which tags they set apart and whether they
// dropped word joiners, so the same page read differently in two files (docs/testing.md).

/** Tags whose text stands apart from what follows, though the markup has no space between them. */
const PARTS =
	"p, li, div, dt, dd, h1, h2, h3, th, td, caption, legend, label, button, a, span";

/** Marks a part's end (a private-use character, in no page's words), until it's known what follows. */
const END = "\uE000";

/** Text as it reads: a no-break space as a space, no word joiner (U+2060), spaces run together. */
export const norm = (value: string | null | undefined) =>
	(value ?? "").replaceAll("\u2060", "").replace(/\s+/g, " ").trim();

/**
 * A node's text as it reads, each part apart from the next, or "" for none. A link's end before
 * punctuation adds no space ("EPF, SOCSO"), but a space that's in the page itself stays.
 */
export function text(node: Element | null | undefined): string {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const part of copy.querySelectorAll(PARTS)) part.append(END);
	return norm(
		(copy.textContent ?? "")
			.replace(/\uE000+(?=[,.;:!?)])/g, "")
			.replaceAll(END, " "),
	);
}

/** `text`, without what screen readers skip (`aria-hidden`), such as a figure's drawn characters. */
export function read(node: Element | null | undefined): string {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	return text(copy);
}

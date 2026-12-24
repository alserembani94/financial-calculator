// Tests only (#321): a guide page's text line by line, for its proper-name allow-list
// (CheckFirmPage).

import { visit } from "#/site/test/visit";

/**
 * A page's main text with each block on its own line, as the proper-name allow-lists read it
 * (`capitalisedIn`): a block's first word starts a line, so it isn't taken for a name.
 */
export async function pageLines(path: string) {
	const { container, unmount } = await visit(path);
	const copy = container.querySelector("main")?.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, dt, dd, h1, h2, h3"))
		block.prepend("\n");
	unmount();
	return (copy.textContent ?? "")
		.replace(/\u2060/g, "")
		.replace(/[^\S\n]+/g, " ");
}

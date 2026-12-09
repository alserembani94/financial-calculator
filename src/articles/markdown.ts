// The Markdown an article's body may use (spec #163, #141), and its parser: headings, paragraphs,
// lists, tables, links and bold, and our own images with alt text. Nothing else: raw HTML, code,
// quotes, rules and emphasis other than bold are errors, so an article can't put markup in the
// page that the CSP or the design would refuse (ADR-0006, ADR-0009). The build parses each body
// once (articles.ts) and ships the parsed blocks, so the parser never reaches the browser.

/** Text, bold, or a link, inside a block. */
export type Inline =
	| string
	| { type: "strong"; children: Inline[] }
	| { type: "link"; href: string; children: Inline[] };

/** One block of an article's body. */
export type Block =
	| { type: "heading"; level: 2 | 3; children: Inline[] }
	| { type: "paragraph"; children: Inline[] }
	| { type: "list"; ordered: boolean; items: Inline[][] }
	| { type: "table"; head: Inline[][]; rows: Inline[][][] }
	| { type: "image"; src: string; alt: string };

/** A link's address: a page or file on this site (`/…`, not `//…`), or an `https://` address. */
const HREF = /^(?:\/(?![/\\])|https:\/\/)[^\s<>"'`]*$/;
/** An image's address: our own file, from the site's root (`img-src 'self'`). */
const OWN_FILE = /^\/(?![/\\])[^\s<>"'`]+$/;

const IMAGE_LINE = /^!\[([^\]]*)\]\(([^)\s]*)\)$/;
const LIST_ITEM = /^(?:(-)|(\d+)\.) (.*)$/;
const TABLE_RULE = /^\|(?:\s*:?-{3,}:?\s*\|)+$/;

/** What the subset doesn't allow at the start of a line, with the reason given in the error. */
const NOT_ALLOWED: Array<[RegExp, string]> = [
	[/^# /, "a level-1 heading: the title is the page's only h1"],
	[/^#{4,} /, "a heading below level 3"],
	[/^#+[^#\s]/, "a heading without a space after #"],
	[/^>/, "a quote"],
	[/^(?:```|~~~)/, "a code block"],
	[/^(?: {4}|\t)/, "an indented line"],
	[/^(?:-{3,}|\*{3,}|_{3,})$/, "a horizontal rule"],
	[/^[*+] /, "a list item that doesn't start with -"],
];

/** Throws with the line number, which the loader puts after the file's name. */
function fail(line: number, message: string): never {
	throw new Error(`line ${line}: ${message}`);
}

/**
 * The inline content of one line or cell: text, `**bold**` and `[text](address)`, the two
 * nesting in each other. Raw HTML (a tag, a comment or an entity), code, a lone `*` or `_`
 * emphasis, an image outside its own line and a link to anything but this site or `https://`
 * are errors.
 */
export function parseInline(text: string, line = 1): Inline[] {
	if (/<[A-Za-z/!?]/.test(text)) fail(line, "raw HTML isn't allowed");
	if (/&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);/i.test(text))
		fail(line, "an HTML entity isn't allowed: write the character itself");
	if (text.includes("`")) fail(line, "code isn't allowed");
	if (text.includes("![")) fail(line, "an image must be on a line of its own");
	if (/(?:^|[\s(])_\S/.test(text) || /\S_(?:$|[\s).,;:!?])/.test(text))
		fail(line, "only bold (**…**) is allowed, not _emphasis_");
	const out: Inline[] = [];
	let rest = text;
	const push = (piece: Inline) => {
		const last = out.at(-1);
		if (typeof piece === "string" && typeof last === "string")
			out[out.length - 1] = last + piece;
		else if (piece !== "") out.push(piece);
	};
	while (rest) {
		const next = rest.search(/\*|\[|\]/);
		if (next === -1) {
			push(rest);
			break;
		}
		push(rest.slice(0, next));
		rest = rest.slice(next);
		if (rest.startsWith("**")) {
			const end = rest.indexOf("**", 2);
			if (end <= 2) fail(line, "a ** with no closing **");
			push({ type: "strong", children: parseInline(rest.slice(2, end), line) });
			rest = rest.slice(end + 2);
		} else if (rest.startsWith("*")) {
			fail(line, "only bold (**…**) is allowed, not *emphasis*");
		} else if (rest.startsWith("[")) {
			const link = /^\[((?:[^\]]|\*\*)+?)\]\(([^)\s]*)\)/.exec(rest);
			if (!link) fail(line, "a [ that doesn't start a [text](address) link");
			const [whole, label, href] = link;
			if (!HREF.test(href))
				fail(
					line,
					`a link must go to this site (/…) or an https:// address: ${href}`,
				);
			// `[a](https://x/(y))` would end the address at the first `)`, silently (CR165-2).
			if (rest[whole.length] === ")" || href.includes("("))
				fail(
					line,
					`a ( or ) in a link's address: write it as %28 or %29: ${href}`,
				);
			push({ type: "link", href, children: parseInline(label, line) });
			rest = rest.slice(whole.length);
		} else {
			fail(line, "a ] that doesn't close a link");
		}
	}
	return out;
}

/** A table row's cells: `| a | b |`, with its outer pipes. */
function cells(text: string, line: number): string[] {
	if (!text.endsWith("|")) fail(line, "a table row must end with |");
	return text
		.slice(1, -1)
		.split("|")
		.map((cell) => cell.trim());
}

/**
 * An article body's blocks, from its Markdown. `firstLine` is the body's first line in its file,
 * so errors name the line an author sees. Throws on anything outside the subset.
 */
export function parseMarkdown(markdown: string, firstLine = 1): Block[] {
	const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
	const blocks: Block[] = [];
	let i = 0;
	const lineNo = () => firstLine + i;
	while (i < lines.length) {
		const text = lines[i].trimEnd();
		if (text.trim() === "") {
			i++;
			continue;
		}
		for (const [pattern, what] of NOT_ALLOWED)
			if (pattern.test(text)) fail(lineNo(), `${what} isn't allowed`);
		const heading = /^(#{2,3}) (.+)$/.exec(text);
		if (heading) {
			blocks.push({
				type: "heading",
				level: heading[1].length as 2 | 3,
				children: parseInline(heading[2].trim(), lineNo()),
			});
			i++;
			continue;
		}
		const image = IMAGE_LINE.exec(text);
		if (image) {
			const [, alt, src] = image;
			if (!alt.trim()) fail(lineNo(), "an image needs alt text");
			if (!OWN_FILE.test(src))
				fail(lineNo(), `an image must be our own file, from /: ${src}`);
			if (/<|&|`/.test(alt)) fail(lineNo(), "raw HTML isn't allowed");
			blocks.push({ type: "image", src, alt: alt.trim() });
			i++;
			continue;
		}
		const item = LIST_ITEM.exec(text);
		if (item) {
			const ordered = item[2] !== undefined;
			const items: Inline[][] = [];
			while (i < lines.length && lines[i].trim() !== "") {
				const next = LIST_ITEM.exec(lines[i].trimEnd());
				if (!next) fail(lineNo(), "a list item must start with - or 1.");
				if ((next[2] !== undefined) !== ordered)
					fail(lineNo(), "a list mixes - and numbered items");
				items.push(parseInline(next[3].trim(), lineNo()));
				i++;
			}
			blocks.push({ type: "list", ordered, items });
			continue;
		}
		if (text.startsWith("|")) {
			const start = lineNo();
			const head = cells(text, start);
			const rule = lines[i + 1]?.trim() ?? "";
			if (
				!TABLE_RULE.test(rule) ||
				cells(rule, start + 1).length !== head.length
			)
				fail(start + 1, "a table needs a | --- | row under its header row");
			i += 2;
			const rows: Inline[][][] = [];
			while (i < lines.length && lines[i].trim() !== "") {
				const row = lines[i].trim();
				if (!row.startsWith("|"))
					fail(lineNo(), "a table row must start with |");
				const values = cells(row, lineNo());
				if (values.length !== head.length)
					fail(
						lineNo(),
						`a table row has ${values.length} cells, not ${head.length}`,
					);
				rows.push(values.map((cell) => parseInline(cell, lineNo())));
				i++;
			}
			blocks.push({
				type: "table",
				head: head.map((cell) => parseInline(cell, start)),
				rows,
			});
			continue;
		}
		// A paragraph: this line and the next ones, up to a blank line or another block.
		const start = lineNo();
		const parts: string[] = [];
		while (i < lines.length && lines[i].trim() !== "") {
			const part = lines[i].trimEnd();
			if (parts.length > 0) {
				if (/^#{1,6} |^\||^- |^\d+\. /.test(part) || IMAGE_LINE.test(part))
					break;
				for (const [pattern, what] of NOT_ALLOWED)
					if (pattern.test(part)) fail(lineNo(), `${what} isn't allowed`);
			}
			parts.push(part.trim());
			i++;
		}
		blocks.push({
			type: "paragraph",
			children: parseInline(parts.join(" "), start),
		});
	}
	return blocks;
}

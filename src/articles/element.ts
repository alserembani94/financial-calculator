// The element tree an article page is drawn from (ADR-0009): one tree, written as HTML into the
// page's shell at build time (`elementHtml`) and drawn as React elements by the app
// (ArticleElements.tsx), so the two can't drift apart.

/** An element: a tag, its classes, its other attributes and its children. */
export interface El {
	tag: string;
	className?: string;
	attrs?: Record<string, string>;
	children: Child[];
}

/** An element or text. */
export type Child = El | string;

/** Elements written with no closing tag. */
const VOID = new Set(["img"]);

/** Escapes text, or a value for an attribute in double quotes. */
export function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

/** A tree as HTML: every attribute and text escaped. Only plain elements, classes and attributes. */
export function elementHtml(node: Child): string {
	if (typeof node === "string") return escapeHtml(node);
	if (!/^[a-z][a-z0-9]*$/.test(node.tag))
		throw new Error(`elementHtml: not a tag name: ${node.tag}`);
	const attrs = Object.entries({
		...(node.className ? { class: node.className } : {}),
		...node.attrs,
	})
		.map(([name, value]) => {
			// No inline style or script: the CSP refuses them (ADR-0006).
			if (
				!/^[a-z][a-z-]*$/.test(name) ||
				name === "style" ||
				name.startsWith("on")
			)
				throw new Error(`elementHtml: attribute not allowed: ${name}`);
			return ` ${name}="${escapeHtml(value)}"`;
		})
		.join("");
	const open = `<${node.tag}${attrs}>`;
	return VOID.has(node.tag)
		? open
		: `${open}${node.children.map(elementHtml).join("")}</${node.tag}>`;
}

import { createElement, type ReactNode } from "react";
import { Link } from "#/design-system";
import type { Child } from "./element";

/** One node of the tree as React: a link through the design system's `Link`, anything else as it is. */
function draw(node: Child, key: number): ReactNode {
	if (typeof node === "string") return node;
	const children = node.children.map(draw);
	if (node.tag === "a")
		return (
			<Link key={key} href={node.attrs?.href}>
				{children}
			</Link>
		);
	// React names `tabindex` in camel case; the shell's HTML keeps the attribute's own name.
	const { tabindex, ...attrs } = node.attrs ?? {};
	return createElement(
		node.tag,
		{
			key,
			className: node.className,
			...attrs,
			...(tabindex === undefined ? {} : { tabIndex: Number(tabindex) }),
		},
		...(children.length > 0 ? children : []),
	);
}

/**
 * An element tree (`src/articles/tree.ts`) drawn by the app: the same elements and classes the
 * build writes into the page's shell (ADR-0009), so the text doesn't change when the app mounts.
 */
export function ArticleElements({ tree }: { tree: Child }) {
	return draw(tree, 0);
}

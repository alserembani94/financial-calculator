// What the stress test reads from a rendered page. The function runs inside the page through
// `page.evaluate`, so it is self-contained: no imports, no outside variables.

/** One amount as laid out on the page. */
export interface MeasuredAmount {
	/** As shown, with a plain space: "RM 4,268.20". */
	text: string;
	/** Where it is: the nearest row, table or figure, for the report. */
	where: string;
	/** Whether it sits in an AmountRow (§8 allows RM 100,000.00 rows to overflow at 375px, 200%). */
	inRow: boolean;
	/** How many lines it's laid out on; more than 1 means it split. */
	lines: number;
	/** px past the edges of any card or box it sits in (0 when inside). */
	pastCard: number;
	/** px past the viewport's sides (0 when inside). */
	pastViewport: number;
	/** The ancestor whose `overflow` cuts it, if one does. */
	clippedBy: string | null;
}

export interface PageMeasure {
	amounts: MeasuredAmount[];
	/** px the page scrolls sideways (0 when it doesn't). */
	sideways: number;
	/** A rounded box (a table, an alert) that runs past the card it sits in, with how far. */
	boxesPast: string[];
	/** "RM" followed by a number that isn't a full amount ("RM5,000"), so isn't measured above. */
	unparsed: string[];
}

/**
 * Finds every visible amount ("RM" and a figure with two decimals) in the page's text, and
 * measures it with a Range, so an amount split across elements (the quiet "RM", the take-home's
 * characters) is measured as one. Text that's only for screen readers (`.sr-only`) is skipped.
 */
export function measureAmounts(): PageMeasure {
	const AMOUNT = /-?RM[\s\u00a0][\d,]+\.\d{2}/g;
	const visible = (node: Node) => {
		const el = node.parentElement;
		return !!el && !el.closest(".sr-only, [hidden], template, script, style");
	};
	const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	const nodes: Text[] = [];
	let full = "";
	const starts: number[] = [];
	for (let n = walker.nextNode(); n; n = walker.nextNode()) {
		if (!visible(n)) continue;
		nodes.push(n as Text);
		starts.push(full.length);
		full += (n as Text).data;
	}
	const locate = (offset: number) => {
		let i = starts.length - 1;
		while (i > 0 && starts[i] > offset) i--;
		return { node: nodes[i], offset: offset - starts[i] };
	};
	const describe = (el: Element | null) => {
		if (!el) return "page";
		const slot = el.closest("[data-slot]");
		const row = el.closest("li, tr, dd, p, h2");
		const label = (row?.textContent ?? "")
			.replace(/\s+/g, " ")
			.trim()
			.slice(0, 60);
		return `${slot?.getAttribute("data-slot") ?? el.tagName.toLowerCase()}: ${label}`;
	};
	const viewport = document.documentElement.clientWidth;
	const amounts: MeasuredAmount[] = [];
	for (const match of full.matchAll(AMOUNT)) {
		const a = locate(match.index);
		const b = locate(match.index + match[0].length - 1);
		const range = document.createRange();
		range.setStart(a.node, a.offset);
		range.setEnd(b.node, b.offset + 1);
		const rects = [...range.getClientRects()].filter(
			(r) => r.width > 0 && r.height > 0,
		);
		if (rects.length === 0) continue; // not rendered (display: none)
		const box = range.getBoundingClientRect();
		// Lines: rects whose vertical middles differ by more than half a rect's height.
		const middles = rects
			.map((r) => r.top + r.height / 2)
			.sort((x, y) => x - y);
		let lines = 1;
		for (let i = 1; i < middles.length; i++)
			if (middles[i] - middles[i - 1] > rects[0].height / 2) lines++;
		const start = a.node.parentElement as Element;
		// Every rounded surface it sits in: the Card, and any inner box (the employer table, an
		// alert inside a Card). Measuring only the nearest would miss an amount that stays in its
		// inner box while the box runs out of the Card (CR4-3).
		let pastCard = 0;
		for (let el: Element | null = start; el; el = el.parentElement)
			if (el.matches('[class*="rounded-card"]')) {
				const c = el.getBoundingClientRect();
				pastCard = Math.max(pastCard, c.left - box.left, box.right - c.right);
			}
		const pastViewport = Math.max(0, -box.left, box.right - viewport);
		let clippedBy: string | null = null;
		for (
			// From the element holding the text, which can cut it off itself (CR4-4).
			let el: Element | null = start;
			el && el !== document.body;
			el = el.parentElement
		) {
			const style = getComputedStyle(el);
			if (style.overflowX === "visible" && style.overflowY === "visible")
				continue;
			const c = el.getBoundingClientRect();
			const tolerance = 0.5;
			if (
				box.left < c.left - tolerance ||
				box.right > c.right + tolerance ||
				box.top < c.top - tolerance ||
				box.bottom > c.bottom + tolerance
			) {
				clippedBy = `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 50)}`;
				break;
			}
		}
		amounts.push({
			text: match[0].replace(/\s/g, " "),
			where: describe(start),
			inRow: !!start.closest('[data-slot="amount-row"]'),
			lines,
			pastCard: Math.round(pastCard * 10) / 10,
			pastViewport: Math.round(pastViewport * 10) / 10,
			clippedBy,
		});
	}
	// Any other "RM" and number. One that starts with a full amount is that amount, run into the
	// next text node ("RM 11,000.00" and the legend's "11%").
	const unparsed = [...full.matchAll(/-?RM[\s\u00a0]?\d[\d,]*(?:\.\d+)?/g)]
		.filter((m) => !/^-?RM[\s\u00a0][\d,]+\.\d{2}/.test(full.slice(m.index)))
		.map((m) => m[0].replace(/\s/g, " "));
	// A box can run out of its card with its amounts still inside the card (CR4-3).
	const boxesPast: string[] = [];
	for (const box of document.querySelectorAll('[class*="rounded-card"]')) {
		const card = box.parentElement?.closest('[class*="rounded-card"]');
		if (!card || box.getClientRects().length === 0) continue;
		const b = box.getBoundingClientRect();
		const c = card.getBoundingClientRect();
		const past = Math.max(c.left - b.left, b.right - c.right);
		if (past > 0.5)
			boxesPast.push(`${describe(box)} by ${Math.round(past * 10) / 10}px`);
	}
	const scroller = document.scrollingElement as HTMLElement;
	return {
		amounts,
		sideways: Math.max(0, scroller.scrollWidth - scroller.clientWidth),
		boxesPast,
		unparsed: [...new Set(unparsed)],
	};
}

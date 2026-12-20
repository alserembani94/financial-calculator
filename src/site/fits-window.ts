// Whether a card fits the window, so it can stick (Salary's details card, spec #13 §3; What you
// own's net worth card, #312): a card taller than the window, at large text or in a short window,
// would hide what's under it and never show its own end, so it scrolls with the page instead
// (WCAG 2.4.11).

/**
 * Calls `onChange` with whether `card` fits the window with 2rem above and below it, now and
 * whenever the card or the window changes size. Returns the way to stop watching.
 */
export function watchFits(
	card: HTMLElement,
	onChange: (fits: boolean) => void,
) {
	const check = () => {
		const rem = Number.parseFloat(
			getComputedStyle(document.documentElement).fontSize,
		);
		onChange(card.offsetHeight + 4 * rem <= window.innerHeight);
	};
	const observer = new ResizeObserver(check);
	observer.observe(card);
	window.addEventListener("resize", check);
	check();
	return () => {
		observer.disconnect();
		window.removeEventListener("resize", check);
	};
}

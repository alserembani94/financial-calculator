// Keys only once the page has settled. A key sent while a sheet, list or menu is still opening
// or closing, or while focus is on its way into it, is lost: it lands on the element focus is
// leaving, or on nothing. The sandbox's fast runner hides the gap; CI's slower runner opens it,
// and a different test failed on each run (the commitments and NavMenu tests on #216 to #228).
// Waiting per test fixed one key at a time; waiting here covers every key, before it's sent.

import type { Page } from "@playwright/test";

/**
 * Waits until the page is at rest: two frames, so a transition that a click or key has just
 * started is running, then no finite animation or transition running, then two frames more, so
 * the focus React Aria moves when one ends has landed. A spinner's endless animation is left
 * out, or a pending button would hold every key.
 *
 * Best effort, never a failure of its own: if the page is navigating (the last key followed a
 * link) or something keeps moving past 5 s, the key goes as it did before, and the test's own
 * expectations say what happened.
 */
export async function settle(page: Page) {
	const frames = () =>
		page.evaluate(async () => {
			await new Promise(requestAnimationFrame);
			await new Promise(requestAnimationFrame);
		});
	try {
		await frames();
		await page.waitForFunction(
			() => {
				const moving = (a: Animation) =>
					a.playState === "running" &&
					a.effect?.getTiming().iterations !== Number.POSITIVE_INFINITY;
				return !document.getAnimations().some(moving);
			},
			undefined,
			{ timeout: 5_000 },
		);
		await frames();
	} catch {
		// See above: the key goes now.
	}
}

/** `settle` with the mouse out of the way, so nothing is drawn as hovered. */
export async function atRest(page: Page) {
	await page.mouse.move(0, 0);
	await settle(page);
}

/**
 * Waits until the page can be measured or clicked by position: its own fonts drawn, not the
 * fallbacks they replace, which are wider or narrower and move whatever stands beside them; then
 * `settle`. A click on something still sliding in makes Playwright scroll the page to retry, and
 * React Aria closes an open menu when the page scrolls.
 */
export async function ready(page: Page) {
	await page.evaluate(() => document.fonts.ready);
	await settle(page);
}

/**
 * Makes `page.keyboard.press`, `type` and `insertText` wait for `settle` first. Only before the
 * key: a test that samples an animation the key starts still sees all of it.
 */
export function settleKeys(page: Page) {
	const keyboard = page.keyboard;
	const press = keyboard.press.bind(keyboard);
	const type = keyboard.type.bind(keyboard);
	const insertText = keyboard.insertText.bind(keyboard);
	keyboard.press = async (...args) => {
		await settle(page);
		return press(...args);
	};
	keyboard.type = async (...args) => {
		await settle(page);
		return type(...args);
	};
	keyboard.insertText = async (...args) => {
		await settle(page);
		return insertText(...args);
	};
}

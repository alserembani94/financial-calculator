// The Salary screen's timing (spec #13 §4.1): a figure follows typing once it pauses, and an
// error shows on leaving the field or after a longer pause.

import { useEffect, useState } from "react";

/** Recalculate this long after the last keystroke. */
export const SETTLE_MS = 300;
/** Show a field's error this long after the last keystroke, if it hasn't been left. */
export const ERROR_PAUSE_MS = 1000;

/**
 * `value`, once it has stayed the same for `ms`. An empty value (`null`) settles at once, and so
 * does any value when `epoch` changes: after Clear, nothing typed before it may settle late, and on
 * leaving a field, what was typed is settled before anything pressed next (#504).
 */
export function useSettled<T>(value: T, ms = SETTLE_MS, epoch = 0): T {
	const [settled, setSettled] = useState({ value, epoch });
	if (settled.epoch !== epoch) setSettled({ value, epoch });
	useEffect(() => {
		const timer = setTimeout(() => setSettled({ value, epoch }), ms);
		return () => clearTimeout(timer);
	}, [value, ms, epoch]);
	return value === null || settled.epoch !== epoch ? value : settled.value;
}

export type ErrorTiming = "hidden" | "paused" | "left";

// Whether a main-button press (left mouse button, finger or pen) is down right now, anywhere on the
// page. Cleared by anything that can swallow its release, so it can't stick and hold back a
// keyboard user's errors.
let pressing = false;
if (typeof window !== "undefined") {
	window.addEventListener(
		"pointerdown",
		(event) => {
			pressing = event.button === 0;
		},
		true,
	);
	const release = () => {
		pressing = false;
	};
	for (const type of ["pointerup", "pointercancel", "contextmenu"])
		window.addEventListener(type, release, true);
	// The window's own blur only, not a field's (a field's blur has a node as its target).
	window.addEventListener("blur", (event) => {
		if (!(event.target instanceof Node)) release();
	});
}

/**
 * Runs `then` now or, if a press is in progress, once it ends. Leaving a field by pressing a
 * button shows the field's error, which can push the button down before the press ends, so the
 * press would miss it (QA-S3-1). The press's own handlers run first; then the error shows.
 */
export function afterPress(then: () => void) {
	if (!pressing) {
		then();
		return;
	}
	// Whatever ends the press: its release, or what can swallow the release (QA-S3-7).
	const ends = ["pointerup", "pointercancel", "contextmenu"] as const;
	const done = () => {
		for (const type of ends) window.removeEventListener(type, done);
		window.removeEventListener("blur", onWindowBlur);
		then();
	};
	const onWindowBlur = (event: Event) => {
		if (!(event.target instanceof Node)) done();
	};
	for (const type of ends) window.addEventListener(type, done);
	window.addEventListener("blur", onWindowBlur);
}

/**
 * When a field's error may show. Every edit starts afresh as `hidden` (retyping a field you've
 * left waits again, §4.1); after a pause it's `paused`, and on leaving the field it's `left`.
 * The screen decides which errors each moment allows: "required" and the minimum-wage error only
 * once `left`.
 */
export function useErrorTiming(): {
	timing: ErrorTiming;
	onEdit: () => void;
	onLeave: () => void;
	/** Show the error at once, as Done does with a problem. */
	reveal: () => void;
	reset: () => void;
} {
	const [timing, setTiming] = useState<ErrorTiming>("hidden");
	const [edits, setEdits] = useState(0);
	useEffect(() => {
		if (edits === 0) return;
		const timer = setTimeout(
			() => setTiming((t) => (t === "hidden" ? "paused" : t)),
			ERROR_PAUSE_MS,
		);
		return () => clearTimeout(timer);
	}, [edits]);
	return {
		timing,
		onEdit: () => {
			setTiming("hidden");
			setEdits((n) => n + 1);
		},
		onLeave: () => afterPress(() => setTiming("left")),
		reveal: () => setTiming("left"),
		reset: () => {
			setTiming("hidden");
			setEdits(0);
		},
	};
}

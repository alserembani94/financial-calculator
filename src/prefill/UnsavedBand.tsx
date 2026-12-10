import { useEffect, useId, useState } from "react";
import { LATEST_YEAR } from "#/breakdown";
import { Button, InlineAlert } from "#/design-system";
import { useWords } from "#/site/page-language";
import type { Arrival, Unsaved } from "./unsaved";
import { PREFILL_WORDS } from "./words";

/** The confirmation after Discard, which focus moves to. */
const DONE_ID = "unsaved-done";

/** The band's width: the header's, as prototype A on #134 has it (PM183-5). */
const INNER =
	"mx-auto flex w-full max-w-2xl flex-col gap-3 px-(--gutter-page) py-4 lg:max-w-6xl lg:flex-row lg:items-center lg:justify-between lg:gap-8";

/**
 * The unsaved details band (spec #181; placement #134, focus #179, words #180): a full-width band
 * between the header and the page, saying the details shown came from a link and aren't saved, with
 * any note about the link, and Discard. Words left and buttons right from `lg`, stacked below. It
 * scrolls with the page. No live announcement and no focus on arrival: the page's heading keeps
 * its focus (#44).
 *
 * After Discard, a focused confirmation takes its place until the person leaves the page, as
 * "Cleared from this device" does. A link that brought nothing (made for a newer Petawang, or with
 * nothing usable in it) gets a band of its notes only, the first as its title: there's nothing from
 * it to keep or drop. Unsaved details from an earlier link stay, with the notes added.
 */
export function UnsavedBand({
	unsaved,
	arrival,
	replacing,
	blocked,
	showingSaved,
	onDiscard,
}: {
	/** This tab's unsaved details, if any. */
	unsaved: Unsaved | null;
	/** What the last link opened on this page did, for its notes. */
	arrival: Arrival;
	/** Saved Details exist: saving would replace them. */
	replacing: boolean;
	/** This browser isn't letting Petawang keep details on the device. */
	blocked: boolean;
	/** After Discard, the page shows saved Details. */
	showingSaved: boolean;
	/** Drops the unsaved details; the page shows what's saved. */
	onDiscard: () => void;
}) {
	const { BAND, DONE } = useWords(PREFILL_WORDS);
	const titleId = useId();
	const [discarded, setDiscarded] = useState(false);
	useEffect(() => {
		if (discarded) document.getElementById(DONE_ID)?.focus();
	}, [discarded]);

	if (discarded)
		return (
			<div className="border-b border-line-neutral bg-surface-neutral">
				<div className={INNER}>
					<div id={DONE_ID} tabIndex={-1} className="w-full outline-none">
						<InlineAlert tone="positive" title={DONE.discarded}>
							{showingSaved ? DONE.showingSaved : null}
						</InlineAlert>
					</div>
				</div>
			</div>
		);

	const linkNotes =
		arrival.kind === "empty"
			? arrival.notes
			: { unusable: false, askedYear: null };
	const unusable = linkNotes.unusable || unsaved?.notes.unusable === true;
	const askedYear = linkNotes.askedYear ?? unsaved?.notes.askedYear ?? null;
	const notes = [
		arrival.kind === "newer" && BAND.newer,
		unusable && BAND.unusable,
		askedYear !== null && BAND.year(askedYear, LATEST_YEAR),
	].filter((note): note is string => typeof note === "string");
	if (unsaved === null && notes.length === 0) return null;

	const [title, ...rest] = unsaved ? [BAND.title, ...notes] : notes;
	return (
		<section
			aria-labelledby={titleId}
			className="border-b border-line-neutral bg-surface-neutral"
		>
			<div className={INNER}>
				<div className="flex min-w-0 flex-col gap-1">
					<h2 id={titleId} className="text-body font-semibold">
						{title}
					</h2>
					{unsaved ? (
						<p className="text-small text-content-secondary">
							{blocked
								? BAND.blocked
								: replacing
									? BAND.lineReplace
									: BAND.lineNew}
						</p>
					) : null}
					{rest.map((note) => (
						<p key={note} className="text-small font-semibold">
							{note}
						</p>
					))}
				</div>
				{unsaved ? (
					<div className="flex flex-wrap gap-2 lg:shrink-0">
						<Button
							variant="secondary"
							onPress={() => {
								onDiscard();
								setDiscarded(true);
							}}
						>
							{BAND.discard}
						</Button>
					</div>
				) : null}
			</div>
		</section>
	);
}

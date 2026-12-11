import { useEffect, useId, useState } from "react";
import { Link as RACLink } from "react-aria-components";
import { LATEST_YEAR } from "#/breakdown";
import { Button, buttonStyles, InlineAlert, Link } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import { type Arrival, carriesDetails, type Unsaved } from "./unsaved";
import { PREFILL_WORDS } from "./words";

/** The confirmation after Save, Replace or Discard, which focus moves to. */
const DONE_ID = "unsaved-done";

/** The band's width: the header's, as prototype A on #134 has it (PM183-5). */
const INNER =
	"mx-auto flex w-full max-w-2xl flex-col gap-3 px-(--gutter-page) py-4 lg:max-w-6xl lg:flex-row lg:items-center lg:justify-between lg:gap-8";

/**
 * The unsaved details band (spec #181; placement #134, focus #179, words #180): a full-width band
 * between the header and the page, saying the details shown came from a link and aren't saved, with
 * any note about the link, then "Save as my details" (or "Replace my details" when saved Details
 * exist) and Discard. With storage blocked there's no Save, only the line saying so (#184). A
 * married link that doesn't say whether the spouse works can't be saved yet: the band says to
 * choose on Salary, and links there. Words left and buttons right from `lg`, stacked below. It
 * scrolls with the page. No live announcement and no focus on arrival: the page's heading keeps
 * its focus (#44).
 *
 * After Save, Replace or Discard, a focused confirmation takes its place until the person leaves the page, as
 * "Cleared from this device" does. A link that brought nothing (made for a newer Petawang, or with
 * nothing usable in it) gets a band of its notes only, the first as its title: there's nothing from
 * it to keep or drop. Unsaved details from an earlier link stay, with the notes added.
 *
 * A link with commitments (#229, copy §13): a link of commitments only says the page shows
 * commitments from a link, in place of the details line; when commitments are saved already, a
 * line says saving replaces the whole list, and the button is Replace.
 */
export function UnsavedBand({
	unsaved,
	arrival,
	replacing,
	replacingCommitments = false,
	linesElsewhere = false,
	blocked,
	showingSaved,
	cleared,
	onSalary = false,
	onSave,
	onDiscard,
}: {
	/** This tab's unsaved details, if any: details, commitments, or both (#229). */
	unsaved: Unsaved | null;
	/** What the last link opened on this page did, for its notes. */
	arrival: Arrival;
	/** Saved Details exist: saving a link's details would replace them. */
	replacing: boolean;
	/** Saved commitments exist: saving a link's commitments would replace the list (#229). */
	replacingCommitments?: boolean;
	/**
	 * Nothing on this page shows the link's commitments (Salary or Your map with no take-home to
	 * set them against): the band points to Commitments, where they show (PM229-1).
	 */
	linesElsewhere?: boolean;
	/** This browser isn't letting Petawang keep details on the device. */
	blocked: boolean;
	/** The page shows saved Details: said after Discard. */
	showingSaved: boolean;
	/** The page cleared the saved Details since: "Saved…" no longer holds (PM184-1). */
	cleared: boolean;
	/** The band is on Salary itself, where the spouse question is asked. */
	onSalary?: boolean;
	/** Saves the unsaved details as the person's details; the page shows them as saved. */
	onSave: () => void;
	/** Drops the unsaved details; the page shows what's saved. */
	onDiscard: () => void;
}) {
	const { BAND, DONE } = useWords(PREFILL_WORDS);
	const href = usePageHref();
	const titleId = useId();
	const [done, setDone] = useState<"saved" | "discarded" | null>(null);
	useEffect(() => {
		if (done) document.getElementById(DONE_ID)?.focus();
	}, [done]);

	if (done === "saved" && cleared) return null;
	if (done)
		return (
			<div className="border-b border-line-neutral bg-surface-neutral">
				<div className={INNER}>
					<div id={DONE_ID} tabIndex={-1} className="w-full outline-none">
						{done === "saved" ? (
							<InlineAlert tone="positive" title={DONE.saved} />
						) : (
							<InlineAlert tone="positive" title={DONE.discarded}>
								{showingSaved ? DONE.showingSaved : null}
							</InlineAlert>
						)}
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
	const askSpouse = unsaved?.values.status === "married";
	const details = unsaved !== null && carriesDetails(unsaved);
	const swapsList =
		unsaved?.commitments != null && replacingCommitments && !blocked;
	const replaces = (details && replacing) || swapsList;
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
								: !details
									? BAND.lineCommitments
									: replacing
										? BAND.lineReplace
										: BAND.lineNew}
						</p>
					) : null}
					{unsaved?.commitments != null && linesElsewhere ? (
						<p className="text-small">
							<Link href={href("/commitments")}>{BAND.seeCommitments}</Link>
						</p>
					) : null}
					{swapsList ? (
						<p className="text-small text-content-secondary">
							{BAND.replaceCommitments}
						</p>
					) : null}
					{askSpouse && !blocked ? (
						<p className="text-small text-content-secondary">
							{onSalary ? BAND.askSpouseHere : BAND.askSpouse}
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
						{blocked || (askSpouse && onSalary) ? null : askSpouse ? (
							// A link that looks like the button it stands in for, as the header's Edit details.
							<RACLink
								href={href(`/salary${EDIT_HASH}`)}
								className={buttonStyles({
									class: "cursor-pointer text-center",
								})}
							>
								{BAND.toSalary}
							</RACLink>
						) : (
							<Button
								onPress={() => {
									onSave();
									setDone("saved");
								}}
							>
								{replaces ? BAND.replace : BAND.save}
							</Button>
						)}
						<Button
							variant="secondary"
							onPress={() => {
								onDiscard();
								setDone("discarded");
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

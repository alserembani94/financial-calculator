import { useEffect, useId, useState } from "react";
import { Link as RACLink } from "react-aria-components";
import { LATEST_YEAR } from "#/breakdown";
import { Button, buttonStyles, InlineAlert, Link } from "#/design-system";
import { shownDetails } from "#/salary/shown";
import { salaryStorageKey } from "#/salary/storage";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import { isEpfItem } from "#/what-you-own/index";
import { loadWhatYouOwn } from "#/what-you-own/storage";
import {
	type Arrival,
	carriesDetails,
	keepsSavedSalary,
	type Unsaved,
} from "./unsaved";
import { PREFILL_WORDS } from "./words";

/** The confirmation after Save, Replace or Discard, which focus moves to. */
const DONE_ID = "unsaved-done";

/** The band's width: the header's, as prototype A on #134 has it (PM183-5). */
const INNER =
	"mx-auto flex w-full page-width flex-col gap-3 px-(--gutter-page) py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8";

/** Whether allowances, overtime or commission are saved on this device. */
function hasSavedOtherPay(): boolean {
	const { saved } = shownDetails();
	return saved.kind !== "empty" && !!saved.saved?.otherPay.length;
}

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
 * A link with an age or EPF but none of Salary's other details keeps the rest of what's saved, and
 * the line says so.
 *
 * A link with commitments (#229, copy §13): a link of commitments only says the page shows
 * commitments from a link, in place of the details line; when commitments are saved already, a
 * line says saving replaces the whole list, and the button is Replace.
 *
 * A link with What you own's items or EPF keys (#320, copy §30) does the same for What you own:
 * a line when the link brought no details, a line when saving replaces the saved list (all of it,
 * or all but EPF when the link leaves EPF as saved), a line when it replaces EPF's saved accounts,
 * and a link to What you own on a page that doesn't show it. Either makes the button Replace.
 */
export function UnsavedBand({
	unsaved,
	arrival,
	replacing,
	replacingCommitments = false,
	linesElsewhere = false,
	ownShown = false,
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
	/**
	 * This page shows What you own's list (What you own, Your map's Net worth tile): otherwise the
	 * band links there when the link brought any of it (#320).
	 */
	ownShown?: boolean;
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
	// What you own as saved when the band arrives (#320): whether the link's items or EPF would
	// replace something.
	const [ownSaved] = useState(() => {
		const items = loadWhatYouOwn().items;
		return {
			list: items.some((item) => !isEpfItem(item)),
			epf: items.some(isEpfItem),
		};
	});
	// Other pay as saved now (#565), another tab's saves included: saving the link's details would
	// clear it.
	const [otherPaySaved, setOtherPaySaved] = useState(hasSavedOtherPay);
	useEffect(() => {
		// Only when the salary record changes, or all of storage is cleared (a null key). Reading it
		// tries storage out with a write of its own, so answering every key would have two tabs
		// answer each other without end (#565).
		const read = ({ key }: StorageEvent) => {
			if (key === null || key === salaryStorageKey)
				setOtherPaySaved(hasSavedOtherPay());
		};
		window.addEventListener("storage", read);
		return () => window.removeEventListener("storage", read);
	}, []);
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
	const keepsRest = unsaved !== null && keepsSavedSalary(unsaved);
	const swapsList =
		unsaved?.commitments != null && replacingCommitments && !blocked;
	// What you own's part, when the link carried a What you own key (#320). A link of Salary's or
	// Your map's keys with `epf` holds an EPF item too, for the shared value (#311), but the band
	// says what it said before #320 (CR320-4).
	const own = unsaved?.ownKeys ? (unsaved.own ?? null) : null;
	const swapsOwn = own?.items != null && ownSaved.list && !blocked;
	// A link that keeps the rest of the saved details says what it does swap.
	const swapsEpf =
		(own?.epf ?? (keepsRest ? unsaved?.own?.epf : null)) != null &&
		ownSaved.epf &&
		!blocked;
	const replaces = (details && replacing) || swapsList || swapsOwn || swapsEpf;
	const hasLines = unsaved?.commitments != null;
	// Without details, the line says what the link did bring: EPF from it is What you own's too.
	const ownPart = unsaved?.own != null;
	const partsLine =
		hasLines && ownPart
			? BAND.lineCommitmentsOwn
			: ownPart
				? BAND.lineOwn
				: BAND.lineCommitments;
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
									? partsLine
									: replacing
										? keepsRest
											? BAND.lineKeepRest
											: BAND.lineReplace
										: BAND.lineNew}
						</p>
					) : null}
					{details && !keepsRest && otherPaySaved && !blocked ? (
						<p className="text-small text-content-secondary">
							{BAND.replaceOtherPay}
						</p>
					) : null}
					{unsaved?.commitments != null && linesElsewhere ? (
						<p className="text-small">
							<Link href={href("/commitments")}>{BAND.seeCommitments}</Link>
						</p>
					) : null}
					{own && !ownShown ? (
						<p className="text-small">
							<Link href={href("/what-you-own")}>{BAND.seeOwn}</Link>
						</p>
					) : null}
					{swapsList ? (
						<p className="text-small text-content-secondary">
							{BAND.replaceCommitments}
						</p>
					) : null}
					{swapsOwn ? (
						<p className="text-small text-content-secondary">
							{own?.epf ? BAND.replaceOwn : BAND.replaceOwnButEpf}
						</p>
					) : null}
					{swapsEpf ? (
						<p className="text-small text-content-secondary">
							{BAND.replaceEpf}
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

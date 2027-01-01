import { ArrowLeft } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { type Details, isComplete, LATEST_YEAR, type Year } from "#/breakdown";
import { commitmentsStorageKey, loadCommitments } from "#/commitments/storage";
import { shownPay } from "#/commitments/take-home";
import { useShownCommitments } from "#/commitments/useShownCommitments";
import { Card, InlineAlert, Link, Wordmark } from "#/design-system";
import { UnsavedBand } from "#/prefill/UnsavedBand";
import {
	type Arrival,
	dropUnsaved,
	readUnsaved,
	saveUnsaved,
} from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import type { Savings } from "#/projection";
import { ClearSavedDetails } from "#/salary/shared/ClearSavedDetails";
import { SHARED_SALARY_WORDS } from "#/salary/shared/words";
import { type Shown, shownDetails } from "#/salary/shown";
import {
	clear,
	type SavingsNow,
	salaryStorageKey,
	savingsBandAt,
	today,
} from "#/salary/storage";
import { SALARY_WORDS } from "#/salary/words";
import { simulatorStorageKey } from "#/simulator/storage";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { openRecord, salaryFrom } from "#/tax/figures";
import {
	NO_LINE_PARTS,
	taxStorageKey,
	withLineParts,
	withSalaryZakatYears,
} from "#/tax/storage";
import { isOffered } from "#/tax/year";
import {
	type SharedSavings,
	savedAge,
	sharedSavings,
	syncAfter,
	syncWithSalary,
} from "#/what-you-own/epf-store";
import { linkFigure, shownItems } from "#/what-you-own/from-link";
import type { EpfItem } from "#/what-you-own/index";
import { savedSettings } from "#/what-you-own/projections";
import { loadWhatYouOwn, whatYouOwnStorageKey } from "#/what-you-own/storage";
import { otherPagesKept } from "./overview/kept";
import { TILE_IDS } from "./overview/layout";
import { Overview } from "./overview/Overview";
import { OVERVIEW_WORDS } from "./overview/words";
import { MAP_WORDS } from "./words";

/** What Your map projects from, as shown: the unsaved details from a link, else what's saved. */
interface MapDetails {
	details: Details;
	/**
	 * Saved, the figure shared with What you own (#311): its EPF item's Akaun Persaraan, or Akaun 55
	 * and Akaun Emas together from 55. From a link, the link's.
	 */
	savingsNow: SavingsNow | SharedSavings | null;
	savingsType: Savings;
	/** The rules year a link asked for; otherwise the latest. Never saved. */
	rulesYear: Year | undefined;
}

/**
 * The Details Your map shows, if they're whole and valid (storage can hold anything), with the
 * savings figure kept with them. With storage blocked, this tab's copy of what's saved.
 *
 * Unsaved details need only salary and age: EPF contributions don't depend on marital status, and
 * Your map never shows it, so a link for Your map can leave it out (spec #181, story 3). Without
 * salary or age, Your map shows its empty state, with the band above (story 28). Savings from a
 * link were entered today, for the age the link gave.
 */
function mapDetails(
	{ saved, unsaved }: Shown,
	linkEpf: EpfItem | null = null,
): MapDetails | null {
	if (unsaved) {
		const { salary, age, status, children, savings, savingsType, year } =
			unsaved.values;
		const input = {
			salary,
			otherPay: unsaved.otherPay ?? [],
			age,
			status: status === null || status === "married" ? "single" : status,
			children: children ?? 0,
		};
		if (!isComplete(input)) return null;
		return {
			details: input,
			// A link with EPF's other accounts but no `epf`: its EPF item's figure, as What you own
			// shows it (#320). A link with no EPF at all: What you own's saved figure, at the link's
			// age, as Save keeps it (#311) and the Net worth tile counts it (CR423-1).
			savingsNow:
				savings === null && linkEpf === null
					? sharedSavings(input.age)
					: {
							amount: savings ?? linkFigure(linkEpf as EpfItem, input.age),
							band: savingsBandAt(input.age),
							enteredOn: today(),
						},
			savingsType: savingsType ?? "conventional",
			rulesYear: year ?? undefined,
		};
	}
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, otherPay, age, status, children, savingsType } = saved.saved;
	const input = { salary, otherPay, age, status, children };
	// A link of What you own with EPF keys, without details (#320): its figure shows, unsaved.
	return isComplete(input)
		? {
				details: input,
				savingsNow: linkEpf
					? {
							amount: linkFigure(linkEpf, input.age),
							band: savingsBandAt(input.age),
							enteredOn: linkEpf.enteredOn,
						}
					: sharedSavings(input.age),
				savingsType,
				rulesYear: undefined,
			}
		: null;
}

/**
 * What the Safety buffer, What you owe and Net worth tiles read (#319, #420), as What you own
 * reads it: the list as kept, and the age saved with Salary's details, never a link's. A link's What you own part shows in its place while
 * it shows unsaved (#320, `shownItems`).
 */
const readOwn = () => ({ items: loadWhatYouOwn().items, age: savedAge() });
type Own = ReturnType<typeof readOwn>;

/** What you own's list and age read again, the same object kept while nothing in them changed. */
const readOwnAgain = (was: Own): Own => {
	const now = readOwn();
	return JSON.stringify(now) === JSON.stringify(was) ? was : now;
};

/** "Cleared from this device", which focus moves to after Clear. */
const CLEARED_ID = "cleared";

/**
 * Your map (spec #85, #88; the overview since #419): each page's figure as a tile, EPF retirement
 * savings at 60 among them (#421), from the saved Details and What you own's EPF, next to EPF's
 * Basic Savings, with one signal. The EPF figure is entered on What you own (#311), no longer here;
 * "Clear saved details" clears everything, as on Salary.
 */
export function MapScreen() {
	// A prefilled link read in this tab starts the page over, with what it brought.
	const { arrival, count } = useLinkArrival();
	return <MapPage key={count} arrival={arrival} />;
}

function MapPage({ arrival }: { arrival: Arrival }) {
	const { DEVICE, PRIVACY } = useWords(SHARED_SALARY_WORDS);
	const { PAGE } = useWords(MAP_WORDS);
	const href = usePageHref();
	// Your map's figure is What you own's EPF from now on (#311), with a copy in Salary's record for
	// older builds: a figure saved there by one of them is carried in first, and the copy written.
	const [shown, setShown] = useState(() => {
		syncWithSalary();
		return shownDetails();
	});
	// Everything the link brought, for the band, and the commitments shown: the link's while they
	// show, else what's saved (#229).
	const {
		link,
		saved: savedLines,
		lines,
		setLines,
		fromLink,
		replacingCommitments,
		salaryPaid,
		refresh,
		reload,
	} = useShownCommitments();
	// Tax relief's own record, read as that page reads it (#422), for the Tax relief this year tile:
	// read again after Save, Discard, Clear and any other tab's change. Only read here: the page
	// keeps the answers it drops itself.
	const [taxRecord, setTaxRecord] = useState(
		() => openRecord(savedLines).record,
	);
	// The year a link asked for, while Tax relief offers it (#423): the Tax relief this year tile
	// opens on it, as Tax relief does (CR332-2). Never saved: Save, Discard and Clear drop it, as Save
	// drops the EPF tile's (PM423-3).
	const [taxLinkYear, setTaxLinkYear] = useState(() => {
		const asked = shown.unsaved?.values.year ?? null;
		return asked !== null && isOffered(asked) ? asked : null;
	});
	// What you own's list and the saved age, for the Safety buffer, What you owe and Net worth tiles
	// (#319, #420): read after the figure is in step with Salary's record, above, and again whenever
	// either changes.
	const [own, setOwn] = useState(readOwn);
	// What you own's projection settings (the retirement age is the Simulator's), for What you own's
	// EPF figure on the EPF retirement savings tile (#421): read again with the list.
	const [ownSettings, setOwnSettings] = useState(savedSettings);
	const [restored, setRestored] = useState(() =>
		mapDetails(shown, readUnsaved()?.own?.epf ?? null),
	);
	const details = restored?.details ?? null;
	const { saved, unsaved } = shown;
	const blocked = saved.kind === "blocked";
	// What you own's record holds the EPF figure (#311): this tab's copy of it, while that record
	// can't be kept (full, or a newer build's), isn't what's kept either. Nothing is typed here since
	// the EPF field went (#421): it's as the records were read.
	const [ownHeld] = useState(() => loadWhatYouOwn().blocked);
	const notKept = blocked || saved.kind === "full" || ownHeld;
	// Another tab changed the shared figure (What you own's record, #311), or Salary's record: its
	// details, the copy of the figure an older build wrote, or Clear saved details, which removes
	// both records key by key (QA311-2). Show what's kept now. A `null` key is all of storage
	// cleared by something else (the browser's own tools): read again too. The two records are
	// brought into step in every case, as What you own does (CR319-1): that reads only the saved
	// Salary record. What shows is read again only while no link's unsaved details show, which
	// don't read it.
	//
	// The Safety buffer, What you owe and Net worth tiles (#420) follow What you own's list and the
	// saved age in every case, as What you own does, a link's details showing or not; and
	// Commitments, unless a link's lines show here, unsaved, which don't read what's saved (#229).
	// Left after commitments follows with it. The EPF retirement savings tile (#421) follows the
	// figure and the Details, and What you own's settings, the Simulator's
	// retirement age among them, in every case.
	// Commitments or Tax relief kept on this device, even an empty list (#419): read again with what
	// they hold, after Save, Discard, Clear and another tab's change.
	const [othersKept, setOthersKept] = useState(otherPagesKept);
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			setOthersKept(otherPagesKept());
			// Tax relief's record (#422). Its answers about lines count only while they name a line
			// shown (`askedLines`), so a Commitments change needs no new read.
			if (event.key === null || event.key === taxStorageKey)
				setTaxRecord(openRecord(loadCommitments()).record);
			if (event.key === null || event.key === commitmentsStorageKey) refresh();
			if (
				event.key !== null &&
				event.key !== whatYouOwnStorageKey &&
				event.key !== salaryStorageKey &&
				event.key !== simulatorStorageKey
			)
				return;
			// Always, as What you own does: it reads only the saved Salary record, so it's safe over a
			// link's unsaved details, and the card then counts what What you own's hero counts.
			syncAfter(event);
			if (!unsaved) {
				const next = shownDetails();
				setShown(next);
				setRestored(mapDetails(next));
			}
			setOwn(readOwnAgain);
			setOwnSettings(savedSettings());
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, [unsaved, refresh]);
	// Saved Details exist, whole or not: a link's details would replace them.
	const hasSaved = saved.kind !== "empty" && saved.saved !== null;
	const [cleared, setCleared] = useState(false);
	/** After Save or Discard: what's shown now, from the saved record. */
	const showAgain = () => {
		// A link's Save may have written EPF savings to Salary's record: carried in first (#311).
		syncWithSalary();
		const next = shownDetails();
		const details = mapDetails(next);
		setShown(next);
		setTaxRecord(openRecord(reload()).record);
		setRestored(details);
		setOwn(readOwnAgain);
		setOwnSettings(savedSettings());
		setOthersKept(otherPagesKept());
	};
	// Clear is offered while there's a saved record, or this tab's copy of one (storage full), and
	// it's what's showing. Never with storage blocked: there's nothing saved to clear, as on Salary.
	// Not while unsaved details show: they would stay on the page after "Cleared from this device".
	const canClear =
		(saved.kind === "saved" || saved.kind === "full") &&
		link === null &&
		!cleared;

	// Focus goes to "Cleared from this device" once it's on the page, as on Salary.
	useEffect(() => {
		if (cleared) document.getElementById(CLEARED_ID)?.focus();
	}, [cleared]);
	// The take-home of the Details shown, with Salary's breakdown, for the overview's tiles, and the
	// lines against it, as Commitments works them out: a link's, unsaved, while they show (#229).
	// Read again with `shown`, after Save, Discard and Clear.
	const pay = shownPay(shown);
	const takeHome = pay?.takeHome ?? null;
	const ownItems = shownItems(own.items, link?.own);
	// Nothing saved at all, and no link's details (story 39): the welcome block, not the grid.
	const nothingSaved =
		!hasSaved &&
		link === null &&
		!othersKept.commitments &&
		!othersKept.tax &&
		ownItems.length === 0;
	return (
		<div className="flex min-h-full flex-col">
			{/* Read again after Discard, so its Add / Edit details follows the page (PM183-2). */}
			<SiteHeader
				key={unsaved ? "unsaved" : "saved"}
				current="map"
				wordmark={<Wordmark href={href("/")} />}
			/>
			<UnsavedBand
				unsaved={link}
				arrival={arrival}
				replacing={hasSaved}
				replacingCommitments={replacingCommitments}
				linesElsewhere={!takeHome}
				ownShown
				blocked={blocked}
				showingSaved={restored !== null}
				cleared={cleared}
				onSave={() => {
					// The link's year is never saved, and goes with Save (PM423-3): every tile is then on
					// the year its page opens on, as the page the tax tile links to is, not on a year
					// that page no longer holds (was kept for the visit, CR185-2).
					saveUnsaved();
					setTaxLinkYear(null);
					showAgain();
				}}
				onDiscard={() => {
					dropUnsaved();
					setTaxLinkYear(null);
					showAgain();
				}}
			/>
			{/* The page's width (#416), wider from md to lg so the overview gets 3 columns from 840px
			    (#419, page-width-wide); lines of text keep to the reading measure from md. */}
			<main className="mx-auto flex w-full page-width-wide flex-col gap-6 px-(--gutter-page) py-6 md:reading-paragraphs">
				<div className="flex flex-col items-start gap-2">
					<Link
						href={href("/salary")}
						className="min-h-11 items-center text-small"
					>
						<ArrowLeft aria-hidden="true" className="size-4 self-center" />
						{PAGE.back}
					</Link>
					<h1 className="font-display text-title-lg">{PAGE.heading}</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
					{details ? (
						<AboutYou
							details={details}
							year={takeHome?.year}
							linkYear={restored?.rulesYear}
						/>
					) : null}
				</div>
				{cleared ? (
					<div id={CLEARED_ID} tabIndex={-1} className="outline-none">
						<InlineAlert tone="positive" title={DEVICE.cleared} />
					</div>
				) : null}
				{nothingSaved ? (
					<Welcome />
				) : (
					<Overview
						pay={pay}
						lines={lines}
						salaryPaid={salaryPaid}
						hasCommitments={fromLink || othersKept.commitments}
						ownItems={ownItems}
						age={own.age}
						retire={{
							details,
							savingsNow: restored?.savingsNow?.amount ?? null,
							savingsType: restored?.savingsType ?? "conventional",
							rulesYear: restored?.rulesYear,
							settings: ownSettings,
						}}
						tax={{
							salary: salaryFrom(shown),
							salaryFromLink: shown.unsaved !== null,
							// Salary's zakat is the link's while its details show, and so are its figures (#655).
							record:
								shown.unsaved !== null
									? withSalaryZakatYears(taxRecord, link?.salaryZakat ?? {})
									: taxRecord,
							// A link's answers about its lines while they show, as Tax relief reads them (#332).
							lineRecord: fromLink
								? withLineParts(taxRecord, link?.tax ?? NO_LINE_PARTS)
								: taxRecord,
							linkYear: taxLinkYear,
							// As Tax relief reads it (CR439-4): a link's answer while its What you own part shows.
							ownChild:
								(link?.own ? link.ownChild : undefined) ??
								taxRecord.sspnOwnChild,
						}}
					/>
				)}
				<div className="flex flex-col items-start gap-1 border-t border-line-neutral pt-(--gap-stack)">
					<p className="text-small text-content-secondary">
						{notKept ? PRIVACY.blocked : PRIVACY.saved}
					</p>
					{canClear ? (
						<ClearSavedDetails
							onClear={() => {
								clear();
								setLines([]);
								setShown(shownDetails());
								setRestored(null);
								setOwn(readOwnAgain);
								setOwnSettings(savedSettings());
								setOthersKept(otherPagesKept());
								setTaxRecord(openRecord(loadCommitments()).record);
								setTaxLinkYear(null);
								setCleared(true);
							}}
						/>
					) : null}
				</div>
			</main>
			<SiteFooter />
		</div>
	);
}

/**
 * With nothing saved at all (#419, story 39): one block, with the tiles that will appear and the
 * way to Salary, in place of the grid.
 */
function Welcome() {
	const { TITLE, WELCOME } = useWords(OVERVIEW_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const listId = useId();
	return (
		<section aria-labelledby={headingId} data-welcome="">
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{WELCOME.title}
				</h2>
				<p className="text-body text-content-secondary">{WELCOME.body}</p>
				<p id={listId} className="text-small font-semibold">
					{WELCOME.list}
				</p>
				{/* One column, in the tiles' default order: read top to bottom (QA419-6). */}
				<ul
					aria-labelledby={listId}
					className="flex list-disc flex-col gap-1 ps-5"
				>
					{TILE_IDS.map((id) => (
						<li key={id}>{TITLE[id]}</li>
					))}
				</ul>
				<div>
					<Link href={href("/salary")} className="min-h-11 items-center">
						{WELCOME.link}
					</Link>
				</div>
			</Card>
		</section>
	);
}

/**
 * "About you" (#419, story 4): the age, family status and children the figures use, and the year
 * of the rules, when there are details to show.
 */
function AboutYou({
	details,
	year,
	linkYear,
}: {
	details: Details;
	year?: number;
	/** A link's year, unsaved: the EPF and tax tiles use it, so the line names it (PM423-2). */
	linkYear?: number;
}) {
	const { ABOUT } = useWords(OVERVIEW_WORDS);
	const { STATUS_LABEL } = useWords(SALARY_WORDS);
	return (
		<p className="text-small text-content-secondary" data-about="">
			{ABOUT.line({
				age: details.age,
				status: STATUS_LABEL[details.status],
				children: details.children,
				// The rules the take-home used; never the calendar's year, whose rules may not be law
				// yet (CR419-9).
				year: year ?? LATEST_YEAR,
				linkYear,
			})}
		</p>
	);
}

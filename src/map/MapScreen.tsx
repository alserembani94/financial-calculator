import { ArrowLeft } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { type Details, isComplete, LATEST_YEAR, type Year } from "#/breakdown";
import { EPF_STOPS_AT_AGE } from "#/breakdown/rules";
import { commitmentsStorageKey, loadCommitments } from "#/commitments/storage";
import { shownPay } from "#/commitments/take-home";
import { useShownCommitments } from "#/commitments/useShownCommitments";
import {
	Card,
	Disclosure,
	formatRinggit,
	InlineAlert,
	Link,
	MeasureCard,
	MoneyField,
	ProjectionChart,
	type ProjectionPoint,
	Radio,
	RadioGroup,
	type Sen,
	type SignalTone,
	SourceNote,
	Wordmark,
} from "#/design-system";
import { UnsavedBand } from "#/prefill/UnsavedBand";
import {
	type Arrival,
	dropUnsaved,
	editUnsaved,
	readUnsaved,
	saveUnsaved,
} from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import {
	ALL_COUNTED_FROM_AGE,
	DATA_SOURCES,
	DIVIDEND_YEARS,
	LAST_PUBLISHED_BASIC_SAVINGS,
	type Projected,
	projection,
	RETIREMENT_AGE,
	SAVINGS_NOW_MAX,
	type Savings,
	type ScenarioName,
	type Side,
	shownAmount,
} from "#/projection";
import { ClearSavedDetails } from "#/salary/shared/ClearSavedDetails";
import { SHARED_SALARY_WORDS } from "#/salary/shared/words";
import { type Shown, shownDetails } from "#/salary/shown";
import {
	clear,
	heldInTab,
	isStale,
	type SavingsNow,
	salaryStorageKey,
	saveMapParts,
	savingsBandAt,
	today,
} from "#/salary/storage";
import { useErrorTiming, useSettled } from "#/salary/timing";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "#/what-you-own/break-after-commas";
import { EPF_HASH } from "#/what-you-own/epf";
import {
	keepSharedSavings,
	type SharedSavings,
	savedAge,
	sharedSavings,
	syncAfter,
	syncWithSalary,
} from "#/what-you-own/epf-store";
import { linkFigure, shownItems } from "#/what-you-own/from-link";
import type { EpfItem } from "#/what-you-own/index";
import { NetWorthOnMap, showsNetWorth } from "#/what-you-own/OnMap";
import { loadWhatYouOwn, whatYouOwnStorageKey } from "#/what-you-own/storage";
import { otherPagesKept } from "./overview/kept";
import { TILE_IDS } from "./overview/layout";
import { Overview } from "./overview/Overview";
import { OVERVIEW_WORDS } from "./overview/words";
import { MAP_WORDS } from "./words";

const SAVINGS_KINDS: readonly Savings[] = ["conventional", "syariah"];

/** W3: each side's signal tone, the same in every language; its words are `SIGNAL`. */
const TONE: Record<Side, SignalTone> = {
	"above-all": "clear",
	"below-all": "concern",
	depends: "none",
};

/**
 * The path for the chart, one point an age, shown as the figure is: each projected amount through
 * `shownAmount`. At 60 that keeps the point on the signal's side of Basic Savings; at every age it
 * keeps a point from rounding onto or over the drawn Basic line it sits below. The first point is
 * savings now as entered, not a projection, so it isn't rounded (W4 rule 1).
 */
function chartPoints({ scenarios, tiers }: Projected): ProjectionPoint[] {
	const basic = tiers.basic.amount;
	return scenarios.median.path.map(({ age }, i) => {
		const at = (name: ScenarioName) => {
			const amount = scenarios[name].path[i].amount;
			return i === 0 ? amount : shownAmount(amount, basic);
		};
		return { age, low: at("low"), median: at("median"), high: at("high") };
	});
}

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
			age,
			status: status === null || status === "married" ? "single" : status,
			children: children ?? 0,
		};
		if (!isComplete(input)) return null;
		return {
			details: input,
			// A link with EPF's other accounts but no `epf`: its EPF item's figure, as What you own
			// shows it (#320).
			savingsNow:
				savings === null && linkEpf === null
					? null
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
	const { salary, age, status, children, savingsType } = saved.saved;
	const input = { salary, age, status, children };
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

/** Where Your map keeps the savings figure and its Option as they change. */
type KeepSavings = (parts: {
	savingsNow?: SavingsNow | null;
	savingsType?: Savings;
}) => void;

/**
 * While unsaved details show, edits change them, never the saved record (spec #181); the figure
 * goes to the link's EPF item too, when it carried one (#320), for the age it's typed for.
 */
const keepInUnsaved =
	(age: number | null): KeepSavings =>
	({ savingsNow, savingsType }) =>
		editUnsaved(
			{
				...(savingsNow !== undefined && {
					savings: savingsNow?.amount ?? null,
				}),
				...(savingsType !== undefined && { savingsType }),
			},
			age,
		);

const okSavings = (value: Sen | null) =>
	value === null || (value >= 0 && value <= SAVINGS_NOW_MAX);

/**
 * What the net worth card reads (#319), as What you own reads it: the list as kept, and the age
 * saved with Salary's details, never a link's. A link's What you own part shows in its place while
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
 * Your map (spec #85, #88): EPF retirement savings at 60 from the saved Details and EPF retirement
 * savings now, next to EPF's Basic Savings, with one signal. The savings figure is saved with the
 * Details on this device (#89), and "Clear saved details" clears them all, as on Salary.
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
		lines,
		setLines,
		fromLink,
		replacingCommitments,
		reload,
		refreshLink,
	} = useShownCommitments();
	// A link's EPF item (#320): its figure shows in the field while it's unsaved, as on What you own.
	const linkEpf = link?.own?.epf ?? null;
	// What you own's list and the saved age, for the net worth card (#319): read after the figure is
	// in step with Salary's record, above, and again whenever either changes.
	const [own, setOwn] = useState(readOwn);
	const [restored, setRestored] = useState(() =>
		mapDetails(shown, readUnsaved()?.own?.epf ?? null),
	);
	const details = restored?.details ?? null;
	const { saved, unsaved } = shown;
	// The field shows a link's figure, unsaved: its details', or its EPF item's (#320).
	const unsavedFigure = unsaved !== null || linkEpf !== null;
	const blocked = saved.kind === "blocked";
	// Whether the last save of the savings this visit was refused (storage full), so this tab's copy
	// is what shows; null before one. Until then, it's as the record was read (CR218-2).
	const [held, setHeld] = useState<boolean | null>(null);
	// What you own's record holds the figure (#311): this tab's copy of it, while that record can't
	// be kept (full, or a newer build's), isn't what's kept either.
	const [ownHeld] = useState(() => loadWhatYouOwn().blocked);
	const notKept = blocked || (held ?? (saved.kind === "full" || ownHeld));
	// The figure goes to What you own's EPF item, shared with that page (#311); the Option stays with
	// the Details. Either not kept means what shows lasts only while the page is open.
	const keepSaved: KeepSavings = ({ savingsNow, savingsType }) => {
		const age = restored?.details.age;
		const epfKept =
			savingsNow === undefined || age === undefined
				? true
				: keepSharedSavings(savingsNow, age);
		if (savingsType !== undefined) saveMapParts({ savingsType });
		setHeld(heldInTab() || !epfKept);
		// The figure is What you own's EPF: the net worth card follows it (#319).
		if (savingsNow !== undefined) setOwn(readOwnAgain);
	};
	// Another tab changed the shared figure (What you own's record, #311), or Salary's record: its
	// details, the copy of the figure an older build wrote, or Clear saved details, which removes
	// both records key by key (QA311-2). Show what's kept now. A `null` key is all of storage
	// cleared by something else (the browser's own tools): read again too. The two records are
	// brought into step in every case, as What you own does (CR319-1): that reads only the saved
	// Salary record. What shows is read again only while no link's unsaved details show, which
	// don't read it.
	//
	// The net worth card (#319) follows What you own's list and the saved age in every case, as What
	// you own does, a link's details showing or not; and Commitments, unless a link's lines show
	// here, unsaved, which don't read what's saved (#229). The DSR and NDI cards follow with it.
	const [epfSeen, setEpfSeen] = useState(0);
	// Commitments or Tax relief kept on this device, even an empty list (#419): read again with what
	// they hold, after Save, Discard, Clear and another tab's change.
	const [othersKept, setOthersKept] = useState(otherPagesKept);
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			setOthersKept(otherPagesKept());
			if (
				!fromLink &&
				(event.key === null || event.key === commitmentsStorageKey)
			)
				setLines(loadCommitments().lines);
			if (
				event.key !== null &&
				event.key !== whatYouOwnStorageKey &&
				event.key !== salaryStorageKey
			)
				return;
			// Always, as What you own does: it reads only the saved Salary record, so it's safe over a
			// link's unsaved details, and the card then counts what What you own's hero counts.
			syncAfter(event);
			if (!unsaved) {
				const next = shownDetails();
				setShown(next);
				setRestored(mapDetails(next));
				setEpfSeen((n) => n + 1);
			}
			setOwn(readOwnAgain);
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, [unsaved, fromLink, setLines]);
	// Saved Details exist, whole or not: a link's details would replace them.
	const hasSaved = saved.kind !== "empty" && saved.saved !== null;
	const [cleared, setCleared] = useState(false);
	/** After Save or Discard: what's shown now, from the saved record. */
	const showAgain = (rulesYear?: Year) => {
		// A link's Save may have written EPF savings to Salary's record: carried in first (#311).
		syncWithSalary();
		const next = shownDetails();
		const details = mapDetails(next);
		setShown(next);
		reload();
		setRestored(details && rulesYear ? { ...details, rulesYear } : details);
		setOwn(readOwnAgain);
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
	// The calendar year picks Basic Savings at 60 and names the year of turning 60.
	const year = new Date().getFullYear();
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
					// The link's year stays for the rest of the visit, never saved (CR185-2).
					const year = restored?.rulesYear;
					saveUnsaved();
					showAgain(year);
				}}
				onDiscard={() => {
					dropUnsaved();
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
					{/* With the net worth card, the intro says it has no benchmark, so no signal (#319,
					    copy §29, owner question 4 (a)): only then, as the card is there only then. */}
					<p className="text-body text-content-secondary">
						{showsNetWorth(ownItems)
							? `${PAGE.intro} ${PAGE.netWorth}`
							: PAGE.intro}
					</p>
					{details ? (
						<AboutYou details={details} year={takeHome?.year} />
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
						hasCommitments={fromLink || othersKept.commitments}
					/>
				)}
				{/* The retirement projection and its EPF field stay under the overview, in their 42rem
				    column, until the EPF retirement savings tile replaces them (#421). */}
				<div className="flex w-full max-w-2xl flex-col gap-6">
					{details === null ? null : details.age >= RETIREMENT_AGE ? (
						<SixtyOrOver from75={details.age >= EPF_STOPS_AT_AGE} />
					) : (
						<Projection
							key={unsavedFigure ? "unsaved" : `saved-${epfSeen}`}
							details={details}
							shared={!unsavedFigure}
							savedSavings={restored?.savingsNow ?? null}
							savedType={restored?.savingsType ?? "conventional"}
							rulesYear={restored?.rulesYear}
							year={year}
							keep={
								unsavedFigure
									? (parts) => {
											keepInUnsaved(details.age)(parts);
											refreshLink();
										}
									: keepSaved
							}
							keepAtOnce={unsavedFigure}
						/>
					)}
					{/* Under the projection: the Simulator tries other figures, and Your map keeps EPF's own
				    assumptions (#319; decision #280, 1). Wherever there are details to project from. */}
					{details === null ? null : (
						<div>
							<Link href={href("/simulator")} className="min-h-11 items-center">
								{PAGE.simulator}
							</Link>
						</div>
					)}
					{/* Net worth stays as its card until its tile (#420). */}
					<NetWorthOnMap items={ownItems} age={own.age} lines={lines} />
				</div>
				<div className="flex flex-col items-start gap-1 border-t border-line-neutral pt-(--gap-stack)">
					<p className="text-small text-content-secondary">
						{notKept ? PRIVACY.blocked : PRIVACY.saved}
					</p>
					{canClear ? (
						<ClearSavedDetails
							onClear={() => {
								clear();
								setLines([]);
								setHeld(null);
								setShown(shownDetails());
								setRestored(null);
								setOwn(readOwnAgain);
								setOthersKept(otherPagesKept());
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
function AboutYou({ details, year }: { details: Details; year?: number }) {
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
			})}
		</p>
	);
}

function SixtyOrOver({ from75 }: { from75: boolean }) {
	const { MEASURE_TITLE, STATES } = useWords(MAP_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{MEASURE_TITLE}
				</h2>
				<p className="text-body text-content-secondary">
					{STATES.sixtyOrOver(from75)}
				</p>
			</Card>
		</section>
	);
}

/** The field card, then the measure or the prompt for savings, then the working. */
function Projection({
	details,
	shared,
	savedSavings,
	savedType,
	rulesYear,
	year,
	keep,
	keepAtOnce,
}: {
	details: Details;
	/**
	 * The figure is What you own's, shared (#311), not a link's: it says so, and from 55 it shows
	 * with a link to What you own's EPF form, which holds Akaun 55 and Akaun Emas apart (#279, 2).
	 */
	shared: boolean;
	/** The figure saved, if any: What you own's (#311), or a link's. */
	savedSavings: SavingsNow | SharedSavings | null;
	/** The Option saved with the Details (#90). */
	savedType: Savings;
	/** The rules year a link asked for, if any. */
	rulesYear: Year | undefined;
	year: number;
	/** Keeps the figure and the Option: in the saved record, or in the unsaved details. */
	keep: KeepSavings;
	/**
	 * Keep each allowed figure as it's typed, with no pause: for unsaved details, which carry no
	 * date, so Save right after typing saves what's in the field (CR184-1).
	 */
	keepAtOnce: boolean;
}) {
	const { FIELD, STATES } = useWords(MAP_WORDS);
	const href = usePageHref();
	const band = savingsBandAt(details.age);
	const [savings, setSavings] = useState<Sen | null>(
		savedSavings?.amount ?? null,
	);
	const timing = useErrorTiming();
	const settled = useSettled(savings);
	// The projection follows the settled figure, and stays on the last one that was allowed.
	const [shown, setShown] = useState<Sen | null>(savedSavings?.amount ?? null);
	if (okSavings(settled) && shown !== settled) setShown(settled);
	// What's saved: the restored figure until the person edits it, then each allowed figure the
	// field has held for the pause since the last keystroke, with today's date and age band. Until
	// then, and for an over-limit figure, the last one stays with its own date and band (#61;
	// CR89-1). Retyping the same amount and letting it settle confirms it: today's date.
	const [edits, setEdits] = useState(0);
	// An empty field settles at once in `useSettled`; counting keystrokes makes it wait too.
	const held = useSettled(edits) === edits;
	const [entry, setEntry] = useState<SavingsNow | null>(savedSavings);
	if (edits > 0 && held && okSavings(savings)) {
		const next: SavingsNow | null =
			savings === null ? null : { amount: savings, band, enteredOn: today() };
		const same =
			next === null
				? entry === null
				: entry !== null &&
					entry.amount === next.amount &&
					entry.band === next.band &&
					entry.enteredOn === next.enteredOn;
		if (!same) setEntry(next);
	}
	const edited = edits > 0;
	useEffect(() => {
		// Unsaved details were kept as typed; the settled entry would write an older figure (RE184-1).
		if (edited && !keepAtOnce) keep({ savingsNow: entry });
	}, [edited, entry, keep, keepAtOnce]);

	// The Option (#90): which dividend record the scenarios use. Saved as soon as it's chosen.
	const [kind, setKind] = useState<Savings>(savedType);

	const overLimit = !okSavings(savings) && timing.timing !== "hidden";
	const result = projection(details, shown, {
		savings: kind,
		year,
		rulesYear,
	});
	const from55 = band === "55-to-59";
	// Saved under 55 and the age is now 55 or more: What you own shows the three accounts moved into
	// Akaun 55, with a note, until they're updated there (#279, 12).
	const moved =
		savedSavings !== null && "moved" in savedSavings && savedSavings.moved;
	// From 55 the shared figure is two accounts, kept apart on What you own: it shows here, and is
	// changed there (#279, 2).
	const readOnly = shared && from55;
	const headingId = useId();
	const enteredId = useId();
	const alsoId = useId();
	// The help, then the date and the notes: heard on tabbing into the field (QA89-4).
	const describedBy =
		[entry !== null && enteredId, shared && entry !== null && alsoId]
			.filter(Boolean)
			.join(" ") || undefined;

	const leave = () => timing.onLeave();
	return (
		<>
			<section aria-labelledby={headingId}>
				<Card>
					<h2 id={headingId} className="text-title-sm">
						{FIELD.heading}
					</h2>
					{readOnly ? (
						// Shown, not a field: a term and its descriptions, so a screen reader gives the
						// label, the figure, then the date and notes, together (CR311-9).
						<dl className="flex flex-col items-start gap-1">
							<dt className="text-body font-semibold">{FIELD.label(true)}</dt>
							<dd className="text-body tabular-nums" data-figure="epf-now">
								{entry === null
									? FIELD.notEntered
									: breakAfterCommas(formatRinggit(entry.amount))}
							</dd>
							{entry !== null ? (
								<dd
									id={enteredId}
									className="text-small text-content-secondary"
								>
									{FIELD.entered(entry.enteredOn, isStale(entry.enteredOn))}
								</dd>
							) : null}
							{moved ? (
								<dd className="self-stretch">
									<InlineAlert tone="neutral" title={FIELD.moved} />
								</dd>
							) : null}
							{entry !== null ? (
								<dd id={alsoId} className="text-small text-content-secondary">
									{FIELD.alsoShown}
								</dd>
							) : null}
						</dl>
					) : (
						<MoneyField
							id="epf"
							name="epf"
							label={FIELD.label(from55)}
							description={FIELD.help(from55)}
							value={savings}
							maxValue={SAVINGS_NOW_MAX}
							onLiveChange={(value) => {
								if (keepAtOnce && okSavings(value))
									keep({
										savingsNow:
											value === null
												? null
												: { amount: value, band, enteredOn: today() },
									});
								setSavings(value);
								setEdits((n) => n + 1);
								timing.onEdit();
							}}
							onBlur={leave}
							onKeyDown={(event) => {
								if (event.key === "Enter") leave();
							}}
							isInvalid={overLimit}
							errorMessage={overLimit ? FIELD.overLimit : undefined}
							aria-describedby={describedBy}
							className="max-w-sm"
						/>
					)}
					{!readOnly && entry !== null ? (
						<p id={enteredId} className="text-small text-content-secondary">
							{FIELD.entered(entry.enteredOn, isStale(entry.enteredOn))}
						</p>
					) : null}
					{!readOnly && shared && entry !== null ? (
						<p id={alsoId} className="text-small text-content-secondary">
							{FIELD.alsoShown}
						</p>
					) : null}
					{readOnly ? (
						<Link
							href={`${href("/what-you-own")}${EPF_HASH}`}
							className="min-h-11 items-center"
						>
							{FIELD.editOnOwn}
						</Link>
					) : null}
					<RadioGroup
						name="epftype"
						label={FIELD.savings.label}
						variant="segmented"
						stackWhenNarrow
						value={kind}
						onChange={(value) => {
							const chosen = value as Savings;
							setKind(chosen);
							keep({ savingsType: chosen });
						}}
						className="max-w-sm"
					>
						{SAVINGS_KINDS.map((k) => (
							<Radio key={k} value={k}>
								{FIELD.savings[k]}
							</Radio>
						))}
					</RadioGroup>
				</Card>
			</section>
			{result.reason === null ? (
				<>
					<Measure
						result={result}
						yearAt60={year + (RETIREMENT_AGE - details.age)}
					/>
					<Working result={result} salary={details.salary} savings={kind} />
				</>
			) : (
				<Card>
					<p className="text-body text-content-secondary">
						{readOnly ? STATES.noSavingsOnOwn : STATES.noSavings(from55)}
					</p>
				</Card>
			)}
		</>
	);
}

/** A source note for one of the projection's data files. */
function DataSourceNote({
	file,
	title,
}: {
	file: keyof typeof DATA_SOURCES;
	title: string;
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const { WORKING } = useWords(MAP_WORDS);
	const { publisher, checkedOn, href } = DATA_SOURCES[file];
	return (
		<SourceNote
			publisher={WORKING.sources.publisher(publisher)}
			title={title}
			checkedOn={checkedOn}
			href={href}
			sourceLabel={CONTROLS.source}
			checkedLabel={CONTROLS.checked}
			newTabLabel={CONTROLS.newTab}
		/>
	);
}

function Measure({
	result,
	yearAt60,
}: {
	result: Projected;
	yearAt60: number;
}) {
	const {
		basicSavingsLine,
		CHART,
		condition,
		ESTIMATE,
		figure,
		MEASURE_TITLE,
		SIGNAL,
		WORKING,
	} = useWords(MAP_WORDS);
	const { scenarios, tiers, side } = result;
	const basic = tiers.basic.amount;
	return (
		<section aria-label={MEASURE_TITLE}>
			<MeasureCard
				title={MEASURE_TITLE}
				headingLevel={2}
				value={figure(
					shownAmount(scenarios.low.todaysMoney, basic),
					shownAmount(scenarios.high.todaysMoney, basic),
				)}
				context={condition(yearAt60)}
				signal={{ tone: TONE[side], label: SIGNAL[side] }}
				source={
					<DataSourceNote
						file="basicSavings"
						title={WORKING.sources.basicSavings(tiers.basic.year)}
					/>
				}
			>
				<PathChart result={result} />
				<p className="text-small text-content-secondary">{CHART.key}</p>
				<p className="text-small text-content-secondary">
					{basicSavingsLine(tiers.basic, LAST_PUBLISHED_BASIC_SAVINGS)}
				</p>
				<p className="text-small text-content-secondary">{ESTIMATE}</p>
			</MeasureCard>
		</section>
	);
}

/** The path from now to 60 against EPF's tiers (#92; layout D, #63), with its figures under it. */
function PathChart({ result }: { result: Projected }) {
	const { CHART } = useWords(MAP_WORDS);
	const { scenarios, tiers } = result;
	const points = chartPoints(result);
	const now = points[0].age;
	return (
		<ProjectionChart
			points={points}
			tiers={[
				{
					label: CHART.tiers.basic(tiers.basic.amount),
					amount: tiers.basic.amount,
				},
				{ label: CHART.tiers.adequate(tiers.adequate), amount: tiers.adequate },
				{ label: CHART.tiers.enhanced(tiers.enhanced), amount: tiers.enhanced },
			]}
			markAge={ALL_COUNTED_FROM_AGE}
			label={CHART.label(now)}
			startLabel={CHART.start(now)}
			lineLabels={CHART.lines({
				low: scenarios.low.dividend,
				median: scenarios.median.dividend,
				high: scenarios.high.dividend,
			})}
			tableCaption={CHART.table.caption}
			tableColumns={CHART.table.columns}
			readerLabel={CHART.reader}
			ageLabel={CHART.age}
			reading={(reading) => CHART.reading(reading, reading.age > now)}
		/>
	);
}

function Working({
	result,
	salary,
	savings,
}: {
	result: Projected;
	salary: Sen;
	savings: Savings;
}) {
	const { WORKING } = useWords(MAP_WORDS);
	const { prices } = DATA_SOURCES;
	const { scenarios } = result;
	// The years the chosen record's scenarios come from: Syariah savings began in 2017.
	const dividendYears = DIVIDEND_YEARS[savings];
	const notes = [
		["dividends", WORKING.sources.dividends(savings, dividendYears)],
		["basicSavings", WORKING.sources.basicSavings(result.tiers.basic.year)],
		["prices", WORKING.sources.prices(prices.coversYears)],
	] as const;
	return (
		<Disclosure title={WORKING.heading} level={2}>
			<div className="flex flex-col gap-4">
				<ul className="flex list-disc flex-col gap-1 ps-5 wrap-break-word">
					<li>{WORKING.salary(salary)}</li>
					<li>{WORKING.rules(result.rulesYear)}</li>
					<li>{WORKING.accounts}</li>
					<li>
						{WORKING.dividends(
							{
								low: scenarios.low.dividend,
								median: scenarios.median.dividend,
								high: scenarios.high.dividend,
							},
							savings,
							dividendYears,
						)}
					</li>
					<li>{WORKING.halfYear}</li>
					<li>{WORKING.prices(result.inflation, prices.coversYears)}</li>
				</ul>
				<div className="flex flex-col gap-2">
					{notes.map(([file, title]) => (
						<DataSourceNote key={file} file={file} title={title} />
					))}
				</div>
			</div>
		</Disclosure>
	);
}

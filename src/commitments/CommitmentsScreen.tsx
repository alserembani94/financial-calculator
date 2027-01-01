import { HandCoins } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { Link as RACLink } from "react-aria-components";
import {
	Button,
	buttonStyles,
	Card,
	formatRinggit,
	isMotionReduced,
	PageRow,
	PageRows,
	PageSide,
	ResultFigure,
	type Sen,
	useKeepFocusAcrossLayout,
	Wordmark,
} from "#/design-system";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { UnsavedBand } from "#/prefill/UnsavedBand";
import {
	type Arrival,
	dropUnsaved,
	editUnsavedCommitments,
	saveUnsaved,
} from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import { shownDetails } from "#/salary/shown";
import { salaryStorageKey } from "#/salary/storage";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { AddSheet, PickList, useFocusAfterClose } from "#/site/sheet/sheet";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import {
	dropHeldLoan,
	type FromLoan,
	handOverLoan,
} from "#/what-you-own/from-loan";
import {
	isFull as isOwnListFull,
	loadWhatYouOwn,
} from "#/what-you-own/storage";
import {
	CcrisCard,
	CcrisExplainer,
	CcrisSummary,
	CcrisTagChip,
	GuarantorQuestion,
} from "./Ccris";
import { CommitmentForm } from "./CommitmentForm";
import type { CommitmentEntry } from "./commitment-form";
import {
	type CcrisGroup,
	type Commitments,
	type Counted,
	ccrisKinds,
	countdown,
	eachZakat,
	GROUPS,
	type Group,
	type Guarantor,
	isAssetKind,
	isZakat,
	type Kind,
	kindsIn,
	type LeftAfter,
	type Line,
	lineAsOf,
	PARTS,
	type Part,
	replacesSalary,
	type Zakat,
} from "./index";
import { KindTile } from "./KindTile";
import { KIND_ICONS } from "./kind-icons";
import { LearnMore } from "./LearnMore";
import {
	FIGURE,
	LineReminder,
	Parts,
	ROW,
	ROW_TEXT,
	useLineFacts,
} from "./list-row";
import { DsrCard, NdiCard } from "./MeasureCards";
import { removeLines } from "./remove-notes";
import {
	commitmentsStorageKey,
	isFull,
	loadCommitments,
	nextId,
	saveCommitments,
	thisMonth,
	withKeptLinks,
} from "./storage";
import {
	commitmentsAgainst,
	measuresWithout,
	shownTakeHome,
	type TakeHome,
} from "./take-home";
import { useShownCommitments } from "./useShownCommitments";
import { COMMITMENTS_WORDS } from "./words";
import { type ZakatStep, ZakatSteps, zakatTitle } from "./ZakatSheet";
import { useZakatName } from "./zakat-name";

/** What the sheet shows: nothing, the picker (back from `from`'s form), or a kind's form. */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Choice }
	| {
			at: "form";
			kind: Kind;
			/** The line being edited, as it stands this month (`lineAsOf`). */
			line?: Line;
			/**
			 * An ended line, from "Still paying" or its own button alike: months or payments left to
			 * give again, the loan details open and focus on them (CR223-3, QA223-4).
			 */
			stillPaying?: boolean;
	  }
	/** The Zakat sheet (#625), and what opened it: the Zakat row, or Add. */
	| { at: "zakat"; step: ZakatStep; opener: string };

/** What the picker offers: each kind of commitment, and zakat, which is one row of several (#625). */
type Choice = Kind | "zakat";

/**
 * Add a commitment, or the message in its place once the list is full: whichever shows takes
 * focus when the sheet closes and the button that opened it is gone.
 */
const ADD_ID = "commitment-add";
const FULL_ID = "commitment-full";
/** Where focus goes after the sheet when its element is gone: Add, or the message in its place. */
const FOCUS_FALLBACKS = [ADD_ID, FULL_ID] as const;
/** Remove all commitments: it takes focus again after Keep. */
const REMOVE_ALL_ID = "commitment-remove-all";
/** The offer to add a new house or car loan's property or vehicle to What you own (#314). */
const OFFER_ID = "commitment-asset-offer";
/** The offer itself, brought into view as it shows (QA314-1). */
const OFFER_SECTION_ID = "commitment-asset-offer-card";
/** The Zakat row: there's one at most; and its button, which opens its sheet. */
const ZAKAT_ROW_ID = "commitment-zakat";
const ZAKAT_EDIT_ID = "commitment-zakat-edit";
/** A line's row, by its id: unique in the list (#206). */
const rowId = (line: Line) => `commitment-${line.id}`;
/** A line's edit button, which names it: focus goes back to it after its form is saved. */
const editId = (line: Line) => `commitment-${line.id}-edit`;
/** A line's name as shown in its edit button: it describes an ended line's actions (QA223-3). */
const nameId = (line: Line) => `commitment-${line.id}-name`;

/**
 * Commitments (spec #205, #218): the person's loans and other monthly payments, added through a
 * sheet (prototype variant A, #197), listed in their two groups with a total each, and saved in
 * their own record on this device. It needs no salary: the lists and totals work without one.
 *
 * With a saved salary, the results lead with what's left of this year's take-home after them
 * (#219), then the DSR and NDI cards (#220); without one, a card asks for the salary, and there's
 * no DSR or NDI. On phones it's one column: the page's top, the hero, the lists, Add, then DSR and
 * NDI, so the figure comes before a long list (spec #205, layout A). From laptop width (`lg`) it's
 * rows (#523): Add beside the title, so it doesn't move down with each line; the lists beside the
 * hero, DSR and NDI they lead to; then CCRIS beside "Where to learn more" (#227). Reading order is
 * the order on screen at each width.
 *
 * CCRIS (#226): each loan's tag in its row. On phones, the summary line closes the loans list and
 * the guarantor question follows the lists; from `lg`, both are the "What lenders can see in CCRIS"
 * card.
 *
 * From a prefilled link (#229, decided on #193): the band under the header, as on Salary and Your
 * map. The link's commitments show in place of the saved list, unsaved: edits change them, never
 * the saved list, until Save (or Replace) or Discard. The take-home is the Details shown: a link's
 * unsaved details while they show, else the saved salary's. A link without commitments leaves the
 * saved list showing.
 */
export function CommitmentsScreen() {
	// A prefilled link read in this tab starts the page over, with what it brought.
	const { arrival, count } = useLinkArrival();
	return <CommitmentsPage key={count} arrival={arrival} />;
}

function CommitmentsPage({ arrival }: { arrival: Arrival }) {
	const { PAGE, DEVICE, ZAKAT, CCRIS, TO_TAX_RELIEF, ASSET_OFFER } =
		useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	/**
	 * Everything the link brought (#229), what's saved (the list a link's commitments would replace,
	 * and the guarantor's answer), and the lines shown: the link's while they show, unsaved, else the
	 * saved list.
	 */
	const {
		link,
		saved: stored,
		lines,
		setLines,
		fromLink,
		replacingCommitments,
		refresh,
		reload,
		salaryPaid,
		payZakat,
	} = useShownCommitments();
	// "Have you guaranteed a loan for someone else?": yes or no, kept with the lines (#226).
	const { guarantor, blocked } = stored;
	/** The Details shown, saved or a link's: the take-home, and whether saving replaces them. */
	const [shown, setShown] = useState(shownDetails);
	// Laptops get the CCRIS card in a row under the lists; phones the summary line and the guarantor
	// card under the lists (#226). One or the other is in the page, never both.
	const wide = useMediaQuery(LG_QUERY);
	// The hero, Add and its offer move as the page crosses `lg` (a window resized, text zoomed), and
	// the guarantor question between the lists and the CCRIS card: focus in them is kept through the
	// move (#418, #523).
	useKeepFocusAcrossLayout(wide);
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	// Read as the page arrives, as Your map reads the saved Details, and again after Save or Discard.
	const [takeHome, setTakeHome] = useState(() => shownTakeHome(shown));
	// This month, as the page arrives: lines count down to it, and their reminders are from it (#223).
	const [month] = useState(() => thisMonth());
	// Where focus goes once the sheet has closed, when what opened it is gone or has moved: a removed
	// line's row, or Add once the 20th line fills the list (Add, or the message in its place); an
	// ended line's "Still paying" once it counts again (its edit button); "Remove all" (Add).
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);
	/**
	 * After a new house or car loan is saved: "Add this property to What you own?" (#314), until
	 * it's closed, taken, or the list changes again. Never for an edit, nor for a link's unsaved
	 * lines, which What you own can't link to.
	 */
	const [offer, setOffer] = useState<FromLoan | null>(null);
	// A hand-off to What you own that wasn't taken (the link pressed, then Back before What you own
	// opened) goes as Commitments shows again, so it never opens a form later, unasked (CR314-5).
	useEffect(() => {
		dropHeldLoan();
	}, []);
	// Once a new offer shows and focus is back on Add, both are brought into view: on a phone they're
	// after the lists, and could sit below the fold (#314). After
	// useFocusAfterClose's frame, so the focus doesn't scroll it away again.
	const sheetClosed = sheet.at === "closed";
	useEffect(() => {
		if (offer === null || !sheetClosed) return;
		let inner = 0;
		const outer = requestAnimationFrame(() => {
			inner = requestAnimationFrame(() =>
				document.getElementById(OFFER_SECTION_ID)?.scrollIntoView({
					block: "nearest",
					behavior: isMotionReduced() ? "auto" : "smooth",
				}),
			);
		});
		return () => {
			cancelAnimationFrame(outer);
			cancelAnimationFrame(inner);
		};
	}, [offer, sheetClosed]);

	// Another tab changed the list, or Clear saved details cleared it (#351): show what's kept now,
	// and Salary's details with it. A line's open form closes if the line is gone, with focus on
	// Add; a new line's stays open, with what's typed, and Save adds it to the list as it is then.
	// A `null` key is all of storage cleared.
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			// Nothing for any other key, not even a read: reading writes a key of its own to see if
			// storage works, so two open tabs would wake each other without end (#652).
			if (
				event.key !== null &&
				event.key !== salaryStorageKey &&
				event.key !== commitmentsStorageKey
			)
				return;
			const details = shownDetails();
			const pay = shownTakeHome(details);
			if (event.key === null || event.key === salaryStorageKey) {
				setShown(details);
				setTakeHome(pay);
			}
			// Salary's zakat was open, and another tab turned it off or typed one in its place (#652).
			if (
				sheet.at === "zakat" &&
				sheet.step.at === "salary" &&
				(pay?.zakat == null ||
					(!fromLink && replacesSalary(loadCommitments().lines)))
			)
				setSheet({ ...sheet, step: { at: "list", focus: "add" } });
			if (event.key === salaryStorageKey) return;
			const now = refresh();
			if (fromLink) return;
			const gone = (id: number) => !now.lines.some((line) => line.id === id);
			if (offer && gone(offer.loanId)) setOffer(null);
			const open =
				sheet.at === "form"
					? sheet.line
					: sheet.at === "zakat" && "line" in sheet.step
						? sheet.step.line
						: undefined;
			if (open && gone(open.id)) {
				setSheet({ at: "closed" });
				setFocusTo(ADD_ID);
			}
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, [sheet, offer, fromLink, refresh, setFocusTo]);

	/** The list a change starts from: the link's while it shows, else as it's kept now (#351). */
	const current = () => (fromLink ? { lines } : loadCommitments());
	/**
	 * A changed list: kept with the link's while they show, else saved (#229), with each line's
	 * link to What you own as it's kept now, which What you own sets (#314). `next` starts from
	 * `current()`, so a save never brings back what another tab removed, nor loses what it added.
	 */
	const keep = (next: Line[]) => {
		if (fromLink) {
			setLines(next);
			editUnsavedCommitments(next);
			return;
		}
		saveCommitments(withKeptLinks(next));
		refresh();
	};
	// The answer isn't a commitment: it's saved with the saved list, even while a link's show.
	const onGuarantor = (answer: Guarantor) => {
		saveCommitments(loadCommitments().lines, answer);
		refresh();
	};
	/** After Save or Discard: what's saved now shows, as on a return visit. */
	const showSaved = () => {
		reload();
		const details = shownDetails();
		setShown(details);
		setTakeHome(shownTakeHome(details));
	};
	const { saved } = shown;
	const hasSavedDetails = saved.kind !== "empty" && saved.saved !== null;
	/**
	 * A line's form, from the line as it stands this month: what's left, counted down (#223). An
	 * ended line opens as "Still paying" does, from either button, so a plain Save never brings it
	 * back with no end unseen (CR223-3).
	 */
	const edit = (line: Line) => {
		setOffer(null);
		setSheet({
			at: "form",
			kind: line.kind,
			line: lineAsOf(line, month),
			stillPaying: countdown(line, month)?.ended ?? false,
		});
	};
	/** Keeps a new or edited line: its id, whether a new one was added, and whether the list is full. */
	const saveLine = (
		kind: Kind,
		line: Line | undefined,
		entry: CommitmentEntry,
	) => {
		// An edit is dated to the month the page counts in, the one its form was counted down to
		// (CR223-2); a new line to the month it's added in, so a tab left open across a month end
		// doesn't end it a month early (RE223-1).
		const edited = { ...entry, enteredIn: line ? month : thisMonth() };
		// An edit replaces the line's details whole, so one taken out (a flat rate after On the
		// balance is chosen) doesn't stay behind.
		// Its link to What you own, if any, is kept: `keep` reads it as it's kept now (#314).
		const now = current();
		const id = line ? line.id : nextId(now.lines);
		// Filled in another tab meanwhile: the message in Add's place says so.
		const added = !line && !isFull(now);
		const next = line
			? now.lines.map((each) =>
					each.id === line.id
						? { id: each.id, kind: each.kind, ...edited }
						: each,
				)
			: added
				? [...now.lines, { id, kind, ...edited }]
				: now.lines;
		keep(next);
		return { id, added, filled: isFull({ ...now, lines: next }) };
	};
	const onSave = (
		kind: Kind,
		line: Line | undefined,
		entry: CommitmentEntry,
	) => {
		const { id, added, filled } = saveLine(kind, line, entry);
		setSheet({ at: "closed" });
		// A new house or car loan, saved: the offer, right after Add, which keeps focus as after any
		// new line; the offer's question is announced (#314).
		// Not while What you own's list is full: its form wouldn't open there (QA314-4).
		const offered: FromLoan | null =
			added &&
			!fromLink &&
			isAssetKind(kind) &&
			!isOwnListFull(loadWhatYouOwn())
				? { kind: kind === "house" ? "property" : "vehicle", loanId: id }
				: null;
		setOffer(offered);
		// An edited line's button: "Still paying", which opened an ended line's form, is gone once it
		// counts again. The line that fills the list: Add, which opened the sheet, gives way to the
		// message.
		if (line) setFocusTo(editId(line));
		else if (filled) setFocusTo(FULL_ID);
	};
	const zakatStep = (step: ZakatStep) =>
		setSheet((now) => (now.at === "zakat" ? { ...now, step } : now));
	// Back to what opened it, or to Add: the row is gone with its last zakat, and Add once the
	// list is full.
	const closeSheet = () => {
		if (sheet.at === "zakat") setFocusTo(sheet.opener);
		setSheet({ at: "closed" });
	};
	// A zakat saves as any line does, and the sheet goes back to its list, so another kind can follow.
	const onSaveZakat = (line: Line | undefined, entry: CommitmentEntry) => {
		const { id, added } = saveLine("otherPayment", line, entry);
		// Filled in another tab meanwhile: focus goes to the message in Add zakat's place.
		zakatStep({ at: "list", focus: line || added ? id : "add" });
	};
	const onRemoveZakat = (gone: readonly Line[], focus: "salary" | "add") => {
		const ids = gone.map(({ id }) => id);
		const next = current().lines.filter(({ id }) => !ids.includes(id));
		keep(next);
		if (eachZakat(next, takeHome?.zakat ?? null).length > 0)
			zakatStep({ at: "list", focus });
		else closeSheet();
	};
	// Removing a loan takes its link to What you own with it: the item there stays, unlinked (#314).
	const onRemove = (line: Line) => {
		// From `lg` Add is at the top of the page, so focus goes to the line now in its place, or the
		// one before it: a long list doesn't jump away (#523). On phones Add is right after the lists.
		const shownRows = GROUPS.flatMap((group) =>
			result.groups[group]
				.filter((each) => !isZakat(each.line))
				.map((each) => editId(each.line)),
		);
		if (result.zakat) shownRows.push(ZAKAT_EDIT_ID);
		const at = shownRows.indexOf(editId(line));
		const near = shownRows[at + 1] ?? shownRows[at - 1];
		keep(current().lines.filter(({ id }) => id !== line.id));
		setOffer(null);
		setSheet({ at: "closed" });
		setFocusTo(wide && near ? near : ADD_ID);
	};
	const onRemoveAll = () => {
		keep([]);
		setOffer(null);
		setFocusTo(ADD_ID);
	};
	const result = commitmentsAgainst(lines, takeHome, month, salaryPaid);
	const full = isFull(fromLink ? { lines } : stored);
	const listed = lines.length > 0 || result.zakat !== null;
	const kinds = ccrisKinds([...result.groups.loans, ...result.groups.payments]);
	// The laptop card's names: each line's kind, with its own name (PM226-2). Zakat is one of them,
	// as it's one row (#625).
	const named = (inGroup: readonly Line[]) =>
		inGroup.map((line) => CCRIS.card.line(line.kind, line.name));
	const names: Record<CcrisGroup, string[]> = {
		shows: named(kinds.groups.shows),
		mayNot: named(kinds.groups.mayNot),
		depends: named(kinds.groups.depends),
		notPart: [
			...named(kinds.groups.notPart.filter((line) => !isZakat(line))),
			...(result.zakat !== null ? [ZAKAT.name] : []),
		],
	};
	const top = (
		<div className="flex flex-col gap-2">
			<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
				{PAGE.heading}
			</h1>
			<p className="text-body text-content-secondary">{PAGE.intro}</p>
			<p className="text-small text-content-secondary">{PAGE.privacy}</p>
		</div>
	);
	const hero =
		result.leftAfter && takeHome ? (
			<Hero
				leftAfter={result.leftAfter}
				takeHome={takeHome}
				due={[
					...result.groups.payments
						.filter((each) => each.due === month && !isZakat(each.line))
						.map((each) => ({ ...each, amount: each.line.amount })),
					...(result.zakat?.due.filter(({ due }) => due === month) ?? []),
				]}
				covered={(result.zakat?.covered ?? 0) > 0}
			/>
		) : (
			<NoSalary />
		);
	// Add, or the message in its place, then the offer, its next stop: beside the title from `lg`,
	// after the lists on phones (#523).
	const add = (
		<>
			{full ? (
				<p
					id={FULL_ID}
					tabIndex={-1}
					className="text-body text-content-secondary outline-none"
				>
					{PAGE.full}
				</p>
			) : (
				<Button
					id={ADD_ID}
					className="self-start lg:self-end"
					onPress={() => {
						// The offer goes as the sheet opens, so a second one after it is
						// announced again (CR314-6).
						setOffer(null);
						setSheet({ at: "pick" });
					}}
				>
					{PAGE.add}
				</Button>
			)}
			{/* The offer's question, heard as it shows: focus stays on Add, with the offer next. */}
			{/* An <output> isn't announced reliably as a live region; role="status" is (as ResultFigure's). */}
			<div role="status" className="sr-only">
				{offer ? ASSET_OFFER.question[offer.kind] : ""}
			</div>
			{offer ? (
				<AssetOffer
					offer={offer}
					onClose={() => {
						setOffer(null);
						setFocusTo(ADD_ID);
					}}
				/>
			) : null}
		</>
	);
	const lists = (
		<>
			{!listed ? (
				<Card>
					<p className="text-body">{PAGE.empty}</p>
					<div className="flex flex-col items-start text-small text-content-secondary">
						<p>{PAGE.emptyCcris}</p>
						<CcrisExplainer host="empty" />
					</div>
				</Card>
			) : (
				GROUPS.map((group) => (
					<GroupList
						key={group}
						group={group}
						counted={result.groups[group].filter(({ line }) => !isZakat(line))}
						month={month}
						zakat={group === "payments" ? result.zakat : null}
						noSalary={takeHome === null}
						onZakat={() => {
							setOffer(null);
							setSheet({
								at: "zakat",
								step: { at: "list" },
								opener: ZAKAT_EDIT_ID,
							});
						}}
						total={result.totals[group]}
						after={
							group === "loans" && !wide && kinds.loans > 0 ? (
								<CcrisSummary kinds={kinds} />
							) : null
						}
						onEdit={edit}
						onStillPaying={edit}
						onRemove={onRemove}
					/>
				))
			)}
			{listed && !wide ? (
				<Card>
					<GuarantorQuestion guarantor={guarantor} onGuarantor={onGuarantor} />
				</Card>
			) : null}
			{wide ? null : add}
			{lines.length >= 2 ? (
				<RemoveAll count={lines.length} onRemoveAll={onRemoveAll} />
			) : null}
			{/* Not while a link's commitments show: they aren't saved, as the band says. */}
			{blocked || (lines.length > 0 && !fromLink) ? (
				<p className="border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary">
					{blocked
						? `${DEVICE.blocked} ${DEVICE.blockedLanguage}`
						: DEVICE.saved}
				</p>
			) : null}
		</>
	);
	const without = takeHome && measuresWithout(result.measures, takeHome);
	const measures = result.measures ? (
		<>
			<DsrCard measures={result.measures} without={without} />
			<NdiCard measures={result.measures} without={without} />
		</>
	) : null;
	const ccrisCard =
		wide && listed ? (
			<CcrisCard
				names={names}
				guarantor={guarantor}
				onGuarantor={onGuarantor}
			/>
		) : null;
	// The page's foot (#333): one line to Tax relief, never one on each line, so no line reads as a
	// hint to claim. Only with something listed, as "these" are the lines.
	const foot = listed ? (
		<ToolLinkLine page="tax-relief" sentence={TO_TAX_RELIEF} />
	) : null;

	return (
		<div className="flex min-h-full flex-col">
			{/* Read again after Discard, so its Add / Edit details follows the page (PM183-2). */}
			<SiteHeader
				key={shown.unsaved ? "unsaved" : "saved"}
				current="commitments"
				wordmark={<Wordmark href={href("/")} />}
			/>
			<UnsavedBand
				unsaved={link}
				arrival={arrival}
				replacing={hasSavedDetails}
				replacingCommitments={replacingCommitments}
				blocked={saved.kind === "blocked"}
				showingSaved={hasSavedDetails || stored.lines.length > 0}
				cleared={false}
				onSave={() => {
					saveUnsaved();
					showSaved();
				}}
				onDiscard={() => {
					dropUnsaved();
					showSaved();
				}}
			/>
			{/* The lists, DSR and NDI, and "Where to learn more" keep their place in the tree at every
			    width, so crossing `lg` (a window resized, text zoomed) keeps what's open and focused in
			    them (#226, #523); the hero and Add move. Nothing sticks: the results are too tall to. */}
			<PageRows
				as="main"
				className="mx-auto w-full page-width px-(--gutter-page) py-6"
			>
				<PageSide span={7}>{top}</PageSide>
				{wide ? <PageSide span={5}>{add}</PageSide> : hero}
				<PageSide span={7}>{lists}</PageSide>
				{wide || measures ? (
					<PageSide span={5}>
						{wide ? hero : null}
						{measures}
					</PageSide>
				) : null}
				{/* "Where to learn more" always shows, whatever the figures (#227). */}
				<PageRow split="7/5" start={ccrisCard} end={<LearnMore />} />
				{foot ? <PageSide span={12}>{foot}</PageSide> : null}
			</PageRows>
			<SiteFooter />
			<CommitmentSheet
				sheet={sheet}
				onClose={closeSheet}
				onBack={(from) => setSheet({ at: "pick", from })}
				onPick={(kind) =>
					setSheet(
						kind === "zakat"
							? {
									at: "zakat",
									step: { at: result.zakat ? "list" : "kinds" },
									opener: ADD_ID,
								}
							: { at: "form", kind },
					)
				}
				onSave={onSave}
				onRemove={onRemove}
				zakatSteps={(step) => (
					<ZakatSteps
						step={step}
						lines={lines}
						counted={result.groups.payments.filter(({ line }) => isZakat(line))}
						zakat={result.zakat}
						salaryZakat={takeHome?.zakat ?? null}
						salaryPaid={salaryPaid}
						onSalaryPaid={(paid) => payZakat(null, paid)}
						month={month}
						full={full}
						onStep={zakatStep}
						onBackToPicker={() => setSheet({ at: "pick", from: "zakat" })}
						onClose={closeSheet}
						onSave={onSaveZakat}
						onRemove={onRemoveZakat}
					/>
				)}
			/>
		</div>
	);
}

/**
 * "Add this property to What you own?" (#314, spec #306 story 22), after a new house or car loan is
 * saved: a link to What you own's form for a property (a vehicle, for a car loan), with this loan
 * linked, handed over in this tab (`handOverLoan`), and Close. It shows right after Add, which
 * keeps focus after Save as for any new line, so it's the next stop; its question is announced.
 */
function AssetOffer({
	offer,
	onClose,
}: {
	offer: FromLoan;
	onClose: () => void;
}) {
	const { ASSET_OFFER } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	return (
		<section
			id={OFFER_SECTION_ID}
			aria-labelledby={OFFER_ID}
			data-offer={offer.kind}
		>
			<Card>
				<h2 id={OFFER_ID} className="text-title-sm wrap-break-word">
					{ASSET_OFFER.question[offer.kind]}
				</h2>
				<p className="text-body text-content-secondary">{ASSET_OFFER.help}</p>
				<div className="flex flex-wrap gap-2">
					<RACLink
						href={href("/what-you-own")}
						// Handed over only on a plain press, which opens What you own in this tab. Ctrl, Cmd
						// or Shift opens it in another tab or window, which has a sessionStorage of its
						// own: the hand-off would stay here and open a form later, unasked (CR314-5).
						onPress={(event) => {
							if (!event.ctrlKey && !event.metaKey && !event.shiftKey)
								handOverLoan(offer);
						}}
						className={buttonStyles({ class: "cursor-pointer" })}
					>
						{ASSET_OFFER.add}
					</RACLink>
					<Button variant="secondary" onPress={onClose}>
						{ASSET_OFFER.close}
					</Button>
				</div>
			</Card>
		</section>
	);
}

/**
 * "Remove all commitments" (#223, copy §6), then the inline question with the count, Remove and
 * Keep, as a line's own Remove asks (spec #205, story 45). Focus goes to Keep as it asks, back to
 * Remove all after Keep, and to Add after Remove.
 */
function RemoveAll({
	count,
	onRemoveAll,
}: {
	count: number;
	onRemoveAll: () => void;
}) {
	const { PAGE, FORM } = useWords(COMMITMENTS_WORDS);
	return (
		<InlineConfirm
			question={PAGE.removeAllConfirm(count)}
			yes={FORM.removeYes}
			keep={FORM.removeKeep}
			onYes={onRemoveAll}
			trigger={(ask) => (
				<Button
					id={REMOVE_ALL_ID}
					variant="tertiary"
					className="self-start px-0"
					{...ask}
				>
					{PAGE.removeAll}
				</Button>
			)}
		/>
	);
}

/**
 * What's left after commitments a month (#219, copy §3): the figure, the line under it, by how much
 * the commitments are above take-home when they are, a stacked bar of the three parts, and a legend
 * of three lines with each amount and its share of take-home. In a month a payment that isn't monthly
 * is due, a line says so (#639): nothing else here changes for it. The bar is one image whose name gives
 * every figure; the legend repeats them as text. Then the rules line, naming the year (copy §2).
 */
function Hero({
	leftAfter,
	takeHome: { year, fromLink },
	due,
	covered,
}: {
	leftAfter: LeftAfter;
	/** Its year names the rules; from a link, the line says so (#229). */
	takeHome: TakeHome;
	/** The payments that aren't monthly and are due this month (#639): each zakat is one (#657). */
	due: readonly (Pick<Zakat, "line" | "monthly"> & {
		amount: Sen;
		paid?: Zakat["paid"];
	})[];
	/** Lower PCB covers some of the zakat through the employer, or all of it (#654). */
	covered: boolean;
}) {
	const { HERO, FORM, ZAKAT, lineName } = useWords(COMMITMENTS_WORDS);
	/** A payment with no name of its own is called by what it's for, else by its kind. */
	const dueName = (line: Line | null) => {
		if (line === null) return ZAKAT.inSentence.pendapatan;
		const { kind, name, purpose, zakatKind } = line;
		return (
			name ||
			(zakatKind
				? ZAKAT.inSentence[zakatKind]
				: purpose && purpose !== "other"
					? FORM.purpose.names[purpose]
					: lineName(kind, ""))
		);
	};
	/** Its share isn't all counted above then, so the line says what covers it instead (#657). */
	const byPcb = covered && due.some(({ paid }) => paid === "payroll");
	const dueAmount = due.reduce((sum, { amount }) => sum + amount, 0);
	const dueShare = due.reduce((sum, { monthly }) => sum + monthly, 0);
	const { takeHome, amounts, shares, over } = leftAfter;
	const total = amounts.loans + amounts.payments;
	return (
		<ResultFigure
			label={HERO.label}
			amount={amounts.left}
			headingLevel={2}
			figure="left-after"
			context={
				// A figure wider than the card (millions, at 200% text on a phone) breaks inside itself,
				// as the lists' totals do, rather than run past the card.
				<div className="flex flex-col gap-3 wrap-anywhere">
					<div className="flex flex-col gap-1">
						<p data-figure="take-home" data-sen={takeHome}>
							{HERO.from(takeHome, total)}
						</p>
						{over > 0 ? (
							<p
								className="text-body text-content-primary"
								data-figure="over"
								data-sen={over}
							>
								{HERO.over(over)}
							</p>
						) : null}
						{due.length > 0 ? (
							<p className="text-body text-content-primary" data-note="due-now">
								{due.length === 1
									? byPcb
										? HERO.dueCovered(dueName(due[0].line), dueAmount)
										: HERO.due(dueName(due[0].line), dueAmount, dueShare)
									: byPcb
										? HERO.dueManyCovered(due.length, dueAmount)
										: HERO.dueMany(due.length, dueAmount, dueShare)}
							</p>
						) : null}
					</div>
					<div
						role="img"
						aria-label={HERO.bar(leftAfter)}
						className="flex h-4 gap-0.5"
					>
						{PARTS.filter((part) => amounts[part] > 0).map((part) => (
							<div
								key={part}
								data-part={part}
								className={`min-w-1 rounded-bar transition-[flex-grow] duration-(--motion-data) ease-standard motion-reduce:transition-none ${FILL[part]}`}
								style={{ flexGrow: amounts[part], flexBasis: 0 }}
							/>
						))}
					</div>
					<ul className="flex flex-col gap-1.5">
						{PARTS.map((part) => (
							<li
								key={part}
								data-part={part}
								// When the name and the figures don't fit on one line, the figures drop under it.
								className="flex flex-wrap items-center gap-x-2"
							>
								{/* The dot stays beside its name, even when the name wraps (QA219-1). */}
								<span className="flex min-w-0 flex-auto items-center gap-x-2">
									<span
										aria-hidden="true"
										className={`size-2.5 shrink-0 rounded-full ${FILL[part]}`}
									/>
									<span
										className={`text-content-primary ${part === "left" ? "font-semibold" : ""}`}
									>
										{HERO.parts[part]}
									</span>
								</span>
								{/* The share is kept whole; the amount too, unless it's wider than the card. The "·"
								    is a box beside the amount's last line, so when the share drops under the amount,
								    no line starts with it (QA219-1). */}
								<span className="ms-auto flex max-w-full min-w-0 flex-wrap justify-end gap-x-1 tabular-nums">
									<span className="flex min-w-0 items-end">
										<span
											className="min-w-0 text-end text-content-primary"
											data-figure={`hero-${part}`}
											data-sen={amounts[part]}
										>
											{formatRinggit(amounts[part])}
										</span>
										{shares ? (
											<span aria-hidden="true" className="shrink-0">
												{"\u00a0·"}
											</span>
										) : null}
									</span>{" "}
									{shares ? (
										<span
											className="whitespace-nowrap"
											data-figure={`hero-${part}-share`}
											data-basis-points={shares[part]}
										>
											<span aria-hidden="true">
												{HERO.percent(shares[part])}
											</span>
											<span className="sr-only">
												{HERO.share(shares[part])}
											</span>
										</span>
									) : null}
								</span>
							</li>
						))}
					</ul>
					{shares === null ? (
						<p data-note="no-measures">{HERO.noMeasures}</p>
					) : null}
					<p>{fromLink ? HERO.rulesFromLink(year) : HERO.rules(year)}</p>
				</div>
			}
		/>
	);
}

/**
 * Each part's colour, in the bar and on its legend line. The chart colours Salary's breakdown bar
 * uses, as prototype variant A (#197) has them: take-home's teal is what's left of it.
 */
const FILL: Record<Part, string> = {
	loans: "bg-chart-epf",
	payments: "bg-chart-socso",
	left: "bg-chart-takehome",
};

/** No salary saved (copy §2): the lists still work, and this card links to Salary's details form. */
function NoSalary() {
	const { HERO } = useWords(COMMITMENTS_WORDS);
	return (
		<NoSalaryCard
			title={HERO.noSalary.title}
			line={HERO.noSalary.line}
			button={HERO.noSalary.link}
		/>
	);
}

/**
 * One group's card: its lines, each opening its form with its short facts under its name, the one
 * Zakat row (other monthly payments only), and its total a month. A line past its last
 * month says so, isn't in the total, and offers Remove and "Still paying" (#223); a line with no end
 * entered 6 months ago or more, and a card with a statement 2 months old, carry a gentle note.
 */
function GroupList({
	group,
	counted,
	month,
	zakat,
	noSalary,
	onZakat,
	total,
	after,
	onEdit,
	onStillPaying,
	onRemove,
}: {
	group: Group;
	counted: readonly Counted[];
	/** This month, as the lines are counted to it. */
	month: string;
	/** The Zakat row (#625): one for every kind, Salary's included; null for none. */
	zakat: Commitments["zakat"];
	/** With none, what PCB covers isn't known: a zakat through the employer says so (#654). */
	noSalary: boolean;
	/** Opens the sheet with each kind. */
	onZakat: () => void;
	total: Sen;
	/** Under the total: the CCRIS summary line, on phones, for loans and credit (#226). */
	after?: ReactNode;
	onEdit: (line: Line) => void;
	/** An ended line's "Still paying": its form, to give months or payments left again. */
	onStillPaying: (line: Line) => void;
	onRemove: (line: Line) => void;
}) {
	const { LISTS, KIND_NAMES, ZAKAT, lineName } = useWords(COMMITMENTS_WORDS);
	const zakatName = useZakatName();
	const headingId = useId();
	const factsOf = useLineFacts(month);
	const zakatDueLines = (zakat?.due ?? [])
		.map(({ line, amount, due }) => {
			const name = zakatName({ line }, "short");
			return {
				key: line?.id ?? "salary",
				due,
				text:
					due === month
						? ZAKAT.due.now(name, amount)
						: ZAKAT.due.next(name, due),
			};
		})
		// Two of a kind next due in the same month read as one; each due now is a payment of its own.
		.filter(
			({ due, text }, i, all) =>
				due === month || all.findIndex((each) => each.text === text) === i,
		);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{LISTS.titles[group]}
				</h2>
				{counted.length > 0 || zakat !== null ? (
					<ul className="flex flex-col">
						{counted.map((each) => {
							const { line, monthly, countdown, ended, reminder } = each;
							const facts = factsOf(each);
							return (
								<li
									key={line.id}
									id={rowId(line)}
									data-kind={line.kind}
									data-ended={ended || undefined}
									className={ROW}
								>
									<div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start">
										<Button
											id={editId(line)}
											variant="tertiary"
											aria-label={LISTS.edit(line.kind, line.name)}
											className="min-w-0 px-0 text-start wrap-break-word"
											onPress={() => onEdit(line)}
										>
											{/* Its name alone, as shown: it describes an ended line's Remove and Still
											    paying, where the button's own label, "Edit …", would read wrong (QA223-3). */}
											<span id={nameId(line)}>
												{lineName(line.kind, line.name)}
											</span>
										</Button>
										{/* Its kind, facts and CCRIS tag on one line, wrapping as whole parts (#523). */}
										<div className="flex max-w-full flex-wrap items-center gap-x-3 text-small text-content-secondary">
											{line.name || facts.length > 0 ? (
												<span className="min-w-0">
													{line.name ? (
														<span className="inline-block max-w-full">
															{KIND_NAMES[line.kind]}
															{facts.length > 0 ? "\u00a0·" : null}
														</span>
													) : null}{" "}
													{facts.length > 0 ? (
														<span data-fact={line.kind}>
															<Parts parts={facts} />
														</span>
													) : null}
												</span>
											) : null}
											{/* By its kind alone (#226); other monthly payments have none. */}
											<CcrisTagChip
												kind={line.kind}
												describedBy={nameId(line)}
											/>
										</div>
										<LineReminder reminder={reminder} />
										{ended && countdown ? (
											<Ended
												line={line}
												lastMonth={countdown.lastMonth}
												onStillPaying={onStillPaying}
												onRemove={onRemove}
											/>
										) : null}
									</div>
									{/* An ended line's amount is shown as it was, in the secondary colour: it isn't in
									    the total under it, as its note says. */}
									<span
										className={`${FIGURE} ${ended ? "text-content-secondary" : ""}`}
										data-figure="monthly"
										data-sen={monthly}
										data-counted={!ended}
									>
										{formatRinggit(monthly)}
									</span>
								</li>
							);
						})}
						{zakat !== null ? (
							<li id={ZAKAT_ROW_ID} data-kind="zakat" className={ROW}>
								<div className={ROW_TEXT}>
									<Button
										id={ZAKAT_EDIT_ID}
										variant="tertiary"
										aria-label={LISTS.edit("otherPayment", ZAKAT.name)}
										className="min-w-0 px-0 text-start"
										onPress={onZakat}
									>
										{ZAKAT.name}
									</Button>
									<span className="max-w-full text-small wrap-break-word text-content-secondary">
										<Parts
											parts={[
												...new Set(zakat.each.map((each) => zakatName(each))),
											]}
										/>
									</span>
									{/* Only the next, or each due this month (#657): the sheet has the rest. */}
									{zakatDueLines.map(({ key, text }) => (
										<span
											key={key}
											className="max-w-full text-small wrap-break-word"
											data-note="zakat-due"
										>
											{text}
										</span>
									))}
									{/* Saved before kinds (#632): the sheet asks which, so the row says so too. */}
									{zakat.each.some(({ line }) => line && !line.zakatKind) ? (
										<span className="text-small" data-note="choose-kind">
											{ZAKAT.chooseKind}
										</span>
									) : null}
									{zakat.each.some(
										({ line, paid }) =>
											paid === null && (line === null || line.zakatKind),
									) ? (
										<span className="text-small" data-note="choose-paid">
											{ZAKAT.paid.missing}
										</span>
									) : null}
									{zakat.covered > 0 ? (
										<span className="text-small" data-note="zakat-covered">
											{(zakat.counted === 0
												? ZAKAT.covered.all
												: ZAKAT.covered.more)(zakat.covered)}
										</span>
									) : null}
									{noSalary &&
									zakat.each.some(({ paid }) => paid === "payroll") ? (
										<span className="text-small" data-note="zakat-no-salary">
											{ZAKAT.covered.noSalary}
										</span>
									) : null}
								</div>
								<span
									className={FIGURE}
									data-figure="zakat"
									data-sen={zakat.counted}
								>
									{formatRinggit(zakat.counted)}
								</span>
							</li>
						) : null}
					</ul>
				) : null}
				<p className="flex flex-wrap justify-between gap-x-3 border-t border-line-neutral pt-(--gap-stack) font-semibold">
					<span>{LISTS.total}</span>
					<span
						className="ms-auto min-w-0 tabular-nums wrap-anywhere"
						data-figure={`${group}-total`}
						data-sen={total}
					>
						{formatRinggit(total)}
					</span>
				</p>
				{after}
			</Card>
		</section>
	);
}

/**
 * A line past its last month (#223, copy §6): when it was scheduled to end, that it isn't counted
 * since, and Remove, which asks inline first, as the form's Remove does, and "Still paying", which
 * opens its form. Nothing goes without the person (#192.3). Each button is described by the line's
 * name, so a list of them can be told apart.
 */
function Ended({
	line,
	lastMonth,
	onStillPaying,
	onRemove,
}: {
	line: Line;
	lastMonth: string;
	onStillPaying: (line: Line) => void;
	onRemove: (line: Line) => void;
}) {
	const { LISTS, FORM } = useWords(COMMITMENTS_WORDS);
	return (
		<div className="flex flex-col items-start gap-1 pt-1">
			<span className="text-small text-content-primary" data-note="ended">
				{LISTS.ended.line(lastMonth)}
			</span>
			<span className="text-small text-content-secondary">
				{LISTS.ended.note}
			</span>
			<InlineConfirm
				question={FORM.removeConfirm(line.kind, line.name)}
				notes={() => removeLines(FORM.removeGoes, line)}
				yes={FORM.removeYes}
				keep={FORM.removeKeep}
				onYes={() => onRemove(line)}
				className="pt-1"
				trigger={(ask) => (
					<div className="flex flex-wrap gap-x-4">
						<Button
							variant="tertiary"
							className="px-0"
							aria-describedby={nameId(line)}
							{...ask}
						>
							{LISTS.ended.remove}
						</Button>
						<Button
							variant="tertiary"
							className="px-0"
							aria-describedby={nameId(line)}
							onPress={() => onStillPaying(line)}
						>
							{LISTS.ended.stillPaying}
						</Button>
					</div>
				)}
			/>
		</div>
	);
}

/** The sheet: the picker, then the kind's form; or, from a line, its form to edit. */
function CommitmentSheet({
	sheet,
	onClose,
	onBack,
	onPick,
	onSave,
	onRemove,
	zakatSteps,
}: {
	sheet: Sheet;
	onClose: () => void;
	/** From a kind's form to the picker. */
	onBack: (from: Choice) => void;
	/** The Zakat sheet's content, at its step. */
	zakatSteps: (step: ZakatStep) => ReactNode;
	onPick: (choice: Choice) => void;
	onSave: (kind: Kind, line: Line | undefined, entry: CommitmentEntry) => void;
	onRemove: (line: Line) => void;
}) {
	const { PICKER, FORM, ZAKAT } = useWords(COMMITMENTS_WORDS);
	const title =
		sheet.at === "form"
			? FORM.title[sheet.line ? "edit" : "add"](sheet.kind)
			: sheet.at === "zakat"
				? zakatTitle(ZAKAT, sheet.step)
				: PICKER.title;
	return (
		<AddSheet isOpen={sheet.at !== "closed"} title={title} onClose={onClose}>
			{sheet.at === "pick" ? (
				<Picker from={sheet.from} onPick={onPick} onCancel={onClose} />
			) : sheet.at === "form" ? (
				<CommitmentForm
					// A new form for each kind and line: its fields start from what's saved.
					key={`${sheet.kind}-${sheet.line?.id ?? "new"}`}
					kind={sheet.kind}
					line={sheet.line}
					stillPaying={sheet.stillPaying ?? false}
					onBack={() => onBack(sheet.kind)}
					onCancel={onClose}
					onSave={(entry) => onSave(sheet.kind, sheet.line, entry)}
					onRemove={onRemove}
				/>
			) : sheet.at === "zakat" ? (
				zakatSteps(sheet.step)
			) : null}
		</AddSheet>
	);
}

/** "What kind of commitment?": the ten kinds in their two groups, and zakat, each with its line. */
function Picker({
	from,
	onPick,
	onCancel,
}: {
	/** The choice "Back" came from: it takes focus again. */
	from?: Choice;
	onPick: (choice: Choice) => void;
	onCancel: () => void;
}) {
	const { PICKER, KIND_NAMES, ZAKAT } = useWords(COMMITMENTS_WORDS);
	const baseId = useId();
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<p className="text-body">{PICKER.question}</p>
			{GROUPS.map((group) => {
				const headingId = `${baseId}-${group}`;
				return (
					<section
						key={group}
						aria-labelledby={headingId}
						className="flex flex-col gap-2"
					>
						<div>
							<h3 id={headingId} className="text-body font-semibold">
								{PICKER.groups[group].heading}
							</h3>
							<p className="text-small text-content-secondary">
								{PICKER.groups[group].note}
							</p>
						</div>
						<PickList>
							{kindsIn(group).map((kind) => (
								<li key={kind}>
									<KindTile
										kind={kind}
										icon={KIND_ICONS[kind]}
										name={KIND_NAMES[kind]}
										line={PICKER.examples[kind]}
										autoFocus={kind === from}
										onPick={() => onPick(kind)}
									/>
								</li>
							))}
							{group === "payments" ? (
								<li>
									<KindTile
										kind="zakat"
										icon={HandCoins}
										name={ZAKAT.name}
										line={ZAKAT.hint}
										autoFocus={from === "zakat"}
										onPick={() => onPick("zakat")}
									/>
								</li>
							) : null}
						</PickList>
					</section>
				);
			})}
			<Button variant="secondary" className="self-start" onPress={onCancel}>
				{PICKER.cancel}
			</Button>
		</div>
	);
}

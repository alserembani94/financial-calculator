import { ArrowLeft } from "lucide-react";
import {
	type FormEvent,
	type ReactNode,
	useEffect,
	useId,
	useState,
} from "react";
import { Button as RACButton, Link as RACLink } from "react-aria-components";
import {
	Button,
	buttonStyles,
	Card,
	Disclosure,
	formatRinggit,
	isMotionReduced,
	Link,
	MoneyField,
	NumberField,
	Radio,
	RadioGroup,
	ResultFigure,
	Select,
	SelectItem,
	type Sen,
	TextField,
	TwoColumnResult,
	twoColumnPage,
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
import {
	AddSheet,
	PickList,
	PickTileBody,
	pickTile,
	useFocusAfterClose,
	useFocusOnOpen,
} from "#/site/sheet/sheet";
import { sitePath } from "#/site/site-pages";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import { SITE_WORDS } from "#/site/words";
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
import {
	AMOUNT_MAX,
	amountProblem,
	type CcrisGroup,
	CONTRACTS,
	type Contract,
	type Counted,
	ccrisKinds,
	countdown,
	DETAIL_KINDS,
	flatRateProblem,
	flatToBalanceRate,
	GROUPS,
	type Group,
	type Guarantor,
	INTEREST_METHODS,
	type Interest,
	type InterestKind,
	isAssetKind,
	isInterestKind,
	type Kind,
	kindsIn,
	LENDERS,
	type LeftAfter,
	type Lender,
	LINK_KEY,
	type Line,
	lineAsOf,
	monthlyAmount,
	monthsProblem,
	OFTEN_CHOICES,
	type Often,
	OWED_MAX,
	owedProblem,
	PARTS,
	type Part,
	PURPOSES,
	type Purpose,
	paymentsLeftProblem,
	previousMonths,
} from "./index";
import { KIND_ICONS } from "./kind-icons";
import { LearnMore } from "./LearnMore";
import { DsrCard, NdiCard } from "./MeasureCards";
import { removeNotes } from "./remove-notes";
import {
	cleanName,
	commitmentsStorageKey,
	isFull,
	loadCommitments,
	NAME_MAX,
	nextId,
	saveCommitments,
	thisMonth,
	withKeptLinks,
} from "./storage";
import { commitmentsAgainst, shownTakeHome, type TakeHome } from "./take-home";
import { useShownCommitments } from "./useShownCommitments";
import { COMMITMENTS_WORDS } from "./words";

/** What the sheet shows: nothing, the picker (back from `from`'s form), or a kind's form. */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Kind }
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
	  };

/** What the form hands back on Save: the details its kind asks for, and no others. */
type Entry = Omit<Line, "id" | "kind" | "enteredIn">;

/**
 * The form's fields' fixed ids (#206): one form shows at a time, so they're never repeated. Only
 * the amount has a `name`, its link key (#193, #209); the details are no link's key, so no name.
 */
const AMOUNT_ID = "commitment-amount";
const NAME_ID = "commitment-name";
const STATEMENT_ID = "commitment-statement";
const PAYMENTS_LEFT_ID = "commitment-payments-left";
const OFTEN_ID = "commitment-often";
const PURPOSE_ID = "commitment-purpose";
const INTEREST_ID = "commitment-interest";
const FLAT_RATE_ID = "commitment-flat-rate";
const AGREEMENT_MONTHS_ID = "commitment-agreement-months";
const MONTHS_LEFT_ID = "commitment-months-left";
const OWED_ID = "commitment-owed";
const CONTRACT_ID = "commitment-contract";
const LENDER_ID = "commitment-lender";
/** "Read how loan interest works": the guide page (#225), linked from "What's the difference?". */
const INTEREST_GUIDE = sitePath("interest");
const INTEREST_GUIDE_ID = "commitment-interest-guide";
/** How many months back a card's statement month goes, this one included. */
const STATEMENT_MONTHS = 12;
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
/** Salary's zakat's row: there's one at most. */
const ZAKAT_ROW_ID = "commitment-zakat";
/** A line's row, by its id: unique in the list (#206). */
const rowId = (line: Line) => `commitment-${line.id}`;
/** A line's edit button, which names it: focus goes back to it after its form is saved. */
const editId = (line: Line) => `commitment-${line.id}-edit`;
/** A line's name as shown in its edit button: it describes an ended line's actions (QA223-3). */
const nameId = (line: Line) => `commitment-${line.id}-name`;

/** The page's places in one column or two (`twoColumnPage`). */
const columns = twoColumnPage();

/**
 * Commitments (spec #205, #218): the person's loans and other monthly payments, added through a
 * sheet (prototype variant A, #197), listed in their two groups with a total each, and saved in
 * their own record on this device. It needs no salary: the lists and totals work without one.
 *
 * With a saved salary, the results lead with what's left of this year's take-home after them
 * (#219), then the DSR and NDI cards (#220); without one, a card asks for the salary, and there's
 * no DSR or NDI. On phones it's one column, in the page's own order, so it reads as it shows: the
 * page's top, the hero, the lists, then DSR and NDI (spec #205, layout A; PM220-3). From laptop
 * width (`lg`), the lists are on the left and the results on the right, the cards under the hero
 * (layout variant A).
 *
 * CCRIS (#226): each loan's tag in its row. On phones, the summary line closes the loans list and
 * the guarantor question follows the lists; from `lg`, the "What lenders can see in CCRIS" card,
 * with the guarantor question at its end, follows DSR and NDI in the results column, so the DOM
 * order is still the top, the hero, the lists, then the results column (DSR, NDI, CCRIS). #227's
 * "Where to learn more" goes last in that column.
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
	const { PAGE, DEVICE, LISTS, CCRIS, TO_TAX_RELIEF, ASSET_OFFER } =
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
	} = useShownCommitments();
	// "Have you guaranteed a loan for someone else?": yes or no, kept with the lines (#226).
	const { guarantor, blocked } = stored;
	/** The Details shown, saved or a link's: the take-home, and whether saving replaces them. */
	const [shown, setShown] = useState(shownDetails);
	// Laptops get the CCRIS card in the results column; phones the summary line and the guarantor
	// card under the lists (#226). One or the other is in the page, never both.
	const wide = useMediaQuery(LG_QUERY);
	// The hero and the cards move between the columns as the page crosses `lg` (a window resized,
	// text zoomed), and the guarantor question between the lists and the CCRIS card: focus in them
	// is kept through the move (CR418-1, QA418-4).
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
	// Once a new offer shows and focus is back on Add, both are brought into view: after the first
	// line on a phone, or under a list on a laptop, they'd sit below the fold (QA314-1). After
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
			if (event.key === null || event.key === salaryStorageKey) {
				const details = shownDetails();
				setShown(details);
				setTakeHome(shownTakeHome(details));
			}
			if (event.key !== null && event.key !== commitmentsStorageKey) return;
			const now = refresh();
			if (fromLink) return;
			const gone = (id: number) => !now.lines.some((line) => line.id === id);
			if (offer && gone(offer.loanId)) setOffer(null);
			if (sheet.at === "form" && sheet.line && gone(sheet.line.id)) {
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
	const onSave = (kind: Kind, line: Line | undefined, entry: Entry) => {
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
		else if (isFull({ ...now, lines: next })) setFocusTo(FULL_ID);
	};
	// Removing a loan takes its link to What you own with it: the item there stays, unlinked (#314).
	const onRemove = (line: Line) => {
		keep(current().lines.filter(({ id }) => id !== line.id));
		setOffer(null);
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};
	const onRemoveAll = () => {
		keep([]);
		setOffer(null);
		setFocusTo(ADD_ID);
	};
	const result = commitmentsAgainst(lines, takeHome, month);
	const full = isFull(fromLink ? { lines } : stored);
	const listed = lines.length > 0 || result.zakat !== null;
	const kinds = ccrisKinds([...result.groups.loans, ...result.groups.payments]);
	// The laptop card's names: each line's kind, with its own name (PM226-2). Salary's zakat isn't
	// a loan either.
	const named = (inGroup: readonly Line[]) =>
		inGroup.map((line) => CCRIS.card.line(line.kind, line.name));
	const names: Record<CcrisGroup, string[]> = {
		shows: named(kinds.groups.shows),
		mayNot: named(kinds.groups.mayNot),
		depends: named(kinds.groups.depends),
		notPart: [
			...named(kinds.groups.notPart),
			...(result.zakat !== null ? [LISTS.zakat.name] : []),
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
			<Hero leftAfter={result.leftAfter} takeHome={takeHome} />
		) : (
			<NoSalary />
		);
	const lists = (
		<div className="flex flex-col gap-6">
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
						counted={result.groups[group]}
						zakat={group === "payments" ? result.zakat : null}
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
					className="self-start"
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
			{/* biome-ignore lint/a11y/useSemanticElements: an <output> isn't announced reliably as a live region; role="status" is (as ResultFigure's). */}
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
		</div>
	);
	const measures = result.measures ? (
		<>
			<DsrCard measures={result.measures} />
			<NdiCard measures={result.measures} />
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
			{/* Below `lg`, one column: the top, the hero, the lists, then the cards; on phones it reads
			    hero, lists, summary, DSR, NDI, learn more (spec #205, layout). From `lg`, two columns
			    (spec #415, "Wider layout"): the top and the lists on the left; the hero on the right, in the
			    column that stays in view while it fits; DSR, NDI, the CCRIS card, learn more and the foot
			    under the lists. DSR and NDI stay out of the right column: with them it's ~1,300px tall
			    at 1440px and would never stick (#418 builder.md). Reading order follows the columns. */}
			<main
				className={columns.root({
					className: "mx-auto w-full page-width px-(--gutter-page) py-6",
				})}
			>
				{/* The lists keep their place in the tree at every width, so crossing `lg` (a window
				    resized, text zoomed) keeps what's open and focused in them (CR226-4); the hero and
				    the cards move. */}
				<div data-column="inputs" className={columns.inputs()}>
					{top}
					{wide ? null : hero}
					{lists}
				</div>
				{/* Always rendered: "Where to learn more" ends it whatever the figures (#227). */}
				{wide ? null : (
					<div className="flex flex-col gap-6">
						{measures}
						<LearnMore />
					</div>
				)}
				{wide ? null : foot}
				{wide ? <TwoColumnResult>{hero}</TwoColumnResult> : null}
				{wide ? (
					<div data-column="more" className={columns.more()}>
						{measures}
						{ccrisCard}
						<LearnMore />
						{foot}
					</div>
				) : null}
			</main>
			<SiteFooter />
			<CommitmentSheet
				sheet={sheet}
				zakatFromSalary={result.zakat !== null}
				onSheet={setSheet}
				onSave={onSave}
				onRemove={onRemove}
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
 * of three lines with each amount and its share of take-home. The bar is one image whose name gives
 * every figure; the legend repeats them as text. Then the rules line, naming the year (copy §2).
 */
function Hero({
	leftAfter,
	takeHome: { year, fromLink },
}: {
	leftAfter: LeftAfter;
	/** Its year names the rules; from a link, the line says so (#229). */
	takeHome: TakeHome;
}) {
	const { HERO } = useWords(COMMITMENTS_WORDS);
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
										<span aria-hidden="true" className="shrink-0">
											{"\u00a0·"}
										</span>
									</span>{" "}
									<span
										className="whitespace-nowrap"
										data-figure={`hero-${part}-share`}
										data-basis-points={shares[part]}
									>
										<span aria-hidden="true">{HERO.percent(shares[part])}</span>
										<span className="sr-only">{HERO.share(shares[part])}</span>
									</span>
								</span>
							</li>
						))}
					</ul>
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

/** A list's row, the same for a line and Salary's zakat so the two can't drift (CR221-6). */
const ROW =
	"flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";
/** A row's figure: beside the name while it fits, under it at large text. */
const FIGURE = "ms-auto min-w-0 py-2.5 tabular-nums wrap-anywhere";

/**
 * One group's card: its lines, each opening its form with its short facts under its name, Salary's
 * zakat when it's shown (other monthly payments only), and its total a month. A line past its last
 * month says so, isn't in the total, and offers Remove and "Still paying" (#223); a line with no end
 * entered 6 months ago or more, and a card with a statement 2 months old, carry a gentle note.
 */
function GroupList({
	group,
	counted,
	zakat,
	total,
	after,
	onEdit,
	onStillPaying,
	onRemove,
}: {
	group: Group;
	counted: readonly Counted[];
	/** Salary's zakat a month, read only, or null for none (#190). */
	zakat: Sen | null;
	total: Sen;
	/** Under the total: the CCRIS summary line, on phones, for loans and credit (#226). */
	after?: ReactNode;
	onEdit: (line: Line) => void;
	/** An ended line's "Still paying": its form, to give months or payments left again. */
	onStillPaying: (line: Line) => void;
	onRemove: (line: Line) => void;
}) {
	const { LISTS, KIND_NAMES, lineName } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const headingId = useId();
	// A line's short facts, joined into one line: the "·" stays on the line before it at any width.
	const factOf = ({ line, monthly, countdown, ended }: Counted) => {
		const counting = countdown !== null && !ended ? countdown : null;
		const facts = [
			line.kind === "card"
				? LISTS.facts.card(line.amount, line.statement)
				: null,
			line.kind === "bnpl" && counting ? LISTS.facts.bnpl(counting.left) : null,
			line.often === "yearly" ? LISTS.facts.yearly(line.amount, monthly) : null,
			line.interest === "flat" && line.flatRate !== undefined
				? LISTS.facts.flatRate(line.flatRate)
				: null,
			line.kind !== "bnpl" && counting
				? LISTS.facts.ends(counting.lastMonth)
				: null,
		].filter((fact) => fact !== null);
		return facts.length > 0 ? facts.join("\u00a0· ") : null;
	};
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
							const fact = factOf(each);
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
										{line.name ? (
											<span className="text-small text-content-secondary">
												{KIND_NAMES[line.kind]}
											</span>
										) : null}
										{fact ? (
											<span
												className="text-small text-content-secondary"
												data-fact={line.kind}
											>
												{fact}
											</span>
										) : null}
										{/* By its kind alone (#226); other monthly payments have none. */}
										<CcrisTagChip kind={line.kind} describedBy={nameId(line)} />
										{reminder ? (
											<span
												className="text-small text-content-secondary"
												data-reminder={reminder.kind}
											>
												{reminder.kind === "statement"
													? LISTS.reminders.statement(reminder.statement)
													: LISTS.reminders.stillSame(reminder.enteredIn)}
											</span>
										) : null}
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
							// Read only: it's Salary's, so it's changed there, never stored here (#190).
							<li id={ZAKAT_ROW_ID} data-kind="zakat" className={ROW}>
								<span className="flex min-w-0 flex-[1_1_12rem] flex-col items-start gap-1 pt-2.5">
									<span className="text-body">{LISTS.zakat.name}</span>
									<Link href={href("/salary")} className="text-small">
										{LISTS.zakat.link}
									</Link>
								</span>
								<span className={FIGURE} data-figure="zakat" data-sen={zakat}>
									{formatRinggit(zakat)}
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
	zakatFromSalary,
	onSheet,
	onSave,
	onRemove,
}: {
	sheet: Sheet;
	/** Salary's zakat is a line: "Zakat paid directly" isn't offered (#190). */
	zakatFromSalary: boolean;
	onSheet: (sheet: Sheet) => void;
	onSave: (kind: Kind, line: Line | undefined, entry: Entry) => void;
	onRemove: (line: Line) => void;
}) {
	const { PICKER, FORM } = useWords(COMMITMENTS_WORDS);
	const title =
		sheet.at === "form"
			? FORM.title[sheet.line ? "edit" : "add"](sheet.kind)
			: PICKER.title;
	return (
		<AddSheet
			isOpen={sheet.at !== "closed"}
			title={title}
			onClose={() => onSheet({ at: "closed" })}
		>
			{sheet.at === "pick" ? (
				<Picker
					from={sheet.from}
					onPick={(kind) => onSheet({ at: "form", kind })}
					onCancel={() => onSheet({ at: "closed" })}
				/>
			) : sheet.at === "form" ? (
				<CommitmentForm
					// A new form for each kind and line: its fields start from what's saved.
					key={`${sheet.kind}-${sheet.line?.id ?? "new"}`}
					kind={sheet.kind}
					line={sheet.line}
					stillPaying={sheet.stillPaying ?? false}
					zakatFromSalary={zakatFromSalary}
					onBack={() => onSheet({ at: "pick", from: sheet.kind })}
					onCancel={() => onSheet({ at: "closed" })}
					onSave={(entry) => onSave(sheet.kind, sheet.line, entry)}
					onRemove={onRemove}
				/>
			) : null}
		</AddSheet>
	);
}

/** "What kind of commitment?": the ten kinds in their two groups, each with its line. */
function Picker({
	from,
	onPick,
	onCancel,
}: {
	/** The kind whose form "Back" came from: it takes focus again. */
	from?: Kind;
	onPick: (kind: Kind) => void;
	onCancel: () => void;
}) {
	const { PICKER } = useWords(COMMITMENTS_WORDS);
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
										autoFocus={kind === from}
										onPick={onPick}
									/>
								</li>
							))}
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

function KindTile({
	kind,
	autoFocus,
	onPick,
}: {
	kind: Kind;
	autoFocus: boolean;
	onPick: (kind: Kind) => void;
}) {
	const { PICKER, KIND_NAMES } = useWords(COMMITMENTS_WORDS);
	const nameId = useId();
	const exampleId = useId();
	return (
		<RACButton
			className={pickTile()}
			autoFocus={autoFocus}
			aria-labelledby={nameId}
			aria-describedby={exampleId}
			data-kind={kind}
			onPress={() => onPick(kind)}
		>
			<PickTileBody icon={KIND_ICONS[kind]}>
				<span id={nameId} className="text-body font-semibold">
					{KIND_NAMES[kind]}
				</span>
				<span id={exampleId} className="text-small text-content-secondary">
					{PICKER.examples[kind]}
				</span>
			</PickTileBody>
		</RACButton>
	);
}

/**
 * A kind's form: its one required number first, then the details its kind asks for (#221: a
 * card's statement month, a BNPL plan's payments left and how often, how often insurance and other
 * regular payments are paid, and what an other payment is for), then an optional name. Editing,
 * the kind is fixed, Save reads "Save changes", and Remove asks inline before it removes (spec
 * #205, story 45: no pop-up, no timed undo).
 */
function CommitmentForm({
	kind,
	line,
	stillPaying,
	zakatFromSalary,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: Kind;
	/** The line being edited; none when adding. */
	line?: Line;
	/**
	 * An ended line, to give months or payments left again (#223): the loan details start open, and
	 * focus starts on months left, or payments left for a plan (QA223-4).
	 */
	stillPaying: boolean;
	/** Salary's zakat is a line: "Zakat paid directly" isn't offered (#190). */
	zakatFromSalary: boolean;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: Entry) => void;
	onRemove: (line: Line) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const [amount, setAmount] = useState<Sen | null>(line?.amount ?? null);
	const [name, setName] = useState(line?.name ?? "");
	const oftenChoices = OFTEN_CHOICES[kind];
	const [often, setOften] = useState<Often>(line?.often ?? "monthly");
	// The months a statement can be from: the last year's, and an older one already saved.
	const [months] = useState(() => {
		const recent = previousMonths(thisMonth(), STATEMENT_MONTHS);
		return line?.statement && !recent.includes(line.statement)
			? [...recent, line.statement]
			: recent;
	});
	const [statement, setStatement] = useState(line?.statement ?? months[0]);
	const [paymentsLeft, setPaymentsLeft] = useState<number | null>(
		line?.paymentsLeft ?? null,
	);
	const [purpose, setPurpose] = useState<Purpose | null>(line?.purpose ?? null);
	// #222: how interest is charged, On the balance unless the person chose otherwise, and never
	// switched for them; the loan details, closed unless the line has some.
	const asksInterest = isInterestKind(kind);
	const hasDetails = DETAIL_KINDS.includes(kind);
	const [interest, setInterest] = useState<Interest>(
		line?.interest ?? "balance",
	);
	const [flatRate, setFlatRate] = useState<number | null>(
		line?.flatRate ?? null,
	);
	const [agreementMonths, setAgreementMonths] = useState<number | null>(
		line?.agreementMonths ?? null,
	);
	const [monthsLeft, setMonthsLeft] = useState<number | null>(
		line?.monthsLeft ?? null,
	);
	const [owed, setOwed] = useState<Sen | null>(line?.owed ?? null);
	const [contract, setContract] = useState<Contract | null>(
		line?.contract ?? null,
	);
	const [lender, setLender] = useState<Lender | null>(line?.lender ?? null);
	const [detailsOpen, setDetailsOpen] = useState(
		stillPaying ||
			line?.monthsLeft !== undefined ||
			line?.owed !== undefined ||
			line?.contract !== undefined ||
			line?.lender !== undefined,
	);
	// Zakat paid directly is offered unless Salary's zakat is the line, but a line that's already
	// zakat keeps its choice.
	const purposes = PURPOSES.filter(
		(each) => each !== "zakat" || !zakatFromSalary || line?.purpose === "zakat",
	);
	// Errors show once Save is pressed, then follow the field as it's typed in.
	const [tried, setTried] = useState(false);
	const problem = amountProblem(amount);
	const leftProblem =
		kind === "bnpl" ? paymentsLeftProblem(paymentsLeft) : null;
	// The optional numbers are checked only once given; each kind checks only its own.
	const flat = asksInterest && interest === "flat";
	const rateProblem =
		flat && flatRate !== null ? flatRateProblem(flatRate) : null;
	const termProblem =
		flat && agreementMonths !== null ? monthsProblem(agreementMonths) : null;
	const monthsLeftProblem =
		hasDetails && monthsLeft !== null ? monthsProblem(monthsLeft) : null;
	// Both months given: what's left of the agreement can't be more than the whole of it (#437).
	// Months left's own range error comes first, in `monthsLeftError`.
	const overAgreement =
		flat &&
		termProblem === null &&
		monthsLeft !== null &&
		agreementMonths !== null &&
		monthsLeft > agreementMonths;
	const monthsLeftError =
		monthsLeftProblem !== null
			? FORM.errors.monthsLeft
			: overAgreement
				? FORM.errors.monthsOverAgreement(agreementMonths)
				: null;
	const owedWrong = hasDetails && owed !== null ? owedProblem(owed) : null;
	// About how much a flat rate is a year on the balance, once the rate and its months are given.
	// A rate that can be saved, with no months yet, says they're needed to work it out (#453).
	const onBalance =
		!flat || flatRate === null || rateProblem !== null
			? ""
			: agreementMonths === null
				? FORM.interest.monthsNeeded
				: termProblem === null
					? FORM.interest.onBalance(
							flatToBalanceRate(flatRate, agreementMonths),
						)
					: "";
	// Both a monthly amount and an amount still owed: the monthly one is counted.
	const bothGiven =
		owed !== null && owedWrong === null ? FORM.details.bothGiven : "";
	// More owed than the monthly amount pays in the months left (#437): a note, never a block, as a
	// balloon, step-up or interest-only loan can show this. Each figure only once it can be saved.
	const monthly =
		hasDetails && amount !== null && problem === null
			? monthlyAmount({ kind, amount, often })
			: null;
	const owedOver =
		monthly !== null &&
		owed !== null &&
		owedWrong === null &&
		monthsLeft !== null &&
		monthsLeftProblem === null &&
		owed > monthly * monthsLeft
			? FORM.details.owedOverPayments(monthly, monthsLeft, owed)
			: "";
	const hint = (FORM.hint as Partial<Record<Kind, string>>)[kind];
	// What a payment that isn't monthly counts a month, as it's typed: a BNPL plan's with its
	// payments left, once they can be saved (#446).
	const countedAs =
		often !== "monthly" && problem === null && amount !== null
			? FORM.countedAs(
					monthlyAmount({
						kind,
						amount,
						often,
						paymentsLeft:
							leftProblem === null ? (paymentsLeft ?? undefined) : undefined,
					}),
				)
			: "";
	// Both ways into the form, from the picker and from a line, start at the number: after the
	// sheet has placed its own focus, which it does as it opens. An ended line's starts at what's
	// asked again: months left, or a plan's payments left (QA223-4).
	const firstId = !stillPaying
		? AMOUNT_ID
		: kind === "bnpl"
			? PAYMENTS_LEFT_ID
			: MONTHS_LEFT_ID;
	useFocusOnOpen(firstId);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		// Each field that can't be saved, in the form's order.
		const toFix = (
			[
				[problem, AMOUNT_ID],
				[leftProblem, PAYMENTS_LEFT_ID],
				[rateProblem, FLAT_RATE_ID],
				[termProblem, AGREEMENT_MONTHS_ID],
				[monthsLeftError, MONTHS_LEFT_ID],
				[owedWrong, OWED_ID],
			] satisfies [string | null, string][]
		).flatMap(([wrong, id]) => (wrong === null ? [] : [id]));
		if (toFix.length === 0 && amount !== null)
			onSave({
				amount,
				name: cleanName(name),
				...(oftenChoices ? { often } : {}),
				...(kind === "card" ? { statement } : {}),
				...(kind === "bnpl" && paymentsLeft !== null ? { paymentsLeft } : {}),
				...(kind === "otherPayment" && purpose ? { purpose } : {}),
				...(asksInterest ? { interest } : {}),
				...(flat && flatRate !== null ? { flatRate } : {}),
				...(flat && agreementMonths !== null ? { agreementMonths } : {}),
				...(hasDetails && monthsLeft !== null ? { monthsLeft } : {}),
				...(hasDetails && owed !== null ? { owed } : {}),
				...(hasDetails && contract ? { contract } : {}),
				...(kind === "otherLoan" && lender ? { lender } : {}),
			});
		else {
			setTried(true);
			const [first] = toFix;
			// A detail to fix opens the details, if they were closed, so its error shows even when an
			// earlier field takes focus (QA222-1). Focus goes to the first, after they've opened.
			if (monthsLeftError !== null || owedWrong !== null) setDetailsOpen(true);
			if (first === MONTHS_LEFT_ID || first === OWED_ID)
				requestAnimationFrame(() => document.getElementById(first)?.focus());
			else document.getElementById(first)?.focus();
		}
	};
	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{line ? (
				<p className="text-small text-content-secondary">{FORM.kindFixed}</p>
			) : (
				<Button
					variant="tertiary"
					aria-label={FORM.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			)}
			<div className="flex flex-col gap-2">
				<MoneyField
					id={AMOUNT_ID}
					name={LINK_KEY[kind]}
					label={FORM.amount[kind]}
					description={hint}
					defaultValue={line?.amount}
					maxValue={AMOUNT_MAX}
					onLiveChange={setAmount}
					onChange={setAmount}
					isInvalid={tried && problem !== null}
					errorMessage={problem === null ? undefined : FORM.errors[problem]}
					className="max-w-sm"
				/>
				{kind === "card" ? (
					<p className="text-small text-content-secondary">{FORM.cardSource}</p>
				) : null}
			</div>
			{kind === "card" ? (
				<Select
					id={STATEMENT_ID}
					label={FORM.statement}
					placeholder={CONTROLS.choose}
					selectedKey={statement}
					onSelectionChange={(key) => {
						if (typeof key === "string") setStatement(key);
					}}
					className="max-w-sm"
				>
					{months.map((month) => (
						<SelectItem key={month} id={month}>
							{FORM.month(month)}
						</SelectItem>
					))}
				</Select>
			) : null}
			{kind === "bnpl" ? (
				<NumberField
					id={PAYMENTS_LEFT_ID}
					label={FORM.paymentsLeft}
					formatOptions={{ maximumFractionDigits: 0 }}
					minValue={0}
					defaultValue={line?.paymentsLeft}
					onLiveChange={setPaymentsLeft}
					onChange={(n) => setPaymentsLeft(Number.isNaN(n) ? null : n)}
					isInvalid={tried && leftProblem !== null}
					errorMessage={
						leftProblem === null ? undefined : FORM.errors.paymentsLeft
					}
					className="max-w-sm"
				/>
			) : null}
			{oftenChoices ? (
				<div className="flex flex-col">
					<RadioGroup
						id={OFTEN_ID}
						label={FORM.often.label}
						value={often}
						onChange={(value) => setOften(value as Often)}
					>
						{oftenChoices.map((choice) => (
							<Radio key={choice} value={choice}>
								{kind === "bnpl"
									? FORM.often.bnpl[choice as "monthly" | "fortnightly"]
									: FORM.often.yearly[choice as "monthly" | "yearly"]}
							</Radio>
						))}
					</RadioGroup>
					{/* Heard as it changes, while the amount is typed or how often is chosen. Kept in the
					    page while empty, so it's heard when it fills, but with no gap (PM221-3). */}
					<p
						aria-live="polite"
						className="mt-2 text-small text-content-secondary empty:mt-0"
						data-figure="counted-as"
					>
						{countedAs}
					</p>
				</div>
			) : null}
			{kind === "otherPayment" ? (
				<Select
					id={PURPOSE_ID}
					label={FORM.purpose.label}
					placeholder={CONTROLS.choose}
					selectedKey={purpose}
					onSelectionChange={(key) => {
						if (typeof key === "string") setPurpose(key as Purpose);
					}}
					className="max-w-sm"
				>
					{purposes.map((each) => (
						<SelectItem key={each} id={each}>
							{FORM.purpose.names[each]}
						</SelectItem>
					))}
				</Select>
			) : null}
			{isInterestKind(kind) ? (
				<InterestChoice
					kind={kind}
					interest={interest}
					onInterest={setInterest}
					flatRate={flatRate}
					agreementMonths={agreementMonths}
					tried={tried}
					rateProblem={rateProblem}
					termProblem={termProblem}
					onFlatRate={setFlatRate}
					onAgreementMonths={setAgreementMonths}
					onBalance={onBalance}
				/>
			) : null}
			{hasDetails ? (
				<Disclosure
					title={FORM.details.toggle}
					isExpanded={detailsOpen}
					onExpandedChange={setDetailsOpen}
				>
					{/* Only while open: a closed panel's fields would still be in the page, hidden but
					    focusable to some browsers (axe's aria-hidden-focus). What's typed is kept here, so
					    closing and opening again loses nothing. */}
					{detailsOpen ? (
						<div className="flex flex-col gap-4 pt-1 text-body text-content-primary">
							<p className="text-small text-content-secondary">
								{FORM.details.note}
							</p>
							<NumberField
								id={MONTHS_LEFT_ID}
								label={FORM.details.monthsLeft}
								description={FORM.details.monthsLeftHint}
								formatOptions={{ maximumFractionDigits: 0 }}
								minValue={0}
								defaultValue={monthsLeft ?? undefined}
								onLiveChange={setMonthsLeft}
								onChange={(n) => setMonthsLeft(Number.isNaN(n) ? null : n)}
								isInvalid={tried && monthsLeftError !== null}
								errorMessage={monthsLeftError ?? undefined}
								className="max-w-sm"
							/>
							<div className="flex flex-col">
								<MoneyField
									id={OWED_ID}
									label={FORM.details.owed}
									defaultValue={owed ?? undefined}
									maxValue={OWED_MAX}
									onLiveChange={setOwed}
									onChange={setOwed}
									isInvalid={tried && owedWrong !== null}
									errorMessage={
										owedWrong === null ? undefined : FORM.errors[owedWrong]
									}
									className="max-w-sm"
								/>
								{/* Heard as it fills, as the amount still owed is typed. */}
								<p
									aria-live="polite"
									className="mt-2 text-small text-content-secondary empty:mt-0"
									data-note="both-given"
								>
									{bothGiven}
								</p>
								<p
									aria-live="polite"
									className="mt-2 text-small text-content-secondary empty:mt-0"
									data-note="owed-over"
								>
									{owedOver}
								</p>
							</div>
							<RadioGroup
								id={CONTRACT_ID}
								label={FORM.details.contract.label}
								value={contract}
								onChange={(value) => setContract(value as Contract)}
							>
								{CONTRACTS.map((each) => (
									<Radio key={each} value={each}>
										{/* "Konvensional" is wider than a 320px phone's panel at 200% text. */}
										<span className="wrap-anywhere">
											{FORM.details.contract.names[each]}
										</span>
									</Radio>
								))}
							</RadioGroup>
							{kind === "otherLoan" ? (
								<Select
									id={LENDER_ID}
									label={FORM.details.lender.label}
									placeholder={CONTROLS.choose}
									selectedKey={lender}
									onSelectionChange={(key) => {
										if (typeof key === "string") setLender(key as Lender);
									}}
									className="max-w-sm"
								>
									{LENDERS.map((each) => (
										<SelectItem key={each} id={each}>
											{FORM.details.lender.names[each]}
										</SelectItem>
									))}
								</Select>
							) : null}
						</div>
					) : null}
				</Disclosure>
			) : null}
			<TextField
				id={NAME_ID}
				label={FORM.name}
				description={FORM.nameHint[kind]}
				value={name}
				// Leading spaces don't count towards the limit, typed or pasted (QA218-2).
				onChange={(typed) => setName(typed.trimStart().slice(0, NAME_MAX))}
				className="max-w-sm"
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{line ? FORM.saveEdit : FORM.saveAdd}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{FORM.cancel}
				</Button>
			</div>
			{line ? <RemoveLine line={line} onRemove={onRemove} /> : null}
		</form>
	);
}

/**
 * "How is interest charged?" for car and personal loans (#222, copy §5.2): On the balance or Flat
 * rate, each with its plain line, as the person chooses, never switched for them. A car loan on
 * the balance carries the hint that older agreements were usually flat rate. A flat rate asks its
 * rate and the months it's spread over, both optional, and says about how much that is a year on
 * the balance. "What's the difference?" opens the worked example and links the full guide (#225).
 */
function InterestChoice({
	kind,
	interest,
	onInterest,
	flatRate,
	agreementMonths,
	tried,
	rateProblem,
	termProblem,
	onFlatRate,
	onAgreementMonths,
	onBalance,
}: {
	kind: InterestKind;
	interest: Interest;
	onInterest: (interest: Interest) => void;
	/**
	 * The flat rate and its months as last typed, or saved: the fields start from them when Flat
	 * rate is chosen again.
	 */
	flatRate: number | null;
	agreementMonths: number | null;
	tried: boolean;
	rateProblem: "range" | null;
	termProblem: "range" | null;
	onFlatRate: (bp: number | null) => void;
	onAgreementMonths: (months: number | null) => void;
	/**
	 * "That's about … a year on the balance.", that the months are needed while a rate is given
	 * without them (#453), or "".
	 */
	onBalance: string;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const href = usePageHref();
	const [differenceOpen, setDifferenceOpen] = useState(false);
	const baseId = useId();
	// A rate as typed, 0.03 for 3%, in hundredths of a percent.
	const toBasisPoints = (n: number | null) =>
		n === null || Number.isNaN(n) ? null : Math.round(n * 10_000);
	return (
		<>
			<RadioGroup
				id={INTEREST_ID}
				label={FORM.interest.label}
				description={
					kind === "car" && interest === "balance"
						? FORM.interest.olderCar
						: undefined
				}
				value={interest}
				onChange={(value) => onInterest(value as Interest)}
			>
				{INTEREST_METHODS.map((method) => (
					<Radio
						key={method}
						value={method}
						aria-labelledby={`${baseId}-${method}`}
						aria-describedby={`${baseId}-${method}-line`}
						// The circle stays by the option's name when its line wraps under it.
						className="items-start py-2 [&>span:first-child]:mt-0.5"
					>
						<span className="flex min-w-0 flex-col wrap-anywhere">
							<span id={`${baseId}-${method}`}>
								{FORM.interest.names[method]}
							</span>
							<span
								id={`${baseId}-${method}-line`}
								className="text-small text-content-secondary"
							>
								{FORM.interest.lines[kind][method]}
							</span>
						</span>
					</Radio>
				))}
			</RadioGroup>
			{interest === "flat" ? (
				<div className="flex flex-col gap-4">
					<NumberField
						id={FLAT_RATE_ID}
						label={FORM.interest.flatRate}
						formatOptions={{
							style: "percent",
							minimumFractionDigits: 2,
							maximumFractionDigits: 2,
						}}
						minValue={0}
						defaultValue={flatRate === null ? undefined : flatRate / 10_000}
						onLiveChange={(n) => onFlatRate(toBasisPoints(n))}
						onChange={(n) => onFlatRate(toBasisPoints(n))}
						isInvalid={tried && rateProblem !== null}
						errorMessage={
							rateProblem === null ? undefined : FORM.errors.flatRate
						}
						className="max-w-sm"
					/>
					<div className="flex flex-col">
						<NumberField
							id={AGREEMENT_MONTHS_ID}
							label={FORM.interest.agreementMonths}
							formatOptions={{ maximumFractionDigits: 0 }}
							minValue={0}
							defaultValue={agreementMonths ?? undefined}
							onLiveChange={onAgreementMonths}
							onChange={(n) => onAgreementMonths(Number.isNaN(n) ? null : n)}
							isInvalid={tried && termProblem !== null}
							errorMessage={
								termProblem === null ? undefined : FORM.errors.agreementMonths
							}
							className="max-w-sm"
						/>
						{/* Heard as it changes, while the rate and its months are typed. */}
						<p
							aria-live="polite"
							className="mt-2 text-small text-content-secondary empty:mt-0"
							data-figure="on-balance"
						>
							{onBalance}
						</p>
					</div>
				</div>
			) : null}
			<Disclosure
				title={FORM.interest.difference}
				isExpanded={differenceOpen}
				onExpandedChange={setDifferenceOpen}
			>
				<div className="flex flex-col gap-2">
					<p>{FORM.interest.example}</p>
					{/* The full guide (#225), in a new tab: the form stays as typed in this one. Only while
					    open, as the details' fields: a closed panel's link would be hidden but focusable
					    to some browsers (axe's aria-hidden-focus). */}
					{differenceOpen ? (
						<p>
							<Link
								id={INTEREST_GUIDE_ID}
								href={href(INTEREST_GUIDE)}
								target="_blank"
								newTabLabel={CONTROLS.newTab}
							>
								{FORM.interest.guide}
							</Link>
						</p>
					) : null}
				</div>
			</Disclosure>
		</>
	);
}

/**
 * Under a line's "Remove {line}?", read as it opens (#437): its Tax relief answer goes with it, and
 * the item on What you own it's linked to stays, unlinked. Only the parts that apply.
 */
function removeLines(
	words: {
		tax: string;
		own: (kind: "property" | "vehicle", name: string) => string;
	},
	line: Line,
): string[] {
	const { tax, own } = removeNotes(line);
	return [
		...(tax ? [words.tax] : []),
		...(own ? [words.own(own.kind, own.name)] : []),
	];
}

/** "Remove this commitment", then the inline question with Remove and Keep. */
function RemoveLine({
	line,
	onRemove,
}: {
	line: Line;
	onRemove: (line: Line) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	return (
		<div className="border-t border-line-neutral pt-4">
			<InlineConfirm
				question={FORM.removeConfirm(line.kind, line.name)}
				notes={() => removeLines(FORM.removeGoes, line)}
				yes={FORM.removeYes}
				keep={FORM.removeKeep}
				onYes={() => onRemove(line)}
				trigger={(ask) => (
					<Button variant="tertiary" className="px-0" {...ask}>
						{FORM.remove}
					</Button>
				)}
			/>
		</div>
	);
}

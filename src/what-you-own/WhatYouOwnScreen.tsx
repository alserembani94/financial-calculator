import { useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Button as RACButton, Link as RACLink } from "react-aria-components";
import type { Line } from "#/commitments";
import {
	commitmentsStorageKey,
	linkAsset,
	loadCommitments,
	unlinkAsset,
} from "#/commitments/storage";
import { commitmentsAgainst, shownTakeHome } from "#/commitments/take-home";
import { useShownCommitments } from "#/commitments/useShownCommitments";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import {
	Button,
	buttonStyles,
	Card,
	Disclosure,
	formatRinggit,
	Link,
	MoneyField,
	NumberField,
	ownLineLink,
	Radio,
	RadioGroup,
	ResultFigure,
	type Sen,
	SourceNote,
	TextField,
	Wordmark,
} from "#/design-system";
import { watchFits } from "#/design-system/lib/fits-window";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { UnsavedBand } from "#/prefill/UnsavedBand";
import {
	type Arrival,
	dropUnsaved,
	editUnsavedOwn,
	readUnsaved,
	saveUnsaved,
} from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import { DATA_SOURCES, type Savings } from "#/projection";
import { oldestChecked, SCHEME_RECORDS } from "#/projection/schemes";
import { shownDetails } from "#/salary/shown";
import { salaryStorageKey } from "#/salary/storage";
import { simulatorStorageKey } from "#/simulator/storage";
import { cleanName, NAME_MAX, thisMonth } from "#/site/device-list";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { EDIT_HASH, SiteHeader } from "#/site/SiteHeader";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import {
	AddSheet,
	PickList,
	PickTileBody,
	pickTile,
	useFocusAfterClose,
	useFocusOnOpen,
} from "#/site/sheet/sheet";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "./break-after-commas";
import {
	ACCESS_ORDER,
	type AccessGroup,
	afterLoan,
	countedValue,
	LOAN_KIND,
	linkedLoan,
	loanOwed,
	type WhatYouOwn,
	whatYouOwn,
} from "./calculate";
import { EDIT_CLASS, EPF_EDIT_ID, EpfForm, EpfRow } from "./EpfForm";
import { EPF_HASH, editHashId } from "./epf";
import { loadOwn, savedAge, saveEpf, syncAfter } from "./epf-store";
import {
	AsAtFields,
	AsAtLine,
	CurrentLines,
	MONTH_ID,
	maturityYears,
	NO_MONTH,
	ROW,
	withFigures,
	YEAR_ID,
	YearAmountField,
	yearsFor,
} from "./form-parts";
import { linkFigure, shownItems } from "./from-link";
import { dropHeldLoan, heldLoan } from "./from-loan";
import {
	asAtProblem,
	depositMonthsProblem,
	type Entry,
	type EpfItem,
	edited,
	type FormKind,
	type Item,
	isEpfItem,
	isOwnRateKind,
	isPaidInKind,
	isShareKind,
	isTakenOutKind,
	isThing,
	isUnitsKind,
	type Kind,
	ownRateProblem,
	PICKER_GROUPS,
	PICKER_ORDER,
	pickerGroupOf,
	rateProblem,
	SHARE_FULL,
	type ShareKind,
	type UnitsKind,
	VALUE_MAX,
	valueMin,
	valueProblem,
	yearAmountProblem,
} from "./index";
import { KindNote } from "./KindNote";
import { KIND_ICONS } from "./kind-icons";
import { type Measures, measures } from "./measures";
import { ProjectionLines } from "./ProjectionLines";
import {
	type EntryProjection,
	entryProjection,
	epfYearly,
	type ProjectionSettings,
	projectionYears,
	savedSettings,
	withEpfAge,
} from "./projections";
import { ClassBField, OWN_RATE_ID, OwnRateField } from "./RateFields";
import { HOUSEHOLD_RATIOS } from "./sources";
import {
	epfItemIn,
	isFull,
	type Loaded,
	loadWhatYouOwn,
	nextId,
	saveWhatYouOwn,
	whatYouOwnStorageKey,
} from "./storage";
import {
	formatSen,
	formatShare,
	isDecimal,
	readShare,
	readUnits,
} from "./units";
import { WHAT_YOU_OWN_WORDS } from "./words";

/**
 * What the sheet shows: nothing, the picker (back from `from`'s form), a kind's form, or EPF's
 * (from the picker, with Back, or from its row or Your map, without).
 */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Kind }
	| {
			at: "form";
			kind: FormKind;
			item?: Item;
			/** A new property's or vehicle's loan, from Commitments' offer (#314): linked as it opens. */
			loanId?: number;
			/**
			 * Opened by the Simulator's "Edit on What you own" (`#edit-3`, #318), not by a button
			 * here: on close, focus goes to the entry's Edit (CR318-3).
			 */
			fromHash?: true;
	  }
	| { at: "epf"; picked: boolean };

/** The form's fields' fixed ids: one form shows at a time, so they're never repeated. */
const NAME_ID = "own-name";
const VALUE_ID = "own-value";
/** A units item's fields, and their help (#310). */
const UNITS_ID = "own-units";
const PRICE_ID = "own-price";
const UNITS_HELP_ID = "own-units-help";
/** A property's or vehicle's share and loan (#314). */
const SHARE_ID = "own-share";
const LOAN_ID = "own-loan";
/** A fixed deposit's rate and months, and the year's amounts paid in and taken out (#315). */
const RATE_ID = "own-rate";
const PLACED_MONTH_ID = "own-placed-month";
const PLACED_YEAR_ID = "own-placed-year";
const MATURITY_MONTH_ID = "own-maturity-month";
const MATURITY_YEAR_ID = "own-maturity-year";
const PAID_ID = "own-paid";
const TAKEN_ID = "own-taken";
/** The loan choice's "No loan". */
const NO_LOAN = "none";
/**
 * The most characters units or a price take, typed or pasted (CR310-4): "RM 99,999,999,999.9999"
 * with room for spaces. Any product of two numbers that long is past an item's most already.
 */
const DECIMAL_TYPED_MAX = 24;
/**
 * "Add what you own", or the message in its place once the list is full: whichever shows takes
 * focus when the sheet closes and the button that opened it is gone.
 */
const ADD_ID = "own-add";
const FULL_ID = "own-full";
const FOCUS_FALLBACKS = [ADD_ID, FULL_ID] as const;
/**
 * The loans on Commitments a property or vehicle can be linked to (#314): its own loan kind's, in
 * the order added, but for those linked to another item on the list. A loan linked to an item
 * that's gone (removed in another tab, say) is free: an item's id is never given again.
 */
const loansFor = (
	kind: ShareKind,
	lines: readonly Line[],
	items: readonly Item[],
	item?: Item,
) =>
	lines.filter(
		(line) =>
			line.kind === LOAN_KIND[kind] &&
			(line.assetId === undefined ||
				line.assetId === item?.id ||
				!items.some(({ id }) => id === line.assetId)),
	);
/** An item's row, by its id: unique in the list (#206). */
const rowId = (item: Item) => `own-${item.id}`;
/** An item's Edit button. */
const editId = (item: Item) => `own-${item.id}-edit`;

/**
 * What you own (spec #306, #307): what the person owns, added by kind through a sheet, as
 * Commitments' lines are (#288.6), listed under the picker's three groups, each with its value, its
 * "as at" month and Edit, and saved in its own record on this device. It needs no salary.
 *
 * Layout A from the prototype (#284): on phones one column, the top, net worth, the split by when
 * money can be used, then the list and what's owed; from `lg`, the list and what's owed on the
 * left and the results on the right, as Commitments puts its hero. On a laptop the net worth card
 * alone stays in view while the list scrolls (#284, 2), when it fits the window; the split scrolls
 * under it. "Against your commitments" and "How it's worked out" follow it there (#313).
 *
 * What's owed is read from Commitments, as every page shows it (`useShownCommitments`): never
 * entered here (#276, 5).
 *
 * The picker shows all 14 kinds. Unit trusts, shares and gold take units and a price a unit (#310);
 * EPF (#311) has its own form (./EpfForm.tsx): it's always listed, and the picker offers it until
 * it's entered.
 */
export function WhatYouOwnScreen() {
	// A prefilled link read in this tab starts the page over, with what it brought (#320).
	const { arrival, count } = useLinkArrival();
	return <WhatYouOwnPage key={count} arrival={arrival} />;
}

/**
 * The page, started over for each prefilled link read in the tab (#320): the band under the
 * header, as on Commitments. The link's items show in place of the saved list, and its EPF item in
 * place of the saved one, unsaved: edits change them, never what's saved, until Save (or Replace)
 * or Discard. A link without What you own keys leaves the saved list showing.
 */
function WhatYouOwnPage({ arrival }: { arrival: Arrival }) {
	const { PAGE } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	// Commitments' lines as every page shows them: a link's while they show unsaved in this tab,
	// else what's saved (#229).
	const commitments = useShownCommitments();
	const { lines, fromLink, reload, replacingCommitments } = commitments;
	// Everything the link brought, for the band and What you own's part (#320); null once saved or
	// discarded, or with no link.
	const [link, setLink] = useState(readUnsaved);
	// The Details shown: whether a link's would replace saved ones.
	const [details, setDetails] = useState(shownDetails);
	// This month, as the page opens: a loan past its last month owes nothing more (#223).
	const [month] = useState(thisMonth);
	// Your map's figure, if an older build saved one in Salary's record since, is carried into EPF
	// first, and the figure written through there (#311).
	const [loaded, setLoaded] = useState(loadOwn);
	const { blocked } = loaded;
	// The list shown: the link's items and EPF in place of the saved ones, while they show (#320).
	const own = link?.own ?? null;
	const listFromLink = own?.items != null;
	const items = shownItems(loaded.items, own);
	const shownLoaded: Loaded = listFromLink
		? { ...loaded, items, unread: 0 }
		: loaded;
	// The age saved with Salary's details picks EPF's accounts; without one, EPF's form asks (#311).
	const [age, setAge] = useState(savedAge);
	// What projections read from Salary's saved details: the age, the salary for EPF's contributions,
	// EPF's dividend record; the Simulator's retirement age (60 until changed there, #317) and
	// Petawang's inflation average (#316).
	const [settings, setSettings] = useState(savedSettings);
	// This year's take-home for the measures (#313), as Commitments and Your map read it
	// (`shownTakeHome`, #229): a prefilled link's unsaved details while this tab has them, else the
	// saved salary; none without either. So commitments a month, Salary's zakat among them, are the
	// figure Commitments shows (CR313-1, QA313-1). Read again when Salary's record changes.
	const [takeHome, setTakeHome] = useState(() => shownTakeHome());
	// From Your map's "Edit on What you own" (`#edit-epf`): EPF's form open. Read once, as the page
	// arrives, then the hash goes, as Salary's `#edit` does (CR121-2). `warn: false` and the
	// window's address are only for unit tests with no router.
	const router = useRouter({ warn: false });
	const [askedHash] = useState(
		() => (router ? router.history.location : window.location).hash,
	);
	const askedEpf = askedHash === EPF_HASH;
	// From the Simulator's "Edit on What you own" (`#edit-3`, #318): that entry's form open, read
	// once as EPF's is, while the entry is on the list; the hash goes either way.
	const askedId = editHashId(askedHash);
	const [askedItem] = useState(() =>
		askedId === null
			? null
			: (items.find(
					(item): item is Item & { kind: FormKind } =>
						item.id === askedId && item.kind !== "epf",
				) ?? null),
	);
	// The loans on Commitments as saved, which a property or vehicle is linked to (#314): the link is
	// kept there, on the loan. Saved ones only, even while a link's lines show unsaved (#229): they
	// aren't kept, so nothing can be linked to them.
	const [commitmentsKept, setCommitmentsKept] = useState(loadCommitments);
	const loans = commitmentsKept.lines;
	// A link is written only to a record read whole (`linkAsset`): with a line this build can't
	// read, the form says so in place of the choice, which wouldn't stick (CR314-4).
	const linkable = commitmentsKept.unreadable !== true;
	// From Commitments' offer (#314): a new house or car loan handed over in this tab, for a new
	// property or vehicle linked to it. Taken once, as the page arrives, while the loan is there and
	// free, and the list isn't full; dropped either way, below.
	const [fromLoan] = useState(() => {
		const held = heldLoan();
		if (
			!held ||
			askedEpf ||
			askedItem ||
			listFromLink ||
			isFull(loaded) ||
			!linkable
		)
			return null;
		const free = loansFor(held.kind, loans, items);
		return free.some(({ id }) => id === held.loanId) ? held : null;
	});
	const [sheet, setSheet] = useState<Sheet>(
		askedEpf
			? { at: "epf", picked: false }
			: askedItem
				? { at: "form", kind: askedItem.kind, item: askedItem, fromHash: true }
				: fromLoan
					? { at: "form", kind: fromLoan.kind, loanId: fromLoan.loanId }
					: { at: "closed" },
	);
	useEffect(() => {
		dropHeldLoan();
	}, []);
	const clearsHash = askedEpf || askedId !== null;
	useEffect(() => {
		if (!clearsHash) return;
		if (router) {
			const { pathname, search } = router.history.location;
			void router.navigate({
				href: `${pathname}${search}`,
				replace: true,
				resetScroll: false,
			});
		} else
			window.history.replaceState(
				window.history.state,
				"",
				`${window.location.pathname}${window.location.search}`,
			);
	}, [clearsHash, router]);
	// Where focus goes once the sheet has closed, when what opened it is gone: Add once a removed
	// item's row is gone, or the message once the list fills and Add is gone.
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);

	// Another tab changed the list, or Clear saved details cleared it (CR307-2, QA307-2): show
	// what's kept now. An item's open form closes if the item is gone, with focus on Add; a new
	// item's form stays open, with what's typed, and Save adds it to the list as it is then.
	// Commitments changed in another tab: what's owed follows, unless a link's lines show here,
	// unsaved, which don't read what's saved (#312). A `null` key is all of storage cleared.
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			if (event.key === null || event.key === commitmentsStorageKey) {
				if (!fromLink) reload();
				// The links follow what's saved, a link's lines showing or not (#314).
				setCommitmentsKept(loadCommitments());
			}
			// Salary's record holds the age, and Your map's figure from a link's Save (#311).
			// The Simulator's record holds the retirement age projections use (#317).
			if (event.key === simulatorStorageKey) {
				setSettings(savedSettings());
				return;
			}
			if (
				event.key !== null &&
				event.key !== whatYouOwnStorageKey &&
				event.key !== salaryStorageKey
			)
				return;
			syncAfter(event);
			const now = loadWhatYouOwn();
			setLoaded(now);
			setAge(savedAge());
			setSettings(savedSettings());
			setTakeHome(shownTakeHome());
			const open = sheet.at === "form" ? sheet.item : undefined;
			// The list shown: a link's entries stay while it shows (#320).
			const shownNow = shownItems(now.items, readUnsaved()?.own);
			if (open && !shownNow.some(({ id }) => id === open.id)) {
				setSheet({ at: "closed" });
				setFocusTo(ADD_ID);
			}
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, [sheet, setFocusTo, fromLink, reload]);

	/**
	 * Saves a change to the list as it's kept now, read again first, so a save never brings back
	 * what another tab removed or Clear saved details cleared, nor loses what another tab added.
	 */
	const change = (edit: (now: Loaded) => Item[]) => {
		if (listFromLink) {
			const next = edit(shownLoaded).filter((item) => !isEpfItem(item));
			editUnsavedOwn({ items: next });
			setLink(readUnsaved());
			return { ...shownLoaded, blocked: false };
		}
		const now = loadWhatYouOwn();
		const next = edit(now);
		const after = { ...now, items: next, blocked: !saveWhatYouOwn(next) };
		setLoaded(after);
		return after;
	};
	/**
	 * A kind's form saved: the item as the form holds it, in its place, or added. A property's or
	 * vehicle's loan (`loan`: a loan's id, or null for "No loan"; undefined for kinds with no loan) is
	 * linked on Commitments once the item is kept (#314), so a loan is never linked to an id that
	 * might not stay this item's.
	 */
	const onSave = (
		item: Item | undefined,
		entry: Entry,
		loan: number | null | undefined,
	) => {
		// The link's list while it shows (#320): edits stay unsaved, and nothing is linked to a loan,
		// since the entries aren't kept.
		const now = listFromLink ? shownLoaded : loadWhatYouOwn();
		// Filled in another tab meanwhile: the message in Add's place says so.
		const added = !item && !isFull(now);
		const id = item ? item.id : nextId(now.items);
		const next = item
			? now.items.map((each) =>
					each.id === item.id ? edited(each, entry) : each,
				)
			: added
				? [...now.items, { ...entry, id }]
				: now.items;
		if (listFromLink) {
			editUnsavedOwn({ items: next.filter((each) => !isEpfItem(each)) });
			setLink(readUnsaved());
			if (item && sheet.at === "form" && sheet.fromHash)
				setFocusTo(editId(item));
			setSheet({ at: "closed" });
			if (!item && isFull({ ...now, items: next })) setFocusTo(FULL_ID);
			return;
		}
		const kept = saveWhatYouOwn(next);
		const after = { ...now, items: next, blocked: !kept };
		setLoaded(after);
		// Only while the item is still on the list being kept: an edit saved after another tab
		// removed it links nothing, so no loan is linked to an id that's gone (CR314-2).
		if (kept && loan !== undefined && next.some((each) => each.id === id)) {
			linkAsset(loan, id);
			setCommitmentsKept(loadCommitments());
		}
		// An edited item's Edit stays in place, so the sheet gives it focus back itself; when the
		// Simulator's link opened it, nothing here did, so that Edit takes it (CR318-3).
		if (item && sheet.at === "form" && sheet.fromHash) setFocusTo(editId(item));
		setSheet({ at: "closed" });
		if (!item && isFull(after)) setFocusTo(FULL_ID);
	};
	/**
	 * EPF's form saved: the item as the form holds it, in the EPF item's place, or added. EPF is
	 * never counted towards the most kept, so it's always added.
	 */
	const onSaveEpf = (entry: Omit<EpfItem, "id">) => {
		if (own?.epf) {
			// The link's EPF while it shows (#320): kept unsaved, its figure with the link's details.
			const epf = { ...entry, id: own.epf.id };
			editUnsavedOwn({ epf }, { amount: linkFigure(epf, age), age });
			setLink(readUnsaved());
			closeSheet();
			return;
		}
		// Written through to Salary's record too, for older builds (#311).
		const kept = saveEpf(entry);
		setLoaded({ ...loadWhatYouOwn(), ...(!kept && { blocked: true }) });
		// From the picker, Add takes focus back, as after adding anything. From EPF's Edit it's that
		// Edit; from Your map's link nothing opened the sheet here, so EPF's Edit takes it too.
		closeSheet();
	};
	/**
	 * Closes the sheet. EPF's form opened by Your map's link gives focus to EPF's Edit, and an
	 * entry's opened by the Simulator's to that entry's Edit (CR318-3).
	 */
	const closeSheet = () => {
		if (sheet.at === "epf" && !sheet.picked) setFocusTo(EPF_EDIT_ID);
		if (sheet.at === "form" && sheet.fromHash && sheet.item)
			setFocusTo(editId(sheet.item));
		setSheet({ at: "closed" });
	};
	// A removed property or vehicle takes its link off the loan, which stays on Commitments (#314).
	const onRemove = (item: Item) => {
		const after = change((now) => now.items.filter(({ id }) => id !== item.id));
		if (!listFromLink && !after.blocked && isShareKind(item.kind)) {
			unlinkAsset(item.id);
			setCommitmentsKept(loadCommitments());
		}
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};
	const result = whatYouOwn(items, { age, lines, month });
	// Commitments a month as Commitments' hero counts them: Salary's zakat line in, ended lines out.
	const monthly = commitmentsAgainst(lines, takeHome, month).total;
	const measured = measures(result, items, {
		commitments: monthly,
		takeHome: takeHome?.amount ?? null,
		age,
	});
	const full = isFull(shownLoaded);
	// Saved Details exist, whole or not: a link's details would replace them.
	const hasSavedDetails =
		details.saved.kind !== "empty" && details.saved.saved !== null;
	/** After Save or Discard: what's saved shows again. */
	const showSaved = () => {
		setLink(null);
		reload();
		setDetails(shownDetails());
		setLoaded(loadOwn());
		setAge(savedAge());
		setSettings(savedSettings());
		setTakeHome(shownTakeHome());
		setCommitmentsKept(loadCommitments());
	};
	const epf = epfItemIn(items);
	const plan = projectionPlan(items, settings);
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				key={details.unsaved ? "unsaved" : "saved"}
				current="what-you-own"
				wordmark={<Wordmark href={href("/")} />}
			/>
			<UnsavedBand
				unsaved={link}
				arrival={arrival}
				replacing={hasSavedDetails}
				replacingCommitments={replacingCommitments}
				ownShown
				blocked={details.saved.kind === "blocked"}
				showingSaved={
					hasSavedDetails ||
					commitments.saved.lines.length > 0 ||
					loaded.items.length > 0
				}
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
			{/* From `lg`, as Commitments: the top and the total share the first rows, and the list runs
			    under the top, so it stays right under it however tall the results column grows. */}
			<main className="mx-auto flex w-full page-width flex-col gap-6 px-(--gutter-page) py-6 lg:grid lg:grid-cols-5 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
				<div className="flex flex-col gap-2 lg:col-span-3 lg:row-start-1">
					<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
						{PAGE.heading}
					</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
					<p className="text-small text-content-secondary">{PAGE.privacy}</p>
				</div>
				{/* The results stretch the page's height, so the net worth card can stay in view all the
				    way down the list (#284, 2). */}
				<div className={RESULTS}>
					<NetWorth result={result} left={measured.waterfall?.left ?? null} />
					{result.own > 0 ? <Split result={result} /> : null}
					<AgainstCommitments
						measures={measured}
						linkYear={takeHome?.fromLink ? takeHome.year : null}
					/>
					<HowWorkedOut
						fromLink={takeHome?.fromLink === true}
						settings={settings}
					/>
				</div>
				<div className="flex flex-col gap-6 lg:col-span-3 lg:col-start-1 lg:row-start-2">
					<OwnList
						items={items}
						plan={plan}
						age={age}
						loans={loans}
						month={month}
						onEdit={setSheet}
					/>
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
							onPress={() => setSheet({ at: "pick" })}
						>
							{PAGE.add}
						</Button>
					)}
					<ProjectionNote plan={plan} />
					{blocked ? (
						<p
							className="border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary"
							data-note="blocked"
						>
							{`${PAGE.blocked} ${PAGE.blockedLanguage}`}
						</p>
					) : null}
					<Owed result={result} />
				</div>
			</main>
			<SiteFooter />
			<OwnSheet
				sheet={sheet}
				savings={settings.savings}
				epf={epf}
				age={age}
				items={items}
				loans={loans}
				linkable={linkable && !listFromLink}
				fromLink={listFromLink}
				month={month}
				onSheet={setSheet}
				onClose={closeSheet}
				onSave={onSave}
				onSaveEpf={onSaveEpf}
				onRemove={onRemove}
			/>
		</div>
	);
}

/**
 * The results column from `lg`: the net worth card, then the split, Against your commitments and How
 * it's worked out. Everything after the card is scrolled to 1rem clear of its bottom while it sticks,
 * room for a focus ring (`keepClearOf`); with no `--net-worth-clear` the margin is invalid, so 0.
 */
const RESULTS =
	"flex flex-col gap-6 lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:self-stretch lg:[&>*+*_*]:scroll-mt-[calc(var(--net-worth-clear)+1rem)]";

/**
 * While the net worth card sticks, a stop in the results column under it (a source link in Against
 * your commitments, say) would scroll to the window's top on Shift+Tab, wholly under the card
 * (WCAG 2.4.11, #322). So the column gets `--net-worth-clear`, how far down the card's bottom sits
 * when stuck (its `top` plus its height, both read back from the page), and its blocks after the
 * card keep that much room above them when scrolled to (`RESULTS`). Returns the way to stop.
 */
function keepClearOf(card: HTMLElement) {
	const column = card.parentElement;
	if (!column) return;
	const update = () => {
		const top = Number.parseFloat(getComputedStyle(card).top) || 0;
		column.style.setProperty(
			"--net-worth-clear",
			`${top + card.offsetHeight}px`,
		);
	};
	const observer = new ResizeObserver(update);
	observer.observe(card);
	window.addEventListener("resize", update);
	update();
	return () => {
		observer.disconnect();
		window.removeEventListener("resize", update);
		column.style.removeProperty("--net-worth-clear");
	};
}

/**
 * Net worth (copy §3, #312): what's owned less what's owed, with how it's made under it, the
 * figure without EPF and the line below zero. The loans not counted are said in What you owe,
 * beside the lines they're about, as prototype A has it (PM312-1).
 * No colour says whether it's good or bad (#276, 7; #281, 1). From `lg` it stays in view while the
 * page scrolls, only while it fits the window with room above and below (`watchFits`): taller, at
 * large text or in a short window, it scrolls with the page, so nothing under it is hidden for
 * good. On phones it never sticks.
 */
function NetWorth({
	result,
	left,
}: {
	result: WhatYouOwn;
	/** Left after saving and investing this month, with a salary saved; else null (#313). */
	left: Sen | null;
}) {
	const { HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const { own, owe, net, withoutEpf, uncounted } = result;
	const wide = useMediaQuery(LG_QUERY);
	const [fits, setFits] = useState(true);
	const card = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!card.current || !wide) return;
		return watchFits(card.current, setFits);
	}, [wide]);
	useEffect(() => {
		if (!card.current || !wide || !fits) return;
		return keepClearOf(card.current);
	}, [wide, fits]);
	return (
		<div
			ref={card}
			data-sticks={wide && fits ? "" : undefined}
			className={wide && fits ? "lg:sticky lg:top-8 lg:z-10" : undefined}
		>
			<ResultFigure
				label={HERO.label}
				amount={net}
				headingLevel={2}
				figure="net-worth"
				context={
					// A figure wider than the card (millions, at 200% text on a phone) breaks only after a
					// comma, as the list's do (QA310-1).
					<div className="flex flex-col gap-1">
						<p data-figure="own" data-sen={own}>
							{withFigures(HERO.ownOwe(own, owe))}
						</p>
						<p className="flex flex-wrap justify-between gap-x-3">
							<span>{HERO.withoutEpf}</span>
							<span
								className="ms-auto min-w-0 text-end tabular-nums"
								data-figure="without-epf"
								data-sen={withoutEpf}
							>
								{breakAfterCommas(formatRinggit(withoutEpf))}
							</span>
						</p>
						{/* Shown plainly, in the card's own small secondary style (#276, 7; PM312-4). */}
						{net < 0 ? <p data-note="negative">{HERO.negative}</p> : null}
						{/* By the figure it changes, as under What you owe; the link to add it stays there,
						    under the lines it's about (#438, PM312-1). */}
						{uncounted > 0 ? (
							<p data-note="hero-uncounted">{HERO.uncounted(uncounted)}</p>
						) : null}
						{/* The waterfall's last line, this month, only with a salary saved (copy §3, #313). */}
						{left === null ? null : (
							<p className="flex flex-wrap justify-between gap-x-3 border-t border-line-neutral pt-1">
								<span>{HERO.left}</span>
								<span
									className="ms-auto min-w-0 text-end tabular-nums"
									data-figure="hero-left"
									data-sen={left}
								>
									{breakAfterCommas(formatRinggit(left))}
								</span>
							</p>
						)}
					</div>
				}
			/>
		</div>
	);
}

/**
 * Each access group's colour, in the bar and on its legend line: the chart colours Commitments' bar
 * uses, as prototype #284 has them, EPF's indigo for the locked money. None is a signal colour.
 */
const FILL: Record<AccessGroup, string> = {
	now: "bg-chart-takehome",
	set: "bg-chart-socso",
	locked: "bg-chart-epf",
	things: "bg-chart-pcb",
};

/**
 * "By when you can use it" (copy §4, #312): what's owned split into the four access groups, as a
 * bar with every group's figure in its text alternative, and a legend with each group's name, note,
 * amount and share, so the same figures are there to read and to hear. A group with nothing in it
 * has no bar segment but keeps its legend line. Shown once anything is owned.
 */
function Split({ result }: { result: WhatYouOwn }) {
	const { SPLIT, ACCESS } = useWords(WHAT_YOU_OWN_WORDS);
	const headingId = useId();
	const { own, groups, shares } = result;
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{SPLIT.heading}
				</h2>
				<div
					role="img"
					aria-label={SPLIT.bar(own, groups, shares)}
					className="flex h-4 gap-0.5"
				>
					{ACCESS_ORDER.filter((group) => groups[group] > 0).map((group) => (
						<div
							key={group}
							data-group={group}
							className={`min-w-1 rounded-bar transition-[flex-grow] duration-(--motion-data) ease-standard motion-reduce:transition-none ${FILL[group]}`}
							style={{ flexGrow: groups[group], flexBasis: 0 }}
						/>
					))}
				</div>
				{/* Every row the same: the dot, then the name with the amount and share on its line, and
				    the group's note under them (PM312-5). */}
				<ul className="flex flex-col gap-2">
					{ACCESS_ORDER.map((group) => (
						<li
							key={group}
							data-group={group}
							className="flex items-start gap-x-2"
						>
							{/* The dot stays beside its name, even when the name wraps (QA219-1). */}
							<span
								aria-hidden="true"
								className={`mt-[0.4em] size-2.5 shrink-0 rounded-full ${FILL[group]}`}
							/>
							<span className="flex min-w-0 flex-1 flex-col">
								{/* The name takes what the amount leaves and wraps there, so the amount stays on
								    its line in every row. Only where even a short name can't sit beside it (large
								    text on a phone) does the amount go under the name, breaking after a comma. */}
								<span className="flex flex-wrap items-baseline gap-x-3 text-body">
									<span className="min-w-[6ch] flex-[1_1_0%] wrap-break-word text-content-primary">
										{ACCESS[group].name}
									</span>
									{/* The amount and its share stay together where they fit, the share under the amount
									    where they don't; the "·" is a box beside the amount, so no line starts with it. */}
									<span className="ms-auto flex max-w-full min-w-0 flex-wrap justify-end gap-x-1 tabular-nums">
										<span className="flex min-w-0 items-end">
											<span
												className="min-w-0 text-end text-content-primary"
												data-figure={`group-${group}`}
												data-sen={groups[group]}
											>
												{breakAfterCommas(formatRinggit(groups[group]))}
											</span>
											<span aria-hidden="true" className="shrink-0">
												{"\u00a0·"}
											</span>
										</span>{" "}
										<span
											className="whitespace-nowrap text-content-secondary"
											data-figure={`group-${group}-share`}
											data-basis-points={shares[group]}
										>
											{SPLIT.percent(shares[group])}
										</span>
									</span>
								</span>
								<span className="text-small text-content-secondary">
									{ACCESS[group].note}
								</span>
							</span>
						</li>
					))}
				</ul>
			</Card>
		</section>
	);
}

/** A waterfall row: its name, and its amount at the end of the line, breaking after a comma. */
const WATER_ROW = "flex flex-wrap items-baseline justify-between gap-x-3";
/**
 * A ratio's "Yours" or "Households" line: as a waterfall row, but in a list narrower than a name
 * and a figure side by side need (12rem, at 200% text on a phone), each figure under its name, in
 * both lines alike (QA313-5).
 */
const RATIO_ROW = "text-content-secondary @max-[12rem]:flex-col";

/**
 * "Against your commitments" (copy §7, #313): months of commitments covered, with only the
 * arithmetic, or the line that says there are none; while something is owed, the ratios beside
 * Malaysian households', dated, as a reference and never a target; and the month from take-home to
 * "Left after saving and investing", or, with no salary saved, the way to add it. Figures and dated
 * references only: no colour, size or word says whether one is good or bad (#281, 1).
 */
function AgainstCommitments({
	measures,
	linkYear,
}: {
	measures: Measures;
	/**
	 * The rules' year when the take-home is a prefilled link's unsaved salary, else null: then the
	 * card says so, in Commitments' own words (#229, QA313-1).
	 */
	linkYear: number | null;
}) {
	const { MEASURES, HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const { HERO: COMMITMENTS_HERO } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	const href = usePageHref();
	const headingId = useId();
	const { months, ratios, uncounted, waterfall } = measures;
	const { source } = HOUSEHOLD_RATIOS;
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2
					id={headingId}
					className="hyphens-auto text-title-sm wrap-break-word"
				>
					{MEASURES.heading}
				</h2>
				{months === null ? (
					<p className="text-body" data-note="no-commitments">
						{MEASURES.noCommitments}
					</p>
				) : (
					<div className="flex flex-col gap-1">
						<p className={`${WATER_ROW} text-body`}>
							<span className="min-w-0 wrap-break-word">
								{MEASURES.monthsLabel}
							</span>
							<span
								className="ms-auto min-w-0 text-end tabular-nums"
								data-figure="months"
								data-tenths={months.tenths}
							>
								{breakAfterCommas(MEASURES.months(months.tenths))}
							</span>
						</p>
						<p className="text-small text-content-secondary">
							{withFigures(
								MEASURES.monthsWorking(months.available, months.commitments),
							)}
						</p>
					</div>
				)}
				{/* While a loan has no amount owed, the ratios would be too high: they aren't worked out,
				    and the line says why, with the way to add it (#438; no balance is estimated, #276, 5). */}
				{ratios === null && uncounted > 0 ? (
					<div className="flex flex-col gap-2 border-t border-line-neutral pt-(--gap-stack)">
						<h3 className="text-body font-semibold wrap-break-word">
							{MEASURES.householdsHeading}
						</h3>
						<p
							className="text-small text-content-secondary"
							data-note="ratios-not-shown"
						>
							{MEASURES.notShown(uncounted)}{" "}
							<Link href={href("/commitments")}>{HERO.addOn(uncounted)}</Link>
						</p>
					</div>
				) : null}
				{ratios === null ? null : (
					<div className="flex flex-col gap-2 border-t border-line-neutral pt-(--gap-stack)">
						<h3 className="text-body font-semibold wrap-break-word">
							{MEASURES.householdsHeading}
						</h3>
						{/* Each ratio, then the person's figure and households', each on its own line with
						    its name, so the two stay readable at any width and text size. Where a name and its
						    figure can't share a line (large text on a phone), every figure goes under its name,
						    so a pair never wraps one way and the other another (QA313-5). */}
						<dl
							className="@container flex flex-col text-body"
							data-figure="ratios"
						>
							{(
								[
									[
										"financial",
										MEASURES.financial,
										MEASURES.times(ratios.financialTenths),
										MEASURES.times(ratios.households.financialTenths),
									],
									[
										"liquid",
										MEASURES.liquid,
										MEASURES.percent(ratios.liquidTenths),
										MEASURES.percent(ratios.households.liquidTenths),
									],
								] as const
							).map(([ratio, name, yours, households]) => (
								<div
									key={ratio}
									data-ratio={ratio}
									className="flex flex-col border-t border-line-neutral py-1.5 first:border-t-0 first:pt-0"
								>
									<dt className="wrap-break-word">{name}</dt>
									<dd className={`${WATER_ROW} ${RATIO_ROW}`}>
										<span>{MEASURES.yours}</span>
										<span
											className="ms-auto min-w-0 text-end text-content-primary tabular-nums"
											data-figure={`${ratio}-ratio`}
										>
											{/* The figure keeps its unit beside it ("0.3 times"), breaking only after a comma. */}
											{breakAfterCommas(yours.replace(" ", "\u00a0"))}
										</span>
									</dd>
									<dd className={`${WATER_ROW} ${RATIO_ROW}`}>
										<span>{MEASURES.households}</span>
										<span
											className="ms-auto min-w-0 text-end whitespace-nowrap text-content-primary tabular-nums"
											data-figure={`households-${ratio}`}
										>
											{households}
										</span>
									</dd>
								</div>
							))}
						</dl>
						<p
							className="text-small text-content-secondary"
							data-note="households"
						>
							{MEASURES.householdsSource} {MEASURES.householdsAsAt}
						</p>
						<SourceNote
							publisher={source.publisher}
							title={MEASURES.sourceTitle}
							checkedOn={source.checkedOn}
							href={source.href[lang]}
							sourceLabel={CONTROLS.source}
							checkedLabel={CONTROLS.checked}
							newTabLabel={CONTROLS.newTab}
						/>
					</div>
				)}
				<div className="flex flex-col gap-2 border-t border-line-neutral pt-(--gap-stack)">
					{waterfall === null ? (
						<>
							<p
								className="text-body text-content-secondary"
								data-note="no-salary"
							>
								{MEASURES.noSalary}
							</p>
							<div>
								<RACLink
									href={href(`/salary${EDIT_HASH}`)}
									className={buttonStyles({
										variant: "secondary",
										class: "cursor-pointer",
									})}
								>
									{MEASURES.noSalaryLink}
								</RACLink>
							</div>
						</>
					) : (
						<>
							<dl className="flex flex-col text-body" data-figure="waterfall">
								<div className={`${WATER_ROW} py-1`}>
									<dt className="min-w-0 wrap-break-word">
										{MEASURES.takeHome}
									</dt>
									<dd
										className="ms-auto min-w-0 text-end tabular-nums"
										data-figure="take-home"
										data-sen={waterfall.takeHome}
									>
										{breakAfterCommas(formatRinggit(waterfall.takeHome))}
									</dd>
								</div>
								<div className={`${WATER_ROW} py-1`}>
									<dt className="min-w-0 wrap-break-word">
										{MEASURES.commitments}
									</dt>
									<dd
										className="ms-auto min-w-0 text-end tabular-nums"
										data-figure="commitments"
										data-sen={waterfall.commitments}
									>
										{/* Taken off take-home: the minus is for the eye; the row's name says it. The
										    same hyphen-minus, with no space, as formatRinggit's below zero, on the last
										    line and in the hero, as Commitments shows its amounts (QA313-3). */}
										<span aria-hidden="true">-</span>
										{breakAfterCommas(formatRinggit(waterfall.commitments))}
									</dd>
								</div>
								<div className={`${WATER_ROW} py-1`}>
									<dt className="min-w-0 wrap-break-word">
										{MEASURES.saving(waterfall.savingShare)}
									</dt>
									<dd
										className="ms-auto min-w-0 text-end tabular-nums"
										data-figure="saving"
										data-sen={waterfall.saving}
										data-basis-points={waterfall.savingShare}
									>
										<span aria-hidden="true">-</span>
										{breakAfterCommas(formatRinggit(waterfall.saving))}
									</dd>
								</div>
								<div
									className={`${WATER_ROW} border-t border-line-neutral pt-2 font-semibold`}
								>
									<dt className="min-w-0 wrap-break-word">{MEASURES.left}</dt>
									<dd
										className="ms-auto min-w-0 text-end tabular-nums"
										data-figure="left"
										data-sen={waterfall.left}
									>
										{breakAfterCommas(formatRinggit(waterfall.left))}
									</dd>
								</div>
							</dl>
							{/* Below zero, said plainly, in the card's own style (#281, 10). */}
							{waterfall.left < 0 ? (
								<p
									className="text-small text-content-secondary"
									data-note="over"
								>
									{MEASURES.negative}
								</p>
							) : null}
							{/* From a link's unsaved salary, Commitments' own line says so (#229, QA313-1). */}
							{linkYear === null ? null : (
								<p
									className="text-small text-content-secondary"
									data-note="from-link"
								>
									{COMMITMENTS_HERO.rulesFromLink(linkYear)}
								</p>
							)}
						</>
					)}
				</div>
			</Card>
		</section>
	);
}

/**
 * "How it's worked out" (copy §8, #313): where each figure on the page comes from, closed until
 * opened. The households' source stays in its card, never in here (`Disclosure`: sources stay
 * visible).
 */
function HowWorkedOut({
	fromLink,
	settings,
}: {
	/** The take-home is a prefilled link's unsaved salary (#229): its line says so. */
	fromLink: boolean;
	/** What projections use (#316): every assumption said (ADR-0003). */
	settings: ProjectionSettings;
}) {
	const { WORKING, PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	const { working } = PROJECTION;
	return (
		<Disclosure title={WORKING.heading} level={2}>
			<ul className="flex list-disc flex-col gap-1 ps-5 text-body wrap-break-word">
				<li>{WORKING.values}</li>
				<li>{WORKING.owe}</li>
				<li>{WORKING.epf}</li>
				<li>{WORKING.epf55}</li>
				<li>{WORKING.prs}</li>
				<li>{WORKING.months}</li>
				<li>{WORKING.financial}</li>
				<li>{WORKING.liquid}</li>
				<li>{WORKING.liquidNotNow}</li>
				<li>{WORKING.households}</li>
				<li>{WORKING.saving}</li>
				<li>{fromLink ? WORKING.takeHomeFromLink : WORKING.takeHome}</li>
				<li>{WORKING.rounding}</li>
				{/* Projections (#316): copy §8's last line, back now there are projections, and drafts. */}
				<li>{working.projections}</li>
				<li>
					{working.inflation(
						settings.inflation,
						DATA_SOURCES.prices.coversYears,
					)}
				</li>
				<li>{working.range}</li>
				<li>{working.year(settings.retirementAge)}</li>
				<li>{working.classB}</li>
				<li>{working.bank(SCHEME_RECORDS.bank.years)}</li>
				<li>{working.epf(settings.retirementAge)}</li>
				<li>{working.checked(oldestChecked())}</li>
			</ul>
		</Disclosure>
	);
}

/**
 * "What you owe" (copy §6, #312): Commitments' loans and cards, read only, each with the amount
 * still owed or "Amount owed not given", what's counted in total beside the heading (RM 0.00 when
 * none is), and one way to Commitments under them: while some aren't counted, §3's "1 loan without
 * an amount owed isn't counted." with "Add it on Commitments", the sentence the link's "it" is
 * about (prototype A, PM312-1); else "Change these on Commitments". With none, the line that says
 * where they come from.
 */
function Owed({ result }: { result: WhatYouOwn }) {
	const { OWE, HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const { lineName, KIND_NAMES } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const { owed, owe, uncounted } = result;
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<div className="flex flex-wrap items-baseline justify-between gap-x-3">
					<h2 id={headingId} className="text-title-sm">
						{OWE.heading}
					</h2>
					{owed.length > 0 ? (
						<span
							className="ms-auto min-w-0 text-end text-body tabular-nums"
							data-figure="owe"
							data-sen={owe}
						>
							{breakAfterCommas(formatRinggit(owe))}
						</span>
					) : null}
				</div>
				{owed.length === 0 ? (
					<p className="text-body">{OWE.none}</p>
				) : (
					<>
						<ul className="flex flex-col">
							{owed.map(({ line, owed: amount }) => (
								<li key={line.id} data-line={line.kind} className={ROW}>
									<div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start py-2.5">
										<span className="text-body wrap-break-word">
											{lineName(line.kind, line.name)}
										</span>
										{line.name ? (
											<span className="text-small text-content-secondary">
												{KIND_NAMES[line.kind]}
											</span>
										) : null}
									</div>
									{amount === null ? (
										<span className="ms-auto min-w-0 py-2.5 text-end text-small text-content-secondary">
											{OWE.notGiven}
										</span>
									) : (
										<span
											className="ms-auto min-w-0 py-2.5 text-end tabular-nums"
											data-figure="owed"
											data-sen={amount}
										>
											{breakAfterCommas(formatRinggit(amount))}
										</span>
									)}
								</li>
							))}
						</ul>
						{uncounted > 0 ? (
							<p
								className="text-small text-content-secondary"
								data-note="uncounted"
							>
								{HERO.uncounted(uncounted)}{" "}
								<Link href={href("/commitments")}>{HERO.addOn(uncounted)}</Link>
							</p>
						) : (
							<p>
								<Link href={href("/commitments")} className={ownLineLink}>
									{OWE.change}
								</Link>
							</p>
						)}
					</>
				)}
			</Card>
		</section>
	);
}

/**
 * "What you own" (copy §5): the items under the picker's groups, in the order added, each with its
 * name (its kind's under it when it has its own), its "as at" month, its value and Edit. EPF is
 * always first under Money and schemes, "Not entered yet" until it is (#311). With nothing added,
 * the line that says to start there (copy §2).
 */
function OwnList({
	items,
	plan,
	age,
	loans,
	month,
	onEdit,
}: {
	items: readonly Item[];
	/** Each entry's projection to the retirement age (#316). */
	plan: ProjectionPlan;
	/** Commitments' saved lines: a property's or vehicle's linked loan is among them (#314). */
	loans: readonly Line[];
	/** This month, "2026-12": a linked loan past its last month owes nothing more. */
	month: string;
	/**
	 * The age EPF's accounts are shown for: Salary's saved one, else none (they show as saved). The
	 * age EPF's form was given only fills that form again (CR311-11).
	 */
	age: number | null;
	onEdit: (sheet: Sheet) => void;
}) {
	const { PAGE, LIST, GROUPS, KINDS, itemName } = useWords(WHAT_YOU_OWN_WORDS);
	const headingId = useId();
	const groupId = useId();
	const epf = epfItemIn(items);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{LIST.heading}
				</h2>
				{items.length === 0 ? <p className="text-body">{PAGE.empty}</p> : null}
				{PICKER_ORDER.map((group) => {
					const inGroup = items.filter(
						(item): item is Exclude<Item, EpfItem> =>
							!isEpfItem(item) && pickerGroupOf(item.kind) === group,
					);
					const withEpf = group === "money";
					if (inGroup.length === 0 && !withEpf) return null;
					return (
						<section
							key={group}
							aria-labelledby={`${groupId}-${group}`}
							className="flex flex-col gap-1"
						>
							<h3
								id={`${groupId}-${group}`}
								className="text-small font-semibold text-content-secondary"
							>
								{GROUPS[group]}
							</h3>
							<ul className="flex flex-col">
								{withEpf ? (
									<EpfRow
										item={epf}
										age={age}
										month={month}
										projection={
											epf ? (
												<ProjectionLines
													item={epf}
													entry={plan.entries.get(epf.id) ?? null}
													settings={plan.settings}
													years={plan.years}
												/>
											) : null
										}
										onEdit={() => onEdit({ at: "epf", picked: false })}
									/>
								) : null}
								{inGroup.map((item) => {
									const name = itemName(item.kind, item.name);
									// A shared property's or vehicle's share of it (#314).
									const value = countedValue(item);
									const loan = linkedLoan(item, loans);
									const after = loan ? afterLoan(item, loan, month) : null;
									return (
										<li
											key={item.id}
											id={rowId(item)}
											data-kind={item.kind}
											className={ROW}
										>
											<div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start py-2.5">
												<span className="text-body wrap-break-word">
													{name}
												</span>
												{item.name ? (
													<span className="text-small text-content-secondary">
														{KINDS[item.kind].name}
													</span>
												) : null}
												{"units" in item ? (
													<span
														className="text-small text-content-secondary"
														data-units={item.units}
														data-price={item.price}
													>
														{/* A long figure stays in its row at 320px with 200%
															    text, breaking only after a comma (QA310-1). */}
														{withFigures(
															item.kind === "gold"
																? LIST.grams(item.units, item.price)
																: LIST.units(item.units, item.price),
														)}
													</span>
												) : null}
												{"share" in item && item.share !== undefined ? (
													<span
														className="text-small text-content-secondary"
														data-share={item.share}
													>
														{withFigures(LIST.share(item.share, item.value))}
													</span>
												) : null}
												{after === null ? null : after.after === null ||
													after.owed === null ? (
													<span
														className="text-small text-content-secondary"
														data-after-loan=""
													>
														{LIST.afterLoanNotGiven}
													</span>
												) : (
													<span
														className="text-small text-content-secondary"
														data-after-loan={after.after}
													>
														{withFigures(
															LIST.afterLoan(after.after, after.owed),
														)}
													</span>
												)}
												<CurrentLines item={item} month={month} />
												<AsAtLine asAt={item.asAt} month={month} />
											</div>
											<div className="ms-auto flex min-w-0 flex-wrap items-baseline justify-end gap-x-3">
												<span
													className="min-w-0 py-2.5 tabular-nums wrap-anywhere"
													data-figure="value"
													data-sen={value}
												>
													{breakAfterCommas(formatRinggit(value))}
												</span>
												<Button
													id={editId(item)}
													variant="tertiary"
													aria-label={LIST.editLabel(name, value)}
													className={EDIT_CLASS}
													onPress={() =>
														onEdit({ at: "form", kind: item.kind, item })
													}
												>
													{LIST.edit}
												</Button>
											</div>
											{/* Under the value, across the row (PM316-2, QA316-2). */}
											<ProjectionLines
												item={item}
												entry={plan.entries.get(item.id) ?? null}
												settings={plan.settings}
												years={plan.years}
											/>
										</li>
									);
								})}
							</ul>
						</section>
					);
				})}
			</Card>
		</section>
	);
}

/** Each entry's projection, and what they share (#316). */
interface ProjectionPlan {
	settings: ProjectionSettings;
	/** Whole years to the retirement age, or null: no age saved, or it's reached. */
	years: number | null;
	/** By item id: null for things, or with no years. */
	entries: ReadonlyMap<number, EntryProjection | null>;
}

/** Works out every entry's projection once for the page; EPF's salary contributions once too. */
function projectionPlan(
	items: readonly Item[],
	saved: ProjectionSettings,
): ProjectionPlan {
	// Without Salary's age, EPF's form's (CR316-7).
	const settings = withEpfAge(saved, items);
	const years = projectionYears(settings);
	const yearly = years === null ? null : epfYearly(settings, years);
	return {
		settings,
		years,
		entries: new Map(
			items.map((item) => [
				item.id,
				years === null ? null : entryProjection(item, settings, years, yearly),
			]),
		),
	};
}

/**
 * Under the list (copy §5): the retirement age projections use; without an age saved, that they
 * need one, with Salary's form linked; with the age reached, that nothing is projected (#316). With
 * an age, a link to the Simulator, where the retirement age is set (CR317-8).
 */
function ProjectionNote({ plan }: { plan: ProjectionPlan }) {
	const { PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const { age, ageFrom, retirementAge, inflation } = plan.settings;
	return (
		<p className="text-small text-content-secondary" data-note="projections">
			{age === null ? (
				<>
					{PROJECTION.noAge}{" "}
					<Link href={href(`/salary${EDIT_HASH}`)}>{PROJECTION.noAgeLink}</Link>
				</>
			) : (
				<>
					{plan.years === null ? (
						PROJECTION.ageReached(age, retirementAge, ageFrom ?? "salary")
					) : (
						<>
							{PROJECTION.uses(retirementAge)}{" "}
							{PROJECTION.todaysMoney(inflation)}
						</>
					)}{" "}
					{/* The retirement age is the Simulator's (#317; CR317-8). */}
					<Link href={href("/simulator")} data-link="simulator">
						{PROJECTION.changeAge}
					</Link>
				</>
			)}
		</p>
	);
}

/** The sheet: the picker, then the kind's form; or, from an item, its form to edit. */
function OwnSheet({
	sheet,
	savings,
	epf,
	age,
	items,
	loans,
	linkable,
	fromLink,
	month,
	onSheet,
	onClose,
	onSave,
	onSaveEpf,
	onRemove,
}: {
	sheet: Sheet;
	/** EPF's dividend record, from Salary's saved option (#316). */
	savings: Savings;
	epf: EpfItem | undefined;
	age: number | null;
	/** The list, and Commitments' saved lines: the loans a property or vehicle can link (#314). */
	items: readonly Item[];
	loans: readonly Line[];
	/** Whether Commitments' record reads whole, so a link can be written (CR314-4). */
	linkable: boolean;
	/** The list is a prefilled link's, unsaved (#320): no loan can be linked to its entries. */
	fromLink: boolean;
	month: string;
	onSheet: (sheet: Sheet) => void;
	onClose: () => void;
	onSave: (
		item: Item | undefined,
		entry: Entry,
		loan: number | null | undefined,
	) => void;
	onSaveEpf: (entry: Omit<EpfItem, "id">) => void;
	onRemove: (item: Item) => void;
}) {
	const { PICKER, KINDS } = useWords(WHAT_YOU_OWN_WORDS);
	const title =
		sheet.at === "form"
			? KINDS[sheet.kind].name
			: sheet.at === "epf"
				? KINDS.epf.name
				: PICKER.title;
	return (
		<AddSheet isOpen={sheet.at !== "closed"} title={title} onClose={onClose}>
			{sheet.at === "pick" ? (
				<Picker
					from={sheet.from}
					// EPF is always listed: once entered, its row's Edit opens it (#311).
					hideEpf={epf !== undefined}
					onPick={(kind) =>
						onSheet(
							kind === "epf"
								? { at: "epf", picked: true }
								: { at: "form", kind },
						)
					}
					onCancel={onClose}
				/>
			) : sheet.at === "epf" ? (
				<EpfForm
					item={epf}
					savedAge={age}
					picked={sheet.picked}
					onBack={() => onSheet({ at: "pick", from: "epf" })}
					onCancel={onClose}
					onSave={onSaveEpf}
					savings={savings}
				/>
			) : sheet.at === "form" ? (
				<OwnForm
					kind={sheet.kind}
					item={sheet.item}
					loans={
						isShareKind(sheet.kind)
							? loansFor(sheet.kind, loans, items, sheet.item)
							: []
					}
					linked={
						sheet.loanId ??
						(sheet.item ? linkedLoan(sheet.item, loans)?.id : undefined)
					}
					linkable={linkable}
					fromLink={fromLink}
					month={month}
					onBack={() => onSheet({ at: "pick", from: sheet.kind })}
					onCancel={onClose}
					onSave={(entry, loan) => onSave(sheet.item, entry, loan)}
					onRemove={onRemove}
				/>
			) : null}
		</AddSheet>
	);
}

/**
 * "What do you want to add?" (copy §9): the 14 kinds in their three groups, each with its line, and
 * under each tile its "What is this?" note (#309).
 */
function Picker({
	from,
	hideEpf,
	onPick,
	onCancel,
}: {
	/** The kind whose form "Back" came from: it takes focus again. */
	from?: Kind;
	/** EPF is listed already, so it isn't offered (#311). */
	hideEpf: boolean;
	onPick: (kind: Kind) => void;
	onCancel: () => void;
}) {
	const { PICKER, GROUPS } = useWords(WHAT_YOU_OWN_WORDS);
	const baseId = useId();
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			{PICKER_ORDER.map((group) => {
				const headingId = `${baseId}-${group}`;
				return (
					<section
						key={group}
						aria-labelledby={headingId}
						className="flex flex-col gap-2"
					>
						<h3 id={headingId} className="text-body font-semibold">
							{GROUPS[group]}
						</h3>
						<PickList>
							{PICKER_GROUPS[group]
								.filter((kind) => kind !== "epf" || !hideEpf)
								.map((kind) => (
									<li
										key={kind}
										data-kind-choice={kind}
										// More space between choices than between a tile and its note's
										// button, so each button reads as its tile's (CR309-7).
										className="pb-2"
									>
										<KindTile
											kind={kind}
											autoFocus={kind === from}
											onPick={onPick}
										/>
										<KindNote kind={kind} />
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

/**
 * A kind's tile: its name, then its line, both its name for screen readers, so what it's called
 * holds what it shows (QA307-4).
 */
function KindTile({
	kind,
	autoFocus,
	onPick,
}: {
	kind: Kind;
	autoFocus: boolean;
	onPick: (kind: Kind) => void;
}) {
	const { KINDS } = useWords(WHAT_YOU_OWN_WORDS);
	const nameId = useId();
	const lineId = useId();
	return (
		<RACButton
			className={pickTile()}
			autoFocus={autoFocus}
			aria-labelledby={`${nameId} ${lineId}`}
			data-kind={kind}
			onPress={() => onPick(kind)}
		>
			<PickTileBody icon={KIND_ICONS[kind]}>
				<span id={nameId} className="text-body font-semibold">
					{KINDS[kind].name}
				</span>
				{/* A space between, which the column doesn't show: the text reads as two parts. */}{" "}
				<span id={lineId} className="text-small text-content-secondary">
					{KINDS[kind].line}
				</span>
			</PickTileBody>
		</RACButton>
	);
}

/**
 * A kind's form (copy §10.1): an optional name, the value (a thing's is what it would sell for
 * today, at the person's estimate), and the month the value was true, this month unless changed.
 * A unit trust, shares or gold take units (grams) and a price a unit in place of the value, with
 * their total as it's typed (copy §10.2, #310). Errors show once Save is pressed, then follow the
 * field (copy §10.3). Editing, Remove asks inline before it removes, as Commitments' does.
 */
function OwnForm({
	kind,
	item,
	loans,
	linked,
	linkable,
	fromLink = false,
	month: pageMonth,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: FormKind;
	/** The item being edited; none when adding. */
	item?: Item;
	/** A property's or vehicle's loans on Commitments it can be linked to (#314); none for others. */
	loans: readonly Line[];
	/** The loan it's linked to as the form opens, if any. */
	linked: number | undefined;
	/**
	 * Whether a loan can be linked: not while Commitments' record holds a line this build can't
	 * read, as no link is written then (CR314-4). The choice gives way to a line saying so.
	 */
	linkable: boolean;
	/** The list is a prefilled link's, unsaved (#320): the choice gives way to a line saying so. */
	fromLink?: boolean;
	/** The page's month: a loan past its last month owes nothing more. */
	month: string;
	onBack: () => void;
	onCancel: () => void;
	/** The item, and for a property or vehicle the loan chosen (null for "No loan", #314). */
	onSave: (entry: Entry, loan: number | null | undefined) => void;
	onRemove: (item: Item) => void;
}) {
	const { FORM, LIST, itemName } = useWords(WHAT_YOU_OWN_WORDS);
	const { lineName } = useWords(COMMITMENTS_WORDS);
	// While adding there's no Remove to offer (CR307-14).
	const errors = item ? FORM.errors : { ...FORM.errors, ...FORM.errorsAdding };
	// This month, as the form opens: the default "as at", and the latest it takes.
	const [now] = useState(() => thisMonth());
	const [name, setName] = useState(item?.name ?? "");
	const [value, setValue] = useState<Sen | null>(
		item && "value" in item ? item.value : null,
	);
	const [units, setUnits] = useState(item && "units" in item ? item.units : "");
	const [price, setPrice] = useState(item && "price" in item ? item.price : "");
	const [year, setYear] = useState((item?.asAt ?? now).slice(0, 4));
	const [month, setMonth] = useState((item?.asAt ?? now).slice(5, 7));
	const [years] = useState(() => yearsFor(now, item?.asAt));
	const asAt = `${year}-${month}`;
	const [tried, setTried] = useState(false);
	// A property's or vehicle's share, as typed (#314): "100" until it's changed.
	const shared = isShareKind(kind);
	const [shareText, setShareText] = useState(() =>
		formatShare(
			item && "share" in item ? (item.share ?? SHARE_FULL) : SHARE_FULL,
		),
	);
	const shareRead = readShare(shareText);
	const share = typeof shareRead === "number" ? shareRead : null;
	const shareProblem =
		!shared || typeof shareRead === "number" ? null : shareRead.problem;
	// The loan chosen, by its id as text, "none" for No loan. One no longer offered reads as none.
	const [loanChoice, setLoanChoice] = useState(() =>
		linked !== undefined && loans.some(({ id }) => id === linked)
			? String(linked)
			: NO_LOAN,
	);
	const loan = linkable
		? loans.find(({ id }) => String(id) === loanChoice)
		: undefined;
	// A fixed deposit's rate and months (#315): each optional, the months "Not given" until chosen.
	const deposit = kind === "fd";
	const kept = item && !isEpfItem(item) && "value" in item ? item : undefined;
	const [rate, setRate] = useState<number | null>(kept?.rate ?? null);
	const [placedMonth, setPlacedMonth] = useState(
		kept?.placed?.slice(5, 7) ?? NO_MONTH,
	);
	const [placedYear, setPlacedYear] = useState(
		(kept?.placed ?? now).slice(0, 4),
	);
	const [placedYears] = useState(() => yearsFor(now, kept?.placed));
	const [maturityMonth, setMaturityMonth] = useState(
		kept?.maturity?.slice(5, 7) ?? NO_MONTH,
	);
	const [maturityYear, setMaturityYear] = useState(
		(kept?.maturity ?? now).slice(0, 4),
	);
	const [maturityYearsOffered] = useState(() =>
		maturityYears(now, kept?.maturity),
	);
	const placed =
		deposit && placedMonth !== NO_MONTH
			? `${placedYear}-${placedMonth}`
			: undefined;
	const maturity =
		deposit && maturityMonth !== NO_MONTH
			? `${maturityYear}-${maturityMonth}`
			: undefined;
	const rateWrong = deposit ? rateProblem(rate) : null;
	// The person's own rate and ASNB's Class B answer (#316): kept for the projection.
	const ownRateKind = isOwnRateKind(kind) ? kind : null;
	const [ownRate, setOwnRate] = useState<number | null>(
		item && "ownRate" in item ? (item.ownRate ?? null) : null,
	);
	const ownRateWrong =
		ownRateKind !== null && ownRateProblem(ownRateKind, ownRate) !== null;
	const [classB, setClassB] = useState(
		kept?.kind === "asnb" && kept.classB === true,
	);
	const monthsWrong = deposit
		? depositMonthsProblem(placed, maturity, now)
		: null;
	// SSPN's and PRS's amount paid in this year, and SSPN's taken out (#315): the field is this
	// year's. An earlier year's figure stays as it is, labelled with its year, until this year's is
	// typed in its place.
	const thisYear = Number(now.slice(0, 4));
	const paying = isPaidInKind(kind);
	const takingOut = isTakenOutKind(kind);
	const [paid, setPaid] = useState<Sen | null>(
		kept?.paidThisYear?.year === thisYear ? kept.paidThisYear.amount : null,
	);
	const [taken, setTaken] = useState<Sen | null>(
		kept?.takenOutThisYear?.year === thisYear
			? kept.takenOutThisYear.amount
			: null,
	);
	const paidBefore =
		kept?.paidThisYear && kept.paidThisYear.year < thisYear
			? kept.paidThisYear
			: undefined;
	const takenBefore =
		kept?.takenOutThisYear && kept.takenOutThisYear.year < thisYear
			? kept.takenOutThisYear
			: undefined;
	const paidWrong = paying && yearAmountProblem(paid) !== null;
	const takenWrong = takingOut && yearAmountProblem(taken) !== null;
	// A unit trust, shares or gold from a prefilled link is one value (#320): its form keeps it so.
	const byUnits = isUnitsKind(kind) && !(item && "value" in item);
	const problem = byUnits ? null : valueProblem(value, valueMin(kind));
	const reading = readUnits(units, price);
	const unitsProblem = byUnits ? problemOf(reading.units) : null;
	const priceProblem = byUnits ? problemOf(reading.price) : null;
	const dateProblem = asAtProblem(asAt, thisMonth());
	const thing = isThing(kind);
	useFocusOnOpen(NAME_ID);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		const entry = entryFor(kind, byUnits, {
			name: cleanName(name),
			asAt,
			value,
			units: isDecimal(reading.units) ? reading.units.text : null,
			price: isDecimal(reading.price) ? reading.price.text : null,
			share,
		});
		// The first field that's wrong, in the form's order, takes focus.
		const first = (
			[
				[problem !== null, VALUE_ID],
				[unitsProblem !== null, UNITS_ID],
				[
					priceProblem !== null || (byUnits && reading.total !== null),
					PRICE_ID,
				],
				[shareProblem !== null, SHARE_ID],
				[dateProblem !== null, MONTH_ID],
				[rateWrong !== null, RATE_ID],
				[ownRateWrong, OWN_RATE_ID],
				[monthsWrong === "placed-future", PLACED_MONTH_ID],
				[monthsWrong === "matures-before", MATURITY_MONTH_ID],
				[paidWrong, PAID_ID],
				[takenWrong, TAKEN_ID],
			] as const
		).find(([wrong]) => wrong)?.[1];
		// `entry` is null while units or a price don't read, so their problems stop a save there.
		if (first === undefined && entry) {
			const paidFigure =
				paid !== null ? { year: thisYear, amount: paid } : paidBefore;
			const takenFigure =
				taken !== null ? { year: thisYear, amount: taken } : takenBefore;
			const current = {
				...(deposit && rate !== null && { rate }),
				...(placed !== undefined && { placed }),
				...(maturity !== undefined && { maturity }),
				...(paying && paidFigure && { paidThisYear: paidFigure }),
				...(takingOut && takenFigure && { takenOutThisYear: takenFigure }),
				...(ownRateKind !== null && ownRate !== null && { ownRate }),
				...(kind === "asnb" && classB && { classB: true as const }),
			};
			// No choice shown, nothing to link: the item's link, if any, stays as it is.
			onSave(
				{ ...entry, ...current },
				shared && linkable ? (loan?.id ?? null) : undefined,
			);
		} else {
			setTried(true);
			document.getElementById(first ?? MONTH_ID)?.focus();
		}
	};
	const errorFor = (wrong: typeof problem) =>
		wrong === null
			? undefined
			: wrong === "too-large"
				? withFigures(errors["too-large"](formatRinggit(value ?? VALUE_MAX)))
				: errors[wrong];
	// The price carries what's wrong with units × price, once both are numbers above zero: it's a
	// field, so the message is announced with it and Save can focus it; the Total isn't (CR310 Q6).
	const priceError =
		priceProblem !== null
			? errors[priceProblem]
			: reading.total === "too-large" && reading.sen !== null
				? withFigures(errors["too-large"](formatSen(reading.sen)))
				: reading.total === "zero"
					? errors["total-zero"]
					: undefined;
	const gold = kind === "gold";
	// The item as typed, once its value and share read: what the share counts for, and what's left
	// after the loan chosen (#314).
	const typed: Item | null =
		isShareKind(kind) && value !== null && problem === null && share !== null
			? {
					id: item?.id ?? 0,
					kind,
					name,
					asAt,
					value,
					...(share < SHARE_FULL && { share }),
				}
			: null;
	const after = typed && loan ? afterLoan(typed, loan, pageMonth) : null;
	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{item ? null : (
				<Button
					variant="tertiary"
					aria-label={FORM.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			)}
			<TextField
				id={NAME_ID}
				label={FORM.name}
				description={FORM.nameHelp}
				value={name}
				// Leading spaces don't count towards the limit, typed or pasted, as on Commitments.
				onChange={(typed) => setName(typed.trimStart().slice(0, NAME_MAX))}
				className="max-w-sm"
			/>
			{byUnits ? (
				<div className="flex flex-col gap-3">
					{/* TextField, not NumberField: units and a price are kept as the exact decimal text
					    typed (spec #306), which NumberField would turn into a floating-point number. */}
					<div className="flex flex-wrap gap-3">
						<TextField
							id={UNITS_ID}
							label={gold ? FORM.grams : FORM.units}
							inputMode="decimal"
							autoComplete="off"
							maxLength={DECIMAL_TYPED_MAX}
							value={units}
							onChange={setUnits}
							aria-describedby={UNITS_HELP_ID}
							isInvalid={tried && unitsProblem !== null}
							errorMessage={
								unitsProblem === null ? undefined : errors[unitsProblem]
							}
							className="min-w-0 flex-1 basis-40"
						/>
						<TextField
							id={PRICE_ID}
							label={gold ? FORM.priceGram : FORM.priceUnit}
							inputMode="decimal"
							autoComplete="off"
							maxLength={DECIMAL_TYPED_MAX}
							value={price}
							onChange={setPrice}
							aria-describedby={UNITS_HELP_ID}
							isInvalid={tried && priceError !== undefined}
							errorMessage={priceError}
							className="min-w-0 flex-1 basis-40"
						/>
					</div>
					<p id={UNITS_HELP_ID} className="text-small text-content-secondary">
						{FORM.unitsHelp}
					</p>
					{reading.sen === null ? null : (
						<p
							className="flex flex-wrap justify-between gap-x-3 text-body"
							data-figure="total"
							data-sen={String(reading.sen)}
						>
							<span>{FORM.total}</span>
							<span className="min-w-0 tabular-nums wrap-anywhere">
								{breakAfterCommas(formatSen(reading.sen))}
							</span>
						</p>
					)}
				</div>
			) : (
				<MoneyField
					id={VALUE_ID}
					label={thing ? FORM.valueThing : FORM.value}
					description={thing ? FORM.valueThingHelp : undefined}
					defaultValue={item && "value" in item ? item.value : undefined}
					maxValue={VALUE_MAX}
					onLiveChange={setValue}
					onChange={setValue}
					isInvalid={tried && problem !== null}
					errorMessage={errorFor(problem)}
					className="max-w-sm"
				/>
			)}
			{shared ? (
				<div className="flex flex-col gap-3">
					{/* TextField, not NumberField: a share is read as typed, in whole-number arithmetic. */}
					<TextField
						id={SHARE_ID}
						label={FORM.share}
						description={FORM.shareHelp}
						inputMode="decimal"
						autoComplete="off"
						maxLength={DECIMAL_TYPED_MAX}
						value={shareText}
						onChange={setShareText}
						isInvalid={tried && shareProblem !== null}
						errorMessage={
							shareProblem === null
								? undefined
								: errors[`share-${shareProblem}`]
						}
						className="max-w-sm"
					/>
					{typed !== null && share !== null && share < SHARE_FULL ? (
						<p
							className="flex flex-wrap justify-between gap-x-3 text-body"
							data-figure="share-value"
							data-sen={countedValue(typed)}
						>
							<span>{FORM.shareValue}</span>
							<span className="min-w-0 tabular-nums wrap-anywhere">
								{breakAfterCommas(formatRinggit(countedValue(typed)))}
							</span>
						</p>
					) : null}
				</div>
			) : null}
			{isShareKind(kind) ? (
				!linkable ? (
					<p
						className="text-small text-content-secondary"
						data-note={fromLink ? "loans-from-link" : "loans-unreadable"}
					>
						{fromLink ? FORM.loansFromLink : FORM.loansUnreadable}
					</p>
				) : loans.length === 0 ? (
					<p className="text-small text-content-secondary" data-note="no-loans">
						{FORM.noLoans[kind]}
					</p>
				) : (
					<div className="flex flex-col gap-3">
						<RadioGroup
							id={LOAN_ID}
							label={FORM.loanQuestion}
							value={loanChoice}
							onChange={setLoanChoice}
						>
							{loans.map((line) => {
								const owed = loanOwed(line, pageMonth);
								const loanName = lineName(line.kind, line.name);
								const option =
									owed === null
										? FORM.loanOptionNotGiven(loanName)
										: FORM.loanOption(loanName, owed);
								// The amount breaks only after a comma, and stays whole where it fits
								// (QA310-1); its name is the same words, as one string.
								return (
									<Radio
										key={line.id}
										value={String(line.id)}
										aria-label={option}
									>
										{withFigures(option)}
									</Radio>
								);
							})}
							<Radio value={NO_LOAN}>{FORM.noLoan}</Radio>
						</RadioGroup>
						{/* With no amount owed given, the choice says so, and there's nothing to take off. */}
						{after?.after == null ? null : (
							<p
								className="flex flex-wrap justify-between gap-x-3 text-body"
								data-figure="after-loan"
								data-sen={after.after}
							>
								<span>{FORM.afterLoan}</span>
								<span className="min-w-0 tabular-nums wrap-anywhere">
									{breakAfterCommas(formatRinggit(after.after))}
								</span>
							</p>
						)}
					</div>
				)
			) : null}
			<AsAtFields
				legend={FORM.asAt}
				help={FORM.asAtHelp}
				monthId={MONTH_ID}
				yearId={YEAR_ID}
				month={month}
				year={year}
				years={years}
				onMonth={setMonth}
				onYear={setYear}
				invalid={tried && dateProblem !== null}
			/>
			{deposit ? (
				<>
					<NumberField
						id={RATE_ID}
						label={FORM.rate}
						formatOptions={{
							style: "percent",
							minimumFractionDigits: 2,
							maximumFractionDigits: 2,
						}}
						// No minValue: a minus sign shows the error on Save, not a silent
						// revert (QA316-1).
						defaultValue={rate === null ? undefined : rate / 10_000}
						onLiveChange={(n) => setRate(toBasisPoints(n))}
						onChange={(n) => setRate(toBasisPoints(n))}
						isInvalid={tried && rateWrong !== null}
						errorMessage={rateWrong === null ? undefined : errors.rate}
						className="max-w-sm"
					/>
					<AsAtFields
						legend={FORM.placed}
						monthId={PLACED_MONTH_ID}
						yearId={PLACED_YEAR_ID}
						month={placedMonth}
						year={placedYear}
						years={placedYears}
						onMonth={setPlacedMonth}
						onYear={setPlacedYear}
						invalid={tried && monthsWrong === "placed-future"}
						none={FORM.notGiven}
					/>
					<AsAtFields
						legend={FORM.matures}
						help={FORM.maturedNote}
						monthId={MATURITY_MONTH_ID}
						yearId={MATURITY_YEAR_ID}
						month={maturityMonth}
						year={maturityYear}
						years={maturityYearsOffered}
						onMonth={setMaturityMonth}
						onYear={setMaturityYear}
						invalid={tried && monthsWrong === "matures-before"}
						none={FORM.notGiven}
						error={errors["matures-before"]}
					/>
				</>
			) : null}
			{kind === "asnb" ? (
				<ClassBField classB={classB} onClassB={setClassB} />
			) : null}
			{ownRateKind !== null ? (
				<OwnRateField
					kind={ownRateKind}
					rate={ownRate}
					onRate={setOwnRate}
					invalid={tried}
					classB={classB}
				/>
			) : null}
			{paying ? (
				<YearAmountField
					id={PAID_ID}
					label={FORM.paidIn(thisYear)}
					amount={paid}
					before={paidBefore && LIST.paidIn(paidBefore.year, paidBefore.amount)}
					helpId={takingOut ? `${TAKEN_ID}-help` : undefined}
					onChange={setPaid}
					invalid={tried && paidWrong}
				/>
			) : null}
			{takingOut ? (
				<YearAmountField
					id={TAKEN_ID}
					label={FORM.takenOut(thisYear)}
					amount={taken}
					before={
						takenBefore && LIST.takenOut(takenBefore.year, takenBefore.amount)
					}
					onChange={setTaken}
					invalid={tried && takenWrong}
				/>
			) : null}
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{FORM.save}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{FORM.cancel}
				</Button>
			</div>
			{item ? (
				<div className="border-t border-line-neutral pt-4">
					<InlineConfirm
						question={FORM.removeConfirm(itemName(item.kind, item.name))}
						yes={FORM.remove}
						keep={FORM.removeKeep}
						onYes={() => onRemove(item)}
						trigger={(ask) => (
							<Button
								variant="tertiary"
								className="px-0"
								aria-label={FORM.removeLabel(
									itemName(item.kind, item.name),
									countedValue(item),
								)}
								{...ask}
							>
								{FORM.remove}
							</Button>
						)}
					/>
				</div>
			) : null}
		</form>
	);
}

/** A rate typed as a percent, in hundredths of a percent; null when empty. */
const toBasisPoints = (n: number | null) =>
	n === null || Number.isNaN(n) ? null : Math.round(n * 10_000);

/** What's wrong with a typed number, if anything. */
const problemOf = (read: ReturnType<typeof readUnits>["units"]) =>
	isDecimal(read) ? null : read.problem;

/**
 * The item a form saves, but for its id: its kind's own fields, once they read; null while they
 * don't.
 */
function entryFor(
	kind: FormKind,
	byUnits: boolean,
	fields: {
		name: string;
		asAt: string;
		value: Sen | null;
		units: string | null;
		price: string | null;
		/** A property's or vehicle's share, in hundredths of a percent (#314); null while it doesn't read. */
		share: number | null;
	},
): Entry | null {
	const { name, asAt, value, units, price, share } = fields;
	if (byUnits && isUnitsKind(kind))
		return units === null || price === null
			? null
			: { kind: kind satisfies UnitsKind, name, asAt, units, price };
	if (value === null) return null;
	const entry = { kind, name, asAt, value };
	if (!isShareKind(kind)) return entry;
	if (share === null) return null;
	// All of it is no share, as on an item saved before #314.
	return share < SHARE_FULL ? { ...entry, share } : entry;
}

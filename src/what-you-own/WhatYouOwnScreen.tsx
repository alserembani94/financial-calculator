import { useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import {
	type FormEvent,
	type ReactNode,
	useEffect,
	useId,
	useState,
} from "react";
import { Button as RACButton } from "react-aria-components";
import { AGE_MAX, AGE_MIN } from "#/breakdown";
import {
	Button,
	Card,
	formatRinggit,
	InlineAlert,
	MoneyField,
	NumberField,
	Radio,
	RadioGroup,
	ResultFigure,
	Select,
	SelectItem,
	type Sen,
	TextField,
	Wordmark,
} from "#/design-system";
import { salaryStorageKey } from "#/salary/storage";
import { cleanName, NAME_MAX, thisMonth } from "#/site/device-list";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import {
	AddSheet,
	pickTile,
	useFocusAfterClose,
	useFocusOnOpen,
} from "#/site/sheet/sheet";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "./break-after-commas";
import { itemValue, whatYouOwn } from "./calculate";
import {
	accountProblem,
	accountsAt,
	EPF_HASH,
	type EpfAccounts,
	type EpfFrom55,
	type EpfUnder55,
	epfTotal,
	isFrom55,
	isFrom55Age,
	monthlyProblem,
	pastYearLimit,
	thisDay,
	VOLUNTARY_ROUTES,
	type VoluntaryRoute,
} from "./epf";
import { loadOwn, savedAge } from "./epf-store";
import {
	asAtProblem,
	type Entry,
	type EpfItem,
	edited,
	type FormKind,
	ITEMS_MAX,
	type Item,
	isEpfItem,
	isThing,
	isUnitsKind,
	type Kind,
	PICKER_GROUPS,
	PICKER_ORDER,
	pickerGroupOf,
	type UnitsKind,
	VALUE_MAX,
	type ValueKind,
	valueProblem,
} from "./index";
import {
	epfItemIn,
	type Loaded,
	loadWhatYouOwn,
	nextId,
	saveWhatYouOwn,
	whatYouOwnStorageKey,
} from "./storage";
import { formatSen, isDecimal, readUnits } from "./units";
import { WHAT_YOU_OWN_WORDS } from "./words";

/**
 * What the sheet shows: nothing, the picker (back from `from`'s form), a kind's form, or EPF's
 * (from the picker, with Back, or from its row or Your map, without).
 */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Kind }
	| { at: "form"; kind: FormKind; item?: Item }
	| { at: "epf"; picked: boolean };

/** The form's fields' fixed ids: one form shows at a time, so they're never repeated. */
const NAME_ID = "own-name";
const VALUE_ID = "own-value";
/** A units item's fields, and their help (#310). */
const UNITS_ID = "own-units";
const PRICE_ID = "own-price";
const UNITS_HELP_ID = "own-units-help";
/**
 * The most characters units or a price take, typed or pasted (CR310-4): "RM 99,999,999,999.9999"
 * with room for spaces. Any product of two numbers that long is past an item's most already.
 */
const DECIMAL_TYPED_MAX = 24;
const MONTH_ID = "own-as-at-month";
const YEAR_ID = "own-as-at-year";
/** How many years back the "as at" year goes, this one included. */
const YEARS_BACK = 10;
/**
 * "Add what you own", or the message in its place once the list is full: whichever shows takes
 * focus when the sheet closes and the button that opened it is gone.
 */
const ADD_ID = "own-add";
const FULL_ID = "own-full";
const FOCUS_FALLBACKS = [ADD_ID, FULL_ID] as const;
/**
 * Whether the list holds the most it keeps, counting kept items this build can't read. EPF isn't
 * counted: it's always listed (#311).
 */
const isFull = ({ items, unread = 0 }: Loaded) =>
	items.filter((item) => !isEpfItem(item)).length + unread >= ITEMS_MAX;
/** An item's row, by its id: unique in the list (#206). */
const rowId = (item: Item) => `own-${item.id}`;
/** An item's Edit button. */
const editId = (item: Item) => `own-${item.id}-edit`;
/** EPF's row and its Edit: one, there before anything is entered (#311). */
const EPF_ROW_ID = "own-epf";
const EPF_EDIT_ID = "own-epf-edit";

/**
 * What you own (spec #306, #307): what the person owns, added by kind through a sheet, as
 * Commitments' lines are (#288.6), listed under the picker's three groups, each with its value, its
 * "as at" month and Edit, and saved in its own record on this device. It needs no salary.
 *
 * Layout A from the prototype (#284): on phones one column in the page's order, the top, the
 * total, then the list; from `lg`, the list on the left and the total on the right, as Commitments
 * puts its hero. #307 shows what the person owns in total; net worth with what's owed, the split by
 * when money can be used, and the measures join that column with #312 and #313.
 *
 * The picker shows all 14 kinds. Unit trusts, shares and gold take units and a price a unit (#310);
 * EPF (#311) can be picked once its own form is built, and shows as not available until then.
 */
export function WhatYouOwnScreen() {
	const { PAGE, HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	// Your map's figure, if Salary's record still holds one, is carried into EPF first (#311).
	const [loaded, setLoaded] = useState(loadOwn);
	const { items, blocked } = loaded;
	// The age saved with Salary's details picks EPF's accounts; without one, EPF's form asks (#311).
	const [age, setAge] = useState(savedAge);
	// From Your map's "Edit on What you own" (`#edit-epf`): EPF's form open. Read once, as the page
	// arrives, then the hash goes, as Salary's `#edit` does (CR121-2). `warn: false` and the
	// window's address are only for unit tests with no router.
	const router = useRouter({ warn: false });
	const [askedEpf] = useState(
		() =>
			(router ? router.history.location : window.location).hash === EPF_HASH,
	);
	const [sheet, setSheet] = useState<Sheet>(
		askedEpf ? { at: "epf", picked: false } : { at: "closed" },
	);
	useEffect(() => {
		if (!askedEpf) return;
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
	}, [askedEpf, router]);
	// Where focus goes once the sheet has closed, when what opened it is gone: Add once a removed
	// item's row is gone, or the message once the list fills and Add is gone.
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);

	// Another tab changed the list, or Clear saved details cleared it (CR307-2, QA307-2): show
	// what's kept now. An item's open form closes if the item is gone, with focus on Add; a new
	// item's form stays open, with what's typed, and Save adds it to the list as it is then.
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			// Salary's record holds the age, and Your map's figure from a link's Save (#311).
			if (
				event.key !== null &&
				event.key !== whatYouOwnStorageKey &&
				event.key !== salaryStorageKey
			)
				return;
			const now = loadOwn();
			setLoaded(now);
			setAge(savedAge());
			const open = sheet.at === "form" ? sheet.item : undefined;
			if (open && !now.items.some(({ id }) => id === open.id)) {
				setSheet({ at: "closed" });
				setFocusTo(ADD_ID);
			}
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, [sheet, setFocusTo]);

	/**
	 * Saves a change to the list as it's kept now, read again first, so a save never brings back
	 * what another tab removed or Clear saved details cleared, nor loses what another tab added.
	 */
	const change = (edit: (now: Loaded) => Item[]) => {
		const now = loadWhatYouOwn();
		const next = edit(now);
		const after = { ...now, items: next, blocked: !saveWhatYouOwn(next) };
		setLoaded(after);
		return after;
	};
	const onSave = (item: Item | undefined, entry: Entry) => {
		const after = change((now) =>
			item
				? now.items.map((each) =>
						each.id === item.id ? edited(each, entry) : each,
					)
				: // Filled in another tab meanwhile: the message in Add's place says so.
					isFull(now)
					? now.items
					: [...now.items, { ...entry, id: nextId(now.items) }],
		);
		setSheet({ at: "closed" });
		// An edited item's Edit stays in place, so the sheet gives it focus back itself.
		if (!item && isFull(after)) setFocusTo(FULL_ID);
	};
	/**
	 * EPF's form saved: the item as the form holds it, in the EPF item's place, or added. EPF is
	 * never counted towards the most kept, so it's always added.
	 */
	const onSaveEpf = (entry: Omit<EpfItem, "id">) => {
		change((now) => {
			const kept = epfItemIn(now.items);
			return kept
				? now.items.map((each) =>
						each === kept ? { ...entry, id: kept.id } : each,
					)
				: [...now.items, { ...entry, id: nextId(now.items) }];
		});
		// From the picker, Add takes focus back, as after adding anything. From EPF's Edit it's that
		// Edit; from Your map's link nothing opened the sheet here, so EPF's Edit takes it too.
		closeSheet();
	};
	/** Closes the sheet. EPF's form opened by Your map's link gives focus to EPF's Edit. */
	const closeSheet = () => {
		if (sheet.at === "epf" && !sheet.picked) setFocusTo(EPF_EDIT_ID);
		setSheet({ at: "closed" });
	};
	const onRemove = (item: Item) => {
		change((now) => now.items.filter(({ id }) => id !== item.id));
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};
	const { own } = whatYouOwn(items);
	const full = isFull(loaded);
	const epf = epfItemIn(items);
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				current="what-you-own"
				wordmark={<Wordmark href={href("/")} />}
			/>
			{/* From `lg`, as Commitments: the top and the total share the first rows, and the list runs
			    under the top, so it stays right under it however tall the results column grows. */}
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 lg:grid lg:max-w-6xl lg:grid-cols-5 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
				<div className="flex flex-col gap-2 lg:col-span-3 lg:row-start-1">
					<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
						{PAGE.heading}
					</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
					<p className="text-small text-content-secondary">{PAGE.privacy}</p>
				</div>
				<div className="lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1">
					<ResultFigure
						label={HERO.label}
						amount={own}
						headingLevel={2}
						figure="own"
					/>
				</div>
				<div className="flex flex-col gap-6 lg:col-span-3 lg:col-start-1 lg:row-start-2">
					<OwnList items={items} age={age} onEdit={setSheet} />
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
					{blocked ? (
						<p
							className="border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary"
							data-note="blocked"
						>
							{PAGE.blocked}
						</p>
					) : null}
				</div>
			</main>
			<SiteFooter />
			<OwnSheet
				sheet={sheet}
				epf={epf}
				age={age}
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
 * A line or message with figures among its words ("9,999,999.9999 units at RM 10.00", "RM
 * 100,001,000.00 is more than this page can keep (RM 100,000,000.00 an item)."): each figure with
 * a thousands comma, with what's joined to it ("RM", a bracket), is kept whole on a line wherever
 * it fits, and only where it can't fit the width does it break, after a comma (PM310-1, QA310-1).
 * An inline block does both: the line breaks round it as round one word, and it's never wider than
 * the line, so inside it the breaks after its commas take over.
 */
function withFigures(text: string): ReactNode {
	return text.split(/( )/).map((part, i) =>
		/\d,\d/.test(part) ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed text, never reordered.
			<span key={i} className="inline-block max-w-full">
				{breakAfterCommas(part)}
			</span>
		) : (
			part
		),
	);
}

/** A list's row, as Commitments' rows. */
const ROW =
	"flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";

/**
 * "What you own" (copy §5): the items under the picker's groups, in the order added, each with its
 * name (its kind's under it when it has its own), its "as at" month, its value and Edit. EPF is
 * always first under Money and schemes, "Not entered yet" until it is (#311). With nothing added,
 * the line that says to start there (copy §2).
 */
function OwnList({
	items,
	age,
	onEdit,
}: {
	items: readonly Item[];
	/** The age EPF's accounts are shown for: Salary's, else the one EPF's form was given. */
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
										onEdit={() => onEdit({ at: "epf", picked: false })}
									/>
								) : null}
								{inGroup.map((item) => {
									const name = itemName(item.kind, item.name);
									const value = itemValue(item);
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
												<span
													className="text-small text-content-secondary"
													data-as-at={item.asAt}
												>
													{LIST.asAt(item.asAt)}
												</span>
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
													className="px-0"
													onPress={() =>
														onEdit({ at: "form", kind: item.kind, item })
													}
												>
													{LIST.edit}
												</Button>
											</div>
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

/**
 * EPF's row (#311): its accounts as the age shows them, any note on them, the voluntary amount, the
 * i-Invest units on their own line outside the EPF total, the "as at" month, the EPF total and
 * Edit. Before anything is entered, "Not entered yet". It has no Remove (story 34).
 */
function EpfRow({
	item,
	age,
	onEdit,
}: {
	item: EpfItem | undefined;
	age: number | null;
	onEdit: () => void;
}) {
	const { LIST, KINDS, EPF } = useWords(WHAT_YOU_OWN_WORDS);
	const name = KINDS.epf.name;
	const shown = item ? accountsAt(item.epf, age, item.combined) : null;
	const total = shown ? epfTotal(shown.accounts) : null;
	return (
		<li id={EPF_ROW_ID} data-kind="epf" className={ROW}>
			<div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start py-2.5">
				<span className="text-body wrap-break-word">{name}</span>
				{item && shown ? (
					<>
						<span
							className="text-small text-content-secondary"
							data-line="accounts"
						>
							{withFigures(accountsLine(LIST, shown.accounts))}
						</span>
						{shown.note ? (
							<span
								className="text-small text-content-secondary"
								data-note={shown.note}
							>
								{shown.note === "moved" ? EPF.moved : EPF.combined}
							</span>
						) : null}
						{item.monthly !== undefined && item.route !== undefined ? (
							<span
								className="text-small text-content-secondary"
								data-line="voluntary"
							>
								{withFigures(LIST.voluntary(item.monthly, item.route))}
							</span>
						) : null}
						{item.invest ? (
							<span
								className="text-small text-content-secondary"
								data-line="invest"
								data-sen={item.invest.value}
							>
								{withFigures(LIST.invest(item.invest.value, item.invest.asAt))}
							</span>
						) : null}
						<span
							className="text-small text-content-secondary"
							data-as-at={item.asAt}
						>
							{LIST.asAt(item.asAt)}
						</span>
					</>
				) : null}
			</div>
			<div className="ms-auto flex min-w-0 flex-wrap items-baseline justify-end gap-x-3">
				<span
					className="min-w-0 py-2.5 tabular-nums wrap-anywhere"
					data-figure="value"
					data-sen={total ?? undefined}
				>
					{total === null
						? LIST.notEntered
						: breakAfterCommas(formatRinggit(total))}
				</span>
				<Button
					id={EPF_EDIT_ID}
					variant="tertiary"
					aria-label={
						total === null
							? LIST.editNotEntered(name)
							: LIST.editLabel(name, total)
					}
					className="px-0"
					onPress={onEdit}
				>
					{LIST.edit}
				</Button>
			</div>
		</li>
	);
}

/** EPF's accounts as the list's line says them: three under 55, two from 55. */
function accountsLine(
	LIST: {
		epfAccounts: (p: Sen, s: Sen, f: Sen) => string;
		epfAccounts55: (a: Sen, e: Sen) => string;
	},
	accounts: EpfAccounts,
) {
	return isFrom55(accounts)
		? LIST.epfAccounts55(accounts.akaun55, accounts.emas)
		: LIST.epfAccounts(
				accounts.persaraan,
				accounts.sejahtera,
				accounts.fleksibel,
			);
}

/** The sheet: the picker, then the kind's form; or, from an item, its form to edit. */
function OwnSheet({
	sheet,
	epf,
	age,
	onSheet,
	onClose,
	onSave,
	onSaveEpf,
	onRemove,
}: {
	sheet: Sheet;
	epf: EpfItem | undefined;
	age: number | null;
	onSheet: (sheet: Sheet) => void;
	onClose: () => void;
	onSave: (item: Item | undefined, entry: Entry) => void;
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
				/>
			) : sheet.at === "form" ? (
				<OwnForm
					kind={sheet.kind}
					item={sheet.item}
					onBack={() => onSheet({ at: "pick", from: sheet.kind })}
					onCancel={onClose}
					onSave={(entry) => onSave(sheet.item, entry)}
					onRemove={onRemove}
				/>
			) : null}
		</AddSheet>
	);
}

/** "What do you want to add?" (copy §9): the 14 kinds in their three groups, each with its line. */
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
						<ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
							{PICKER_GROUPS[group]
								.filter((kind) => kind !== "epf" || !hideEpf)
								.map((kind) => (
									<li key={kind}>
										<KindTile
											kind={kind}
											autoFocus={kind === from}
											onPick={onPick}
										/>
									</li>
								))}
						</ul>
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
			<span id={nameId} className="text-body font-semibold">
				{KINDS[kind].name}
			</span>
			{/* A space between, which the column doesn't show: the text reads as two parts. */}{" "}
			<span id={lineId} className="text-small text-content-secondary">
				{KINDS[kind].line}
			</span>
		</RACButton>
	);
}

/** The "as at" years offered: this year and the ones before it, and a saved one older than those. */
function yearsFor(now: string, saved?: string): number[] {
	const year = Number(now.slice(0, 4));
	const years = Array.from({ length: YEARS_BACK }, (_, i) => year - i);
	const savedYear = saved ? Number(saved.slice(0, 4)) : null;
	return savedYear !== null && !years.includes(savedYear)
		? [...years, savedYear]
		: years;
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
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: FormKind;
	/** The item being edited; none when adding. */
	item?: Item;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: Entry) => void;
	onRemove: (item: Item) => void;
}) {
	const { FORM, itemName } = useWords(WHAT_YOU_OWN_WORDS);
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
	const byUnits = isUnitsKind(kind);
	const problem = byUnits ? null : valueProblem(value);
	const reading = readUnits(units, price);
	const unitsProblem = byUnits ? problemOf(reading.units) : null;
	const priceProblem = byUnits ? problemOf(reading.price) : null;
	const dateProblem = asAtProblem(asAt, thisMonth());
	const thing = isThing(kind);
	useFocusOnOpen(NAME_ID);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		const entry = entryFor(kind, {
			name: cleanName(name),
			asAt,
			value,
			units: isDecimal(reading.units) ? reading.units.text : null,
			price: isDecimal(reading.price) ? reading.price.text : null,
		});
		// `entry` is null while units or a price don't read, so their problems stop a save there.
		if (
			problem === null &&
			reading.total === null &&
			dateProblem === null &&
			entry
		)
			onSave(entry);
		else {
			setTried(true);
			const first =
				problem !== null
					? VALUE_ID
					: unitsProblem !== null
						? UNITS_ID
						: priceProblem !== null || (byUnits && reading.total !== null)
							? PRICE_ID
							: MONTH_ID;
			document.getElementById(first)?.focus();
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
									itemValue(item),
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

/**
 * An "as at" month (copy §10.1): a month and a year, from this year back `YEARS_BACK`, with a
 * saved older year kept. A month after this one is an error, shown once Save is pressed.
 */
function AsAtFields({
	legend,
	help,
	monthId,
	yearId,
	month,
	year,
	years,
	onMonth,
	onYear,
	invalid,
}: {
	legend: string;
	help?: string;
	monthId: string;
	yearId: string;
	month: string;
	year: string;
	years: readonly number[];
	onMonth: (month: string) => void;
	onYear: (year: string) => void;
	invalid: boolean;
}) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
			<legend className="mb-1 p-0 text-body font-semibold">{legend}</legend>
			{help ? (
				<p className="text-small text-content-secondary">{help}</p>
			) : null}
			<div className="flex flex-wrap gap-3">
				<Select
					id={monthId}
					label={FORM.month}
					placeholder={CONTROLS.choose}
					selectedKey={month}
					onSelectionChange={(key) => {
						if (typeof key === "string") onMonth(key);
					}}
					isInvalid={invalid}
					errorMessage={FORM.errors.future}
					className="min-w-0 flex-1 basis-40"
				>
					{Array.from({ length: 12 }, (_, i) => {
						const id = String(i + 1).padStart(2, "0");
						return (
							<SelectItem key={id} id={id}>
								{FORM.monthName(i + 1)}
							</SelectItem>
						);
					})}
				</Select>
				<Select
					id={yearId}
					label={FORM.year}
					placeholder={CONTROLS.choose}
					selectedKey={year}
					onSelectionChange={(key) => {
						if (typeof key === "string") onYear(key);
					}}
					className="min-w-0 flex-1 basis-28"
				>
					{years.map((each) => (
						<SelectItem key={each} id={String(each)}>
							{String(each)}
						</SelectItem>
					))}
				</Select>
			</div>
		</fieldset>
	);
}

/** What's wrong with a typed number, if anything. */
const problemOf = (read: ReturnType<typeof readUnits>["units"]) =>
	isDecimal(read) ? null : read.problem;

/**
 * The item a form saves, but for its id: its kind's own fields, once they read; null while they
 * don't.
 */
function entryFor(
	kind: FormKind,
	fields: {
		name: string;
		asAt: string;
		value: Sen | null;
		units: string | null;
		price: string | null;
	},
): Entry | null {
	const { name, asAt, value, units, price } = fields;
	if (isUnitsKind(kind))
		return units === null || price === null
			? null
			: { kind: kind satisfies UnitsKind, name, asAt, units, price };
	return value === null
		? null
		: { kind: kind satisfies ValueKind, name, asAt, value };
}

/** EPF's form's fields' ids (#311): English, as the other forms' and Salary's are. */
const EPF_ID = {
	age: "epf-age",
	persaraan: "epf-persaraan",
	sejahtera: "epf-sejahtera",
	fleksibel: "epf-fleksibel",
	akaun55: "epf-akaun55",
	emas: "epf-emas",
	monthly: "epf-monthly",
	route: "epf-route",
	invest: "epf-invest",
	investMonth: "epf-invest-month",
	investYear: "epf-invest-year",
} as const;

type Under55Field = keyof EpfUnder55;
type From55Field = keyof EpfFrom55;
const UNDER55_FIELDS: readonly Under55Field[] = [
	"persaraan",
	"sejahtera",
	"fleksibel",
];
const FROM55_FIELDS: readonly From55Field[] = ["akaun55", "emas"];

/** Why an age typed in EPF's form can't be used: Salary's checks (story 27). */
function ageProblem(age: number | null): "ageRequired" | "ageRange" | null {
	if (age === null || Number.isNaN(age)) return "ageRequired";
	if (!Number.isInteger(age) || age < AGE_MIN || age > AGE_MAX)
		return "ageRange";
	return null;
}

/** Two account sets alike, account by account. */
const sameAccounts = (a: EpfAccounts, b: EpfAccounts) =>
	JSON.stringify(a) === JSON.stringify(b);

/**
 * EPF's form (copy §10.2, #279's resolution, #311): the accounts as the KWSP app shows them, three
 * under 55 and two from 55, by the age saved with Salary's details or, without one, the age asked
 * here; their total; one "as at" month; a voluntary amount a month and how it's paid, with EPF's
 * yearly limit as a line, never a block; and i-Invest units with their own month, outside the EPF
 * total. An empty account is 0.00. There's no Remove: EPF always stays on the list.
 */
function EpfForm({
	item,
	savedAge,
	picked,
	onBack,
	onCancel,
	onSave,
}: {
	item: EpfItem | undefined;
	/** The age saved with Salary's details, if any: then the form doesn't ask. */
	savedAge: number | null;
	/** Opened from the picker: Back goes there. */
	picked: boolean;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: Omit<EpfItem, "id">) => void;
}) {
	const { EPF, FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const [now] = useState(() => thisMonth());
	const [typedAge, setTypedAge] = useState<number | null>(item?.age ?? null);
	const age = savedAge ?? typedAge;
	const knownAge = age !== null && ageProblem(age) === null ? age : null;
	// Both sets as the item shows them, so the fields keep what's typed when the age crosses 55.
	const [under55, setUnder55] = useState<Record<Under55Field, Sen | null>>(
		() =>
			(item
				? accountsAt(item.epf, 0).accounts
				: {
						persaraan: 0,
						sejahtera: 0,
						fleksibel: 0,
					}) as EpfUnder55,
	);
	const [from55, setFrom55] = useState<Record<From55Field, Sen | null>>(
		() =>
			(item
				? accountsAt(item.epf, AGE_MAX).accounts
				: {
						akaun55: 0,
						emas: 0,
					}) as EpfFrom55,
	);
	// With no age known, the accounts follow what's saved: three until it says two.
	const showFrom55 =
		knownAge !== null
			? isFrom55Age(knownAge)
			: item
				? isFrom55(item.epf)
				: false;
	const note = item ? accountsAt(item.epf, knownAge, item.combined).note : null;
	const [monthly, setMonthly] = useState<Sen | null>(item?.monthly ?? null);
	const [route, setRoute] = useState<VoluntaryRoute | null>(
		item?.route ?? null,
	);
	const [invest, setInvest] = useState<Sen | null>(item?.invest?.value ?? null);
	const [year, setYear] = useState((item?.asAt ?? now).slice(0, 4));
	const [month, setMonth] = useState((item?.asAt ?? now).slice(5, 7));
	const [years] = useState(() => yearsFor(now, item?.asAt));
	const [investYear, setInvestYear] = useState(
		(item?.invest?.asAt ?? now).slice(0, 4),
	);
	const [investMonth, setInvestMonth] = useState(
		(item?.invest?.asAt ?? now).slice(5, 7),
	);
	const [investYears] = useState(() => yearsFor(now, item?.invest?.asAt));
	const [tried, setTried] = useState(false);
	useFocusOnOpen(
		savedAge === null
			? EPF_ID.age
			: showFrom55
				? EPF_ID.akaun55
				: EPF_ID.persaraan,
	);

	const asAt = `${year}-${month}`;
	const investAsAt = `${investYear}-${investMonth}`;
	const accounts: EpfAccounts = showFrom55
		? { akaun55: from55.akaun55 ?? 0, emas: from55.emas ?? 0 }
		: {
				persaraan: under55.persaraan ?? 0,
				sejahtera: under55.sejahtera ?? 0,
				fleksibel: under55.fleksibel ?? 0,
			};
	const fields: readonly (Under55Field | From55Field)[] = showFrom55
		? FROM55_FIELDS
		: UNDER55_FIELDS;
	const typedIn = (field: Under55Field | From55Field) =>
		field in under55
			? under55[field as Under55Field]
			: from55[field as From55Field];
	const ageWrong = savedAge === null ? ageProblem(typedAge) : null;
	const wrongAccount = fields.find(
		(field) => accountProblem(typedIn(field)) !== null,
	);
	const paying = monthly !== null && monthly > 0;
	const monthlyWrong = monthlyProblem(monthly);
	const routeWrong = paying && route === null;
	const investing = invest !== null && invest > 0;
	const investWrong = investing ? valueProblem(invest) : null;
	const investDateWrong = investing
		? asAtProblem(investAsAt, thisMonth())
		: null;
	const dateWrong = asAtProblem(asAt, thisMonth());

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const first =
			ageWrong !== null
				? EPF_ID.age
				: wrongAccount !== undefined
					? EPF_ID[wrongAccount]
					: monthlyWrong !== null
						? EPF_ID.monthly
						: routeWrong
							? EPF_ID.route
							: investWrong !== null
								? EPF_ID.invest
								: investDateWrong !== null
									? EPF_ID.investMonth
									: dateWrong !== null
										? MONTH_ID
										: null;
		if (first !== null) {
			setTried(true);
			// The route is a group of radios: its first one takes focus.
			const target =
				first === EPF_ID.route
					? document.querySelector<HTMLElement>(`#${EPF_ID.route} input`)
					: document.getElementById(first);
			target?.focus();
			return;
		}
		// The day the accounts were entered moves only when they change (Your map's "Entered").
		const kept =
			item && sameAccounts(accountsAt(item.epf, knownAge).accounts, accounts);
		onSave({
			kind: "epf",
			name: "",
			asAt,
			epf: accounts,
			enteredOn: kept ? item.enteredOn : thisDay(),
			...(paying && route !== null && { monthly, route }),
			...(investing && { invest: { value: invest, asAt: investAsAt } }),
			...(savedAge === null && typedAge !== null && { age: typedAge }),
		});
	};

	const errorFor = (field: Under55Field | From55Field) => {
		const value = typedIn(field);
		return accountProblem(value) === null || value === null
			? undefined
			: withFigures(EPF.errors.account(formatRinggit(value)));
	};
	const setAccount = (field: Under55Field | From55Field, value: Sen | null) => {
		if (field in under55) setUnder55((each) => ({ ...each, [field]: value }));
		else setFrom55((each) => ({ ...each, [field]: value }));
	};
	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{picked ? (
				<Button
					variant="tertiary"
					aria-label={FORM.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			) : null}
			<p className="text-body">{EPF.intro}</p>
			{note ? (
				<InlineAlert
					tone="neutral"
					title={note === "moved" ? EPF.moved : EPF.combined}
				/>
			) : null}
			{savedAge === null ? (
				<NumberField
					id={EPF_ID.age}
					label={EPF.age}
					description={EPF.ageHelp}
					formatOptions={{ maximumFractionDigits: 0 }}
					minValue={0}
					value={typedAge ?? Number.NaN}
					onLiveChange={(value) =>
						setTypedAge(value === null || Number.isNaN(value) ? null : value)
					}
					isInvalid={tried && ageWrong !== null}
					errorMessage={ageWrong === null ? undefined : EPF.errors[ageWrong]}
					className="max-w-sm"
				/>
			) : null}
			{fields.map((field) => (
				<MoneyField
					key={field}
					id={EPF_ID[field]}
					label={EPF[field]}
					defaultValue={typedIn(field) ?? undefined}
					onLiveChange={(value) => setAccount(field, value)}
					onChange={(value) => setAccount(field, value)}
					isInvalid={tried && accountProblem(typedIn(field)) !== null}
					errorMessage={errorFor(field)}
					className="max-w-sm"
				/>
			))}
			<p
				className="flex max-w-sm flex-wrap justify-between gap-x-3 text-body"
				data-figure="total"
				data-sen={epfTotal(accounts)}
			>
				<span>{FORM.total}</span>
				<span className="min-w-0 tabular-nums wrap-anywhere">
					{breakAfterCommas(formatRinggit(epfTotal(accounts)))}
				</span>
			</p>
			<p className="text-small text-content-secondary">{EPF.note}</p>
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
				invalid={tried && dateWrong !== null}
			/>
			<MoneyField
				id={EPF_ID.monthly}
				label={EPF.monthly}
				description={EPF.monthlyHelp}
				defaultValue={monthly ?? undefined}
				onLiveChange={setMonthly}
				onChange={setMonthly}
				isInvalid={tried && monthlyWrong !== null}
				errorMessage={
					monthlyWrong === null || monthly === null
						? undefined
						: withFigures(EPF.errors.monthly(formatRinggit(monthly)))
				}
				className="max-w-sm"
			/>
			{paying ? (
				<RadioGroup
					id={EPF_ID.route}
					label={EPF.route}
					value={route}
					onChange={(value) => setRoute(value as VoluntaryRoute)}
					isInvalid={tried && routeWrong}
					errorMessage={EPF.errors.route}
				>
					{VOLUNTARY_ROUTES.map((each) => (
						<Radio key={each} value={each}>
							{EPF.routes[each]}
						</Radio>
					))}
				</RadioGroup>
			) : null}
			{pastYearLimit(monthly, route) && monthly !== null ? (
				<p className="text-small text-content-secondary" data-note="year-limit">
					{withFigures(EPF.yearLimit(monthly * 12))}
				</p>
			) : null}
			<MoneyField
				id={EPF_ID.invest}
				label={EPF.invest}
				description={EPF.investHelp}
				defaultValue={invest ?? undefined}
				onLiveChange={setInvest}
				onChange={setInvest}
				isInvalid={tried && investWrong !== null}
				errorMessage={
					investWrong === "too-large" && invest !== null
						? withFigures(FORM.errors["too-large"](formatRinggit(invest)))
						: undefined
				}
				className="max-w-sm"
			/>
			{investing ? (
				<AsAtFields
					legend={EPF.investAsAt}
					monthId={EPF_ID.investMonth}
					yearId={EPF_ID.investYear}
					month={investMonth}
					year={investYear}
					years={investYears}
					onMonth={setInvestMonth}
					onYear={setInvestYear}
					invalid={tried && investDateWrong !== null}
				/>
			) : null}
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{FORM.save}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{FORM.cancel}
				</Button>
			</div>
		</form>
	);
}

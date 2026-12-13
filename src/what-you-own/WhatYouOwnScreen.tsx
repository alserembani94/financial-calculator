import { ArrowLeft } from "lucide-react";
import {
	type FormEvent,
	Fragment,
	type ReactNode,
	useEffect,
	useId,
	useState,
} from "react";
import { Button as RACButton } from "react-aria-components";
import {
	Button,
	Card,
	formatRinggit,
	MoneyField,
	ResultFigure,
	Select,
	SelectItem,
	type Sen,
	TextField,
	Wordmark,
} from "#/design-system";
import { cleanName, NAME_MAX, thisMonth } from "#/site/device-list";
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
import { SITE_WORDS } from "#/site/words";
import { itemValue, whatYouOwn } from "./calculate";
import {
	asAtProblem,
	type Entry,
	edited,
	type FormKind,
	ITEMS_MAX,
	type Item,
	isFormKind,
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
import { KIND_ICONS } from "./kind-icons";
import {
	type Loaded,
	loadWhatYouOwn,
	nextId,
	saveWhatYouOwn,
	whatYouOwnStorageKey,
} from "./storage";
import { formatSen, isDecimal, readUnits } from "./units";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** What the sheet shows: nothing, the picker (back from `from`'s form), or a kind's form. */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Kind }
	| { at: "form"; kind: FormKind; item?: Item };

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
/** Whether the list holds the most it keeps, counting kept items this build can't read. */
const isFull = ({ items, unread = 0 }: Loaded) =>
	items.length + unread >= ITEMS_MAX;
/** An item's row, by its id: unique in the list (#206). */
const rowId = (item: Item) => `own-${item.id}`;
/** An item's Edit button. */
const editId = (item: Item) => `own-${item.id}-edit`;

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
	const [loaded, setLoaded] = useState(loadWhatYouOwn);
	const { items, blocked } = loaded;
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	// Where focus goes once the sheet has closed, when what opened it is gone: Add once a removed
	// item's row is gone, or the message once the list fills and Add is gone.
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);

	// Another tab changed the list, or Clear saved details cleared it (CR307-2, QA307-2): show
	// what's kept now. An item's open form closes if the item is gone, with focus on Add; a new
	// item's form stays open, with what's typed, and Save adds it to the list as it is then.
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			if (event.key !== null && event.key !== whatYouOwnStorageKey) return;
			const now = loadWhatYouOwn();
			setLoaded(now);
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
	const onRemove = (item: Item) => {
		change((now) => now.items.filter(({ id }) => id !== item.id));
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};
	const { own } = whatYouOwn(items);
	const full = isFull(loaded);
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
					<OwnList items={items} onEdit={setSheet} />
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
				onSheet={setSheet}
				onSave={onSave}
				onRemove={onRemove}
			/>
		</div>
	);
}

/**
 * Text with a line break offered after each comma, so an amount at a narrow width with large text
 * breaks only between its digit groups, "RM 100,000,/000.00", never inside one (QA307-5). For an
 * amount alone; a line or a message with figures among its words goes through `withFigures`.
 */
function breakAfterCommas(text: string): ReactNode {
	const parts = text.split(",");
	return parts.map((part, i) => (
		// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed text, never reordered.
		<Fragment key={i}>
			{part}
			{i < parts.length - 1 ? (
				<>
					,<wbr />
				</>
			) : null}
		</Fragment>
	));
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
 * name (its kind's under it when it has its own), its "as at" month, its value and Edit. With
 * nothing added, the line that says so.
 */
function OwnList({
	items,
	onEdit,
}: {
	items: readonly Item[];
	onEdit: (sheet: Sheet) => void;
}) {
	const { PAGE, LIST, GROUPS, KINDS, itemName } = useWords(WHAT_YOU_OWN_WORDS);
	const headingId = useId();
	const groupId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{LIST.heading}
				</h2>
				{items.length === 0 ? (
					<p className="text-body">{PAGE.empty}</p>
				) : (
					PICKER_ORDER.map((group) => {
						const inGroup = items.filter(
							(item) => pickerGroupOf(item.kind) === group,
						);
						if (inGroup.length === 0) return null;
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
					})
				)}
			</Card>
		</section>
	);
}

/** The sheet: the picker, then the kind's form; or, from an item, its form to edit. */
function OwnSheet({
	sheet,
	onSheet,
	onSave,
	onRemove,
}: {
	sheet: Sheet;
	onSheet: (sheet: Sheet) => void;
	onSave: (item: Item | undefined, entry: Entry) => void;
	onRemove: (item: Item) => void;
}) {
	const { PICKER, KINDS } = useWords(WHAT_YOU_OWN_WORDS);
	const title = sheet.at === "form" ? KINDS[sheet.kind].name : PICKER.title;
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
				<OwnForm
					kind={sheet.kind}
					item={sheet.item}
					onBack={() => onSheet({ at: "pick", from: sheet.kind })}
					onCancel={() => onSheet({ at: "closed" })}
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
	onPick,
	onCancel,
}: {
	/** The kind whose form "Back" came from: it takes focus again. */
	from?: Kind;
	onPick: (kind: FormKind) => void;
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
							{PICKER_GROUPS[group].map((kind) => (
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

/**
 * A kind's tile: its name, then its line, both its name for screen readers, so what it's called
 * holds what it shows (QA307-4). EPF, whose own form comes later (#311), is shown, and can't be
 * picked yet.
 */
function KindTile({
	kind,
	autoFocus,
	onPick,
}: {
	kind: Kind;
	autoFocus: boolean;
	onPick: (kind: FormKind) => void;
}) {
	const { KINDS } = useWords(WHAT_YOU_OWN_WORDS);
	const nameId = useId();
	const lineId = useId();
	return (
		<RACButton
			className={pickTile({
				className: "data-disabled:cursor-default data-disabled:opacity-60",
			})}
			autoFocus={autoFocus}
			aria-labelledby={`${nameId} ${lineId}`}
			data-kind={kind}
			isDisabled={!isFormKind(kind)}
			onPress={() => {
				if (isFormKind(kind)) onPick(kind);
			}}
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
	const { CONTROLS } = useWords(SITE_WORDS);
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
			<fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
				<legend className="mb-1 p-0 text-body font-semibold">
					{FORM.asAt}
				</legend>
				<p className="text-small text-content-secondary">{FORM.asAtHelp}</p>
				<div className="flex flex-wrap gap-3">
					<Select
						id={MONTH_ID}
						label={FORM.month}
						placeholder={CONTROLS.choose}
						selectedKey={month}
						onSelectionChange={(key) => {
							if (typeof key === "string") setMonth(key);
						}}
						isInvalid={tried && dateProblem !== null}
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
						id={YEAR_ID}
						label={FORM.year}
						placeholder={CONTROLS.choose}
						selectedKey={year}
						onSelectionChange={(key) => {
							if (typeof key === "string") setYear(key);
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

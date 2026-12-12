import { ArrowLeft } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { Button as RACButton } from "react-aria-components";
import { cleanName, NAME_MAX, thisMonth } from "#/commitments/storage";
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
import { whatYouOwn } from "./calculate";
import {
	asAtProblem,
	ITEMS_MAX,
	type Item,
	isThing,
	isValueKind,
	type Kind,
	PICKER_GROUPS,
	PICKER_ORDER,
	pickerGroupOf,
	VALUE_MAX,
	type ValueKind,
	valueProblem,
} from "./index";
import { loadWhatYouOwn, nextId, saveWhatYouOwn } from "./storage";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** What the sheet shows: nothing, the picker (back from `from`'s form), or a kind's form. */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Kind }
	| { at: "form"; kind: ValueKind; item?: Item };

/** What the form hands back on Save. */
type Entry = Pick<Item, "name" | "asAt" | "value">;

/** The form's fields' fixed ids: one form shows at a time, so they're never repeated. */
const NAME_ID = "own-name";
const VALUE_ID = "own-value";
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
/** An item's row, by its id: unique in the list (#206). */
const rowId = (item: Item) => `own-${item.id}`;
/** An item's Edit button: focus goes back to it after its form is saved. */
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
 * The picker shows all 14 kinds; EPF (#311) and the units × price kinds (#310) can be picked once
 * their own forms are built, and show as not available until then.
 */
export function WhatYouOwnScreen() {
	const { PAGE, HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const [loaded] = useState(loadWhatYouOwn);
	const [items, setItems] = useState(loaded.items);
	const [blocked, setBlocked] = useState(loaded.blocked);
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	// Where focus goes once the sheet has closed, when what opened it is gone or has moved: an
	// edited item's Edit, Add once a removed item's row is gone, or the message once the list fills.
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);

	const keep = (next: Item[]) => {
		setItems(next);
		setBlocked(!saveWhatYouOwn(next));
	};
	const onSave = (kind: ValueKind, item: Item | undefined, entry: Entry) => {
		const next = item
			? items.map((each) =>
					each.id === item.id ? { ...each, ...entry } : each,
				)
			: [...items, { id: nextId(items), kind, ...entry }];
		keep(next);
		setSheet({ at: "closed" });
		if (item) setFocusTo(editId(item));
		else if (next.length >= ITEMS_MAX) setFocusTo(FULL_ID);
	};
	const onRemove = (item: Item) => {
		keep(items.filter(({ id }) => id !== item.id));
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};
	const { own } = whatYouOwn(items);
	const full = items.length >= ITEMS_MAX;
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
														data-sen={item.value}
													>
														{formatRinggit(item.value)}
													</span>
													<Button
														id={editId(item)}
														variant="tertiary"
														aria-label={LIST.editLabel(name)}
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
	onSave: (kind: ValueKind, item: Item | undefined, entry: Entry) => void;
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
					// A new form for each kind and item: its fields start from what's saved.
					key={`${sheet.kind}-${sheet.item?.id ?? "new"}`}
					kind={sheet.kind}
					item={sheet.item}
					onBack={() => onSheet({ at: "pick", from: sheet.kind })}
					onCancel={() => onSheet({ at: "closed" })}
					onSave={(entry) => onSave(sheet.kind, sheet.item, entry)}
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
	onPick: (kind: ValueKind) => void;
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
							{PICKER_GROUPS[group].map((kind) => (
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
 * A kind's tile: its name, then its line. A kind whose own form comes later (EPF, #311; units ×
 * price, #310) is shown, and can't be picked yet.
 */
function KindTile({
	kind,
	autoFocus,
	onPick,
}: {
	kind: Kind;
	autoFocus: boolean;
	onPick: (kind: ValueKind) => void;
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
			aria-labelledby={nameId}
			aria-describedby={lineId}
			data-kind={kind}
			isDisabled={!isValueKind(kind)}
			onPress={() => {
				if (isValueKind(kind)) onPick(kind);
			}}
		>
			<span id={nameId} className="text-body font-semibold">
				{KINDS[kind].name}
			</span>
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
 * Errors show once Save is pressed, then follow the field (copy §10.3). Editing, Remove asks inline
 * before it removes, as Commitments' does.
 */
function OwnForm({
	kind,
	item,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: ValueKind;
	/** The item being edited; none when adding. */
	item?: Item;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: Entry) => void;
	onRemove: (item: Item) => void;
}) {
	const { FORM, itemName } = useWords(WHAT_YOU_OWN_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	// This month, as the form opens: the default "as at", and the latest it takes.
	const [now] = useState(() => thisMonth());
	const [name, setName] = useState(item?.name ?? "");
	const [value, setValue] = useState<Sen | null>(item?.value ?? null);
	const [year, setYear] = useState((item?.asAt ?? now).slice(0, 4));
	const [month, setMonth] = useState((item?.asAt ?? now).slice(5, 7));
	const [years] = useState(() => yearsFor(now, item?.asAt));
	const asAt = `${year}-${month}`;
	const [tried, setTried] = useState(false);
	const problem = valueProblem(value);
	const dateProblem = asAtProblem(asAt, thisMonth());
	const thing = isThing(kind);
	useFocusOnOpen(NAME_ID);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (problem === null && dateProblem === null && value !== null)
			onSave({ name: cleanName(name), value, asAt });
		else {
			setTried(true);
			document.getElementById(problem !== null ? VALUE_ID : MONTH_ID)?.focus();
		}
	};
	const errorFor = (wrong: typeof problem) =>
		wrong === null
			? undefined
			: wrong === "too-large"
				? FORM.errors["too-large"](value ?? VALUE_MAX)
				: FORM.errors[wrong];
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
			<MoneyField
				id={VALUE_ID}
				label={thing ? FORM.valueThing : FORM.value}
				description={thing ? FORM.valueThingHelp : undefined}
				defaultValue={item?.value}
				maxValue={VALUE_MAX}
				onLiveChange={setValue}
				onChange={setValue}
				isInvalid={tried && problem !== null}
				errorMessage={errorFor(problem)}
				className="max-w-sm"
			/>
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
								aria-label={FORM.removeLabel(itemName(item.kind, item.name))}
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

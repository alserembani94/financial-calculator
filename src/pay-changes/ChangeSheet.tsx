// The sheet that adds, edits or removes an earlier or a later salary (#578). What a form holds,
// checks and saves is in ./change-form.ts.

import {
	ArrowLeft,
	CalendarClock,
	History,
	type LucideIcon,
} from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { Button as RACButton } from "react-aria-components";
import type { Details, Year } from "#/breakdown";
import { Button, Link, MoneyField, Select, SelectItem } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import {
	AddSheet,
	PickList,
	PickTileBody,
	pickTile,
	useFocusOnOpen,
} from "#/site/sheet/sheet";
import {
	type EntryType,
	entryFromTyped,
	monthProblem,
	NEXT_YEAR,
	openingTyped,
	payProblem,
	type Typed,
} from "./change-form";
import { changesFrom, type Entry } from "./storage";
import { PAY_CHANGES_WORDS } from "./words";
import { YearBlocks } from "./YearBlocks";
import { type Stretch, stretches } from "./year";

const PAY_ID = "pay-change-pay";
const MONTH_ID = "pay-change-month";

/** What the sheet shows: nothing, the picker (back from `from`'s form), or a form. */
export type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: EntryType }
	| { at: "form"; type: EntryType; entry?: Entry };

const ICONS: Record<EntryType, LucideIcon> = {
	earlier: History,
	later: CalendarClock,
};
const TYPES: readonly EntryType[] = ["earlier", "later"];

export function ChangeSheet({
	sheet,
	details,
	entries,
	year,
	onSheet,
	onSave,
	onRemove,
}: {
	sheet: Sheet;
	details: Details;
	entries: readonly Entry[];
	year: Year;
	onSheet: (sheet: Sheet) => void;
	onSave: (type: EntryType, typed: Typed, edited?: Entry) => void;
	onRemove: (entry: Entry) => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const close = () => onSheet({ at: "closed" });
	const title =
		sheet.at === "form"
			? SHEET.title[sheet.entry ? "edit" : "add"][sheet.type]
			: SHEET.pickTitle(year);
	return (
		<AddSheet isOpen={sheet.at !== "closed"} title={title} onClose={close}>
			{sheet.at === "pick" ? (
				<Picker
					from={sheet.from}
					onPick={(type) => onSheet({ at: "form", type })}
					onCancel={close}
				/>
			) : sheet.at === "form" ? (
				<SalaryForm
					key={`${sheet.type}-${sheet.entry?.id ?? "new"}`}
					type={sheet.type}
					entry={sheet.entry}
					details={details}
					entries={entries}
					year={year}
					onBack={() => onSheet({ at: "pick", from: sheet.type })}
					onCancel={close}
					onSave={(typed) => onSave(sheet.type, typed, sheet.entry)}
					onRemove={onRemove}
				/>
			) : null}
		</AddSheet>
	);
}

function Picker({
	from,
	onPick,
	onCancel,
}: {
	/** The kind whose form "Back" came from: it takes focus again. */
	from?: EntryType;
	onPick: (type: EntryType) => void;
	onCancel: () => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const baseId = useId();
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<PickList>
				{TYPES.map((type) => (
					<li key={type}>
						<RACButton
							className={pickTile()}
							autoFocus={type === from}
							aria-labelledby={`${baseId}-${type}`}
							aria-describedby={`${baseId}-${type}-help`}
							data-kind={type}
							onPress={() => onPick(type)}
						>
							<PickTileBody icon={ICONS[type]}>
								<span
									id={`${baseId}-${type}`}
									className="text-body font-semibold"
								>
									{SHEET.pick[type].name}
								</span>
								<span
									id={`${baseId}-${type}-help`}
									className="text-small text-content-secondary"
								>
									{SHEET.pick[type].help}
								</span>
							</PickTileBody>
						</RACButton>
					</li>
				))}
			</PickList>
			<Button variant="secondary" className="self-start" onPress={onCancel}>
				{SHEET.cancel}
			</Button>
		</div>
	);
}

/** The months a salary covers, among the others: null while the amount or month isn't usable. */
function placed(
	type: EntryType,
	month: number,
	id: number,
	others: readonly Entry[],
	details: Details,
	pay = 0,
): { list: Stretch[]; own?: Stretch } | null {
	if (monthProblem(type, month, others)) return null;
	const job = { id, pay, moved: false, keeps: [], extra: null };
	const entry: Entry =
		type === "earlier"
			? { type, until: month, ...job }
			: { type, from: month, ...job };
	const list = stretches(details, changesFrom([...others, entry]));
	return { list, own: list.find((each) => each.id === id) };
}

/** An id no entry has, for the form's own salary before it's saved. */
const NEW_ID = -1;

function SalaryForm({
	type,
	entry,
	details,
	entries,
	year,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	type: EntryType;
	/** The salary being edited; none when adding. */
	entry?: Entry;
	details: Details;
	entries: readonly Entry[];
	year: Year;
	onBack: () => void;
	onCancel: () => void;
	onSave: (typed: Typed) => void;
	onRemove: (entry: Entry) => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const [typed, setTyped] = useState(() => openingTyped(entry));
	// The amount's error shows once Add is pressed; a month's as soon as it's picked.
	const [tried, setTried] = useState(false);
	useFocusOnOpen(PAY_ID);
	const id = entry?.id ?? NEW_ID;
	const others = entries.filter((each) => each.id !== entry?.id);
	const { pay, month } = typed;
	const payWrong = payProblem(type, pay);
	const monthWrong = monthProblem(type, month, others);
	const place =
		month === null ? null : placed(type, month, id, others, details, pay ?? 0);
	const own = place?.own;
	const next = own && place.list.find(({ from }) => from === own.to + 1);
	const option = (to: number) => {
		if (type === "later") return SHEET.monthName(to);
		const there = placed(type, to, id, others, details)?.own;
		return there ? SHEET.monthOption(there.from, to) : SHEET.monthName(to);
	};

	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (entryFromTyped(type, typed, others, id, entry)) return onSave(typed);
		setTried(true);
		if (payWrong) document.getElementById(PAY_ID)?.focus();
		else document.querySelector<HTMLElement>(`#${MONTH_ID} button`)?.focus();
	};

	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{entry ? null : (
				<Button
					variant="tertiary"
					aria-label={SHEET.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			)}
			<MoneyField
				id={PAY_ID}
				label={SHEET.pay[type]}
				description={SHEET.payHelp[type](details.salary)}
				defaultValue={typed.pay ?? undefined}
				onLiveChange={(pay) => setTyped((before) => ({ ...before, pay }))}
				onChange={(pay) => setTyped((before) => ({ ...before, pay }))}
				isInvalid={tried && payWrong !== null}
				errorMessage={
					payWrong === null
						? undefined
						: payWrong === "belowMinimum" && type === "earlier"
							? SHEET.belowMinimumOrNone
							: SHEET.payErrors[payWrong]
				}
				className="max-w-sm"
			/>
			<div id={MONTH_ID} className="max-w-sm">
				<Select
					label={SHEET.month[type]}
					placeholder={SHEET.choose}
					selectedKey={month === null ? null : String(month)}
					onSelectionChange={(key) =>
						setTyped((before) => ({ ...before, month: Number(key) }))
					}
					description={
						own
							? SHEET.monthHelp[type](own.from, own.to, Boolean(next?.pay))
							: undefined
					}
					isInvalid={monthWrong !== null && (month !== null || tried)}
					errorMessage={
						monthWrong ? SHEET.monthError(type, monthWrong, year) : undefined
					}
				>
					{Array.from({ length: 12 }, (_, i) => (
						<SelectItem key={SHEET.monthName(i + 1)} id={String(i + 1)}>
							{option(i + 1)}
						</SelectItem>
					))}
					{type === "later" ? (
						<SelectItem id={String(NEXT_YEAR)}>
							{SHEET.nextYear(year)}
						</SelectItem>
					) : null}
				</Select>
				{month === NEXT_YEAR ? <ToSalary /> : null}
			</div>
			{place && payWrong === null ? <YearBlocks list={place.list} /> : null}
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{entry ? SHEET.saveEdit : SHEET.saveAdd}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{SHEET.cancel}
				</Button>
			</div>
			{entry ? (
				<RemoveSalary
					entry={entry}
					entries={entries}
					details={details}
					onRemove={onRemove}
				/>
			) : null}
		</form>
	);
}

function RemoveSalary({
	entry,
	entries,
	details,
	onRemove,
}: {
	entry: Entry;
	entries: readonly Entry[];
	details: Details;
	onRemove: (entry: Entry) => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const own = stretches(details, changesFrom(entries)).find(
		({ id }) => id === entry.id,
	);
	if (!own) return null;
	return (
		<div className="border-t border-line-neutral pt-4">
			<InlineConfirm
				question={SHEET.removeConfirm(own.from, own.to, own.pay)}
				yes={SHEET.removeYes}
				keep={SHEET.removeKeep}
				onYes={() => onRemove(entry)}
				trigger={(ask) => (
					<Button
						variant="tertiary"
						className="max-w-full px-0 text-start"
						{...ask}
					>
						{SHEET.remove}
					</Button>
				)}
			/>
		</div>
	);
}

/** Where a salary that starts next January goes: Salary shows a full year at one salary. */
function ToSalary() {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const href = usePageHref();
	const [before, link, after] = SHEET.nextYearSalary;
	return (
		<p className="pt-2 text-body">
			{before}
			<span className="whitespace-nowrap">
				<Link href={href(`/salary${EDIT_HASH}`)}>{link}</Link>
				{after}
			</span>
		</p>
	);
}

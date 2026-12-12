import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { Button as RACButton } from "react-aria-components";
import { YEARS, type Year } from "#/breakdown";
import { AMOUNT_MAX, amountProblem } from "#/commitments";
import { cleanName, NAME_MAX } from "#/commitments/storage";
import {
	Button,
	Card,
	formatRinggit,
	MoneyField,
	Radio,
	RadioGroup,
	type Sen,
	TextField,
} from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { AddSheet, pickTile } from "#/site/sheet/sheet";
import { useLineName } from "./FromCommitments";
import type { ReliefId } from "./ids";
import type { Source } from "./lines";
import { type Relief, reliefFor, reliefsFor } from "./reliefs";
import { ENTRIES_MAX, type PaidEntry } from "./storage";
import type { DonationChoiceId } from "./wording";
import { TAX_WORDS } from "./words";

/** What the sheet shows: nothing, the tiles (back from `from`'s form), or a relief's form. */
export type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: ReliefId }
	| { at: "form"; relief: ReliefId; entry?: PaidEntry };

/** What the form hands back on Save: a donation's choice too (#329). */
export type Typed = Pick<PaidEntry, "amount" | "name" | "donation">;

/** The form's fields' fixed ids: one form shows at a time, so they're never repeated. */
const AMOUNT_ID = "relief-amount";
const NAME_ID = "relief-name";
/** The form's lines above the amount, which the amount field is described by too. */
const LIMIT_NOTE_ID = "relief-limit";
const EPF_NOTE_ID = "relief-epf-note";
/** A donation's limit line, under its choice (#329). */
const DONATION_NOTE_ID = "relief-donation-note";
/** "Add a relief", where focus goes once a removed entry's row is gone. */
export const ADD_ID = "relief-add";
/** The message that takes Add's place once the list is full. */
export const FULL_ID = "relief-full";
/** A donation's choice field's name (#329). */
const CHOICE_NAME = "relief-donation";
/** Focuses a donation's choice: the chosen one, or the first, as arrow keys move between them. */
const focusChoice = () =>
	(
		document.querySelector<HTMLInputElement>(
			`input[name="${CHOICE_NAME}"]:checked`,
		) ??
		document.querySelector<HTMLInputElement>(`input[name="${CHOICE_NAME}"]`)
	)?.focus();
const rowId = (entry: PaidEntry) => `relief-entry-${entry.id}`;
/** An entry's edit button, which names it: focus goes back to it after its form is saved. */
export const editId = (entry: PaidEntry) => `relief-entry-${entry.id}-edit`;

/**
 * The tiles the sheet offers (#327): the year's twelve main tiles, entered as an amount, donations
 * (#329) with its choice too. "Other reliefs" and a relief's kinds come with #328.
 */
export const tilesFor = (year: Year): readonly Relief[] =>
	reliefsFor(year).filter(
		(r) =>
			r.tier === "main" && (r.input === "amount" || r.input === "donation"),
	);

/** A relief's name in the page's language: from the year's list, or another year's if it's gone. */
function useReliefName() {
	const lang = useLang();
	return (year: Year, id: ReliefId) =>
		(
			reliefFor(year, id) ??
			YEARS.map((y) => reliefFor(y, id)).find((r) => r !== undefined)
		)?.name[lang] ?? id;
}

/** A donation's choice in the page's language (#329), or null for any other entry. */
function useChoiceName() {
	const lang = useLang();
	return (year: Year, entry: PaidEntry) => {
		if (entry.relief !== "donations" || !entry.donation) return null;
		const choices =
			reliefFor(year, "donations")?.choices ??
			YEARS.flatMap((y) => reliefFor(y, "donations")?.choices ?? []);
		return choices.find((c) => c.id === entry.donation)?.name[lang] ?? null;
	};
}

/** An entry as the list shows it: its own name, or its relief's with none given. */
export function useEntryName() {
	const reliefName = useReliefName();
	return (year: Year, entry: PaidEntry) =>
		entry.name || reliefName(year, entry.relief);
}

/** A list's row, as Commitments' rows. */
const ROW =
	"flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";
const FIGURE = "ms-auto min-w-0 py-2.5 tabular-nums wrap-anywhere";

/**
 * "Paid in {year}" (copy §7): the year's entries as a plain list, as Commitments' lists are (#288),
 * each opening its form; then "Add a relief", or the message once the list is full; then whether
 * it's kept on this device.
 */
export function PaidInYear({
	year,
	entries,
	blocked,
	onAdd,
	onEdit,
}: {
	year: Year;
	entries: readonly PaidEntry[];
	blocked: boolean;
	onAdd: () => void;
	onEdit: (entry: PaidEntry) => void;
}) {
	const { ENTRIES } = useWords(TAX_WORDS);
	const headingId = useId();
	const reliefName = useReliefName();
	const choiceName = useChoiceName();
	const full = entries.length >= ENTRIES_MAX;
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{ENTRIES.heading(year)}
				</h2>
				{entries.length === 0 ? (
					<p className="text-body">{ENTRIES.empty(year)}</p>
				) : (
					<ul className="flex flex-col">
						{entries.map((entry) => {
							const relief = reliefName(year, entry.relief);
							const name = entry.name || relief;
							// A donation says which kind under its name (#329).
							const choice = choiceName(year, entry);
							return (
								<li
									key={entry.id}
									id={rowId(entry)}
									data-relief={entry.relief}
									className={ROW}
								>
									<div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start">
										<Button
											id={editId(entry)}
											variant="tertiary"
											aria-label={ENTRIES.edit(name)}
											className="min-w-0 px-0 text-start wrap-break-word"
											onPress={() => onEdit(entry)}
										>
											{name}
										</Button>
										{entry.name ? (
											<span className="text-small text-content-secondary">
												{relief}
											</span>
										) : null}
										{choice ? (
											<span className="text-small text-content-secondary">
												{choice}
											</span>
										) : null}
									</div>
									<span
										className={FIGURE}
										data-figure="paid"
										data-sen={entry.amount}
									>
										{formatRinggit(entry.amount)}
									</span>
								</li>
							);
						})}
					</ul>
				)}
				{full ? (
					<p
						id={FULL_ID}
						tabIndex={-1}
						className="text-body text-content-secondary outline-none"
					>
						{ENTRIES.full(ENTRIES_MAX)}
					</p>
				) : (
					<Button id={ADD_ID} className="self-start" onPress={onAdd}>
						{ENTRIES.add}
					</Button>
				)}
				{blocked || entries.length > 0 ? (
					<p className="border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary">
						{blocked ? ENTRIES.blocked : ENTRIES.saved}
					</p>
				) : null}
			</Card>
		</section>
	);
}

/** A relief's limit as a fact (copy §8): voluntary EPF's says what it shares. */
function useLimitLine() {
	const { SHEET } = useWords(TAX_WORDS);
	return (relief: Relief) =>
		relief.overflow && relief.cap !== null
			? SHEET.epfLimit(relief.cap, relief.overflow.cap)
			: relief.cap !== null
				? SHEET.limit(relief.cap)
				: null;
}

/**
 * The sheet (copy §7), Commitments' pattern (#288.6): the tiles, then the relief's form; or, from
 * an entry, its form to edit.
 */
export function ReliefSheet({
	sheet,
	year,
	epfFromSalary,
	salaryYear,
	fromCommitments,
	onSheet,
	onSave,
	onRemove,
}: {
	sheet: Sheet;
	year: Year;
	/** The EPF relief Salary already counts for the year, or null without a salary. */
	epfFromSalary: Sen | null;
	/** The salary for the year, for the donations' 10% limit, or null without a salary. */
	salaryYear: Sen | null;
	/** The answered Commitments lines counted for the year (#330), each under its relief. */
	fromCommitments: readonly Source[];
	onSheet: (sheet: Sheet) => void;
	onSave: (
		relief: ReliefId,
		entry: PaidEntry | undefined,
		typed: Typed,
	) => void;
	onRemove: (entry: PaidEntry) => void;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	const reliefName = useReliefName();
	const relief =
		sheet.at === "form" ? reliefFor(year, sheet.relief) : undefined;
	const title =
		sheet.at === "form" ? reliefName(year, sheet.relief) : SHEET.title;
	return (
		<AddSheet
			isOpen={sheet.at !== "closed"}
			title={title}
			onClose={() => onSheet({ at: "closed" })}
		>
			{sheet.at === "pick" ? (
				<Picker
					year={year}
					from={sheet.from}
					onPick={(id) => onSheet({ at: "form", relief: id })}
					onCancel={() => onSheet({ at: "closed" })}
				/>
			) : sheet.at === "form" && relief ? (
				<ReliefForm
					// A new form for each relief and entry: its fields start from what's saved.
					key={`${sheet.relief}-${sheet.entry?.id ?? "new"}`}
					year={year}
					relief={relief}
					entry={sheet.entry}
					epfFromSalary={epfFromSalary}
					salaryYear={salaryYear}
					fromCommitments={fromCommitments.filter(
						(source) => source.relief === sheet.relief,
					)}
					onBack={() => onSheet({ at: "pick", from: sheet.relief })}
					onCancel={() => onSheet({ at: "closed" })}
					onSave={(typed) => onSave(sheet.relief, sheet.entry, typed)}
					onRemove={onRemove}
				/>
			) : null}
		</AddSheet>
	);
}

/** "What did you pay for?": the year's main tiles, each with its hint and limit. */
function Picker({
	year,
	from,
	onPick,
	onCancel,
}: {
	year: Year;
	/** The relief whose form "Back" came from: it takes focus again. */
	from?: ReliefId;
	onPick: (id: ReliefId) => void;
	onCancel: () => void;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<p className="text-body">{SHEET.question}</p>
			<ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
				{tilesFor(year).map((relief) => (
					<li key={relief.id}>
						<ReliefTile
							relief={relief}
							autoFocus={relief.id === from}
							onPick={onPick}
						/>
					</li>
				))}
			</ul>
			<Button variant="secondary" className="self-start" onPress={onCancel}>
				{SHEET.cancel}
			</Button>
		</div>
	);
}

function ReliefTile({
	relief,
	autoFocus,
	onPick,
}: {
	relief: Relief;
	autoFocus: boolean;
	onPick: (id: ReliefId) => void;
}) {
	const lang = useLang();
	const limitLine = useLimitLine();
	const nameId = useId();
	const hintId = useId();
	const limitId = useId();
	const limit = limitLine(relief);
	return (
		<RACButton
			className={pickTile({ className: "gap-1" })}
			autoFocus={autoFocus}
			aria-labelledby={nameId}
			aria-describedby={limit ? `${hintId} ${limitId}` : hintId}
			data-relief={relief.id}
			onPress={() => onPick(relief.id)}
		>
			<span id={nameId} className="text-body font-semibold">
				{relief.name[lang]}
			</span>
			<span id={hintId} className="text-small text-content-secondary">
				{relief.hint[lang]}
			</span>
			{limit ? (
				<span id={limitId} className="text-small text-content-primary">
					{limit}
				</span>
			) : null}
		</RACButton>
	);
}

/**
 * A relief's form: what was paid in the year, then an optional name. Above the limit is accepted:
 * only the limit counts (spec story 66). Editing, Save reads "Save changes" and Remove asks inline
 * before it removes, as Commitments' does.
 */
function ReliefForm({
	year,
	relief,
	entry,
	epfFromSalary,
	salaryYear,
	fromCommitments,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	year: Year;
	relief: Relief;
	/** The entry being edited; none when adding. */
	entry?: PaidEntry;
	epfFromSalary: Sen | null;
	salaryYear: Sen | null;
	/** The Commitments lines already counted under this relief (#291.7). */
	fromCommitments: readonly Source[];
	onBack: () => void;
	onCancel: () => void;
	onSave: (typed: Typed) => void;
	onRemove: (entry: PaidEntry) => void;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	const lang = useLang();
	const limitLine = useLimitLine();
	const lineName = useLineName();
	const [amount, setAmount] = useState<Sen | null>(entry?.amount ?? null);
	const [name, setName] = useState(entry?.name ?? "");
	// A donation's choice (#329): asked first, and needed before Save.
	const [choice, setChoice] = useState<DonationChoiceId | null>(
		entry?.donation ?? null,
	);
	// Errors show once Save is pressed, then follow the field as it's typed in.
	const [tried, setTried] = useState(false);
	const problem = amountProblem(amount);
	const isDonation = relief.input === "donation";
	const choiceMissing = isDonation && choice === null;
	const picked = relief.choices.find((c) => c.id === choice);
	// An approved body's limit: 10% of the salary for the year, or, without one, that it needs it.
	const donationNote =
		picked?.shareOfIncomeBp == null
			? null
			: salaryYear === null
				? SHEET.donationNoSalary
				: SHEET.donationLimit(
						salaryYear,
						Math.floor((salaryYear * picked.shareOfIncomeBp) / 10_000),
					);
	const limit = limitLine(relief);
	// Voluntary EPF's line: what the salary's EPF uses of the relief, or, without a saved salary,
	// that the split assumes none.
	const epfNote =
		relief.overflow && relief.cap !== null
			? epfFromSalary === null
				? SHEET.epfNoSalary
				: SHEET.epfFromSalary(epfFromSalary, relief.cap)
			: null;
	// Both ways into the form start at its first field, after the sheet has placed its own focus:
	// the amount, or a donation's choice.
	useEffect(() => {
		const frame = requestAnimationFrame(() =>
			isDonation ? focusChoice() : document.getElementById(AMOUNT_ID)?.focus(),
		);
		return () => cancelAnimationFrame(frame);
	}, [isDonation]);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (problem === null && amount !== null && !choiceMissing)
			onSave({
				amount,
				name: cleanName(name),
				...(isDonation && choice !== null && { donation: choice }),
			});
		else {
			setTried(true);
			if (choiceMissing) focusChoice();
			else document.getElementById(AMOUNT_ID)?.focus();
		}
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
			<div className="flex flex-col gap-1 text-small text-content-secondary">
				{limit ? (
					<p
						id={LIMIT_NOTE_ID}
						className="text-content-primary"
						data-note="limit"
					>
						{limit}
					</p>
				) : null}
				{epfNote ? (
					<p
						id={EPF_NOTE_ID}
						data-note={
							epfFromSalary === null ? "epf-no-salary" : "epf-from-salary"
						}
					>
						{epfNote}
					</p>
				) : null}
				{relief.note ? <p>{relief.note[lang]}</p> : null}
				{fromCommitments.map(({ line, donation }) => {
					// A donation line counts under its own choice's limit: noted only once this
					// form's choice is the same one (CR330-5).
					if (!line || (isDonation && donation !== choice)) return null;
					const { name, own } = lineName(line);
					return (
						<p
							key={line.id}
							className="text-content-primary"
							data-note="from-commitments"
						>
							{SHEET.fromCommitments(name, own)}
						</p>
					);
				})}
			</div>
			{isDonation ? (
				<RadioGroup
					name={CHOICE_NAME}
					label={SHEET.kind}
					value={choice}
					onChange={(value) =>
						setChoice(relief.choices.find((c) => c.id === value)?.id ?? null)
					}
					isInvalid={tried && choiceMissing}
					errorMessage={SHEET.errors.kind}
				>
					{relief.choices.map((c) => (
						<Radio key={c.id} value={c.id}>
							{c.name[lang]}
						</Radio>
					))}
				</RadioGroup>
			) : null}
			{donationNote ? (
				<p
					id={DONATION_NOTE_ID}
					className="text-small text-content-primary"
					data-note={
						salaryYear === null ? "donation-no-salary" : "donation-limit"
					}
				>
					{donationNote}
				</p>
			) : null}
			<MoneyField
				id={AMOUNT_ID}
				label={SHEET.amount(year)}
				description={relief.hint[lang]}
				aria-describedby={
					[
						limit ? LIMIT_NOTE_ID : null,
						epfNote ? EPF_NOTE_ID : null,
						donationNote ? DONATION_NOTE_ID : null,
					]
						.filter((id) => id !== null)
						.join(" ") || undefined
				}
				defaultValue={entry?.amount}
				maxValue={AMOUNT_MAX}
				onLiveChange={setAmount}
				onChange={setAmount}
				isInvalid={tried && problem !== null}
				errorMessage={problem === null ? undefined : SHEET.errors[problem]}
				className="max-w-sm"
			/>
			<TextField
				id={NAME_ID}
				label={SHEET.name}
				description={SHEET.nameHint}
				value={name}
				// Leading spaces don't count towards the limit, typed or pasted, as on Commitments.
				onChange={(typed) => setName(typed.trimStart().slice(0, NAME_MAX))}
				className="max-w-sm"
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{entry ? SHEET.saveChanges : SHEET.save}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{SHEET.cancel}
				</Button>
			</div>
			{entry ? (
				<RemoveEntry entry={entry} year={year} onRemove={onRemove} />
			) : null}
		</form>
	);
}

/** "Remove this entry", then the inline question with Remove and Keep (copy §7). */
function RemoveEntry({
	entry,
	year,
	onRemove,
}: {
	entry: PaidEntry;
	year: Year;
	onRemove: (entry: PaidEntry) => void;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	const entryName = useEntryName();
	return (
		<div className="border-t border-line-neutral pt-4">
			<InlineConfirm
				question={SHEET.removeConfirm(entryName(year, entry))}
				yes={SHEET.removeYes}
				keep={SHEET.removeKeep}
				onYes={() => onRemove(entry)}
				trigger={(ask) => (
					<Button variant="tertiary" className="px-0" {...ask}>
						{SHEET.remove}
					</Button>
				)}
			/>
		</div>
	);
}

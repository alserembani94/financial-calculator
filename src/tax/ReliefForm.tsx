// A relief's form on Tax relief (#327): its layout, focus and Save, and the form of an entry the
// year has no relief for. What it holds, checks and saves is in ./relief-form.ts (#498).

import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import type { Year } from "#/breakdown";
import { AMOUNT_MAX } from "#/commitments";
import {
	Button,
	formatRinggit,
	MoneyField,
	Radio,
	RadioGroup,
	TextField,
} from "#/design-system";
import { NAME_MAX } from "#/site/device-list";
import { useLang, useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { useLineName } from "./commitment-names";
import { useEntryName, useLimitLine } from "./entry-names";
import type { Source } from "./lines";
import {
	asksFirst,
	donationLimit,
	type FromSalary,
	firstWrong,
	openingRelief,
	type ReliefEntry,
	type ReliefTyped,
	reliefEntry,
	reliefProblems,
	spouseNote,
} from "./relief-form";
import type { Relief } from "./reliefs";
import type { PaidEntry, YearEntry } from "./storage";
import type { DonationChoiceId } from "./wording";
import { TAX_WORDS } from "./words";

/** The form's fields' fixed ids: one form shows at a time, so they're never repeated. */
const AMOUNT_ID = "relief-amount";
const NAME_ID = "relief-name";
/** The names of the radio groups a form can ask first: a donation's choice (#329), a kind (#328). */
const FIRST_NAME = {
	donation: "relief-donation",
	kind: "relief-kind",
} as const;
/** The form's notes the amount field is described by too, in the order they're read. */
const NOTE_IDS = {
	limit: "relief-limit",
	epf: "relief-epf-note",
	spouse: "relief-spouse-note",
	donation: "relief-donation-note",
	subLimit: "relief-sub-limit",
} as const;
const NOTES = ["limit", "epf", "spouse", "donation", "subLimit"] as const;
type Notes = Record<(typeof NOTES)[number], string | null>;

/** Focuses a field: of a group of choices, the chosen one, or the first, as arrow keys move. */
function focusField(field: "donation" | "kind" | "amount") {
	if (field === "amount") {
		document.getElementById(AMOUNT_ID)?.focus();
		return;
	}
	const choice = `input[name="${FIRST_NAME[field]}"]`;
	(
		document.querySelector<HTMLInputElement>(`${choice}:checked`) ??
		document.querySelector<HTMLInputElement>(choice)
	)?.focus();
}

/**
 * A relief's form: what was paid in the year, then an optional name. Above the limit is accepted:
 * only the limit counts (spec story 66). Editing, Save reads "Save changes" and Remove asks inline
 * before it removes, as Commitments' does.
 */
export function ReliefForm({
	year,
	relief,
	entry,
	fromSalary,
	fromCommitments,
	fromWhatYouOwn,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	year: Year;
	relief: Relief;
	/** The entry being edited; none when adding. */
	entry?: PaidEntry;
	fromSalary: FromSalary;
	/** The Commitments lines already counted under this relief (#291.7). */
	fromCommitments: readonly Source[];
	/** What you own's figure already counts for this relief (#439). */
	fromWhatYouOwn: boolean;
	onBack: () => void;
	onCancel: () => void;
	onSave: (typed: ReliefEntry) => void;
	onRemove: (entry: PaidEntry) => void;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	const lang = useLang();
	const [typed, setTyped] = useState(() => openingRelief(relief, entry));
	const change = (part: Partial<ReliefTyped>) =>
		setTyped((before) => ({ ...before, ...part }));
	// Errors show once Save is pressed, then follow the field as it's typed in.
	const [tried, setTried] = useState(false);
	const problems = reliefProblems(relief, typed);
	const notes = useNotes(relief, typed, fromSalary);
	// A yes (#328): no amount; Save is its answer, which counts the year's fixed amount.
	const isYes = relief.input === "yesNo";
	const first = asksFirst(relief);
	// Both ways into the form start at its first field, after the sheet has placed its own focus:
	// the amount, or what it asks first. A yes has no field: the sheet's own focus stays.
	useEffect(() => {
		if (isYes) return;
		const frame = requestAnimationFrame(() => focusField(first ?? "amount"));
		return () => cancelAnimationFrame(frame);
	}, [first, isYes]);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const wrong = firstWrong(problems);
		if (wrong !== undefined) {
			setTried(true);
			focusField(wrong);
			return;
		}
		const saved = reliefEntry(relief, typed);
		if (saved) onSave(saved);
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
				<Note id={NOTE_IDS.limit} note="limit" strong>
					{notes.limit}
				</Note>
				<Note
					id={NOTE_IDS.epf}
					note={fromSalary.epf === null ? "epf-no-salary" : "epf-from-salary"}
				>
					{notes.epf}
				</Note>
				{isYes ? <p>{relief.hint[lang]}</p> : null}
				{relief.note ? <p>{relief.note[lang]}</p> : null}
				<Note
					id={NOTE_IDS.spouse}
					note={relief.id === "alimony" ? "spouse-from-salary" : "not-applied"}
					strong
				>
					{notes.spouse}
				</Note>
				<AlreadyCounted
					sources={fromCommitments}
					// A donation line counts under its own choice's limit: noted only once this form's
					// choice is the same one (#330).
					donation={first === "donation" ? typed.donation : undefined}
					fromWhatYouOwn={fromWhatYouOwn}
				/>
			</div>
			{first === "donation" ? (
				<FirstChoice
					field="donation"
					options={relief.choices}
					value={typed.donation}
					onChange={(donation) => change({ donation })}
					missing={tried && problems.donation !== null}
				/>
			) : null}
			{first === "kind" ? (
				<FirstChoice
					field="kind"
					options={relief.kinds}
					value={typed.kind}
					onChange={(kind) => change({ kind })}
					missing={tried && problems.kind !== null}
				/>
			) : null}
			<Note id={NOTE_IDS.subLimit} note="sub-limit" className={UNDER_CHOICE}>
				{notes.subLimit}
			</Note>
			<Note
				id={NOTE_IDS.donation}
				note={
					fromSalary.salaryYear === null
						? "donation-no-salary"
						: "donation-limit"
				}
				className={UNDER_CHOICE}
			>
				{notes.donation}
			</Note>
			{isYes ? null : (
				<>
					<MoneyField
						id={AMOUNT_ID}
						label={SHEET.amount(year)}
						description={relief.hint[lang]}
						aria-describedby={
							NOTES.filter((note) => notes[note] !== null)
								.map((note) => NOTE_IDS[note])
								.join(" ") || undefined
						}
						defaultValue={entry?.amount}
						maxValue={AMOUNT_MAX}
						onLiveChange={(amount) => change({ amount })}
						onChange={(amount) => change({ amount })}
						isInvalid={tried && problems.amount !== null}
						errorMessage={
							problems.amount === null
								? undefined
								: SHEET.errors[problems.amount]
						}
						className="max-w-sm"
					/>
					<TextField
						id={NAME_ID}
						label={SHEET.name}
						description={SHEET.nameHint}
						value={typed.name}
						// Leading spaces don't count towards the limit, typed or pasted, as on Commitments.
						onChange={(name) =>
							change({ name: name.trimStart().slice(0, NAME_MAX) })
						}
						className="max-w-sm"
					/>
				</>
			)}
			<div className="flex flex-wrap gap-2">
				{isYes && entry ? null : (
					<Button type="submit">
						{isYes && relief.answer
							? relief.answer[lang]
							: entry
								? SHEET.saveChanges
								: SHEET.save}
					</Button>
				)}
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

/** The form's notes in words, each null when it has nothing to say. */
function useNotes(
	relief: Relief,
	typed: ReliefTyped,
	{ epf, spouse, salaryYear }: FromSalary,
): Notes {
	const { SHEET } = useWords(TAX_WORDS);
	const lang = useLang();
	const limitLine = useLimitLine();
	const kind = relief.kinds.find(({ id }) => id === typed.kind);
	const shareBp = relief.choices.find(
		({ id }) => id === typed.donation,
	)?.shareOfIncomeBp;
	const withSpouse = spouseNote(relief, spouse);
	return {
		limit: limitLine(relief),
		// What the salary's EPF uses of voluntary EPF's relief, or, without a saved salary, that the
		// split assumes none.
		epf:
			!relief.overflow || relief.cap === null
				? null
				: epf === null
					? SHEET.epfNoSalary
					: SHEET.epfFromSalary(epf, relief.cap),
		spouse:
			withSpouse === "shares-limit"
				? SHEET.spouseFromSalary(spouse ?? 0, relief.cap ?? 0)
				: withSpouse && SHEET.spouseNotApplied,
		// An approved body's limit (#329): its share of the salary for the year, or, without a salary,
		// that it needs one.
		donation:
			shareBp == null
				? null
				: salaryYear === null
					? SHEET.donationNoSalary
					: SHEET.donationLimit(salaryYear, donationLimit(salaryYear, shareBp)),
		subLimit:
			kind?.cap == null ? null : SHEET.subLimit(kind.short[lang], kind.cap),
	};
}

/** A note under the choice it's about. */
const UNDER_CHOICE = "text-small text-content-primary";

/** One of the form's notes; nothing while it has nothing to say. */
function Note({
	id,
	note,
	strong = false,
	className = strong ? "text-content-primary" : undefined,
	children,
}: {
	id?: string;
	/** For the tests: which note it is. */
	note: string;
	strong?: boolean;
	className?: string;
	children: string | null;
}) {
	return children ? (
		<p id={id} className={className} data-note={note}>
			{children}
		</p>
	) : null;
}

/** What already counts under this relief: lines on Commitments (#291.7), What you own's figure. */
function AlreadyCounted({
	sources,
	donation: chosen,
	fromWhatYouOwn,
}: {
	sources: readonly Source[];
	/** A donation's choice so far; undefined for any other relief, whose lines all show. */
	donation: DonationChoiceId | null | undefined;
	fromWhatYouOwn: boolean;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	const lineName = useLineName();
	return (
		<>
			{sources.map(({ line, donation }) => {
				if (!line || (chosen !== undefined && donation !== chosen)) return null;
				const { name, own } = lineName(line);
				return (
					<Note key={line.id} note="from-commitments" strong>
						{SHEET.fromCommitments(name, own)}
					</Note>
				);
			})}
			{fromWhatYouOwn ? (
				<Note note="from-what-you-own" strong>
					{SHEET.fromWhatYouOwn}
				</Note>
			) : null}
		</>
	);
}

/** What a form asks first: a donation's choice (#329) or a relief's kind (#328). */
function FirstChoice<Id extends string>({
	field,
	options,
	value,
	onChange,
	missing,
}: {
	field: "donation" | "kind";
	options: readonly { id: Id; name: Relief["name"] }[];
	value: Id | null;
	onChange: (id: Id | null) => void;
	/** Save was pressed with none chosen. */
	missing: boolean;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	const lang = useLang();
	return (
		<RadioGroup
			name={FIRST_NAME[field]}
			label={SHEET.kind}
			value={value}
			onChange={(chosen) =>
				onChange(options.find(({ id }) => id === chosen)?.id ?? null)
			}
			isInvalid={missing}
			errorMessage={SHEET.errors.kind}
		>
			{options.map(({ id, name }) => (
				<Radio key={id} value={id}>
					{name[lang]}
				</Radio>
			))}
		</RadioGroup>
	);
}

/**
 * An entry that isn't a relief in the chosen year (#293.5): kept, counting nothing. Its form says
 * so, and offers only Remove and Cancel; nothing to change for a relief the year doesn't have.
 */
export function NotThisYearForm({
	year,
	entry,
	onCancel,
	onRemove,
}: {
	year: Year;
	entry: PaidEntry;
	onCancel: () => void;
	onRemove: (entry: PaidEntry) => void;
}) {
	const { ENTRIES, SHEET } = useWords(TAX_WORDS);
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<p className="text-body" data-note="not-this-year">
				{ENTRIES.notThisYear(year)}{" "}
				<span className="text-content-secondary">
					{ENTRIES.notThisYearNote(year)}
				</span>
			</p>
			<p className="text-body tabular-nums">{formatRinggit(entry.amount)}</p>
			<Button variant="secondary" className="self-start" onPress={onCancel}>
				{SHEET.cancel}
			</Button>
			<RemoveEntry entry={entry} year={year} onRemove={onRemove} />
		</div>
	);
}

/** "Remove this entry", then the inline question with Remove and Keep (copy §7). */
export function RemoveEntry<E extends YearEntry>({
	entry,
	year,
	onRemove,
}: {
	entry: E;
	year: Year;
	onRemove: (entry: E) => void;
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

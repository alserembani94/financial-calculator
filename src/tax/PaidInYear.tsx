import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Button as RACButton } from "react-aria-components";
import { YEARS, type Year } from "#/breakdown";
import { AMOUNT_MAX, amountProblem } from "#/commitments";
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
import { cleanName, NAME_MAX } from "#/site/device-list";
import { useLang, useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { AddSheet, PickList, PickTileBody, pickTile } from "#/site/sheet/sheet";
import { countsIn } from "./calculate";
import { useLineName } from "./FromCommitments";
import type { ReliefId } from "./ids";
import type { Source } from "./lines";
import { OTHER_RELIEFS_ICON, RELIEF_ICONS } from "./relief-icons";
import { type Relief, reliefFor, reliefsFor } from "./reliefs";
import { ENTRIES_MAX, type PaidEntry } from "./storage";
import type { DonationChoiceId, KindId } from "./wording";
import { TAX_WORDS } from "./words";

/**
 * What the sheet shows: nothing, the tiles (back from `from`'s form, or from "Other reliefs"), the
 * "Other reliefs" tiles (#328), or a relief's form.
 */
export type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: ReliefId | "other" }
	| { at: "other"; from?: ReliefId }
	| { at: "form"; relief: ReliefId; entry?: PaidEntry };

/** What the form hands back on Save: a donation's choice (#329), or a relief's kind (#328), too. */
export type Typed = Pick<PaidEntry, "amount" | "name" | "donation" | "kind">;

/** The form's fields' fixed ids: one form shows at a time, so they're never repeated. */
const AMOUNT_ID = "relief-amount";
const NAME_ID = "relief-name";
/** The form's lines above the amount, which the amount field is described by too. */
const LIMIT_NOTE_ID = "relief-limit";
const EPF_NOTE_ID = "relief-epf-note";
/** Alimony's or a disabled spouse's line on Salary's spouse relief (CR328-1, PM328-4). */
const SPOUSE_NOTE_ID = "relief-spouse-note";
/** A donation's limit line, under its choice (#329). */
const DONATION_NOTE_ID = "relief-donation-note";
/** "Add a relief", where focus goes once a removed entry's row is gone. */
export const ADD_ID = "relief-add";
/** The message that takes Add's place once the list is full. */
export const FULL_ID = "relief-full";
/** A donation's choice field's name (#329). */
const CHOICE_NAME = "relief-donation";
/** A relief's kind field's name (#328). */
const KIND_NAME = "relief-kind";
/** A kind's sub-limit line, under its choice (#328). */
const SUB_LIMIT_NOTE_ID = "relief-sub-limit";
/** The "Other reliefs" button on the tiles (#328): focus goes back to it from that list. */
const OTHER_ID = "relief-other";
/** Focuses a donation's choice: the chosen one, or the first, as arrow keys move between them. */
const focusChoice = (name = CHOICE_NAME) =>
	(
		document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`) ??
		document.querySelector<HTMLInputElement>(`input[name="${name}"]`)
	)?.focus();
const rowId = (entry: PaidEntry) => `relief-entry-${entry.id}`;
/** An entry's edit button, which names it: focus goes back to it after its form is saved. */
export const editId = (entry: PaidEntry) => `relief-entry-${entry.id}-edit`;

/**
 * The tiles the sheet offers (#327): the year's twelve main tiles, entered as an amount, donations
 * (#329) with its choice too; or, behind "Other reliefs" (#328), the year's rarer ones, as an
 * amount or a yes.
 */
export const tilesFor = (
	year: Year,
	tier: "main" | "other" = "main",
): readonly Relief[] =>
	reliefsFor(year).filter(
		(r) =>
			r.tier === tier &&
			(r.input === "amount" || r.input === "donation" || r.input === "yesNo"),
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

/** A relief's kind's short name in the page's language (#328), or null for an entry without one. */
function useKindName() {
	const lang = useLang();
	return (year: Year, entry: PaidEntry) => {
		if (!entry.kind) return null;
		const kinds = [year, ...YEARS].flatMap(
			(y) => reliefFor(y, entry.relief)?.kinds ?? [],
		);
		return kinds.find((k) => k.id === entry.kind)?.short[lang] ?? null;
	};
}

/** An entry as the list shows it: its own name, or its relief's with none given. */
export function useEntryName() {
	const reliefName = useReliefName();
	return (year: Year, entry: PaidEntry) =>
		entry.name || reliefName(year, entry.relief);
}

/**
 * An entry as Limits used names it under its relief's row (PM328-2): its own name, or its kind's
 * short name, as the row already names the relief; or the relief's, with neither.
 */
export function useSourceName() {
	const entryName = useEntryName();
	const kindName = useKindName();
	return (year: Year, entry: PaidEntry) =>
		entry.name || kindName(year, entry) || entryName(year, entry);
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
	full,
	blocked,
	notApplied,
	setAside,
	onAdd,
	onEdit,
}: {
	year: Year;
	entries: readonly PaidEntry[];
	/** The year's list holds the most it keeps: a message shows in place of Add. */
	full: boolean;
	blocked: boolean;
	/** Yes answers that count nothing with the status saved on Salary (a disabled spouse's, CR328-1). */
	notApplied: readonly ReliefId[];
	/** Reliefs What you own's figure counts for (#439): their entries are listed, not counted. */
	setAside: readonly ReliefId[];
	onAdd: () => void;
	onEdit: (entry: PaidEntry) => void;
}) {
	const { ENTRIES, LIMITS } = useWords(TAX_WORDS);
	const headingId = useId();
	const lang = useLang();
	const reliefName = useReliefName();
	const choiceName = useChoiceName();
	const kindName = useKindName();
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
							// A donation says which kind under its name (#329), as does a relief's kind (#328).
							const choice = choiceName(year, entry) ?? kindName(year, entry);
							// Not a relief in the year (#293.5): kept, counting nothing.
							const counts = countsIn(year, entry);
							const own = reliefFor(year, entry.relief);
							// A yes (#328): its answer, and the year's fixed amount.
							const fixed = counts && own?.input === "yesNo" ? own : null;
							// A yes that counts nothing with Salary's status shows RM 0, as Limits used does.
							const zero = fixed !== null && notApplied.includes(entry.relief);
							const figure = zero ? 0 : (fixed?.cap ?? entry.amount);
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
										{fixed?.answer ? (
											<span className="text-small text-content-secondary">
												{fixed.answer[lang]}
											</span>
										) : null}
										{zero ? (
											<span
												className="text-small text-content-primary"
												data-note="not-applied"
											>
												{LIMITS.notApplied}
											</span>
										) : null}
										{counts && setAside.includes(entry.relief) ? (
											<span
												className="text-small text-content-primary"
												data-note="from-what-you-own"
											>
												{ENTRIES.fromWhatYouOwn}
											</span>
										) : null}
										{counts ? null : (
											<span
												className="text-small text-content-primary"
												data-note="not-this-year"
											>
												{ENTRIES.notThisYear(year)}{" "}
												<span className="text-content-secondary">
													{ENTRIES.notThisYearNote(year)}
												</span>
											</span>
										)}
									</div>
									<span className={FIGURE} data-figure="paid" data-sen={figure}>
										{formatRinggit(figure)}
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

/**
 * A relief's limit as a fact (copy §8): voluntary EPF's says what it shares; a yes or no relief's
 * is a fixed amount, not a limit to fill (CR328-6).
 */
function useLimitLine() {
	const { SHEET } = useWords(TAX_WORDS);
	return (relief: Relief) =>
		relief.overflow && relief.cap !== null
			? SHEET.epfLimit(relief.cap, relief.overflow.cap)
			: relief.cap === null
				? null
				: relief.input === "yesNo"
					? SHEET.fixed(relief.cap)
					: SHEET.limit(relief.cap);
}

/**
 * The sheet (copy §7), Commitments' pattern (#288.6): the tiles, then the relief's form; or, from
 * an entry, its form to edit.
 */
export function ReliefSheet({
	sheet,
	year,
	epfFromSalary,
	spouseFromSalary,
	salaryYear,
	fromCommitments,
	setAside,
	entries,
	onSheet,
	onSave,
	onRemove,
}: {
	sheet: Sheet;
	year: Year;
	/** The year's entries: a yes already given opens as itself, not as a second one (#328). */
	entries: readonly PaidEntry[];
	/** The EPF relief Salary already counts for the year, or null without a salary. */
	epfFromSalary: Sen | null;
	/**
	 * The spouse relief Salary counts for the year (0 where its status has none), or null without a
	 * salary: alimony shares its limit, and a disabled spouse's counts only with it (CR328-1, PM328-4).
	 */
	spouseFromSalary: Sen | null;
	/** The salary for the year, for the donations' 10% limit, or null without a salary. */
	salaryYear: Sen | null;
	/** The answered Commitments lines counted for the year (#330), each under its relief. */
	fromCommitments: readonly Source[];
	/** Reliefs What you own's figure counts for (#439): an entry for one is kept, not counted. */
	setAside: readonly ReliefId[];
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
		sheet.at === "form"
			? reliefName(year, sheet.relief)
			: sheet.at === "other"
				? SHEET.other
				: SHEET.title;
	// Picking a yes already given opens it, to see or remove, rather than adding it twice.
	const onPick = (id: ReliefId) => {
		const given =
			reliefFor(year, id)?.input === "yesNo"
				? entries.find((e) => e.relief === id)
				: undefined;
		onSheet({ at: "form", relief: id, ...(given && { entry: given }) });
	};
	return (
		<AddSheet
			isOpen={sheet.at !== "closed"}
			title={title}
			onClose={() => onSheet({ at: "closed" })}
		>
			{sheet.at === "pick" || sheet.at === "other" ? (
				<Picker
					// A new list for each tier. Back from a form or from Other reliefs, the tile it came
					// from takes focus; entering Other reliefs, the sheet does, as it does on opening.
					key={sheet.at}
					year={year}
					tier={sheet.at === "other" ? "other" : "main"}
					from={sheet.from}
					onPick={onPick}
					onOther={() => onSheet({ at: "other" })}
					onBack={() => onSheet({ at: "pick", from: "other" })}
					onCancel={() => onSheet({ at: "closed" })}
				/>
			) : sheet.at === "form" && !relief && sheet.entry ? (
				<NotThisYearForm
					year={year}
					entry={sheet.entry}
					onCancel={() => onSheet({ at: "closed" })}
					onRemove={onRemove}
				/>
			) : sheet.at === "form" && relief ? (
				<ReliefForm
					// A new form for each relief and entry: its fields start from what's saved.
					key={`${sheet.relief}-${sheet.entry?.id ?? "new"}`}
					year={year}
					relief={relief}
					entry={sheet.entry}
					epfFromSalary={epfFromSalary}
					spouseFromSalary={spouseFromSalary}
					salaryYear={salaryYear}
					fromCommitments={fromCommitments.filter(
						(source) => source.relief === sheet.relief,
					)}
					fromWhatYouOwn={setAside.includes(sheet.relief)}
					onBack={() =>
						onSheet(
							relief.tier === "other"
								? { at: "other", from: sheet.relief }
								: { at: "pick", from: sheet.relief },
						)
					}
					onCancel={() => onSheet({ at: "closed" })}
					onSave={(typed) => onSave(sheet.relief, sheet.entry, typed)}
					onRemove={onRemove}
				/>
			) : null}
		</AddSheet>
	);
}

/**
 * "What did you pay for?": the year's main tiles, each with its hint and limit, then "Other
 * reliefs"; or, behind it (#328), the year's rarer reliefs, with Back to the main tiles.
 */
function Picker({
	year,
	tier,
	from,
	onPick,
	onOther,
	onBack,
	onCancel,
}: {
	year: Year;
	tier: "main" | "other";
	/** The relief whose form "Back" came from, or "Other reliefs": it takes focus again. */
	from?: ReliefId | "other";
	onPick: (id: ReliefId) => void;
	onOther: () => void;
	onBack: () => void;
	onCancel: () => void;
}) {
	const { SHEET } = useWords(TAX_WORDS);
	const other = tilesFor(year, "other");
	const ref = useRef<HTMLDivElement>(null);
	// Entering Other reliefs, the button pressed is gone: the sheet takes focus, as it does when it
	// opens, so its new title is read (CR328-5). Back from a form, that relief's tile does instead.
	// At once, not a frame later: by then the sheet has put the lost focus on its Close button.
	useEffect(() => {
		if (tier !== "other" || from !== undefined) return;
		ref.current?.closest<HTMLElement>('[role="dialog"]')?.focus();
	}, [tier, from]);
	return (
		<div ref={ref} className="flex flex-col gap-4 text-content-primary">
			{tier === "other" ? (
				<Button
					variant="tertiary"
					aria-label={SHEET.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			) : (
				<p className="text-body">{SHEET.question}</p>
			)}
			<PickList>
				{tilesFor(year, tier).map((relief) => (
					<li key={relief.id}>
						<ReliefTile
							relief={relief}
							autoFocus={relief.id === from}
							onPick={onPick}
						/>
					</li>
				))}
				{tier === "main" && other.length > 0 ? (
					<li>
						<RACButton
							id={OTHER_ID}
							className={pickTile()}
							autoFocus={from === "other"}
							data-tile="other"
							onPress={onOther}
						>
							<PickTileBody icon={OTHER_RELIEFS_ICON}>
								<span className="text-body font-semibold">{SHEET.other}</span>
							</PickTileBody>
						</RACButton>
					</li>
				) : null}
			</PickList>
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
			className={pickTile()}
			autoFocus={autoFocus}
			aria-labelledby={nameId}
			aria-describedby={limit ? `${hintId} ${limitId}` : hintId}
			data-relief={relief.id}
			onPress={() => onPick(relief.id)}
		>
			<PickTileBody icon={RELIEF_ICONS[relief.id]}>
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
			</PickTileBody>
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
	spouseFromSalary,
	salaryYear,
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
	epfFromSalary: Sen | null;
	spouseFromSalary: Sen | null;
	salaryYear: Sen | null;
	/** The Commitments lines already counted under this relief (#291.7). */
	fromCommitments: readonly Source[];
	/** What you own's figure already counts for this relief (QA439-1). */
	fromWhatYouOwn: boolean;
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
	// A relief's kind (#328): asked first, and needed before Save. One the relief no longer has
	// is asked again.
	const [kind, setKind] = useState<KindId | null>(
		relief.kinds.some((k) => k.id === entry?.kind)
			? (entry?.kind ?? null)
			: null,
	);
	// Errors show once Save is pressed, then follow the field as it's typed in.
	const [tried, setTried] = useState(false);
	const problem = amountProblem(amount);
	const isDonation = relief.input === "donation";
	const choiceMissing = isDonation && choice === null;
	// A yes (#328): no amount; Save is its answer, which counts the year's fixed amount.
	const isYes = relief.input === "yesNo";
	const hasKinds = relief.kinds.length > 0;
	const kindMissing = hasKinds && kind === null;
	const pickedKind = relief.kinds.find((k) => k.id === kind);
	const subLimitNote =
		pickedKind?.cap == null
			? null
			: SHEET.subLimit(pickedKind.short[lang], pickedKind.cap);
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
	// What Salary's spouse relief means here (s.47(3), s.47(1)(b)): alimony shares its limit, and a
	// disabled spouse's counts only with it (PM328-4, CR328-1). Without a salary, nothing to say.
	const spouseNote =
		spouseFromSalary === null
			? null
			: relief.id === "alimony" && spouseFromSalary > 0 && relief.cap !== null
				? SHEET.spouseFromSalary(spouseFromSalary, relief.cap)
				: relief.id === "disabledSpouse" && spouseFromSalary === 0
					? SHEET.spouseNotApplied
					: null;
	// Both ways into the form start at its first field, after the sheet has placed its own focus:
	// the amount, or a donation's choice.
	// A yes has no field: the sheet's own focus stays.
	useEffect(() => {
		if (isYes) return;
		const frame = requestAnimationFrame(() =>
			isDonation
				? focusChoice()
				: hasKinds
					? focusChoice(KIND_NAME)
					: document.getElementById(AMOUNT_ID)?.focus(),
		);
		return () => cancelAnimationFrame(frame);
	}, [isDonation, hasKinds, isYes]);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (isYes) {
			if (relief.cap !== null) onSave({ amount: relief.cap, name: "" });
			return;
		}
		if (problem === null && amount !== null && !choiceMissing && !kindMissing)
			onSave({
				amount,
				name: cleanName(name),
				...(isDonation && choice !== null && { donation: choice }),
				...(hasKinds && kind !== null && { kind }),
			});
		else {
			setTried(true);
			if (choiceMissing) focusChoice();
			else if (kindMissing) focusChoice(KIND_NAME);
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
				{isYes ? <p>{relief.hint[lang]}</p> : null}
				{relief.note ? <p>{relief.note[lang]}</p> : null}
				{spouseNote ? (
					<p
						id={SPOUSE_NOTE_ID}
						className="text-content-primary"
						data-note={
							relief.id === "alimony" ? "spouse-from-salary" : "not-applied"
						}
					>
						{spouseNote}
					</p>
				) : null}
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
				{fromWhatYouOwn ? (
					<p className="text-content-primary" data-note="from-what-you-own">
						{SHEET.fromWhatYouOwn}
					</p>
				) : null}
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
			{hasKinds ? (
				<RadioGroup
					name={KIND_NAME}
					label={SHEET.kind}
					value={kind}
					onChange={(value) =>
						setKind(relief.kinds.find((k) => k.id === value)?.id ?? null)
					}
					isInvalid={tried && kindMissing}
					errorMessage={SHEET.errors.kind}
				>
					{relief.kinds.map((k) => (
						<Radio key={k.id} value={k.id}>
							{k.name[lang]}
						</Radio>
					))}
				</RadioGroup>
			) : null}
			{subLimitNote ? (
				<p
					id={SUB_LIMIT_NOTE_ID}
					className="text-small text-content-primary"
					data-note="sub-limit"
				>
					{subLimitNote}
				</p>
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
			{isYes ? null : (
				<>
					<MoneyField
						id={AMOUNT_ID}
						label={SHEET.amount(year)}
						description={relief.hint[lang]}
						aria-describedby={
							[
								limit ? LIMIT_NOTE_ID : null,
								epfNote ? EPF_NOTE_ID : null,
								spouseNote ? SPOUSE_NOTE_ID : null,
								donationNote ? DONATION_NOTE_ID : null,
								subLimitNote ? SUB_LIMIT_NOTE_ID : null,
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

/**
 * An entry that isn't a relief in the chosen year (#293.5): kept, counting nothing. Its form says
 * so, and offers only Remove and Cancel; nothing to change for a relief the year doesn't have.
 */
function NotThisYearForm({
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

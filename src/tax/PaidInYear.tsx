import { ArrowLeft } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Button as RACButton } from "react-aria-components";
import type { Year } from "#/breakdown";
import { Button, Card, formatRinggit, type Sen } from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import { AddSheet, PickList, PickTileBody, pickTile } from "#/site/sheet/sheet";
import { countsIn } from "./calculate";
import {
	useChoiceName,
	useKindName,
	useLimitLine,
	useOnceKindName,
	useReliefName,
} from "./entry-names";
import type { ReliefId } from "./ids";
import type { Source } from "./lines";
import { OnceForm, type OnceTyped } from "./OnceForm";
import { NotThisYearForm, ReliefForm } from "./ReliefForm";
import type { ReliefEntry } from "./relief-form";
import { OTHER_RELIEFS_ICON, RELIEF_ICONS, ZAKAT_ICON } from "./relief-icons";
import { type Relief, reliefFor, reliefsFor } from "./reliefs";
import {
	ENTRIES_MAX,
	isZakatEntry,
	type PaidEntry,
	type YearEntry,
	type ZakatEntry,
} from "./storage";
import { TAX_WORDS } from "./words";

/**
 * What the sheet shows: nothing, the tiles (back from `from`'s form, or from "Other reliefs"), the
 * "Other reliefs" tiles (#328), a relief's form, or the form for zakat paid once (#656).
 */
export type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: ReliefId | "other" | "zakat" }
	| { at: "other"; from?: ReliefId }
	| { at: "form"; relief: ReliefId; entry?: PaidEntry }
	| { at: "zakat"; entry?: ZakatEntry };

/** "Add a relief", where focus goes once a removed entry's row is gone. */
export const ADD_ID = "relief-add";
/** The message that takes Add's place once the list is full. */
export const FULL_ID = "relief-full";
/** The "Other reliefs" button on the tiles (#328): focus goes back to it from that list. */
const OTHER_ID = "relief-other";
const rowId = (entry: YearEntry) => `relief-entry-${entry.id}`;
/** An entry's edit button, which names it: focus goes back to it after its form is saved. */
export const editId = (entry: YearEntry) => `relief-entry-${entry.id}-edit`;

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
	entries: readonly YearEntry[];
	/** The year's list holds the most it keeps: a message shows in place of Add. */
	full: boolean;
	blocked: boolean;
	/** Yes answers that count nothing with the status saved on Salary (a disabled spouse's, CR328-1). */
	notApplied: readonly ReliefId[];
	/** Reliefs What you own's figure counts for (#439): their entries are listed, not counted. */
	setAside: readonly ReliefId[];
	onAdd: () => void;
	onEdit: (entry: YearEntry) => void;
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
				<h3 id={headingId} className="text-title-sm">
					{ENTRIES.heading(year)}
				</h3>
				{entries.length === 0 ? (
					<p className="text-body">{ENTRIES.empty(year)}</p>
				) : (
					<ul className="flex flex-col">
						{entries.map((entry) => {
							if (isZakatEntry(entry))
								return <OnceRow key={entry.id} entry={entry} onEdit={onEdit} />;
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

/** Zakat paid once in the list (#656): its name or kind, and that it's zakat. */
function OnceRow({
	entry,
	onEdit,
}: {
	entry: ZakatEntry;
	onEdit: (entry: YearEntry) => void;
}) {
	const { ENTRIES, ZAKAT_ONCE } = useWords(TAX_WORDS);
	const kind = useOnceKindName()(entry.zakatKind);
	const name = entry.name || kind;
	return (
		<li id={rowId(entry)} data-relief="zakat" className={ROW}>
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
				{[entry.name ? kind : null, ZAKAT_ONCE.name].map((line) =>
					line ? (
						<span key={line} className="text-small text-content-secondary">
							{line}
						</span>
					) : null,
				)}
			</div>
			<span className={FIGURE} data-figure="paid" data-sen={entry.amount}>
				{formatRinggit(entry.amount)}
			</span>
		</li>
	);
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
	onSaveZakat,
	onRemove,
}: {
	sheet: Sheet;
	year: Year;
	/** The year's entries: a yes already given opens as itself, not as a second one (#328). */
	entries: readonly YearEntry[];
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
		typed: ReliefEntry,
	) => void;
	onSaveZakat: (entry: ZakatEntry | undefined, typed: OnceTyped) => void;
	onRemove: (entry: YearEntry) => void;
}) {
	const { SHEET, ZAKAT_ONCE } = useWords(TAX_WORDS);
	const reliefName = useReliefName();
	const relief =
		sheet.at === "form" ? reliefFor(year, sheet.relief) : undefined;
	const title =
		sheet.at === "form"
			? reliefName(year, sheet.relief)
			: sheet.at === "other"
				? SHEET.other
				: sheet.at === "zakat"
					? ZAKAT_ONCE.name
					: SHEET.title;
	// Picking a yes already given opens it, to see or remove, rather than adding it twice.
	const onPick = (id: ReliefId) => {
		const given =
			reliefFor(year, id)?.input === "yesNo"
				? entries.find((e): e is PaidEntry => e.relief === id)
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
					onZakat={() => onSheet({ at: "zakat" })}
					onOther={() => onSheet({ at: "other" })}
					onBack={() => onSheet({ at: "pick", from: "other" })}
					onCancel={() => onSheet({ at: "closed" })}
				/>
			) : sheet.at === "zakat" ? (
				<OnceForm
					key={sheet.entry?.id ?? "new"}
					year={year}
					entry={sheet.entry}
					onBack={() => onSheet({ at: "pick", from: "zakat" })}
					onCancel={() => onSheet({ at: "closed" })}
					onSave={(typed) => onSaveZakat(sheet.entry, typed)}
					onRemove={onRemove}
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
					fromSalary={{
						epf: epfFromSalary,
						spouse: spouseFromSalary,
						salaryYear,
					}}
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
	onZakat,
	onOther,
	onBack,
	onCancel,
}: {
	year: Year;
	tier: "main" | "other";
	/** The relief whose form "Back" came from, or "Other reliefs": it takes focus again. */
	from?: ReliefId | "other" | "zakat";
	onPick: (id: ReliefId) => void;
	onZakat: () => void;
	onOther: () => void;
	onBack: () => void;
	onCancel: () => void;
}) {
	const { SHEET, ZAKAT_ONCE } = useWords(TAX_WORDS);
	const zakatId = useId();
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
				{/* Not a relief, so not one of the year's: a rebate, listed with what was paid (#656). */}
				{tier === "main" ? (
					<li>
						<RACButton
							className={pickTile()}
							autoFocus={from === "zakat"}
							aria-labelledby={zakatId}
							aria-describedby={`${zakatId}-hint`}
							data-tile="zakat"
							onPress={onZakat}
						>
							<PickTileBody icon={ZAKAT_ICON}>
								<span id={zakatId} className="text-body font-semibold">
									{ZAKAT_ONCE.name}
								</span>
								<span
									id={`${zakatId}-hint`}
									className="text-small text-content-secondary"
								>
									{ZAKAT_ONCE.hint}
								</span>
							</PickTileBody>
						</RACButton>
					</li>
				) : null}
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

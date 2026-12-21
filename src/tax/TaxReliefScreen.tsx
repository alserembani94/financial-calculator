import { useEffect, useId, useState } from "react";
import {
	DEFAULT_OPTIONS,
	type Details,
	isComplete,
	type Sen,
	YEARS,
	type Year,
} from "#/breakdown";
import type { Loaded as LoadedCommitments } from "#/commitments/storage";
import { useShownCommitments } from "#/commitments/useShownCommitments";
import {
	Card,
	Disclosure,
	formatRinggit,
	Link,
	Radio,
	RadioGroup,
	ResultFigure,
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
	editUnsavedOwnChild,
	editUnsavedTax,
	saveUnsaved,
} from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import { type Shown, shownDetails, shownStatus } from "#/salary/shown";
import { SALARY_WORDS } from "#/salary/words";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { EDIT_HASH, SiteHeader } from "#/site/SiteHeader";
import { useFocusAfterClose } from "#/site/sheet/sheet";
import { sitePath } from "#/site/site-pages";
import { SITE_WORDS } from "#/site/words";
import { shownItems } from "#/what-you-own/from-link";
import { loadWhatYouOwn } from "#/what-you-own/storage";
import { AmountText } from "./AmountText";
import {
	type AlreadyCounted,
	donationsIn,
	fromSalary,
	limitsUsed,
	type SalaryOptions,
	type TaxYear,
	workOut,
	zakatFor,
	zakatWorking,
} from "./calculate";
import { FromCommitments } from "./FromCommitments";
import { FromWhatYouOwn } from "./FromWhatYouOwn";
import type { ReliefId } from "./ids";
import { LimitsUsed } from "./LimitsUsed";
import { askedLines, commitmentSources } from "./lines";
import { countedEntries, ownRows, ownSources, setAsideReliefs } from "./own";
import {
	ADD_ID,
	editId,
	FULL_ID,
	PaidInYear,
	ReliefSheet,
	type Sheet,
	type Typed,
} from "./PaidInYear";
import { rebateThreshold, spouseRebate } from "./reliefs";
import {
	TAX_SOURCE_IDS,
	TAX_SOURCE_LINKS,
	TAX_SOURCES_CHECKED,
	ZAKAT_SOURCE,
} from "./sources";
import {
	answersIn,
	ENTRIES_MAX,
	entriesIn,
	keepMatching,
	linePartsOf,
	loadTax,
	NO_LINE_PARTS,
	nextEntryId,
	type PaidEntry,
	saveTax,
	type TaxRecord,
	TP1_ANSWERS,
	type Tp1Answer,
	withAnswer,
	withEntries,
	withLineParts,
	withOverride,
	withSspnOwnChild,
	withStatement,
	withYear,
	type YearRecord,
	type YesNo,
	ZAKAT_PAID,
	type ZakatPaid,
} from "./storage";
import { TAX_WORDS } from "./words";
import { chosenYear, isOffered, keepChosenYear, openingYear } from "./year";

/** Where focus goes after the sheet when its element is gone: Add, or the message in its place. */
const FOCUS_FALLBACKS = [ADD_ID, FULL_ID] as const;
/** "How tax relief works" (#334), linked from the page's top (copy §2 `page.toGuide`, PM334-4). */
const GUIDE = sitePath("reliefs");
const GUIDE_LINK_ID = "tax-relief-to-guide";

/** The saved salary the page reads: whole Details with the options its figures depend on. */
interface SalaryShown {
	details: Details;
	options: SalaryOptions;
}

/**
 * The salary the page works from, read the way every page reads it (`shownDetails`), whole and
 * valid; null without one. A prefilled link's unsaved details first (#332), as Commitments reads
 * them (`shownTakeHome`): a status left out is single, married without the spouse isn't a status
 * yet (so no salary), and what the link left out is never filled from what's saved.
 */
function salaryFrom({ saved, unsaved }: Shown): SalaryShown | null {
	if (unsaved) {
		const { salary, age, status, children, skbbk, zakat, wifeDeduction } =
			unsaved.values;
		const details = {
			salary,
			age,
			status: shownStatus(status),
			children: children ?? 0,
		};
		if (!isComplete(details)) return null;
		return {
			details,
			options: {
				skbbk: skbbk ?? DEFAULT_OPTIONS.skbbk,
				zakat: zakat ?? DEFAULT_OPTIONS.zakat,
				wifeDeduction: wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
			},
		};
	}
	if (saved.kind === "empty" || saved.saved === null) return null;
	const { salary, age, status, children, skbbk, zakat, wifeDeduction } =
		saved.saved;
	const details = { salary, age, status, children };
	if (!isComplete(details)) return null;
	return { details, options: { skbbk, zakat, wifeDeduction } };
}

/** The page's places in one column or two (`twoColumnPage`). */
const columns = twoColumnPage();

/**
 * Tax relief (spec #305, #326, #327): the possible refund when the person files, from their saved
 * salary for the financial year chosen. It counts what Salary already knows (yourself, your
 * spouse, your children, EPF, and SOCSO and EIS) and what the person paid in the year, added from
 * the sheet's tiles and kept per year in the page's own record (`petawang-tax`), each relief up to
 * its limit. #329 adds donations, the TP1 question, zakat counted once as a rebate (Salary's zakat
 * option or a Commitments zakat line, by Commitments' rule) with how it's paid, and the folded
 * "How this is worked out". Salary's figures never change.
 *
 * Commitments' frame (#288): on phones one column in the page's order, the top, the result, then
 * the year, Already counted, TP1 and zakat, From Commitments, Paid in the year, Limits used, Good to know and the sources; from
 * `lg`, those on the left and the result on the right, with Limits used under it, as Commitments
 * puts its cards under the hero (one or the other is in the page, never both). Without a saved
 * salary, the result card asks for it, no row from Salary shows (#295), and the entries and Limits
 * used still work.
 *
 * From a prefilled link (#332): the band under the header, as on Salary, Commitments and Your map,
 * and the link's unsaved salary and commitments in place of the saved ones. Answers about the
 * link's lines stay in this tab until Save, which keeps them under the ids the lines are saved
 * with, or Discard, which drops them. The entries and the year's TP1 and zakat answers are the
 * page's own, not the link's: saved as on any visit.
 */
export function TaxReliefScreen() {
	// A prefilled link read in this tab starts the page over, with what it brought (#332).
	const { arrival, count } = useLinkArrival();
	return <TaxReliefPage key={count} arrival={arrival} />;
}

/**
 * The page's own record as it opens, and as it's read again after Save or Discard: each year's
 * entries, kept apart (#327), and the answers about Commitments lines, with only those that still
 * name a saved line (#330). Matched against the saved list, never a link's lines showing in its
 * place (#332). Only when Commitments was read whole from what's kept: blocked, its list is this
 * tab's copy, and unreadable, a line can be missing that isn't gone, so nothing is dropped
 * (CR330-2). The rows still show only the answers that name a line (`askedLines`).
 */
function openRecord(saved: LoadedCommitments) {
	const read = loadTax();
	if (saved.blocked || saved.unreadable) return { ...read, dropped: false };
	const record = keepMatching(read.record, saved.lines);
	return { ...read, record, dropped: record !== read.record };
}

function TaxReliefPage({ arrival }: { arrival: Arrival }) {
	const { PAGE, ZAKAT } = useWords(TAX_WORDS);
	const href = usePageHref();
	/** The Details shown, a link's unsaved ones or the saved salary's (#332). */
	const [shown, setShown] = useState(shownDetails);
	const salary = salaryFrom(shown);
	// The commitments shown: their zakat lines (#329), and the lines asked about (#330). A prefilled
	// link's unsaved lines while they show, else the saved list (#332).
	const {
		link,
		saved: commitments,
		lines,
		fromLink,
		replacingCommitments,
		reload,
	} = useShownCommitments();
	// Read once as the page arrives: on a prefilled link's year while its details show and the page
	// offers it, as Salary and Your map use it (CR332-2), else on the year chosen earlier in this tab
	// (#449), else on the default (#290). Never saved on the device; Save keeps the link's year for
	// the visit, Discard goes back to the year chosen before unless the person chose another since.
	const [today] = useState(() => new Date());
	const [opening] = useState(() => openingYear(today));
	const [linkYear] = useState(() => {
		const asked = shown.unsaved?.values.year ?? null;
		return asked !== null && isOffered(asked) ? asked : null;
	});
	const [year, setYear] = useState<Year>(
		() => linkYear ?? chosenYear() ?? opening.year,
	);
	/** A year chosen, kept for the rest of the visit in this tab (#449). */
	const chooseYear = (chosen: Year) => {
		keepChosenYear(chosen);
		setYear(chosen);
	};
	const [loaded, setLoaded] = useState(() => openRecord(commitments));
	const [record, setRecord] = useState(loaded.record);
	const [blocked, setBlocked] = useState(loaded.blocked);
	// An answer whose line has gone, or whose id is now another kind's, is dropped from what's kept
	// as the page opens, so a line added later with the same id is asked again (#291.2).
	useEffect(() => {
		if (loaded.dropped) setBlocked(!saveTax(loaded.record));
	}, [loaded]);
	// The answers about a link's lines (#332): this tab's only, with the link, until Save or Discard.
	const [linkParts, setLinkParts] = useState(() => link?.tax ?? NO_LINE_PARTS);
	// What you own's list (#439), as its page shows it: a link's part while it shows unsaved (#320).
	const [ownSaved, setOwnSaved] = useState(() => loadWhatYouOwn().items);
	const ownItems = shownItems(ownSaved, link?.own);
	// SSPN's "For your own child?" (CR439-4): while the link's What you own part shows, an answer
	// stays with it until Save, as line answers do (#332); until then the saved answer stands.
	const [linkOwnChild, setLinkOwnChild] = useState(() => link?.ownChild);
	const ownChild =
		(link?.own ? linkOwnChild : undefined) ?? record.sspnOwnChild;
	/** The record the lines are read from: with a link's lines, their own answers, not the saved. */
	const lineRecord = fromLink ? withLineParts(record, linkParts) : record;
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	// Limits used: under the result from `lg`, after the list on phones.
	const wide = useMediaQuery(LG_QUERY);
	// The result moves between the columns as the page crosses `lg` (a window resized, text
	// zoomed): its focus and its open working-out are kept through the move (CR418-1).
	useKeepFocusAcrossLayout(wide);
	const [workingOpen, setWorkingOpen] = useState(false);
	// Where focus goes once the sheet has closed, when what opened it is gone or has moved: a
	// removed entry's row (Add), an edited entry's button, or the message once the list is full.
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);

	const entries = entriesIn(record, year);
	const answers = answersIn(record, year);
	// The lines asked about, and the answered ones' figures for the year, counted beside the entries.
	const earlier = year < today.getFullYear();
	const asked = askedLines(lineRecord, year, lines, earlier);
	// What you own's figures for the year (#439): where one counts, an entry typed for the same
	// relief, or a Commitments line answered as it, stays listed but isn't counted (Atif: never
	// both; CR439-1).
	const own = ownRows(ownItems, year, ownChild);
	const setAside = setAsideReliefs(own);
	const sources = countedEntries(commitmentSources(asked), setAside);
	const counting = [
		...countedEntries(entries, setAside),
		...sources,
		...ownSources(own),
	];
	const from = salary ? fromSalary(salary.details, salary.options, year) : null;
	const zakat = from ? zakatFor(year, from.zakat, lines) : null;
	const figures = from
		? workOut(from, counting, {
				tp1: answers.tp1,
				zakat,
				zakatPaid: answers.zakat,
			})
		: null;
	// Without a salary, the limits still show, with no EPF from a salary in the EPF relief.
	const limits = figures ? figures.limits : limitsUsed(year, counting, 0);
	const donations = figures
		? figures.donations
		: donationsIn(year, counting, null);

	/** A changed record, kept. */
	const store = (changed: typeof record) => {
		setRecord(changed);
		setBlocked(!saveTax(changed));
	};
	/**
	 * A change to what's said about a line: kept with the link while its lines show, never on the
	 * device (#332); else saved.
	 */
	const storeLines = (changed: TaxRecord) => {
		if (!fromLink) return store(changed);
		const parts = linePartsOf(changed);
		setLinkParts(parts);
		editUnsavedTax(parts);
	};
	/** After Save or Discard: what's saved now shows, as on a return visit. */
	const showSaved = () => {
		const now = reload();
		const next = openRecord(now);
		setShown(shownDetails());
		setOwnSaved(loadWhatYouOwn().items);
		setLinkParts(NO_LINE_PARTS);
		setLoaded(next);
		setRecord(next.record);
		setBlocked(next.blocked);
	};
	const hasSavedDetails =
		shown.saved.kind !== "empty" && shown.saved.saved !== null;
	/** SSPN's "For your own child?": kept with a link's What you own part while it shows (CR439-4). */
	const answerOwnChild = (answer: YesNo) => {
		if (!link?.own) return store(withSspnOwnChild(record, answer));
		setLinkOwnChild(answer);
		editUnsavedOwnChild(answer);
	};
	/** An answer for the year (#329), saved with the rest as it was. */
	const answer = (change: Pick<YearRecord, "tp1" | "zakat">) =>
		store(withYear(record, year, change));

	/** A change to the year's entries, saved with the other years as they were. */
	const keep = (next: PaidEntry[]) => store(withEntries(record, year, next));
	const onSave = (
		relief: ReliefId,
		entry: PaidEntry | undefined,
		typed: Typed,
	) => {
		const next = entry
			? entries.map((each) =>
					each.id === entry.id ? { ...each, ...typed } : each,
				)
			: [...entries, { id: nextEntryId(entries), relief, ...typed }];
		keep(next);
		setSheet({ at: "closed" });
		if (entry) setFocusTo(editId(entry));
		else if (next.length >= ENTRIES_MAX) setFocusTo(FULL_ID);
	};
	const onRemove = (entry: PaidEntry) => {
		keep(entries.filter(({ id }) => id !== entry.id));
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};
	const limitsCard = (
		<LimitsUsed
			year={year}
			limits={limits}
			donations={donations}
			hasSalary={salary !== null}
		/>
	);
	const top = (
		<div className="flex max-w-reading flex-col gap-2">
			<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
				{PAGE.heading}
			</h1>
			<p className="text-body text-content-secondary">{PAGE.intro}</p>
			<p className="text-body text-content-secondary">{PAGE.onlyWorking}</p>
			<p className="text-small text-content-secondary">{PAGE.privacy}</p>
			<p>
				<Link
					id={GUIDE_LINK_ID}
					href={href(GUIDE)}
					className="min-h-11 items-center"
				>
					{PAGE.toGuide}
				</Link>
			</p>
		</div>
	);
	const shownResult = figures ? (
		<Result
			figures={figures}
			year={year}
			fromLink={shown.unsaved !== null}
			workingOpen={workingOpen}
			onWorkingOpen={setWorkingOpen}
		/>
	) : (
		<NoSalary />
	);
	const inputs = (
		<>
			<YearChoice
				year={year}
				onYear={chooseYear}
				filing={opening.filing}
				calendarYear={today.getFullYear()}
			/>
			{figures ? <Counted counted={figures.counted} /> : null}
			{figures ? (
				<Tp1Choice tp1={answers.tp1 ?? null} onTp1={(tp1) => answer({ tp1 })} />
			) : null}
			{figures?.zakat ? (
				<ZakatChoice
					figures={figures}
					onPaid={(paid) => answer({ zakat: paid })}
				/>
			) : null}
			<FromCommitments
				year={year}
				earlier={earlier}
				thisYear={today.getFullYear()}
				lines={lines}
				asked={asked}
				zakatQuestion={figures?.zakat ? ZAKAT.question : null}
				fromLink={fromLink}
				setAside={setAside}
				onAnswer={(line, choice, price) =>
					storeLines(
						withAnswer(
							lineRecord,
							line,
							choice.relief ?? "none",
							choice.donation,
							price,
						),
					)
				}
				onOverride={(line, amount) =>
					storeLines(withOverride(lineRecord, year, line, amount))
				}
				onStatement={(line, amount) =>
					storeLines(withStatement(lineRecord, year, line, amount))
				}
			/>
			<FromWhatYouOwn
				year={year}
				rows={own}
				ownChild={ownChild}
				onOwnChild={answerOwnChild}
			/>
			<PaidInYear
				year={year}
				entries={entries}
				setAside={setAside}
				blocked={blocked}
				notApplied={limits.flatMap((l) => (l.notApplied ? [l.relief] : []))}
				onAdd={() => setSheet({ at: "pick" })}
				onEdit={(entry) =>
					setSheet({ at: "form", relief: entry.relief, entry })
				}
			/>
		</>
	);
	const rest = (
		<>
			<GoodToKnow />
			<Sources zakat={figures?.zakat != null} />
		</>
	);

	return (
		<div className="flex min-h-full flex-col">
			{/* Read again after Discard, so its Add / Edit details follows the page (PM183-2). */}
			<SiteHeader
				key={shown.unsaved ? "unsaved" : "saved"}
				current="tax-relief"
				wordmark={<Wordmark href={href("/")} />}
			/>
			<UnsavedBand
				unsaved={link}
				arrival={arrival}
				replacing={hasSavedDetails}
				replacingCommitments={replacingCommitments}
				// Nothing here shows the link's lines (none of them asked about, no zakat): the band
				// points to Commitments, where they show (PM229-1).
				linesElsewhere={asked.length === 0 && zakat === null}
				blocked={shown.saved.kind === "blocked"}
				showingSaved={hasSavedDetails || commitments.lines.length > 0}
				cleared={false}
				onSave={() => {
					saveUnsaved();
					showSaved();
					chooseYear(year);
				}}
				onDiscard={() => {
					dropUnsaved();
					showSaved();
					if (year === linkYear) setYear(chosenYear() ?? opening.year);
				}}
			/>
			{/* Below `lg`, one column: the top, the result, the questions and what's paid, Limits used,
			    then good to know and the sources. From `lg`, two columns (spec #415, "Wider layout"):
			    the top and the questions on the left; the result with Limits used on the right, in the
			    column that stays in view while it fits; good to know and the sources under the
			    questions. Reading order follows the columns there. */}
			<main
				className={columns.root({
					className: "mx-auto w-full page-width px-(--gutter-page) py-6",
				})}
			>
				{/* The questions keep their place in the tree at every width, so crossing `lg` (a
				    window resized, text zoomed) keeps what's open and focused in them; the result,
				    Limits used and the rest move. */}
				<div data-column="inputs" className={columns.inputs()}>
					{top}
					{wide ? null : shownResult}
					<div className="flex flex-col gap-6">
						{inputs}
						{wide ? null : limitsCard}
						{wide ? null : rest}
					</div>
				</div>
				{wide ? (
					<TwoColumnResult>
						{shownResult}
						{limitsCard}
					</TwoColumnResult>
				) : null}
				{wide ? (
					<div data-column="more" className={columns.more()}>
						{rest}
					</div>
				) : null}
			</main>
			<SiteFooter />
			<ReliefSheet
				sheet={sheet}
				year={year}
				epfFromSalary={figures ? figures.counted.epf.used : null}
				spouseFromSalary={figures ? (figures.counted.spouse ?? 0) : null}
				salaryYear={salary ? salary.details.salary * 12 : null}
				fromCommitments={sources}
				setAside={setAside}
				entries={entries}
				onSheet={setSheet}
				onSave={onSave}
				onRemove={onRemove}
			/>
		</div>
	);
}

/**
 * Salary's Financial year option (#290): its label, help and years, kept for the visit in this tab
 * (#449). In the filing season, a line says which year most people are filing for.
 */
function YearChoice({
	year,
	onYear,
	filing,
	calendarYear,
}: {
	year: Year;
	onYear: (year: Year) => void;
	filing: Year | null;
	calendarYear: number;
}) {
	const { BREAKDOWN, yearHelp } = useWords(SALARY_WORDS);
	const { YEAR } = useWords(TAX_WORDS);
	return (
		<Card>
			<RadioGroup
				name="year"
				label={BREAKDOWN.year}
				description={yearHelp(calendarYear)}
				variant="segmented"
				stackWhenNarrow
				value={String(year)}
				onChange={(value) => onYear(Number(value) as Year)}
			>
				{YEARS.map((y) => (
					<Radio key={y} value={String(y)}>
						{y}
					</Radio>
				))}
			</RadioGroup>
			<div className="flex flex-col gap-1 text-small text-content-secondary">
				{filing !== null ? <p>{YEAR.filingSeason(filing)}</p> : null}
				<p>{YEAR.resident}</p>
			</div>
		</Card>
	);
}

/** One figure under the result: its name and amount, then how it's worked out. */
function ResultRow({
	name,
	amount,
	note,
	figure,
}: {
	name: string;
	amount: Sen;
	note: string;
	figure: string;
}) {
	return (
		<div className="flex flex-wrap items-baseline gap-x-3">
			<span className="min-w-0 flex-auto text-content-primary">{name}</span>
			<span
				className="ms-auto min-w-0 text-end tabular-nums text-content-primary wrap-anywhere"
				data-figure={figure}
				data-sen={amount}
			>
				{formatRinggit(amount)}
			</span>
			<span className="basis-full">{note}</span>
		</div>
	);
}

/**
 * The result card (copy §3): the possible refund, an estimate, then PCB for the year and tax after
 * reliefs, which it's the difference of, and the lines that keep it honest. Never "pay more": the
 * refund is never below 0 (#297).
 */
function Result({
	figures,
	year,
	fromLink,
	workingOpen,
	onWorkingOpen,
}: {
	figures: TaxYear;
	year: Year;
	/** The salary is a prefilled link's, unsaved (#332): the lines naming it say so (PM332-1). */
	fromLink: boolean;
	/** "How this is worked out" is open: the page's, so it stays open as the result moves. */
	workingOpen: boolean;
	onWorkingOpen: (open: boolean) => void;
}) {
	const { RESULT } = useWords(TAX_WORDS);
	const { pcbYear, taxAfter, refund, tp1, zakat } = figures;
	return (
		<ResultFigure
			label={RESULT.title}
			prefix={refund > 0 ? RESULT.about : undefined}
			amount={refund}
			headingLevel={2}
			figure="refund"
			context={
				<div className="flex flex-col gap-3 wrap-anywhere">
					<p className="text-content-primary">{RESULT.estimate}</p>
					{tp1 ? (
						<p data-note="tp1-yes">
							{figures.alimonyRebate > 0
								? RESULT.tp1YesAlimonyRebate
								: RESULT.tp1Yes}
						</p>
					) : refund === 0 ? (
						<p>{RESULT.none}</p>
					) : null}
					<div className="flex flex-col gap-2">
						<ResultRow
							name={RESULT.pcbYear}
							amount={pcbYear}
							note={RESULT.pcbYearNote(figures.pcb, {
								from: figures.pcbFrom,
								payrollZakat: zakat?.paid === "payroll" ? zakat.monthly : null,
								link: fromLink,
							})}
							figure="pcb-year"
						/>
						{/* Not on `pcbFrom`: OKU has no TP1 item, so TP1 Yes doesn't put it in PCB (CR328-2). */}
						{figures.disabledInPcb ? (
							<p data-note="disabled-in-pcb">{RESULT.disabledInPcb}</p>
						) : null}
						<ResultRow
							name={RESULT.taxAfter}
							amount={taxAfter}
							note={
								figures.zakatRebate > 0
									? RESULT.taxAfterNoteZakat
									: RESULT.taxAfterNote
							}
							figure="tax-after"
						/>
						{figures.zakatCoversTax ? (
							<p data-note="zakat-covers-tax">{RESULT.zakatCoversTax}</p>
						) : null}
						{figures.alimonyRebate > 0 ? (
							<p data-note="alimony-rebate">
								{RESULT.alimonyRebate(
									spouseRebate(year),
									rebateThreshold(year),
								)}
							</p>
						) : null}
					</div>
					<Working
						figures={figures}
						year={year}
						open={workingOpen}
						onOpen={onWorkingOpen}
					/>
					<p>{RESULT.payslipGap}</p>
					<p>{RESULT.mayOwe}</p>
					<p>{RESULT.takeHome}</p>
					<p data-note="rules">
						{fromLink ? RESULT.rulesFromLink(year) : RESULT.rules(year)}
					</p>
				</div>
			}
		/>
	);
}

/**
 * "How this is worked out", folded (copy §10): the steps from the salary for the year to the
 * possible refund, every figure from the working-out. The RM400 rebate is inside Salary's tax, so
 * the tax shows at the year's rates and the rebates (it and zakat, as far as the tax goes) apart.
 * Each step is laid out as an `AmountRow` is (QA329-1): the name wraps, and the amount drops under
 * it when the two don't fit side by side. The number never breaks; only "RM" can go on a line
 * above it, when even the amount alone is wider than the card (a large salary at 200% text on a
 * 320px phone). `AmountRow` itself isn't used: its quiet "RM" is too faint on the result card.
 */
function Working({
	figures,
	year,
	open,
	onOpen,
}: {
	figures: TaxYear;
	year: Year;
	open: boolean;
	onOpen: (open: boolean) => void;
}) {
	const { WORKING } = useWords(TAX_WORDS);
	const w = figures.working;
	const rows: [string, Sen, string][] = [
		[WORKING.salary(w.salaryYear / 12), w.salaryYear, "salary-year"],
		[WORKING.donations, w.donations, "donations"],
		[WORKING.totalIncome, w.totalIncome, "total-income"],
		[WORKING.reliefs, w.reliefs, "reliefs"],
		[WORKING.chargeable, w.chargeable, "chargeable"],
		[WORKING.tax(year), w.taxAtRates, "tax-at-rates"],
		[WORKING.rebates(w.rebateParts), w.rebates, "rebates"],
		[WORKING.taxAfter, figures.taxAfter, "working-tax-after"],
		[WORKING.pcb, figures.pcbYear, "working-pcb-year"],
		[WORKING.refund, figures.refund, "working-refund"],
	];
	return (
		<Disclosure
			title={WORKING.title}
			level={3}
			isExpanded={open}
			onExpandedChange={onOpen}
		>
			<ul
				className="divide-y divide-line-neutral text-content-primary"
				data-working=""
			>
				{rows.map(([name, amount, id]) => (
					<li
						key={id}
						className="flex flex-wrap items-baseline gap-x-4 py-1.5"
						data-figure={id}
						data-sen={amount}
					>
						<span className="min-w-0 flex-1 basis-48 wrap-break-word hyphens-auto">
							{name}
						</span>
						<WorkingAmount sen={amount} />
					</li>
				))}
			</ul>
			<p className="mt-2 text-small text-content-secondary">
				{WORKING.salaryOnly}
			</p>
		</Disclosure>
	);
}

/**
 * An amount in "How this is worked out": "RM" and the number, each kept whole, the number in
 * tabular figures, with a break allowed only between the two (QA329-1).
 */
function WorkingAmount({ sen }: { sen: Sen }) {
	return (
		<span className="ms-auto text-end tabular-nums">
			<AmountText sen={sen} />
		</span>
	);
}

/**
 * The one TP1 question (copy §4, #297): Yes, No or Not sure, kept per year. Unanswered and Not
 * sure are worked out as No. Donations can't go on TP1, which the card says.
 */
function Tp1Choice({
	tp1,
	onTp1,
}: {
	tp1: Tp1Answer | null;
	onTp1: (tp1: Tp1Answer) => void;
}) {
	const { TP1 } = useWords(TAX_WORDS);
	const headingId = useId();
	return (
		<Card>
			{/* The question is the card's heading, so moving by headings finds it (QA329-3). */}
			<h3 id={headingId} className="text-body font-semibold">
				{TP1.question}
			</h3>
			<RadioGroup
				name="tp1"
				aria-labelledby={headingId}
				description={TP1.what}
				variant="segmented"
				stackWhenNarrow
				value={tp1}
				onChange={(value) => {
					const picked = TP1_ANSWERS.find((each) => each === value);
					if (picked) onTp1(picked);
				}}
			>
				{TP1_ANSWERS.map((each) => (
					<Radio key={each} value={each}>
						{TP1[each]}
					</Radio>
				))}
			</RadioGroup>
			<div className="flex flex-col gap-1 text-small text-content-secondary">
				{tp1 === "notSure" ? (
					<p data-note="tp1-not-sure">{TP1.notSureNote}</p>
				) : null}
				<p>{TP1.donations}</p>
			</div>
		</Card>
	);
}

/**
 * Zakat, a rebate counted once (#329): from Salary's zakat option or the person's Commitments zakat
 * lines, by Commitments' rule, and "How is your zakat paid?", kept per year. Shown only with zakat.
 * Unanswered, it counts nothing to a refund; through payroll, PCB is already lower by it.
 */
function ZakatChoice({
	figures,
	onPaid,
}: {
	figures: TaxYear;
	onPaid: (paid: ZakatPaid) => void;
}) {
	const { ZAKAT } = useWords(TAX_WORDS);
	const headingId = useId();
	const zakat = figures.zakat;
	if (!zakat) return null;
	// The month's figure × the months (#452): why it can be a few sen from Salary's yearly zakat.
	const working = zakatWorking(zakat);
	// The same figure however it's paid (QA329-2), and said not to count while unanswered (PM329-2).
	return (
		<Card>
			<h3 id={headingId} className="text-body font-semibold">
				{ZAKAT.question}
			</h3>
			<p
				className="text-body text-content-primary"
				data-figure="zakat"
				data-sen={zakat.year}
				data-note={zakat.paid === null ? "zakat-unanswered" : undefined}
			>
				{zakat.paid === null
					? ZAKAT.amountUnanswered(zakat.year)
					: ZAKAT.amount(zakat.year)}
			</p>
			{working ? (
				<p
					className="text-small text-content-secondary"
					data-note="zakat-working"
				>
					{"yearly" in working
						? ZAKAT.workingYearly(working.yearly)
						: ZAKAT.working(working.monthly, working.months)}
				</p>
			) : null}
			<RadioGroup
				name="zakat-paid"
				aria-labelledby={headingId}
				description={ZAKAT.once}
				value={zakat.paid}
				onChange={(value) => {
					const picked = ZAKAT_PAID.find((each) => each === value);
					if (picked) onPaid(picked);
				}}
			>
				{ZAKAT_PAID.map((each) => (
					<Radio key={each} value={each}>
						{ZAKAT[each]}
					</Radio>
				))}
			</RadioGroup>
			{zakat.paid !== null ? (
				<p
					className="text-small text-content-secondary"
					data-note={`zakat-${zakat.paid}`}
				>
					{zakat.paid === "payroll" ? ZAKAT.payrollNote : ZAKAT.selfNote}
				</p>
			) : null}
		</Card>
	);
}

/** No salary saved (#295): the card asks for it and links to Salary's form, as Commitments' does. */
function NoSalary() {
	const { RESULT } = useWords(TAX_WORDS);
	return (
		<NoSalaryCard
			title={RESULT.noSalary.title}
			line={RESULT.noSalary.line}
			button={RESULT.noSalary.button}
		/>
	);
}

/** A row of "See what's included": its name and, for a plain relief, its amount. */
const ROW =
	"flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";

/**
 * "Already counted from Salary" (copy §5, #288): one line with the total, and "See what's included"
 * opening the rows: yourself, your spouse, your children, EPF and SOCSO and EIS, each with its
 * amount on the right. Shown only with a saved salary (#295).
 */
function Counted({ counted }: { counted: AlreadyCounted }) {
	const { COUNTED } = useWords(TAX_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const [open, setOpen] = useState(false);
	const { self, spouse, children, epf, socsoEis, total } = counted;
	const amount = (text: string) => (
		<span className="ms-auto text-end tabular-nums text-content-primary">
			{text}
		</span>
	);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2
					id={headingId}
					className="text-title-sm wrap-anywhere"
					data-figure="already-counted"
					data-sen={total}
				>
					{COUNTED.line(total)}
				</h2>
				<Disclosure
					title={COUNTED.open}
					level={3}
					isExpanded={open}
					onExpandedChange={setOpen}
				>
					<ul className="flex flex-col text-body text-content-primary">
						<li className={ROW} data-figure="counted-self" data-sen={self}>
							<span>{COUNTED.self}</span>
							{amount(formatRinggit(self))}
						</li>
						{spouse !== null ? (
							<li
								className={ROW}
								data-figure="counted-spouse"
								data-sen={spouse}
							>
								<span>{COUNTED.spouse}</span>
								{amount(formatRinggit(spouse))}
							</li>
						) : null}
						{children ? (
							<li
								className={ROW}
								data-figure="counted-children"
								data-sen={children.total}
							>
								<span>{COUNTED.children(children.count, children.each)}</span>
								{amount(formatRinggit(children.total))}
							</li>
						) : null}
						<li className={ROW} data-figure="counted-epf" data-sen={epf.used}>
							<span>{COUNTED.epf}</span>
							{amount(COUNTED.usedOf(epf.used, epf.cap))}
						</li>
						<li
							className={ROW}
							data-figure="counted-socso-eis"
							data-sen={socsoEis.used}
						>
							<span>{COUNTED.socsoEis}</span>
							{amount(COUNTED.usedOf(socsoEis.used, socsoEis.cap))}
							<span className="basis-full text-small text-content-secondary">
								{COUNTED.socsoEisNote}
							</span>
						</li>
					</ul>
					<p className="mt-3">{COUNTED.inPcb}</p>
					{/* Only while open, as Commitments' links in a panel: a closed panel's link would be
					    hidden but focusable to some browsers (axe's aria-hidden-focus). */}
					{open ? (
						<p className="mt-2">
							<Link
								href={href(`/salary${EDIT_HASH}`)}
								className="min-h-11 items-center"
							>
								{COUNTED.edit}
							</Link>
						</p>
					) : null}
				</Disclosure>
			</Card>
		</section>
	);
}

/** "Good to know" (copy §11): facts, never a plan. */
function GoodToKnow() {
	const { KNOW } = useWords(TAX_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{KNOW.title}
				</h2>
				<ul className="flex list-disc flex-col gap-2 ps-5 text-body">
					{KNOW.lines.map((line) => (
						<li key={line}>{line}</li>
					))}
				</ul>
			</Card>
		</section>
	);
}

/**
 * The sources (copy §12): each linked in the page's language, then the day they were checked. With
 * zakat, PPZ's too, apart, with the day it was checked (PM329-3).
 */
function Sources({ zakat }: { zakat: boolean }) {
	const { SOURCES } = useWords(TAX_WORDS);
	const { READING, CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	const headingId = useId();
	// Each on its own line, so each is the 44px target the other links are (#335).
	const link = (href: string, title: string) => (
		<Link
			href={href}
			target="_blank"
			newTabLabel={CONTROLS.newTab}
			className="min-h-11 items-center"
		>
			{title}
		</Link>
	);
	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-3">
			<h2 id={headingId} className="text-title-sm">
				{READING.sources}
			</h2>
			<ul className="flex flex-col gap-2 text-small">
				{TAX_SOURCE_IDS.map((id) => (
					<li key={id}>
						{link(TAX_SOURCE_LINKS[id][lang], SOURCES.titles[id])}
					</li>
				))}
			</ul>
			<p className="text-small text-content-secondary">
				{SOURCES.checked(TAX_SOURCES_CHECKED)}
			</p>
			{zakat ? (
				<>
					<ul className="flex flex-col gap-2 text-small">
						<li data-source="ppz">{link(ZAKAT_SOURCE.href, SOURCES.ppz)}</li>
					</ul>
					<p className="text-small text-content-secondary">
						{SOURCES.checked(ZAKAT_SOURCE.checkedOn)}
					</p>
				</>
			) : null}
		</section>
	);
}

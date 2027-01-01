import { type ReactNode, useEffect, useId, useState } from "react";
import type { Sen, Year } from "#/breakdown";
import type { Line } from "#/commitments";
import { commitmentsStorageKey, loadCommitments } from "#/commitments/storage";
import { useShownCommitments } from "#/commitments/useShownCommitments";
import {
	Link,
	PageRow,
	PageRows,
	PageSide,
	useKeepFocusAcrossLayout,
	Wordmark,
} from "#/design-system";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { UnsavedBand } from "#/prefill/UnsavedBand";
import {
	type Arrival,
	dropUnsaved,
	editUnsavedOwnChild,
	editUnsavedSalaryZakat,
	editUnsavedTax,
	saveUnsaved,
} from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import { shownDetails } from "#/salary/shown";
import { salaryStorageKey } from "#/salary/storage";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { useFocusAfterClose } from "#/site/sheet/sheet";
import { sitePath } from "#/site/site-pages";
import { shownItems } from "#/what-you-own/from-link";
import { loadWhatYouOwn, whatYouOwnStorageKey } from "#/what-you-own/storage";
import { Counted } from "./Counted";
import { FromCommitments } from "./FromCommitments";
import { FromWhatYouOwn } from "./FromWhatYouOwn";
import { openRecord, salaryFrom, yearFigures } from "./figures";
import type { ReliefId } from "./ids";
import { LimitsUsed } from "./LimitsUsed";
import { GoodToKnow, Sources } from "./Notes";
import type { OnceTyped } from "./OnceForm";
import {
	ADD_ID,
	editId,
	FULL_ID,
	PaidInYear,
	ReliefSheet,
	type Sheet,
} from "./PaidInYear";
import { Tp1Choice, YearChoice } from "./Questions";
import { NoSalary, Result } from "./Result";
import type { ReliefEntry } from "./relief-form";
import {
	entriesIn,
	isYearFull,
	isZakatEntry,
	linePartsOf,
	loadTax,
	NO_LINE_PARTS,
	nextEntryId,
	type PaidEntry,
	salaryZakatYears,
	saveTax,
	type TaxRecord,
	taxStorageKey,
	withAnswer,
	withEntries,
	withLineParts,
	withOverride,
	withSalaryZakatYears,
	withSspnOwnChild,
	withStatement,
	withYear,
	type YearEntry,
	type YearRecord,
	type YesNo,
	type ZakatEntry,
} from "./storage";
import { TAX_WORDS } from "./words";
import { chosenYear, isOffered, keepChosenYear, openingYear } from "./year";
import { ZakatCard } from "./ZakatCard";

/** Where focus goes after the sheet when its element is gone: Add, or the message in its place. */
const FOCUS_FALLBACKS = [ADD_ID, FULL_ID] as const;
/** "How tax relief works" (#334), linked from the page's top (copy §2 `page.toGuide`, PM334-4). */
const GUIDE = sitePath("reliefs");
const GUIDE_LINK_ID = "tax-relief-to-guide";

/**
 * Tax relief (spec #305, #326, #327): the possible refund when the person files, from their saved
 * salary for the financial year chosen. It counts what Salary already knows (yourself, your
 * spouse, your children, EPF, and SOCSO and EIS) and what the person paid in the year, added from
 * the sheet's tiles and kept per year in the page's own record (`petawang-tax`), each relief up to
 * its limit. #329 adds donations, the TP1 question, zakat as a rebate (every kind once, by
 * Commitments' rule, #650) with how each is paid, and the folded "How this is worked out". Salary's figures never change.
 *
 * In rows (#528, spec #521): from `lg` the title beside the financial year; then what counts for the
 * year (Paid in the year, From Commitments, Zakat, From What you own, From Salary) and how the tax was
 * paid (Form TP1) beside the result, which stays in view, and Limits used, which doesn't; then Good
 * to know beside the sources. Below it one column in the same order, but the result comes right after
 * the top, so it isn't under a long list. Without a saved salary, the result card asks for it, no row
 * from Salary shows (#295), and the entries and Limits used still work.
 *
 * From a prefilled link (#332): the band under the header, as on Salary, Commitments and Your map,
 * and the link's unsaved salary and commitments in place of the saved ones. Answers about the
 * link's lines stay in this tab until Save, which keeps them under the ids the lines are saved
 * with, or Discard, which drops them. The entries and the year's TP1 answer are the
 * page's own, not the link's: saved as on any visit.
 */
export function TaxReliefScreen() {
	// A prefilled link read in this tab starts the page over, with what it brought (#332).
	const { arrival, count } = useLinkArrival();
	return <TaxReliefPage key={count} arrival={arrival} />;
}

function TaxReliefPage({ arrival }: { arrival: Arrival }) {
	const { PAGE } = useWords(TAX_WORDS);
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
		refresh,
		reload,
		salaryPaid,
		payZakat,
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
	// The years' own figures for a link's Salary zakat (#655): with the link until Save, as the
	// answers about its lines are.
	const [linkZakat, setLinkZakat] = useState(() => link?.salaryZakat ?? {});
	const shownRecord =
		shown.unsaved !== null ? withSalaryZakatYears(record, linkZakat) : record;
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	const wide = useMediaQuery(LG_QUERY);
	// The result moves between its places under the title and beside the sections as the page
	// crosses `lg` (a window resized, text zoomed): its focus and its open working-out are kept through the move (CR418-1).
	useKeepFocusAcrossLayout(wide);
	const [workingOpen, setWorkingOpen] = useState(false);
	// Where focus goes once the sheet has closed, when what opened it is gone or has moved: a
	// removed entry's row (Add), an edited entry's button, or the message once the list is full.
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);

	const earlier = year < today.getFullYear();
	// The lines asked about, and the answered ones' figures for the year, counted beside the entries,
	// with What you own's figures for the year (#439): where one counts, an entry typed for the same
	// relief, or a Commitments line answered as it, stays listed but isn't counted (Atif: never
	// both; CR439-1). Without a salary, the limits still show, with no EPF from a salary in the EPF
	// relief. Worked out in ./figures.ts, which Your map's Tax relief this year tile calls too (#422).
	const {
		entries,
		answers,
		asked,
		sources,
		own,
		setAside,
		zakat,
		figures,
		limits,
		donations,
	} = yearFigures({
		year,
		record: shownRecord,
		lineRecord,
		lines,
		salary,
		salaryPaid,
		earlier,
		ownItems,
		ownChild,
	});

	// Another tab changed what this page reads, or Clear saved details cleared it (#351): show
	// what's kept now. An open form closes if its entry is gone, with focus on Add; a new entry's
	// stays open, with what's typed, and Save adds it to the list as it is then. Nothing is saved
	// here: an answer whose line has gone is dropped from what's kept by the next save. A `null` key
	// is all of storage cleared.
	useEffect(() => {
		const onStorage = ({ key }: StorageEvent) => {
			const changed = (one: string) => key === null || key === one;
			if (changed(salaryStorageKey)) setShown(shownDetails());
			if (changed(whatYouOwnStorageKey)) setOwnSaved(loadWhatYouOwn().items);
			if (!changed(taxStorageKey) && !changed(commitmentsStorageKey)) return;
			const now = openRecord(refresh());
			setRecord(now.record);
			setBlocked(now.blocked);
			if ((sheet.at !== "form" && sheet.at !== "zakat") || !sheet.entry) return;
			const { id } = sheet.entry;
			if (entriesIn(now.record, year).some((entry) => entry.id === id)) return;
			setSheet({ at: "closed" });
			setFocusTo(ADD_ID);
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, [sheet, year, refresh, setFocusTo]);

	/**
	 * A change to the record, saved: made to it as it's kept now, read again first, so a save never
	 * loses what another tab added nor brings back what it removed (#351).
	 */
	const store = (edit: (now: TaxRecord) => TaxRecord) => {
		saveTax(edit(openRecord(loadCommitments()).record));
		const now = openRecord(loadCommitments());
		setRecord(now.record);
		setBlocked(now.blocked);
	};
	/**
	 * A change to what's said about a line: kept with the link while its lines show, never on the
	 * device (#332); else saved.
	 */
	const storeLines = (edit: (now: TaxRecord) => TaxRecord) => {
		if (!fromLink) return store(edit);
		const parts = linePartsOf(edit(lineRecord));
		setLinkParts(parts);
		editUnsavedTax(parts);
	};
	/** A zakat's figure for the year (#655): Salary's, for a null line, has no line to name. */
	const changeZakat = (line: Line | null, amount: Sen | null) => {
		if (line) return storeLines((now) => withOverride(now, year, line, amount));
		if (shown.unsaved === null)
			return store((now) => withYear(now, year, { salaryZakat: amount }));
		const figures = salaryZakatYears(
			withYear(shownRecord, year, { salaryZakat: amount }),
		);
		setLinkZakat(figures);
		editUnsavedSalaryZakat(figures);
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
		if (!link?.own) return store((now) => withSspnOwnChild(now, answer));
		setLinkOwnChild(answer);
		editUnsavedOwnChild(answer);
	};
	/** An answer for the year (#329), saved with the rest as it was. */
	const answer = (change: Pick<YearRecord, "tp1">) =>
		store((now) => withYear(now, year, change));

	/** A change to the year's entries, saved with the other years as they were. */
	const keep = (edit: (entries: YearEntry[], now: TaxRecord) => YearEntry[]) =>
		store((now) => withEntries(now, year, edit(entriesIn(now, year), now)));
	/** An entry added, or one changed: `made` gives it with its id. */
	const saveEntry = (
		entry: YearEntry | undefined,
		made: (id: number) => YearEntry,
	) => {
		keep((kept, now) => {
			if (entry)
				return kept.map((each) =>
					each.id === entry.id ? made(each.id) : each,
				);
			// Filled in another tab meanwhile: the message in Add's place says so.
			if (isYearFull(now, year)) return kept;
			const id = nextEntryId(kept, now.years[year]?.unread);
			return [...kept, made(id)];
		});
		setSheet({ at: "closed" });
		if (entry) setFocusTo(editId(entry));
		else if (isYearFull(loadTax().record, year)) setFocusTo(FULL_ID);
	};
	const onSave = (
		relief: ReliefId,
		entry: PaidEntry | undefined,
		typed: ReliefEntry,
	) => saveEntry(entry, (id) => ({ ...entry, id, relief, ...typed }));
	const onSaveZakat = (entry: ZakatEntry | undefined, typed: OnceTyped) =>
		saveEntry(entry, (id) => ({ id, relief: "zakat", ...typed }));
	const onRemove = (entry: YearEntry) => {
		keep((kept) => kept.filter(({ id }) => id !== entry.id));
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
			otherPay={salary !== null && salary.details.otherPay.length > 0}
			workingOpen={workingOpen}
			onWorkingOpen={setWorkingOpen}
		/>
	) : (
		<NoSalary />
	);
	const whatCounts = (
		<Section heading={PAGE.whatCounts(year)}>
			<PaidInYear
				year={year}
				entries={entries}
				full={isYearFull(record, year)}
				setAside={setAside}
				blocked={blocked}
				notApplied={limits.flatMap((l) => (l.notApplied ? [l.relief] : []))}
				onAdd={() => setSheet({ at: "pick" })}
				onEdit={(entry) =>
					setSheet(
						isZakatEntry(entry)
							? { at: "zakat", entry }
							: { at: "form", relief: entry.relief, entry },
					)
				}
			/>
			<FromCommitments
				year={year}
				earlier={earlier}
				thisYear={today.getFullYear()}
				lines={lines}
				asked={asked}
				zakatCard={figures?.zakat != null}
				fromLink={fromLink}
				setAside={setAside}
				onAnswer={(line, choice, price) =>
					storeLines((now) =>
						withAnswer(
							now,
							line,
							choice.relief ?? "none",
							choice.donation,
							price,
						),
					)
				}
				onOverride={(line, amount) =>
					storeLines((now) => withOverride(now, year, line, amount))
				}
				onStatement={(line, amount) =>
					storeLines((now) => withStatement(now, year, line, amount))
				}
			/>
			{figures?.zakat ? (
				<ZakatCard
					year={year}
					zakat={figures.zakat}
					overTax={figures.zakatOverTax}
					onPaid={(line, paid) => {
						if (!payZakat(line, paid)) setBlocked(true);
					}}
					onOverride={changeZakat}
				/>
			) : null}
			<FromWhatYouOwn
				year={year}
				rows={own}
				ownChild={ownChild}
				onOwnChild={answerOwnChild}
			/>
			{figures ? <Counted counted={figures.counted} /> : null}
		</Section>
	);
	// Its questions are about the result, so without one there are none (#295).
	const howPaid = figures ? (
		<Section heading={PAGE.howPaid}>
			<Tp1Choice tp1={answers.tp1 ?? null} onTp1={(tp1) => answer({ tp1 })} />
		</Section>
	) : null;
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
				// Nothing here shows the link's lines: none of them asked about, and none zakat, which
				// Salary's and zakat paid once aren't (#656). The band points to Commitments, where they show.
				linesElsewhere={
					asked.length === 0 && !zakat?.each.some(({ line }) => line !== null)
				}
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
			{/* The year, the sections and the notes keep their place in the tree at every width, so crossing
			    `lg` (a window resized, text zoomed) keeps what's open and focused in them; the result and
			    Limits used move. Only the result stays in view: Limits used, which grows with each relief,
			    comes after it and is never under it (#528). */}
			<PageRows
				as="main"
				className="mx-auto w-full page-width px-(--gutter-page) py-6"
			>
				<PageSide span={7}>{top}</PageSide>
				{wide ? null : shownResult}
				<PageSide span={5}>
					<YearChoice
						year={year}
						onYear={chooseYear}
						filing={opening.filing}
						calendarYear={today.getFullYear()}
					/>
				</PageSide>
				<PageSide span={7}>
					{whatCounts}
					{howPaid}
				</PageSide>
				{wide ? (
					<PageSide span={5} sticky after={limitsCard}>
						{shownResult}
					</PageSide>
				) : (
					limitsCard
				)}
				<PageRow
					split="5/7"
					start={<GoodToKnow hasResult={figures !== null} />}
					end={
						<Sources
							zakat={figures?.zakat != null || entries.some(isZakatEntry)}
						/>
					}
				/>
			</PageRows>
			<SiteFooter />
			<ReliefSheet
				sheet={sheet}
				year={year}
				epfFromSalary={figures ? figures.counted.epf.used : null}
				spouseFromSalary={figures ? (figures.counted.spouse ?? 0) : null}
				salaryYear={figures ? figures.working.salaryYear : null}
				fromCommitments={sources}
				setAside={setAside}
				entries={entries}
				onSheet={setSheet}
				onSave={onSave}
				onSaveZakat={onSaveZakat}
				onRemove={onRemove}
			/>
		</div>
	);
}

/** One of the page's two sections (#528), named by its heading, its cards under it. */
function Section({
	heading,
	children,
}: {
	heading: string;
	children: ReactNode;
}) {
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-4">
			<h2 id={headingId} className="text-title-md wrap-break-word">
				{heading}
			</h2>
			{children}
		</section>
	);
}

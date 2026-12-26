import { useEffect, useState } from "react";
import { breakdown, type Details, isYear, LATEST_YEAR } from "#/breakdown";
import { commitmentsStorageKey } from "#/commitments/storage";
import { useShownCommitments } from "#/commitments/useShownCommitments";
import {
	ContourLines,
	PageRows,
	PageSide,
	ResultFigure,
	Wordmark,
} from "#/design-system";
import { UnsavedBand } from "#/prefill/UnsavedBand";
import { type Arrival, dropUnsaved, saveUnsaved } from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import { shownDetails } from "#/salary/shown";
import { salaryStorageKey } from "#/salary/storage";
import { NoSalaryCard } from "#/site/NoSalaryCard";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { useFocusAfterClose } from "#/site/sheet/sheet";
import { salaryFrom } from "#/tax/figures";
import { taxStorageKey } from "#/tax/storage";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { ADD_ID, ChangeList, editId, FULL_ID } from "./ChangeList";
import { type Build, ChangeSheet, type Sheet } from "./ChangeSheet";
import { CheckDetails } from "./CheckDetails";
import { MonthChart } from "./MonthChart";
import { openingPair, type Pair } from "./months";
import { OldYear, SalaryChanged } from "./Notices";
import {
	isFull,
	type Kind,
	kindOf,
	kindsLeft,
	salariesFull,
} from "./other-form";
import { SideBySide } from "./SideBySide";
import { oldSalary, without } from "./salary-changed";
import { type ReliefsRead, readReliefs } from "./settle";
import { keepPayChanges, resetPayChanges, shownPayChanges } from "./shown";
import {
	CHANGES_MAX,
	changesFrom,
	type Entry,
	nextEntryId,
	payChangesStorageKey,
	SALARY_CHANGES_MAX,
	standing,
} from "./storage";
import { Tp3Card } from "./Tp3Card";
import { PAY_CHANGES_WORDS } from "./words";
import { YearTotal } from "./YearTotal";
import { workOutYear } from "./year";

/** The records a year's refund counts from (`readReliefs`). */
const RELIEF_KEYS: ReadonlySet<string> = new Set([
	taxStorageKey,
	commitmentsStorageKey,
	whatYouOwnStorageKey,
]);

/** Where focus goes after the sheet when its element is gone: Add, or the message in its place. */
const FOCUS_FALLBACKS = [ADD_ID, FULL_ID] as const;

/**
 * Pay changes (spec #575): what a year looks like when pay changes in it. It starts from Salary's
 * pay, read as every page reads it, and keeps only what was different, in a record of its own.
 * Nothing here changes another page (ADR-0012).
 */
export function PayChangesScreen() {
	// A prefilled link read in this tab starts the page over, with what it brought.
	const { arrival, count } = useLinkArrival();
	return <PayChangesPage key={count} arrival={arrival} />;
}

function PayChangesPage({ arrival }: { arrival: Arrival }) {
	const { PAGE } = useWords(PAY_CHANGES_WORDS);
	const href = usePageHref();
	const [shown, setShown] = useState(shownDetails);
	const salary = salaryFrom(shown);
	/** What Tax relief counts, for the year's refund in the details (#584). */
	const [reliefs, setReliefs] = useState(readReliefs);
	const { link, replacingCommitments, reload } = useShownCommitments();
	/** After Save or Discard: what's saved now shows, as on a return visit. */
	const showSaved = () => {
		reload();
		setShown(shownDetails());
		setReliefs(readReliefs());
	};

	// Another tab changed Salary, or something Tax relief counts.
	useEffect(() => {
		const onStorage = ({ key }: StorageEvent) => {
			if (key === null || key === salaryStorageKey) setShown(shownDetails());
			// Only on its own records' keys: reading writes a key to test storage, which another tab
			// open on this page would answer in turn, without end (#565).
			if (key === null || RELIEF_KEYS.has(key)) setReliefs(readReliefs());
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	const hasSaved = shown.saved.kind !== "empty" && shown.saved.saved !== null;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				key={shown.unsaved ? "unsaved" : "saved"}
				current="pay-changes"
				wordmark={<Wordmark href={href("/")} />}
			/>
			<UnsavedBand
				unsaved={link}
				arrival={arrival}
				replacing={hasSaved}
				replacingCommitments={replacingCommitments}
				linesElsewhere
				blocked={shown.saved.kind === "blocked"}
				showingSaved={hasSaved}
				cleared={false}
				onSave={() => {
					saveUnsaved();
					showSaved();
				}}
				onDiscard={() => {
					dropUnsaved();
					showSaved();
				}}
			/>
			<PageRows
				as="main"
				className="mx-auto w-full page-width px-(--gutter-page) py-6"
			>
				<PageSide span={12}>
					<div className="flex max-w-reading flex-col gap-2">
						<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
							{PAGE.heading}
						</h1>
						<p className="text-body text-content-secondary">{PAGE.intro}</p>
						<p className="text-small text-content-secondary">{PAGE.privacy}</p>
					</div>
				</PageSide>
				{salary ? (
					<Year
						// A link's details, once saved or discarded, leave another list to show.
						key={shown.unsaved ? "link" : "saved"}
						details={salary.details}
						skbbk={salary.options.skbbk}
						zakat={salary.options.zakat === true}
						reliefs={reliefs}
					/>
				) : (
					<PageSide span={7}>
						<NoSalaryCard {...PAGE.noSalary} />
					</PageSide>
				)}
			</PageRows>
			<SiteFooter />
		</div>
	);
}

/** The year the page opens on: this one, or the latest whose rules are law. */
function currentYear() {
	const year = new Date().getFullYear();
	return isYear(year) ? year : LATEST_YEAR;
}

/** The changes, and what they do to the pay on Salary. */
function Year({
	details: onSalary,
	skbbk,
	zakat,
	reliefs,
}: {
	details: Details;
	skbbk: boolean;
	zakat: boolean;
	reliefs: ReliefsRead;
}) {
	const { LIST, PAGE, SHEET } = useWords(PAY_CHANGES_WORDS);
	const [thisYear] = useState(() => new Date().getFullYear());
	const [opening] = useState(currentYear);
	const [loaded, setLoaded] = useState(shownPayChanges);
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	/** The two months picked; the page's own until then, and again after a change to the list. */
	const [picked, setPicked] = useState<Pair | null>(null);
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);
	const { blocked, unread, link } = loaded;
	const entries = standing(loaded.entries, onSalary);
	// With none left that apply, an allowance removed on Salary mustn't hold the page to an old year.
	const year = (entries.length + unread > 0 && loaded.year) || opening;
	const options = { year, skbbk };
	/** The salary the changes were entered against, when Salary has another now (#585). */
	const was =
		!link && entries.length > 0 && loaded.pay !== onSalary.salary
			? loaded.pay
			: null;
	const isOld = year < thisYear;
	// Salary may already hold the new year's pay, so an old year keeps the salary it was filled with.
	const keptPay = isOld ? was : null;
	const details =
		keptPay === null
			? onSalary
			: {
					...onSalary,
					salary: keptPay,
					// Someone without a job then hadn't the other pay they have now (#596).
					otherPay: keptPay === 0 ? [] : onSalary.otherPay,
				};
	const asks = isOld ? null : was;
	const old = asks === null ? null : oldSalary(entries, asks, details.salary);
	/** Whether there's a place for the old salary, once a plan it replaces is gone. */
	const oldFits =
		old !== null &&
		kindsLeft(without(entries, old.plan), unread, details).includes("earlier");

	const refresh = () => {
		setLoaded(shownPayChanges());
		setPicked(null);
	};

	// Another tab changed the list, or Clear saved details cleared it (#351): show what's kept now.
	useEffect(() => {
		const onStorage = ({ key }: StorageEvent) => {
			if (key !== null && key !== payChangesStorageKey) return;
			setLoaded(shownPayChanges());
			setPicked(null);
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	// The change being edited, or the last place for the one being added, can go in another tab, here
	// or on Salary. The sheet then closes, so nothing typed is lost only once Add is pressed.
	const gone =
		sheet.at === "old-salary"
			? !oldFits || sheet.old.plan?.id !== old.plan?.id
			: isGone(sheet, kindsLeft(entries, unread, details), entries);
	useEffect(() => {
		if (!gone) return;
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	}, [gone, setFocusTo]);

	/**
	 * Saves a change to the list as it's kept now, so another tab's is never lost (#351). The salary
	 * it was entered against stays with it until the question about it is answered (#585). Null saves
	 * nothing.
	 */
	const store = (
		edit: (now: readonly Entry[]) => readonly Entry[] | null,
		answered = false,
	) => {
		const now = shownPayChanges();
		const list = standing(now.entries, onSalary);
		const pay = answered || list.length === 0 ? null : now.pay;
		const edited = edit(list);
		if (edited) keepPayChanges(edited, { year, pay: pay ?? details.salary });
		refresh();
	};
	const onSave = (build: Build, edited?: Entry) => {
		const plan = sheet.at === "old-salary" ? sheet.old.plan : undefined;
		store((all) => {
			const now = without(all, plan);
			const others = now.filter(({ id }) => id !== edited?.id);
			const entry = build(others, edited?.id ?? nextEntryId(all));
			// Another tab may have used the last place while this one's form was open.
			const fits =
				entry &&
				(edited || kindsLeft(now, unread, details).includes(kindOf(entry)));
			return fits ? [...others, entry] : null;
		}, sheet.at === "old-salary");
		setSheet({ at: "closed" });
		setFocusTo(edited ? editId(edited.id) : ADD_ID);
	};
	const onRemove = (entry: Entry) => {
		store((now) => now.filter(({ id }) => id !== entry.id));
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};

	const changes = changesFrom(entries, details);
	const worked = workOutYear(details, changes, options);
	const opens = openingPair(worked);
	const pair = opens && (picked ?? opens);
	return (
		<>
			<PageSide span={5} sticky>
				{isOld ? (
					<OldYear
						year={year}
						thisYear={thisYear}
						next={opening === year ? null : opening}
						kept={
							keptPay === null ? null : { pay: keptPay, now: onSalary.salary }
						}
					/>
				) : null}
				{old && asks !== null ? (
					<SalaryChanged
						year={year}
						was={asks}
						now={details.salary}
						full={
							oldFits
								? null
								: salariesFull(entries)
									? SHEET.salariesFull(SALARY_CHANGES_MAX)
									: LIST.full(CHANGES_MAX)
						}
						onYes={() => setSheet({ at: "old-salary", old })}
						onNo={() => {
							store((now) => now, true);
							setFocusTo(ADD_ID);
						}}
					/>
				) : null}
				<ChangeList
					details={details}
					entries={entries}
					changes={changes}
					months={worked.months}
					year={year}
					full={isFull(entries, unread)}
					blocked={blocked}
					link={link}
					oldSalary={keptPay !== null}
					// An unread one can go only with the saved list.
					canReset={entries.length + (link ? 0 : unread) > 0}
					onAdd={() => setSheet({ at: "pick" })}
					onEdit={(entry) => setSheet({ at: "edit", entry })}
					onReset={() => {
						resetPayChanges({ year, pay: details.salary });
						refresh();
						setFocusTo(ADD_ID);
					}}
				/>
			</PageSide>
			<PageSide span={7}>
				<TakeHome
					pair={opens}
					months={worked.months}
					usual={
						breakdown(details, {
							year,
							skbbk,
							zakat: false,
							wifeDeduction: false,
						}).takeHome
					}
					hasOtherPay={details.otherPay.length > 0}
				/>
				{pair ? (
					<SideBySide
						worked={worked}
						pair={pair}
						details={details}
						options={options}
						onPair={setPicked}
					/>
				) : null}
				<Tp3Card worked={worked} />
				<YearTotal worked={worked} year={year} />
				<MonthChart worked={worked} year={year} />
				<CheckDetails
					worked={worked}
					details={details}
					changes={changes}
					options={options}
					reliefs={reliefs}
					zakat={zakat}
				/>
				<p className="text-small text-content-secondary">
					{PAGE.estimate(year)}
				</p>
			</PageSide>
			<ChangeSheet
				sheet={gone ? { at: "closed" } : sheet}
				details={details}
				salaryNow={keptPay === null ? details.salary : null}
				entries={entries}
				unread={unread}
				year={year}
				onSheet={setSheet}
				onSave={onSave}
				onRemove={onRemove}
			/>
		</>
	);
}

/** Whether what the sheet is about can no longer be edited or added. */
function isGone(
	sheet: Exclude<Sheet, { at: "old-salary" }>,
	left: readonly Kind[],
	entries: readonly Entry[],
): boolean {
	switch (sheet.at) {
		case "closed":
			return false;
		case "pick":
			return left.length === 0;
		case "allowances":
			return !left.includes("part");
		case "form":
			return !left.includes(sheet.kind);
		case "edit":
			return !entries.some(
				(entry) =>
					entry.id === sheet.entry.id && kindOf(entry) === kindOf(sheet.entry),
			);
	}
}

/** The first figure: take-home after the change, and how far it is from the month before. */
function TakeHome({
	pair,
	months,
	usual,
	hasOtherPay,
}: {
	pair: Pair | null;
	months: ReturnType<typeof workOutYear>["months"];
	/** Salary's own take-home, for a year with no changes. */
	usual: number;
	hasOtherPay: boolean;
}) {
	const { RESULT } = useWords(PAY_CHANGES_WORDS);
	const now = pair ? months[pair.second - 1].takeHome : usual;
	const label = pair
		? RESULT.in(pair.second)
		: hasOtherPay
			? RESULT.usualMonth
			: RESULT.everyMonth;
	return (
		<div className="relative isolate overflow-hidden rounded-card bg-surface-accent">
			<ContourLines className="absolute inset-0 -z-10 size-full opacity-50" />
			<ResultFigure
				className="bg-transparent"
				headingLevel={2}
				figure="new-take-home"
				label={label}
				amount={now}
				context={
					<p>
						{pair
							? RESULT.than(now - months[pair.first - 1].takeHome, pair.first)
							: RESULT.nothingYet}
					</p>
				}
			/>
		</div>
	);
}

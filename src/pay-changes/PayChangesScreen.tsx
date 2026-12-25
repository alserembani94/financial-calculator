import { useEffect, useState } from "react";
import { breakdown, type Details, isYear, LATEST_YEAR } from "#/breakdown";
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
import { ADD_ID, ChangeList, editId, FULL_ID } from "./ChangeList";
import { ChangeSheet, type Sheet } from "./ChangeSheet";
import {
	type EntryType,
	entryFromTyped,
	isFull,
	type Typed,
} from "./change-form";
import { openingPair, type Pair } from "./months";
import { SideBySide } from "./SideBySide";
import {
	changesFrom,
	clearPayChanges,
	type Entry,
	loadPayChanges,
	nextEntryId,
	payChangesStorageKey,
	savePayChanges,
} from "./storage";
import { PAY_CHANGES_WORDS } from "./words";
import { stretches, workOutYear } from "./year";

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
	const { link, replacingCommitments, reload } = useShownCommitments();
	/** After Save or Discard: what's saved now shows, as on a return visit. */
	const showSaved = () => {
		reload();
		setShown(shownDetails());
	};

	// Another tab changed Salary, or a link's details were saved or dropped.
	useEffect(() => {
		const onStorage = ({ key }: StorageEvent) => {
			if (key === null || key === salaryStorageKey) setShown(shownDetails());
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
					<Year details={salary.details} skbbk={salary.options.skbbk} />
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
function Year({ details, skbbk }: { details: Details; skbbk: boolean }) {
	const { PAGE } = useWords(PAY_CHANGES_WORDS);
	const [opening] = useState(currentYear);
	const [loaded, setLoaded] = useState(loadPayChanges);
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	/** The two months picked; the page's own until then, and again after a change to the list. */
	const [picked, setPicked] = useState<Pair | null>(null);
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);
	const { entries, blocked, unread } = loaded;
	const year = loaded.year ?? opening;
	const options = { year, skbbk };

	const refresh = () => {
		setLoaded(loadPayChanges());
		setPicked(null);
	};

	// Another tab changed the list, or Clear saved details cleared it (#351): show what's kept now. An
	// open form closes if its salary is gone; a new one's stays, checked against the list as it is.
	useEffect(() => {
		const onStorage = ({ key }: StorageEvent) => {
			if (key !== null && key !== payChangesStorageKey) return;
			const now = loadPayChanges();
			setLoaded(now);
			setPicked(null);
			if (sheet.at === "closed") return;
			const entry = sheet.at === "form" ? sheet.entry : undefined;
			const gone = entry
				? now.entries.every(({ id }) => id !== entry.id)
				: isFull(now.entries, now.unread);
			if (!gone) return;
			setSheet({ at: "closed" });
			setFocusTo(ADD_ID);
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, [sheet, setFocusTo]);

	/** Saves a change to the list as it's kept now, so another tab's is never lost (#351). */
	const store = (edit: (now: readonly Entry[]) => readonly Entry[]) => {
		const { entries, unread } = loadPayChanges();
		const next = edit(entries);
		// Another tab may have filled the list while this one's form was open.
		if (next.length > entries.length && isFull(entries, unread))
			return refresh();
		savePayChanges(next, { year, pay: details.salary });
		refresh();
	};
	const onSave = (type: EntryType, typed: Typed, edited?: Entry) => {
		store((now) => {
			const others = now.filter(({ id }) => id !== edited?.id);
			const id = edited?.id ?? nextEntryId(now);
			const entry = entryFromTyped(type, typed, others, id, edited);
			return entry ? [...others, entry] : now;
		});
		setSheet({ at: "closed" });
		if (edited) setFocusTo(editId(edited.id));
		else setFocusTo(ADD_ID);
	};
	const onRemove = (entry: Entry) => {
		store((now) => now.filter(({ id }) => id !== entry.id));
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	};

	const changes = changesFrom(entries);
	const list = stretches(details, changes);
	const worked = workOutYear(details, changes, options);
	const opens = openingPair(worked, list);
	const pair = opens && (picked ?? opens);
	return (
		<>
			<PageSide span={5} sticky>
				<ChangeList
					details={details}
					entries={entries}
					list={list}
					year={year}
					full={isFull(entries, unread)}
					blocked={blocked}
					canReset={entries.length + unread > 0}
					onAdd={() => setSheet({ at: "pick" })}
					onEdit={(entry) => setSheet({ at: "form", type: entry.type, entry })}
					onReset={() => {
						clearPayChanges();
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
				<p className="text-small text-content-secondary">
					{PAGE.estimate(year)}
				</p>
			</PageSide>
			<ChangeSheet
				sheet={sheet}
				details={details}
				entries={entries}
				year={year}
				onSheet={setSheet}
				onSave={onSave}
				onRemove={onRemove}
			/>
		</>
	);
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

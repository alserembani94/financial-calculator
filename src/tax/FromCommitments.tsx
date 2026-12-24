import { useEffect, useId, useRef, useState } from "react";
import type { Sen, Year } from "#/breakdown";
import type { Line } from "#/commitments";
import {
	Card,
	DataTable,
	Link,
	Select,
	SelectItem,
	VisuallyHidden,
} from "#/design-system";
import { formatDate } from "#/site/language";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { AmountText, WithAmount } from "./AmountText";
import { ChangeFigure } from "./ChangeFigure";
import { useChoiceLabel, useLineName } from "./commitment-names";
import { HouseQuestions, interestCounts, isFirstHome, WRAP } from "./HouseLoan";
import type { HousePrice, ReliefId } from "./ids";
import {
	type AskedLine,
	type Choice,
	choiceKey,
	choicesFor,
	groupOf,
} from "./lines";
import { FIRST_HOME_SIGNED_FROM } from "./reliefs";
import { TAX_WORDS } from "./words";

/** Whether a line's answer counts it for a relief in the year. */
const lineCounts = ({ answer, notThisYear }: AskedLine) =>
	answer !== undefined && answer.countsAs !== "none" && !notThisYear;

/**
 * The insurance line the medical rider's note goes under: the note shows once (owner, #330 Q3), where
 * it applies (spec #521, story 54). A life policy first, then a line not answered yet, then another
 * insurance line.
 */
function riderLine(asked: readonly AskedLine[]): AskedLine | undefined {
	const insurance = asked.filter((each) => each.asked === "insurance");
	return (
		insurance.find((each) => each.answer?.countsAs === "lifeInsurance") ??
		insurance.find((each) => !each.answer) ??
		insurance[0]
	);
}

/**
 * "From Commitments" (copy §6, #330, #288.3): each saved line that could count, in a table (#529): its
 * name, its figure for the year and its "Counts as", unanswered ones first under "N lines to check",
 * then the checked ones. Under its name, how the figure is worked out, notes, and changing the figure
 * for that year only; under a first home's loan, its price band and the year's interest (#331). The
 * lines that can't count are named once, and zakat lines are pointed to the zakat card while it shows.
 * An answer is saved once, for every year.
 */
export function FromCommitments({
	year,
	earlier,
	thisYear,
	lines,
	asked,
	zakatQuestion,
	fromLink,
	setAside,
	onAnswer,
	onOverride,
	onStatement,
}: {
	year: Year;
	/** The year chosen is before this one: the lines are today's (#290.5). */
	earlier: boolean;
	/** The year it is today: an estimate is made for it only (CR331-1). */
	thisYear: number;
	/** Every saved line. */
	lines: readonly Line[];
	asked: readonly AskedLine[];
	/**
	 * The zakat card's question, which zakat lines are counted under; null while that card isn't
	 * shown (no salary saved), when the note isn't either (PM330-2).
	 */
	zakatQuestion: string | null;
	/**
	 * The lines are a prefilled link's, unsaved: answers to them stay with the link until it's
	 * saved, which the card says (PM332-2).
	 */
	fromLink: boolean;
	/**
	 * Reliefs What you own's figure counts for (#439): a line answered as one is listed, not
	 * counted (CR439-1).
	 */
	setAside: readonly ReliefId[];
	/** A line's answer; with a first home's loan interest, its price band once chosen (#331). */
	onAnswer: (line: Line, choice: Choice, price?: HousePrice) => void;
	onOverride: (line: Line, amount: Sen | null) => void;
	/** A house loan's interest for the year from the bank's statement, or null for blank (#331). */
	onStatement: (line: Line, amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const href = usePageHref();
	const lineName = useLineName();
	const headingId = useId();
	const section = useRef<HTMLElement>(null);
	// The row whose answer just moved it to the other list: its "Counts as" takes focus there.
	const [moved, setMoved] = useState<number | null>(null);
	useEffect(() => {
		if (moved === null) return;
		const frame = requestAnimationFrame(() => {
			section.current
				?.querySelector(`[data-row="${moved}"]`)
				?.querySelector<HTMLButtonElement>("button[aria-haspopup]")
				?.focus();
			setMoved(null);
		});
		return () => cancelAnimationFrame(frame);
	}, [moved]);
	const toCheck = asked.filter((a) => !a.answer);
	const checked = asked.filter((a) => a.answer);
	const groups = lines.map(groupOf);
	const zakat = zakatQuestion !== null && groups.includes("zakat");
	const noRelief = groups.includes("noRelief");
	const rider = riderLine(asked);
	/** A line's answer; a first one moves its row from "to check" to "Checked". */
	const answer = (each: AskedLine, choice: Choice, price?: HousePrice) => {
		if (!each.answer) setMoved(each.line.id);
		onAnswer(each.line, choice, price);
	};
	const { columns } = W;
	const table = (caption: string, some: readonly AskedLine[]) => (
		<DataTable
			caption={caption}
			rowHeader="line"
			columns={[
				{ id: "line", label: columns.line },
				{ id: "year", label: columns.year(year), align: "end" },
				{ id: "countsAs", label: W.countsAs, ownLine: true },
			]}
			groups={[
				{
					id: "lines",
					rows: some.map((each) => {
						const { line } = each;
						const { name } = lineName(line);
						const firstHome = choicesFor(each.asked, year)[0];
						return {
							id: String(line.id),
							kind: line.kind,
							cells: {
								line: (
									<span className="font-semibold wrap-break-word hyphens-auto">
										{name}
									</span>
								),
								year: <YearFigure each={each} />,
								countsAs: (
									<CountsAs
										year={year}
										each={each}
										name={name}
										onAnswer={(choice) =>
											answer(each, choice, each.house?.price ?? undefined)
										}
									/>
								),
							},
							details:
								each.house && !each.notThisYear ? undefined : (
									<Details
										year={year}
										each={each}
										setAside={setAside}
										rider={each === rider}
										onOverride={(amount) => onOverride(line, amount)}
									/>
								),
							open:
								isFirstHome(each) && firstHome ? (
									<HouseQuestions
										year={year}
										earlier={earlier}
										thisYear={thisYear}
										each={each}
										name={name}
										onPrice={(price) => answer(each, firstHome, price)}
										onStatement={(amount) => onStatement(line, amount)}
									/>
								) : undefined,
						};
					}),
				},
			]}
		/>
	);
	return (
		<section ref={section} aria-labelledby={headingId}>
			<Card>
				<h3 id={headingId} className="text-title-sm">
					{W.heading}
				</h3>
				{lines.length === 0 ? (
					<div className="flex flex-col gap-2 text-body">
						<p data-note="commitments-empty">{W.empty}</p>
						<p>
							<Link href={href("/commitments")}>{W.emptyLink}</Link>
						</p>
					</div>
				) : (
					<>
						{fromLink && asked.length > 0 ? (
							<p
								className="text-small text-content-secondary"
								data-note="commitments-from-link"
							>
								{W.fromLink}
							</p>
						) : null}
						{/* Every listed line, a house loan's too, is as it is today (CR331-1). */}
						{earlier && asked.length > 0 ? (
							<p
								className="text-small text-content-secondary"
								data-note="commitments-today"
							>
								{W.today(year)}
							</p>
						) : null}
						{toCheck.length > 0 ? (
							<div className="flex flex-col gap-2" data-list="to-check">
								<h4 className="text-body font-semibold">
									{W.toCheck(toCheck.length)}
								</h4>
								<p className="text-small text-content-secondary">
									{W.unanswered}
								</p>
								{table(W.toCheck(toCheck.length), toCheck)}
							</div>
						) : null}
						{checked.length > 0 ? (
							<div className="flex flex-col gap-2" data-list="checked">
								<h4 className="text-body font-semibold">{W.checked}</h4>
								{table(W.checked, checked)}
							</div>
						) : null}
						{noRelief || zakat ? (
							<div className="flex flex-col gap-1 border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary">
								{noRelief ? <p data-note="no-relief">{W.noRelief}</p> : null}
								{zakat ? (
									<p data-note="commitments-zakat">{W.zakat(zakatQuestion)}</p>
								) : null}
							</div>
						) : null}
					</>
				)}
			</Card>
		</section>
	);
}

/**
 * A line's figure for the year. While it doesn't count, Commitments' shows, with no "Changed here" it
 * couldn't be put back from (PM330-1); a change kept stays for when it counts again. A house loan has
 * one only once its interest counts; until then its cell says there's none, or that the loan doesn't
 * count.
 */
function YearFigure({ each }: { each: AskedLine }) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const { house, figure, answer } = each;
	// No relief for the loan, whatever its interest: answered so, or a price above the bands.
	const none = answer?.countsAs === "none" || house?.price === "high";
	if (house && !interestCounts(each))
		return (
			<span
				className="text-small text-content-secondary lg:whitespace-normal"
				data-note="no-interest"
			>
				{none ? W.none.plain : W.house.noFigure}
			</span>
		);
	const sen = house || lineCounts(each) ? figure : each.fromCommitments;
	return (
		<span
			className={house ? "lg:whitespace-normal" : undefined}
			data-figure="line-year"
			data-sen={sen}
		>
			{house?.from === "estimate" ? (
				<WithAmount text={W.house.figureEstimate(sen)} sen={sen} />
			) : (
				<AmountText sen={sen} />
			)}
		</span>
	);
}

/**
 * A line's "Counts as". Its name is read "{line}: Counts as", the line first, as a list of rows needs
 * (QA330-4); the column's heading, or the stacked row's label, shows it.
 */
function CountsAs({
	year,
	each,
	name,
	onAnswer,
}: {
	year: Year;
	each: AskedLine;
	/** The line's name, as the row shows it. */
	name: string;
	onAnswer: (choice: Choice) => void;
}) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	const choiceLabel = useChoiceLabel();
	const { asked, answer, house } = each;
	const choices = choicesFor(asked, year);
	const selected = !answer
		? null
		: house && answer.countsAs === "firstHomeLoanInterest"
			? (choices[0]?.key ?? null)
			: choiceKey(
					answer.countsAs === "none" ? null : answer.countsAs,
					answer.donation,
				);
	// An answer that isn't a relief this year stays chosen, said so, and counts nothing.
	const shown =
		selected !== null && !choices.some((c) => c.key === selected) && answer
			? [
					{
						key: selected,
						relief: answer.countsAs === "none" ? null : answer.countsAs,
						donation: answer.donation,
						label:
							answer.countsAs === "none"
								? ({ from: "none" } as const)
								: ({
										from: "relief",
										id: answer.countsAs,
										donation: answer.donation,
									} as const),
					} satisfies Choice,
					...choices,
				]
			: choices;
	return (
		<Select
			label={<VisuallyHidden>{`${name}: ${W.countsAs}`}</VisuallyHidden>}
			// Who a first home's relief is for, read with the choice (CR331-5).
			description={
				!house
					? undefined
					: answer?.countsAs === "none"
						? W.house.before(formatDate(FIRST_HOME_SIGNED_FROM[year], lang))
						: W.house.who
			}
			placeholder={CONTROLS.choose}
			selectedKey={selected}
			onSelectionChange={(key) => {
				const choice = shown.find((c) => c.key === key);
				if (choice && choice.key !== selected) onAnswer(choice);
			}}
			// The label takes no room, being for screen readers alone.
			className={`max-w-md lg:w-48 lg:whitespace-normal xl:w-60 [&>label]:sr-only ${WRAP}`}
		>
			{shown.map((choice) => (
				<SelectItem key={choice.key} id={choice.key} className={WRAP}>
					{choiceLabel(choice, year, asked)}
				</SelectItem>
			))}
		</Select>
	);
}

/**
 * Under a line's name, one a line: how its figure is worked out, what else holds for it, and changing
 * the figure, only while the line counts. A house loan's figure is asked for apart (`HouseQuestions`).
 */
function Details({
	year,
	each,
	setAside,
	rider,
	onOverride,
}: {
	year: Year;
	each: AskedLine;
	setAside: readonly ReliefId[];
	/** The medical rider's note goes here. */
	rider: boolean;
	onOverride: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W, ENTRIES } = useWords(TAX_WORDS);
	const { line, answer, house, notThisYear } = each;
	const monthly = line.often !== "yearly";
	const counts = lineCounts(each);
	const changed = counts && each.override !== null;
	return (
		<div className="flex flex-col gap-1 text-small text-content-primary">
			{house ? null : (
				<p className="text-content-secondary">
					{changed
						? monthly
							? W.changeDone(line.amount)
							: W.changeDoneYearly(line.amount)
						: monthly
							? W.monthly(line.amount)
							: W.yearly(line.amount)}
				</p>
			)}
			{notThisYear ? (
				<p data-note="not-this-year">{W.notThisYear(year)}</p>
			) : null}
			{counts && setAside.some((relief) => relief === answer?.countsAs) ? (
				<p data-note="from-what-you-own">{ENTRIES.fromWhatYouOwn}</p>
			) : null}
			{rider ? (
				<p className="text-content-secondary" data-note="rider">
					{W.rider}
				</p>
			) : null}
			{counts && !house ? (
				<ChangeFigure
					// A year's own form: it closes when the year changes (CR330-4).
					key={year}
					year={year}
					figure={each.figure}
					fromCommitments={each.fromCommitments}
					changed={changed}
					onOverride={onOverride}
				/>
			) : null}
		</div>
	);
}

import { type FormEvent, useEffect, useId, useState } from "react";
import type { Sen, Year } from "#/breakdown";
import { AMOUNT_MAX, amountProblem, type Line } from "#/commitments";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import {
	Button,
	Card,
	Link,
	MoneyField,
	Select,
	SelectItem,
	VisuallyHidden,
} from "#/design-system";
import { formatDate } from "#/site/language";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { WithAmount, WithAmounts } from "./AmountText";
import { figuresShort } from "./first-home";
import { HOUSE_PRICES, type HousePrice, type ReliefId } from "./ids";
import {
	type AskedLine,
	type Choice,
	choiceKey,
	choicesFor,
	groupOf,
} from "./lines";
import { FIRST_HOME_SIGNED_FROM, firstHomeCap, reliefFor } from "./reliefs";
import { TAX_WORDS } from "./words";

/** A line's name as the page shows it: its own, else its purpose's or its kind's. */
export function useLineName() {
	const { KIND_NAMES, FORM } = useWords(COMMITMENTS_WORDS);
	return (line: Line) => ({
		name:
			line.name ||
			(line.kind === "otherPayment" && line.purpose
				? FORM.purpose.names[line.purpose]
				: KIND_NAMES[line.kind]),
		own: line.name !== "",
	});
}

/** A choice's words: its fixed answer, the relief's own name, or "Doesn't count" for the line. */
function useChoiceLabel() {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const lang = useLang();
	return (choice: Choice, year: Year, asked: AskedLine["asked"]) => {
		const label = choice.label;
		if (label.from === "none")
			return asked === "insurance" ||
				asked === "childcare" ||
				asked === "family"
				? W.none[asked]
				: W.none.plain;
		if (label.from === "answer") {
			if (label.asked === "house")
				return W.house.yes(formatDate(FIRST_HOME_SIGNED_FROM[year], lang));
			const words: Record<string, string> = W.answers[label.asked];
			return words[label.id] ?? label.id;
		}
		const relief = reliefFor(year, label.id);
		const name = relief?.name[lang] ?? label.id;
		const donation = relief?.choices.find((c) => c.id === label.donation);
		return donation ? W.donation(name, donation.name[lang]) : name;
	};
}

/** A row's own element id, for moving focus to its "Counts as" once it has moved list. */
const rowId = (id: number) => `commitment-line-${id}`;

/**
 * "From Commitments" (copy §6, #330, #288.3): each saved line that could count as a compact row,
 * its name, its figure for the year and its "Counts as", unanswered ones first under "N lines to
 * check", then the checked ones. The lines that can't count are named once, and zakat lines are
 * pointed to the zakat card while it shows. The medical rider's note shows once, with an insurance
 * line (owner, #330 Q3). An answer is saved once, for every year; a year's figure can be
 * changed here, which is kept for that year only. A house loan's row asks it as a first home's
 * loan interest, its price band, and the year's interest from the bank's statement (#331).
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
	const headingId = useId();
	// The row whose answer just moved it to the other list: its "Counts as" takes focus there.
	const [moved, setMoved] = useState<number | null>(null);
	useEffect(() => {
		if (moved === null) return;
		const frame = requestAnimationFrame(() => {
			document
				.getElementById(rowId(moved))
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
	const rider = asked.some((a) => a.asked === "insurance");
	const row = (each: AskedLine) =>
		each.house ? (
			<HouseRow
				key={each.line.id}
				year={year}
				earlier={earlier}
				thisYear={thisYear}
				each={each}
				onAnswer={(choice, price) => {
					if (!each.answer) setMoved(each.line.id);
					onAnswer(each.line, choice, price);
				}}
				onStatement={(amount) => onStatement(each.line, amount)}
			/>
		) : (
			<CommitmentRow
				key={each.line.id}
				year={year}
				each={each}
				setAside={setAside}
				onAnswer={(choice) => {
					// A first answer moves the row from "to check" to "Checked".
					if (!each.answer) setMoved(each.line.id);
					onAnswer(each.line, choice);
				}}
				onOverride={(amount) => onOverride(each.line, amount)}
			/>
		);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{W.heading}
				</h2>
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
								<h3 className="text-body font-semibold">
									{W.toCheck(toCheck.length)}
								</h3>
								<p className="text-small text-content-secondary">
									{W.unanswered}
								</p>
								<ul className="flex flex-col">{toCheck.map(row)}</ul>
							</div>
						) : null}
						{checked.length > 0 ? (
							<div className="flex flex-col gap-2" data-list="checked">
								<h3 className="text-body font-semibold">{W.checked}</h3>
								<ul className="flex flex-col">{checked.map(row)}</ul>
							</div>
						) : null}
						{noRelief || zakat || rider ? (
							<div className="flex flex-col gap-1 border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary">
								{rider ? <p data-note="rider">{W.rider}</p> : null}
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

const ROW =
	"flex flex-col gap-2 border-t border-line-neutral py-3 first:border-t-0 first:pt-0 last:pb-0";

/** One line: its name and figure for the year, its "Counts as", then changing the figure. */
function CommitmentRow({
	year,
	each,
	setAside,
	onAnswer,
	onOverride,
}: {
	year: Year;
	each: AskedLine;
	setAside: readonly ReliefId[];
	onAnswer: (choice: Choice) => void;
	onOverride: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W, ENTRIES } = useWords(TAX_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const lineName = useLineName();
	const choiceLabel = useChoiceLabel();
	const { line, asked, answer, notThisYear } = each;
	const { name } = lineName(line);
	const choices = choicesFor(asked, year);
	const selected = answer
		? choiceKey(
				answer.countsAs === "none" ? null : answer.countsAs,
				answer.donation,
			)
		: null;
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
	const monthly = line.often !== "yearly";
	// The figure can be changed only while the line counts; while it doesn't, Commitments' shows,
	// with no "Changed here" it couldn't be put back from (PM330-1). A change kept stays for when
	// it counts again.
	const counts =
		answer !== undefined && answer.countsAs !== "none" && !notThisYear;
	const override = counts ? each.override : null;
	const figure = counts ? each.figure : each.fromCommitments;
	return (
		<li id={rowId(line.id)} data-line={line.id} className={ROW}>
			<div className="flex flex-wrap items-baseline justify-between gap-x-3">
				<span className="min-w-0 font-semibold wrap-break-word hyphens-auto">
					{name}
				</span>
				<span
					className="ms-auto min-w-0 text-end tabular-nums"
					data-figure="line-year"
					data-sen={figure}
				>
					<WithAmount text={W.yearFigure(figure, year)} sen={figure} />
				</span>
				<span className="basis-full text-small text-content-secondary">
					{override !== null
						? monthly
							? W.changeDone(line.amount)
							: W.changeDoneYearly(line.amount)
						: monthly
							? W.monthly(line.amount)
							: W.yearly(line.amount)}
				</span>
			</div>
			<Select
				label={
					// Read "{line}: Counts as", the line first, as a list of rows needs (QA330-4).
					<>
						<VisuallyHidden>{`${name}: `}</VisuallyHidden>
						{W.countsAs}
					</>
				}
				placeholder={CONTROLS.choose}
				selectedKey={selected}
				onSelectionChange={(key) => {
					const choice = shown.find((c) => c.key === key);
					if (choice && choice.key !== selected) onAnswer(choice);
				}}
				className="max-w-md"
			>
				{shown.map((choice) => (
					<SelectItem key={choice.key} id={choice.key}>
						{choiceLabel(choice, year, asked)}
					</SelectItem>
				))}
			</Select>
			{notThisYear ? (
				<p
					className="text-small text-content-primary"
					data-note="not-this-year"
				>
					{W.notThisYear(year)}
				</p>
			) : null}
			{counts && setAside.some((relief) => relief === answer.countsAs) ? (
				<p
					className="text-small text-content-primary"
					data-note="from-what-you-own"
				>
					{ENTRIES.fromWhatYouOwn}
				</p>
			) : null}
			{counts ? (
				<ChangeFigure
					// A year's own form: it closes when the year changes (CR330-4).
					key={year}
					year={year}
					figure={figure}
					fromCommitments={each.fromCommitments}
					changed={override !== null}
					onOverride={onOverride}
				/>
			) : null}
		</li>
	);
}

/**
 * A house loan's choices wrap at words, and a word breaks only when it can't fit on a line by
 * itself: the Malay answer's "ditandatangani" at 200% text on a 320px screen (QA331-1). An
 * amount never breaks inside its number (`WithAmounts`).
 */
const WRAP = "wrap-break-word";

/**
 * A house loan's row (copy §6.3, #292, #331): "Counts as" a first home's loan interest, then the
 * price in the sale and purchase agreement, then "Interest paid in {year}" from the bank's yearly
 * statement. Blank, the year's interest is estimated from Commitments' details (./first-home.ts)
 * and said to be an estimate; with neither, the row says what's needed and nothing counts. The
 * figure counts up to the band's limit (Limits used); above RM750,000 nothing does.
 */
function HouseRow({
	year,
	earlier,
	thisYear,
	each,
	onAnswer,
	onStatement,
}: {
	year: Year;
	/** The year is before this one: no estimate, only the statement's figure (CR331-1). */
	earlier: boolean;
	thisYear: number;
	each: AskedLine;
	onAnswer: (choice: Choice, price?: HousePrice) => void;
	onStatement: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const href = usePageHref();
	const lang = useLang();
	const lineName = useLineName();
	const choiceLabel = useChoiceLabel();
	const { line, asked, answer, house, figure, notThisYear } = each;
	const { name } = lineName(line);
	const choices = choicesFor(asked, year);
	const firstHome = answer?.countsAs === "firstHomeLoanInterest";
	const selected = answer ? (firstHome ? choices[0]?.key : "none") : null;
	const price = house?.price ?? null;
	const withRelief = firstHome && price !== null && price !== "high";
	const from = formatDate(FIRST_HOME_SIGNED_FROM[year], lang);
	const counts =
		withRelief && !notThisYear && house?.from != null && figure > 0;
	// Commitments has the amount owed and months left, but they give no estimate (#437).
	const short = figuresShort(line);
	return (
		<li id={rowId(line.id)} data-line={line.id} className={ROW}>
			<div className="flex flex-wrap items-baseline justify-between gap-x-3">
				<span className="min-w-0 font-semibold wrap-break-word hyphens-auto">
					{name}
				</span>
				{counts ? (
					<span
						className="ms-auto min-w-0 text-end tabular-nums"
						data-figure="line-year"
						data-sen={figure}
					>
						<WithAmount
							text={
								house?.from === "estimate"
									? W.house.figureEstimate(figure)
									: W.yearFigure(figure, year)
							}
							sen={figure}
						/>
					</span>
				) : null}
			</div>
			<Select
				label={
					<>
						<VisuallyHidden>{`${name}: `}</VisuallyHidden>
						{W.countsAs}
					</>
				}
				// Who it's for, read with the choice (CR331-5).
				description={
					answer?.countsAs === "none" ? W.house.before(from) : W.house.who
				}
				placeholder={CONTROLS.choose}
				selectedKey={selected}
				onSelectionChange={(key) => {
					const choice = choices.find((c) => c.key === key);
					if (choice && choice.key !== selected)
						onAnswer(choice, price ?? undefined);
				}}
				className={`max-w-md ${WRAP}`}
			>
				{choices.map((choice) => (
					<SelectItem key={choice.key} id={choice.key} className={WRAP}>
						{choiceLabel(choice, year, asked)}
					</SelectItem>
				))}
			</Select>
			{notThisYear ? (
				<p
					className="text-small text-content-primary"
					data-note="not-this-year"
				>
					{W.notThisYear(year)}
				</p>
			) : null}
			{firstHome && !notThisYear ? (
				<>
					<Select
						label={
							<>
								<VisuallyHidden>{`${name}: `}</VisuallyHidden>
								{W.house.priceQuestion}
							</>
						}
						placeholder={CONTROLS.choose}
						selectedKey={price}
						onSelectionChange={(key) => {
							const band = HOUSE_PRICES.find((p) => p === key);
							const choice = choices[0];
							if (band && band !== price && choice) onAnswer(choice, band);
						}}
						className={`max-w-md ${WRAP}`}
					>
						{HOUSE_PRICES.map((band) => {
							const cap = firstHomeCap(year, band);
							const text =
								band === "high" || cap === null
									? W.house.price.high
									: W.house.price[band](cap);
							return (
								<SelectItem
									key={band}
									id={band}
									textValue={text}
									className={WRAP}
								>
									<WithAmounts text={text} />
								</SelectItem>
							);
						})}
					</Select>
					{withRelief ? (
						<StatementField
							// A year's own field: the figure is that year's.
							key={year}
							year={year}
							name={name}
							statement={house?.statement ?? null}
							onStatement={onStatement}
						/>
					) : null}
					{withRelief &&
					house?.from === "estimate" &&
					house.estimate !== null ? (
						<p
							className="text-small text-content-primary"
							data-note="house-estimate"
						>
							<WithAmount
								text={W.house.estimate(house.estimate, year)}
								sen={house.estimate}
							/>
						</p>
					) : null}
					{withRelief && house?.from === null && earlier ? (
						<p
							className="text-small text-content-primary"
							data-note="house-needed"
						>
							{W.house.neededEarlier(year, thisYear)}
						</p>
					) : null}
					{withRelief && house?.from === null && !earlier && short ? (
						<div
							className="flex flex-col gap-1 text-small"
							data-note="house-no-estimate"
						>
							<p className="text-content-primary">
								<WithAmounts
									text={W.house.noEstimate(
										short.monthly,
										short.months,
										short.owed,
									)}
								/>
							</p>
							<p>
								<Link href={href("/commitments")}>{W.house.checkLink}</Link>
							</p>
						</div>
					) : null}
					{withRelief && house?.from === null && !earlier && !short ? (
						<div
							className="flex flex-col gap-1 text-small"
							data-note="house-needed"
						>
							<p className="text-content-primary">{W.house.needed}</p>
							<p>
								<Link href={href("/commitments")}>{W.house.link}</Link>
							</p>
						</div>
					) : null}
					{/* Only beside a relief that applies: not above RM750,000 (QA331-3). */}
					{withRelief ? (
						<div className="flex flex-col gap-1 text-small text-content-secondary">
							<p data-note="house-islamic">{W.house.islamic}</p>
							<p data-note="house-shared">{W.house.shared}</p>
						</div>
					) : null}
				</>
			) : null}
		</li>
	);
}

/**
 * "Interest paid in {year}" (#292.2): typed from the bank's yearly statement, kept for that year
 * once the field is left. Blank (or nothing) clears it, and the estimate shows again. A figure
 * below 0.00 says so and keeps what was saved (#436, CR436-1): the field keeps the minus as typed.
 */
function StatementField({
	year,
	name,
	statement,
	onStatement,
}: {
	year: Year;
	/** The loan's name, read first, as the row's selects are (QA331-2). */
	name: string;
	statement: Sen | null;
	onStatement: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const [negative, setNegative] = useState(false);
	return (
		<MoneyField
			label={
				<>
					<VisuallyHidden>{`${name}: `}</VisuallyHidden>
					{W.house.interestField(year)}
				</>
			}
			description={W.house.interestHint}
			defaultValue={statement ?? undefined}
			maxValue={AMOUNT_MAX}
			onChange={(amount) => {
				const negative = amount !== null && amount < 0;
				setNegative(negative);
				// A minus is shown as wrong and leaves the saved figure alone (CR436-1).
				if (negative) return;
				const next = amount === null || amount < 1 ? null : amount;
				if (next !== statement) onStatement(next);
			}}
			isInvalid={negative}
			errorMessage={negative ? W.house.interestNegative : undefined}
			className="max-w-sm"
		/>
	);
}

/**
 * "Change the figure for {year}" (#291.5): the year's figure, typed from the person's statements,
 * kept for that year only; "Use the Commitments figure" puts it back.
 */
function ChangeFigure({
	year,
	figure,
	fromCommitments,
	changed,
	onOverride,
}: {
	year: Year;
	figure: Sen;
	fromCommitments: Sen;
	changed: boolean;
	onOverride: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W, SHEET } = useWords(TAX_WORDS);
	const fieldId = useId();
	const changeId = useId();
	const [open, setOpen] = useState(false);
	const [amount, setAmount] = useState<Sen | null>(figure);
	const [tried, setTried] = useState(false);
	// Where focus goes once the form closes or the figure is put back: "Change the figure", which
	// stays in the row, so focus isn't left on the page (CR330-3). Not on the first render.
	const [returning, setReturning] = useState(false);
	const problem = amountProblem(amount);
	useEffect(() => {
		if (!open && !returning) return;
		const frame = requestAnimationFrame(() => {
			if (open) {
				// The figure is selected, so typing replaces it (QA330-3).
				const field = document.getElementById(fieldId);
				field?.focus();
				if (field instanceof HTMLInputElement) field.select();
			} else {
				document.getElementById(changeId)?.focus();
				setReturning(false);
			}
		});
		return () => cancelAnimationFrame(frame);
	}, [open, returning, fieldId, changeId]);
	const close = () => {
		setOpen(false);
		setReturning(true);
	};
	if (!open)
		return (
			<div className="flex flex-wrap gap-x-4">
				<Button
					id={changeId}
					variant="tertiary"
					className="px-0"
					onPress={() => {
						setAmount(figure);
						setTried(false);
						setOpen(true);
					}}
				>
					{W.change(year)}
				</Button>
				{changed ? (
					<Button
						variant="tertiary"
						className="px-0"
						onPress={() => {
							onOverride(null);
							setReturning(true);
						}}
					>
						{W.reset}
					</Button>
				) : null}
			</div>
		);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (problem !== null || amount === null) {
			setTried(true);
			document.getElementById(fieldId)?.focus();
			return;
		}
		onOverride(amount === fromCommitments ? null : amount);
		close();
	};
	return (
		<form
			noValidate
			onSubmit={submit}
			// Escape closes it, as Cancel does (QA330-6).
			onKeyDown={(event) => {
				if (event.key === "Escape") close();
			}}
			className="flex flex-col gap-3"
		>
			<MoneyField
				id={fieldId}
				label={W.changeField(year)}
				defaultValue={figure}
				maxValue={AMOUNT_MAX}
				onLiveChange={setAmount}
				onChange={setAmount}
				isInvalid={tried && problem !== null}
				errorMessage={problem === null ? undefined : SHEET.errors[problem]}
				className="max-w-sm"
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{SHEET.save}</Button>
				<Button variant="secondary" onPress={close}>
					{SHEET.cancel}
				</Button>
			</div>
		</form>
	);
}

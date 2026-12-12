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
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { WithAmount } from "./AmountText";
import {
	type AskedLine,
	type Choice,
	choiceKey,
	choicesFor,
	groupOf,
} from "./lines";
import { reliefFor } from "./reliefs";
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
 * changed here, which is kept for that year only.
 */
export function FromCommitments({
	year,
	earlier,
	lines,
	asked,
	zakatQuestion,
	onAnswer,
	onOverride,
}: {
	year: Year;
	/** The year chosen is before this one: the lines are today's (#290.5). */
	earlier: boolean;
	/** Every saved line. */
	lines: readonly Line[];
	asked: readonly AskedLine[];
	/**
	 * The zakat card's question, which zakat lines are counted under; null while that card isn't
	 * shown (no salary saved), when the note isn't either (PM330-2).
	 */
	zakatQuestion: string | null;
	onAnswer: (line: Line, choice: Choice) => void;
	onOverride: (line: Line, amount: Sen | null) => void;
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
	// A house loan is asked as first-home loan interest with #331; until then the group shows
	// without it, and with only house loans saved there's nothing to show.
	if (lines.length > 0 && asked.length === 0 && !zakat && !noRelief)
		return null;
	const row = (each: AskedLine) => (
		<CommitmentRow
			key={each.line.id}
			year={year}
			each={each}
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
	onAnswer,
	onOverride,
}: {
	year: Year;
	each: AskedLine;
	onAnswer: (choice: Choice) => void;
	onOverride: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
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

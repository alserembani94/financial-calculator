// The Zakat sheet (#625, #651): every kind of zakat the person pays in one list, then one kind at a
// time. Its form is ./ZakatForm.tsx, and what counts is `eachZakat`.

import {
	CircleEllipsis,
	Cpu,
	Gem,
	HandCoins,
	type LucideIcon,
	PiggyBank,
	Store,
	TrendingUp,
	Wheat,
} from "lucide-react";
import { Button, formatRinggit, Link, type Sen } from "#/design-system";
import type { Words } from "#/site/language";
import { usePageHref, useWords } from "#/site/page-language";
import { PickList, useFocusOnOpen } from "#/site/sheet/sheet";
import { BackButton, RemoveLine } from "./CommitmentForm";
import type { CommitmentEntry } from "./commitment-form";
import {
	type Commitments,
	type Counted,
	type Line,
	nextDue,
	paidOf,
	replacesSalary,
	type SalaryPaid,
	whoPays,
	ZAKAT_KINDS,
	type ZakatKind,
	zakatInYear,
} from "./index";
import { KindTile } from "./KindTile";
import {
	FIGURE,
	LineReminder,
	Parts,
	ROW,
	ROW_TEXT,
	useLineFacts,
	useOftenFacts,
} from "./list-row";
import type { ZAKAT } from "./wording";
import { COMMITMENTS_WORDS } from "./words";
import { PaidChoice, SalaryOften, ZakatForm } from "./ZakatForm";
import { useZakatName } from "./zakat-name";

/** What takes focus in the list: a zakat's button, Salary's, or Add zakat after one is removed. */
type Focus = number | "salary" | "add";

/** Where the sheet is. `focus` is what was just saved or looked at. */
export type ZakatStep =
	| { at: "list"; focus?: Focus }
	/** Salary's zakat (#652): its figure, which only Salary changes, and the way to type another. */
	| { at: "salary" }
	/** The kinds: to add one, or for a line saved before kinds, to say which it is. */
	| { at: "kinds"; from?: ZakatKind; line?: Line }
	| { at: "form"; kind: ZakatKind; line?: Line; from?: "salary" };

/** The way to add one at this step, or the message in its place once the list is full. */
const ADD_ID = "zakat-add";
const editId = (id: number | "salary") => `zakat-${id}-edit`;

const ICONS: Record<ZakatKind, LucideIcon> = {
	pendapatan: HandCoins,
	fitrah: Wheat,
	savings: PiggyBank,
	gold: Gem,
	shares: TrendingUp,
	digital: Cpu,
	business: Store,
	other: CircleEllipsis,
};

interface ListProps {
	/** The person's own zakat, as counted in the list. */
	counted: readonly Counted[];
	/** Every zakat that counts, Salary's included; null for none. */
	zakat: Commitments["zakat"];
	/** Salary's zakat a month: 0 under the nisab, null with its option off or no salary. */
	salaryZakat: Sen | null;
	/** How Salary's zakat is paid; null until it's answered. */
	salaryPaid: SalaryPaid | null;
	onSalaryPaid: (paid: SalaryPaid) => void;
	/** This month, as the lines are counted to it. */
	month: string;
	/** The list of commitments holds the most it can: each zakat counts towards it. */
	full: boolean;
	onStep: (step: ZakatStep) => void;
}

/** The sheet's title at each step. */
export const zakatTitle = (
	{ title, which, kinds }: Words<typeof ZAKAT>,
	step: ZakatStep,
) =>
	step.at === "form"
		? kinds[step.kind]
		: step.at === "salary"
			? kinds.pendapatan
			: step.at === "kinds"
				? which
				: title;

/** What the sheet holds at each step. */
export function ZakatSteps({
	step,
	lines,
	onBackToPicker,
	onSave,
	onRemove,
	onClose,
	...list
}: ListProps & {
	step: ZakatStep;
	/** Every commitment shown. */
	lines: readonly Line[];
	/** From the kinds, with no zakat yet: the sheet opened from the picker. */
	onBackToPicker: () => void;
	onSave: (line: Line | undefined, entry: CommitmentEntry) => void;
	/** Removes the zakat, then goes back to the list with `focus` in focus. */
	onRemove: (lines: readonly Line[], focus: "salary" | "add") => void;
	onClose: () => void;
}) {
	const { ZAKAT, FORM } = useWords(COMMITMENTS_WORDS);
	const { zakat, salaryZakat, month, onStep } = list;
	/** One typed in place of Salary's. A line with no kind isn't one: it may be another kind. */
	const own = lines.filter((line) => line.zakatKind === "pendapatan");
	return step.at === "list" ? (
		<ZakatList focus={step.focus} {...list} />
	) : step.at === "salary" ? (
		<SalaryZakat {...list} />
	) : step.at === "kinds" ? (
		<div className="flex flex-col gap-4 text-content-primary">
			<BackButton
				label={zakat ? ZAKAT.back : FORM.back}
				onPress={
					zakat
						? () => onStep({ at: "list", focus: step.line?.id ?? "add" })
						: onBackToPicker
				}
			/>
			<PickList>
				{ZAKAT_KINDS.map((kind, i) => (
					<li key={kind}>
						<KindTile
							kind={kind}
							icon={ICONS[kind]}
							name={ZAKAT.kinds[kind]}
							line={kind === "other" ? ZAKAT.otherHint : undefined}
							autoFocus={step.from ? kind === step.from : i === 0}
							onPick={() => onStep({ at: "form", kind, line: step.line })}
						/>
					</li>
				))}
			</PickList>
			{step.line ? (
				<RemoveLine
					line={step.line}
					name={step.line.name || FORM.purpose.names.zakat}
					onRemove={(line) => onRemove([line], "add")}
				/>
			) : null}
		</div>
	) : (
		<ZakatForm
			key={`${step.kind}-${step.line?.id ?? "new"}`}
			kind={step.kind}
			line={step.line}
			month={month}
			salaryCounts={
				salaryZakat &&
				step.line &&
				replacesSalary(lines) &&
				!replacesSalary(
					lines.map((line) =>
						line.id === step.line?.id
							? { ...line, zakatKind: step.kind }
							: line,
					),
				)
					? salaryZakat
					: null
			}
			salaryZakat={salaryZakat}
			onUseSalary={
				// With a line that has no kind yet, Salary's would stay out (#632), so it isn't offered.
				step.line?.zakatKind === "pendapatan" &&
				!replacesSalary(lines.filter((line) => !own.includes(line)))
					? () => onRemove(own, "salary")
					: null
			}
			ownCount={own.length}
			backLabel={
				step.from || step.line?.zakatKind ? ZAKAT.back : ZAKAT.backToKinds
			}
			onBack={() =>
				onStep(
					step.from
						? { at: "list", focus: step.from }
						: step.line?.zakatKind
							? { at: "list", focus: step.line.id }
							: { at: "kinds", from: step.kind, line: step.line },
				)
			}
			onCancel={
				zakat
					? () =>
							onStep({
								at: "list",
								focus: step.line?.id ?? step.from ?? "add",
							})
					: onClose
			}
			onSave={(entry) => onSave(step.line, entry)}
			onRemove={(line) => onRemove([line], "add")}
		/>
	);
}

/** Salary's zakat on its own: changed only in Salary, or the person's own typed in its place. */
function SalaryZakat({
	zakat,
	salaryZakat,
	salaryPaid,
	onSalaryPaid,
	month,
	full,
	onStep,
}: ListProps) {
	const { ZAKAT, PAGE } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const oftenFacts = useOftenFacts(month);
	const yearly = zakat?.each.find(({ line }) => line === null)?.yearly;
	// The message when the list is full, else the way to type another.
	useFocusOnOpen(ADD_ID);
	return (
		<div className="flex flex-col items-start gap-4 text-content-primary">
			<BackButton
				label={ZAKAT.back}
				onPress={() => onStep({ at: "list", focus: "salary" })}
			/>
			<p className="flex w-full flex-wrap justify-between gap-x-3">
				<span className="flex min-w-0 flex-[1_1_12rem] flex-col">
					{salaryZakat ? ZAKAT.fromSalary : ZAKAT.noneDue}
					{/* The figure beside it is a month's, so once a year says what each is (#657). */}
					{salaryZakat && yearly ? (
						<span className="text-small text-content-secondary">
							<Parts
								parts={oftenFacts("yearly", yearly.amount, salaryZakat, null)}
							/>
						</span>
					) : null}
				</span>
				{salaryZakat ? (
					<span className="ms-auto tabular-nums">
						{formatRinggit(salaryZakat)}
					</span>
				) : null}
			</p>
			<Link href={href("/salary")}>{ZAKAT.change}</Link>
			{salaryZakat ? (
				<PaidChoice paid={whoPays(salaryPaid)} onPaid={onSalaryPaid} />
			) : null}
			{/* An employer takes it from each pay, so only the person's own can be yearly (#657). */}
			{salaryZakat && salaryPaid && whoPays(salaryPaid) === "self" ? (
				<SalaryOften paid={salaryPaid} onPaid={onSalaryPaid} month={month} />
			) : null}
			{full ? (
				<p
					id={ADD_ID}
					tabIndex={-1}
					className="text-content-secondary outline-none"
				>
					{PAGE.full}
				</p>
			) : (
				<Button
					id={ADD_ID}
					variant="secondary"
					onPress={() =>
						onStep({ at: "form", kind: "pendapatan", from: "salary" })
					}
				>
					{ZAKAT.typeOwn}
				</Button>
			)}
		</div>
	);
}

/** "Zakat you pay": Salary's, then the person's own, and what they come to. */
function ZakatList({
	focus,
	counted,
	zakat,
	salaryZakat,
	salaryPaid,
	month,
	full,
	onStep,
}: ListProps & { focus?: Focus }) {
	const { ZAKAT, LISTS, PAGE } = useWords(COMMITMENTS_WORDS);
	const nameOf = useZakatName();
	const factsOf = useLineFacts(month);
	const oftenFacts = useOftenFacts(month);
	const yearly = zakat?.each.find(({ line }) => line === null)?.yearly;
	// None given, as it opens from the page: the sheet's own focus stays.
	useFocusOnOpen(
		focus === undefined ? "" : focus === "add" ? ADD_ID : editId(focus),
	);
	/** The first that replaces Salary's says so; said on each, it would read as replaced twice. */
	const instead = counted.find(({ line }) => replacesSalary([line]));
	const year = zakatInYear(zakat?.each ?? [], Number(month.slice(0, 4))).reduce(
		(total, each) => total + each.year,
		0,
	);
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<p className="text-small text-content-secondary">{ZAKAT.intro}</p>
			<ul className="flex flex-col">
				{salaryZakat !== null && !instead ? (
					<li className={ROW} data-zakat="salary">
						<div className={ROW_TEXT}>
							<Button
								id={editId("salary")}
								variant="tertiary"
								className="min-w-0 px-0 text-start wrap-break-word"
								onPress={() => onStep({ at: "salary" })}
							>
								{ZAKAT.kinds.pendapatan}
							</Button>
							<span className="text-small text-content-secondary">
								<Parts
									parts={
										salaryZakat > 0
											? [
													ZAKAT.fromSalary,
													...(yearly
														? oftenFacts(
																"yearly",
																yearly.amount,
																salaryZakat,
																nextDue({ often: "yearly", ...yearly }, month),
															)
														: []),
												]
											: [ZAKAT.noneDue]
									}
								/>
							</span>
							{salaryZakat > 0 && salaryPaid === null ? (
								<span className="text-small" data-note="choose-paid">
									{ZAKAT.paid.missing}
								</span>
							) : null}
						</div>
						{salaryZakat > 0 ? (
							<span className={FIGURE}>{formatRinggit(salaryZakat)}</span>
						) : null}
					</li>
				) : null}
				{counted.map((each) => {
					const { line, monthly, reminder } = each;
					const name = nameOf(each);
					const facts = factsOf(each);
					const kind = line.zakatKind;
					return (
						<li key={line.id} className={ROW} data-zakat={kind ?? "none"}>
							<div className={ROW_TEXT}>
								<Button
									id={editId(line.id)}
									variant="tertiary"
									aria-label={LISTS.edit(line.kind, name)}
									className="min-w-0 px-0 text-start wrap-break-word"
									onPress={() =>
										onStep(
											kind ? { at: "form", kind, line } : { at: "kinds", line },
										)
									}
								>
									{name}
								</Button>
								<span className="text-small text-content-secondary">
									<Parts
										parts={[
											...(line.name && kind ? [ZAKAT.kinds[kind]] : []),
											...facts,
										]}
									/>
								</span>
								{salaryZakat && each === instead ? (
									<span className="text-small" data-note="instead-of-salary">
										{ZAKAT.insteadOf(salaryZakat)}
									</span>
								) : null}
								{/* Its kind first: the form it opens then asks how it's paid. */}
								{kind === undefined ? (
									<span className="text-small" data-note="choose-kind">
										{ZAKAT.chooseKind}
									</span>
								) : paidOf(line) === null ? (
									<span className="text-small" data-note="choose-paid">
										{ZAKAT.paid.missing}
									</span>
								) : null}
								<LineReminder reminder={reminder} />
							</div>
							<span className={FIGURE}>{formatRinggit(monthly)}</span>
						</li>
					);
				})}
			</ul>
			{full ? (
				<p
					id={ADD_ID}
					tabIndex={-1}
					className="text-content-secondary outline-none"
				>
					{PAGE.full}
				</p>
			) : (
				<Button
					id={ADD_ID}
					variant="secondary"
					className="self-start"
					onPress={() => onStep({ at: "kinds" })}
				>
					{ZAKAT.add}
				</Button>
			)}
			<div className="flex flex-col gap-1 border-t border-line-neutral pt-(--gap-stack)">
				<Total
					label={ZAKAT.counted}
					figure="zakat-counted"
					sen={zakat?.counted ?? 0}
					className="font-semibold"
				/>
				{zakat && zakat.covered > 0 ? (
					<Total
						label={ZAKAT.covered.total}
						figure="zakat-covered"
						sen={zakat.covered}
						className="text-small"
					/>
				) : null}
				<Total
					label={ZAKAT.year}
					figure="zakat-year"
					sen={year}
					className="text-small text-content-secondary"
				/>
			</div>
		</div>
	);
}

function Total({
	label,
	figure,
	sen,
	className,
}: {
	label: string;
	figure: string;
	sen: Sen;
	className: string;
}) {
	return (
		<p className={`flex flex-wrap justify-between gap-x-3 ${className}`}>
			<span>{label}</span>
			<span
				className="ms-auto min-w-0 tabular-nums wrap-anywhere"
				data-figure={figure}
				data-sen={sen}
			>
				{formatRinggit(sen)}
			</span>
		</p>
	);
}

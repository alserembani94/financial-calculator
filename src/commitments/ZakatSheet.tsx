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
	replacesSalary,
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
} from "./list-row";
import type { ZAKAT } from "./wording";
import { COMMITMENTS_WORDS } from "./words";
import { ZakatForm } from "./ZakatForm";
import { useZakatName } from "./zakat-name";

/** Where the sheet is. `focus` is the zakat just saved, or Add zakat after one is removed. */
export type ZakatStep =
	| { at: "list"; focus?: number | "add" }
	/** The kinds: to add one, or for a line saved before kinds, to say which it is. */
	| { at: "kinds"; from?: ZakatKind; line?: Line }
	| { at: "form"; kind: ZakatKind; line?: Line };

const ADD_ID = "zakat-add";
const editId = (id: number) => `zakat-${id}-edit`;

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
	step.at === "form" ? kinds[step.kind] : step.at === "kinds" ? which : title;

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
	onRemove: (line: Line) => void;
	onClose: () => void;
}) {
	const { ZAKAT, FORM } = useWords(COMMITMENTS_WORDS);
	const { zakat, salaryZakat, month, onStep } = list;
	return step.at === "list" ? (
		<ZakatList focus={step.focus} {...list} />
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
					onRemove={onRemove}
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
			onBack={() =>
				onStep(
					step.line?.zakatKind
						? { at: "list", focus: step.line.id }
						: { at: "kinds", from: step.kind, line: step.line },
				)
			}
			onCancel={
				zakat
					? () => onStep({ at: "list", focus: step.line?.id ?? "add" })
					: onClose
			}
			onSave={(entry) => onSave(step.line, entry)}
			onRemove={onRemove}
		/>
	);
}

/** "Zakat you pay": Salary's, then the person's own, and what they come to. */
function ZakatList({
	focus,
	counted,
	zakat,
	salaryZakat,
	month,
	full,
	onStep,
}: ListProps & { focus?: number | "add" }) {
	const { ZAKAT, LISTS, PAGE } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const nameOf = useZakatName();
	const factsOf = useLineFacts(month);
	// None given, as it opens from the page: the sheet's own focus stays.
	useFocusOnOpen(
		focus === undefined ? "" : focus === "add" ? ADD_ID : editId(focus),
	);
	const replaced = replacesSalary(counted.map(({ line }) => line));
	const year = zakatInYear(zakat?.each ?? [], Number(month.slice(0, 4))).reduce(
		(total, each) => total + each.year,
		0,
	);
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<p className="text-small text-content-secondary">{ZAKAT.intro}</p>
			<ul className="flex flex-col">
				{salaryZakat !== null && !replaced ? (
					<li className={ROW} data-zakat="salary">
						<div className={`${ROW_TEXT} gap-1 pt-2.5`}>
							<span>{ZAKAT.kinds.pendapatan}</span>
							<span className="text-small text-content-secondary">
								{salaryZakat > 0 ? ZAKAT.fromSalary : ZAKAT.noneDue}
							</span>
							<Link href={href("/salary")} className="text-small">
								{ZAKAT.change}
							</Link>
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
								{kind ? null : (
									<span className="text-small" data-note="choose-kind">
										{ZAKAT.chooseKind}
									</span>
								)}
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

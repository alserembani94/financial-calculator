import { type ReactNode, useId } from "react";
import { type Details, type Sen, type Year, yearFacts } from "#/breakdown";
import { Button, Card, formatRinggit, Link } from "#/design-system";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { noPay, type PayChanges, TODAY } from "./changes";
import { isUnpaid } from "./other-form";
import { CHANGES_MAX, type Entry, isSalaryEntry } from "./storage";
import { PAY_CHANGES_WORDS } from "./words";
import { shade, YearBlocks } from "./YearBlocks";
import {
	limitsPassed,
	type Payslip,
	paidRuns,
	runsOf,
	type Stretch,
	stretches,
} from "./year";

export const ADD_ID = "pay-change-add";
export const FULL_ID = "pay-change-full";
export const editId = (id: number) => `pay-change-${id}-edit`;

const ROW =
	"flex flex-wrap items-start gap-x-3 border-t border-line-neutral py-1 first:border-t-0";
const AMOUNT = "ms-auto min-w-0 py-2.5 tabular-nums wrap-anywhere";

/** An entry that says what the year's months are, not what's paid beside the salary. */
const isMonths = (
	entry: Entry,
): entry is Extract<Entry, { type: "earlier" | "later" | "unpaid" }> =>
	isSalaryEntry(entry) || entry.type === "unpaid";

/** The year's salaries in date order, Salary's own among them, its other pay, and what can be done. */
export function ChangeList({
	details,
	entries,
	changes,
	months,
	year,
	full,
	blocked,
	link,
	oldSalary,
	canReset,
	onAdd,
	onEdit,
	onReset,
}: {
	details: Details;
	entries: readonly Entry[];
	/** The entries as the calculation takes them. */
	changes: PayChanges;
	/** The year as worked out with them. */
	months: readonly Payslip[];
	year: Year;
	full: boolean;
	blocked: boolean;
	/** The pay is an unsaved link's, and what's added waits for it (#585). */
	link: boolean;
	/** The salary is the old year's, no longer Salary's (#585). */
	oldSalary: boolean;
	/** There's something to clear, a change this build can't show included. */
	canReset: boolean;
	onAdd: () => void;
	onEdit: (entry: Entry) => void;
	onReset: () => void;
}) {
	const { LIST } = useWords(PAY_CHANGES_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const all = stretches(details, changes);
	const list = paidRuns(all, changes);
	/**
	 * A salary with none of its months paid has no block, and keeps its line so it can be edited.
	 * Salary's own RM0 can't be edited here, and the months added say the same (#596).
	 */
	const unseen = all.filter(
		(s) =>
			list.every(({ id }) => id !== s.id) &&
			!(s.id === TODAY && noPay(details)),
	);
	const lines = [...list, ...unseen].sort((a, b) => a.from - b.from);
	const least = yearFacts(year).minimumWage;
	/** Paid, below the minimum wage. That's for basic pay, so other pay doesn't lift one over it (#596). */
	const low = list.filter(
		({ pay, otherPay }) => pay < least && (pay > 0 || otherPay.length > 0),
	);
	/** Someone whose job has ended has no salary "now" (#593). */
	const own = oldSalary
		? "before"
		: changes.unpaid.length > 0
			? "onSalary"
			: "today";
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{LIST.heading(year)}
				</h2>
				<p className="text-body">{link ? LIST.introLink : LIST.intro}</p>
				{list.length > 1 ? <YearBlocks list={list} /> : null}
				<ul aria-labelledby={headingId} className="flex flex-col">
					{lines.map((line) => {
						const { id, from, to, pay, moved, otherPay } = line;
						const at = list.indexOf(line);
						// `stretches` gives another employer's one amount an id below 0.
						const extra = otherPay.find((each) => each.id < 0);
						const entry = entries.filter(isMonths).find((e) => e.id === id);
						/** Today's RM0 with other pay beside it is paid (#596). */
						const none = pay === 0 && (id !== TODAY || otherPay.length === 0);
						const kind = LIST.kind[none ? "unpaid" : (entry?.type ?? own)];
						/** A salary that goes on after months without pay has a line for each run (#593). */
						const again = list.some((run) => run.id === id && run.from < from);
						return (
							<li
								key={`${id}-${from}`}
								className={ROW}
								data-change={entry?.type ?? "today"}
							>
								<span
									aria-hidden="true"
									data-slot="year-shade"
									className={`my-2.5 w-1.5 shrink-0 self-stretch rounded-bar ${at < 0 ? "" : shade(at, list.length)}`}
								/>
								<div className="flex min-w-0 flex-[1_1_9rem] flex-col items-start">
									{entry ? (
										<Button
											id={again ? undefined : editId(id)}
											variant="tertiary"
											aria-label={LIST.editLabel(kind, from, to)}
											className="max-w-full min-w-11 justify-start px-0 text-start wrap-anywhere"
											onPress={() => onEdit(entry)}
										>
											{kind}
										</Button>
									) : (
										<span className="flex min-h-11 items-center text-body font-medium">
											{kind}
										</span>
									)}
									<span className="pb-2 text-small text-content-secondary">
										{LIST.when(from, to)}
										{at < 0 ? `. ${LIST.unpaidMonths}` : null}{" "}
										{moved && at >= 0 ? (
											<span className="block">{LIST.newEmployer}</span>
										) : null}
										{low.includes(line) ? (
											<span className="block">{LIST.belowMinimum(least)}</span>
										) : null}
										{extra ? (
											<span className="block">{LIST.extra(extra.amount)}</span>
										) : null}
									</span>
								</div>
								<span
									className={AMOUNT}
									data-figure="salary-then"
									data-sen={pay}
								>
									{formatRinggit(pay)}
								</span>
							</li>
						);
					})}
				</ul>
				{low.length > 0 ? (
					<p className="text-small text-content-secondary">
						{LIST.minimumWage}
					</p>
				) : null}
				{oldSalary || all.some(({ id }) => id === TODAY) ? null : (
					<p className="text-small text-content-secondary">
						{LIST.todayUnused(details.salary, year)}
					</p>
				)}
				<OtherLines {...{ details, entries, list, months, year, onEdit }} />
				{full ? (
					<p
						id={FULL_ID}
						tabIndex={-1}
						className="text-small text-content-secondary outline-none"
					>
						{LIST.full(CHANGES_MAX)}
					</p>
				) : (
					<Button
						id={ADD_ID}
						className="self-start print:hidden"
						onPress={onAdd}
					>
						{LIST.add}
					</Button>
				)}
				<p>
					<Link
						href={href(`/salary${EDIT_HASH}`)}
						className="min-h-11 items-center"
					>
						{LIST.toSalary}
					</Link>
				</p>
				{blocked || (entries.length > 0 && !link) ? (
					<p className="border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary">
						{blocked ? LIST.blocked : LIST.saved}
					</p>
				) : null}
				{canReset ? (
					<InlineConfirm
						question={LIST.resetConfirm}
						yes={LIST.resetYes}
						keep={LIST.resetKeep}
						onYes={onReset}
						trigger={(ask) => (
							<Button
								variant="tertiary"
								className="max-w-full self-start px-0 text-start"
								{...ask}
							>
								{LIST.reset}
							</Button>
						)}
					/>
				) : null}
			</Card>
		</section>
	);
}

/** Salary's other pay, then what was added for some months or for one (#581, #582). */
function OtherLines({
	details,
	entries,
	list,
	months,
	year,
	onEdit,
}: {
	details: Details;
	entries: readonly Entry[];
	list: readonly Stretch[];
	months: readonly Payslip[];
	year: Year;
	onEdit: (entry: Entry) => void;
}) {
	const { LIST } = useWords(PAY_CHANGES_WORDS);
	const { otherPayName } = useWords(SALARY_WORDS);
	const headingId = useId();
	const { otherPay } = details;
	const parts = entries.filter((entry) => entry.type === "part");
	const once = entries
		.filter((entry) => entry.type === "once")
		.sort((a, b) => a.month - b.month);
	if (otherPay.length + parts.length + once.length === 0) return null;
	return (
		<section aria-labelledby={headingId}>
			<h3 id={headingId} className="text-body font-semibold">
				{LIST.otherPay}
			</h3>
			<ul className="flex flex-col">
				{otherPay.map((pay) => {
					const start = entries.find(
						(entry) => entry.type === "start" && entry.item === pay.id,
					);
					const from = start?.type === "start" ? start.from : 1;
					return (
						<Line
							key={`salary-${pay.id}`}
							name={otherPayName(pay)}
							amount={pay.amount}
							edit={start && { entry: start, from, to: 12, onEdit }}
						>
							{LIST.onSalary(runsOf(pay.id, list, from))}
						</Line>
					);
				})}
				{parts.map((entry) => (
					<Line
						key={entry.id}
						name={otherPayName(entry.item)}
						amount={entry.item.amount}
						edit={{ entry, from: entry.from, to: entry.to, onEdit }}
					>
						{LIST.when(entry.from, entry.to)}
						{months.slice(entry.from - 1, entry.to).some(({ pay }) => pay === 0)
							? `. ${LIST.unpaidMonths}`
							: null}
					</Line>
				))}
				{once.map((entry) => (
					<Line
						key={entry.id}
						name={LIST.once[entry.kind]}
						amount={entry.amount}
						edit={{ entry, from: entry.month, to: entry.month, onEdit }}
					>
						{isUnpaid(entry.month, entries, details)
							? `${LIST.inMonth(entry.month, 0)}. ${LIST.unpaidMonth}`
							: LIST.inMonth(
									entry.month,
									otherPay.find(({ kind }) => kind === entry.kind)?.amount ?? 0,
								)}
					</Line>
				))}
			</ul>
			{limitsPassed(months, year).map((limit) => (
				<p key={limit.kind} className="text-small text-content-secondary">
					{LIST.limit(limit, year)}
				</p>
			))}
		</section>
	);
}

/** One line of other pay: its name is a button when it can be edited here. */
function Line({
	name,
	amount,
	edit,
	children,
}: {
	name: string;
	amount: Sen;
	edit?: {
		entry: Entry;
		from: number;
		to: number;
		onEdit: (entry: Entry) => void;
	};
	children: ReactNode;
}) {
	const { LIST } = useWords(PAY_CHANGES_WORDS);
	return (
		<li className={ROW} data-change={edit?.entry.type ?? "salary-pay"}>
			<div className="flex min-w-0 flex-[1_1_9rem] flex-col items-start">
				{edit ? (
					<Button
						id={editId(edit.entry.id)}
						variant="tertiary"
						aria-label={`${LIST.editLabel(name, edit.from, edit.to)}, ${formatRinggit(amount)}`}
						className="max-w-full min-w-11 justify-start px-0 text-start wrap-anywhere"
						onPress={() => edit.onEdit(edit.entry)}
					>
						{name}
					</Button>
				) : (
					<span className="flex min-h-11 max-w-full items-center text-body font-medium wrap-anywhere">
						{name}
					</span>
				)}
				<span className="pb-2 text-small text-content-secondary">
					{children}
				</span>
			</div>
			<span className={AMOUNT} data-sen={amount}>
				{formatRinggit(amount)}
			</span>
		</li>
	);
}

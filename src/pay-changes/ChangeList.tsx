import { useId } from "react";
import type { Details, Year } from "#/breakdown";
import { Button, Card, formatRinggit, Link } from "#/design-system";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { type Entry, SALARY_CHANGES_MAX } from "./storage";
import { PAY_CHANGES_WORDS } from "./words";
import { shade, YearBlocks } from "./YearBlocks";
import { type Stretch, TODAY } from "./year";

export const ADD_ID = "pay-change-add";
export const FULL_ID = "pay-change-full";
export const editId = (id: number) => `pay-change-${id}-edit`;

const ROW =
	"flex flex-wrap items-start gap-x-3 border-t border-line-neutral py-1 first:border-t-0";
const AMOUNT = "ms-auto min-w-0 py-2.5 tabular-nums wrap-anywhere";

/** The year's salaries in date order, with Salary's own among them, and what can be done (#578). */
export function ChangeList({
	details,
	entries,
	list,
	year,
	full,
	blocked,
	canReset,
	onAdd,
	onEdit,
	onReset,
}: {
	details: Details;
	entries: readonly Entry[];
	/** The entries and today's salary, each with its months. */
	list: readonly Stretch[];
	year: Year;
	full: boolean;
	blocked: boolean;
	/** There's something to clear, a change this build can't show included. */
	canReset: boolean;
	onAdd: () => void;
	onEdit: (entry: Entry) => void;
	onReset: () => void;
}) {
	const { LIST } = useWords(PAY_CHANGES_WORDS);
	const { otherPayName } = useWords(SALARY_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const otherId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{LIST.heading(year)}
				</h2>
				<p className="text-body">{LIST.intro}</p>
				{list.length > 1 ? <YearBlocks list={list} /> : null}
				<ul aria-labelledby={headingId} className="flex flex-col">
					{list.map(({ id, from, to, pay }, at) => {
						const entry = entries.find((each) => each.id === id);
						const kind =
							pay === 0
								? LIST.kind.none
								: LIST.kind[id === TODAY || !entry ? "today" : entry.type];
						return (
							<li key={id} className={ROW} data-change={entry?.type ?? "today"}>
								<span
									aria-hidden="true"
									className={`my-2.5 w-1.5 shrink-0 self-stretch rounded-bar ${shade(at, list.length)}`}
								/>
								<div className="flex min-w-0 flex-[1_1_9rem] flex-col items-start">
									{entry ? (
										<Button
											id={editId(id)}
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
				{list.some(({ id }) => id === TODAY) ? null : (
					<p className="text-small text-content-secondary">
						{LIST.todayUnused(details.salary, year)}
					</p>
				)}
				{full ? (
					<p
						id={FULL_ID}
						tabIndex={-1}
						className="text-small text-content-secondary outline-none"
					>
						{LIST.full(SALARY_CHANGES_MAX)}
					</p>
				) : (
					<Button id={ADD_ID} className="self-start" onPress={onAdd}>
						{LIST.add}
					</Button>
				)}
				{details.otherPay.length > 0 ? (
					<section aria-labelledby={otherId}>
						<h3 id={otherId} className="text-body font-semibold">
							{LIST.otherPay}
						</h3>
						<ul className="flex flex-col">
							{details.otherPay.map((pay) => (
								<li key={pay.id} className={ROW}>
									<span className="min-w-0 flex-[1_1_9rem] py-2.5 wrap-anywhere">
										{otherPayName(pay)}
									</span>
									<span className={AMOUNT}>{formatRinggit(pay.amount)}</span>
								</li>
							))}
						</ul>
					</section>
				) : null}
				<p>
					<Link
						href={href(`/salary${EDIT_HASH}`)}
						className="min-h-11 items-center"
					>
						{LIST.toSalary}
					</Link>
				</p>
				{blocked || entries.length > 0 ? (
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

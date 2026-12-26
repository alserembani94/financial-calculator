import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { Button as RACButton } from "react-aria-components";
import type { Details, Year } from "#/breakdown";
import { Card, DataTable, Select, SelectItem, tv } from "#/design-system";
import { focusRing } from "#/design-system/lib/styles";
import { SALARY_WORDS } from "#/salary/words";
import { useWords } from "#/site/page-language";
import type { Month } from "./changes";
import {
	amountOf,
	changesByMonth,
	fullYear,
	type Pair,
	pairAround,
	ROWS,
	type Row,
	reasonFor,
} from "./months";
import { PAY_CHANGES_WORDS } from "./words";
import type { YearWorked } from "./year";

const jump = /* @__PURE__ */ tv({
	extend: focusRing,
	base: "min-h-11 cursor-pointer rounded-control border px-3 py-1.5 text-start text-small",
	variants: {
		on: {
			true: "border-interactive-primary bg-interactive-subtle font-semibold",
			false: "border-line-strong data-hovered:bg-surface-neutral",
		},
	},
});

const rowButton = /* @__PURE__ */ tv({
	extend: focusRing,
	base: "group flex min-h-11 cursor-pointer items-center gap-1 rounded-control text-start font-medium text-interactive-primary",
});

/** The rows with a scheme's short name: Salary's full one shows once the row is open. */
const NAMED = { epf: true, socso: true, eis: true, pcb: true } as const;

/** Two months' payslips next to each other, each row opening to say why it changed (#578, #579). */
export function SideBySide({
	worked,
	pair,
	details,
	options,
	onPair,
}: {
	worked: YearWorked;
	pair: Pair;
	details: Details;
	options: { year: Year; skbbk: boolean };
	onPair: (pair: Pair) => void;
}) {
	const { COMPARE } = useWords(PAY_CHANGES_WORDS);
	const { BREAKDOWN } = useWords(SALARY_WORDS);
	const headingId = useId();
	const [open, setOpen] = useState<Row | null>(null);
	const { months } = worked;
	const a = months[pair.first - 1];
	const b = months[pair.second - 1];
	const changes = changesByMonth(worked.steps);
	const whole = fullYear(worked, b, details, options);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{COMPARE.heading(pair.first, pair.second)}
				</h2>
				{changes.length > 1 ? (
					// biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form's fields; these are buttons.
					<div
						role="group"
						aria-label={COMPARE.jump}
						className="flex flex-wrap gap-2"
					>
						{changes.map(({ month, changes }) => {
							const to = pairAround(months, month);
							const on = to.first === pair.first && to.second === pair.second;
							return (
								<RACButton
									key={month}
									aria-pressed={on}
									className={jump({ on })}
									onPress={() => onPair(to)}
								>
									{COMPARE.change(changes, month)}
								</RACButton>
							);
						})}
					</div>
				) : null}
				<div className="flex flex-wrap gap-3">
					<MonthPicker
						label={COMPARE.first}
						value={pair.first}
						other={pair.second}
						onChange={(first) => onPair({ ...pair, first })}
					/>
					<MonthPicker
						label={COMPARE.second}
						value={pair.second}
						other={pair.first}
						onChange={(second) => onPair({ ...pair, second })}
					/>
				</div>
				<p className="text-small text-content-secondary">{COMPARE.note}</p>
				<DataTable
					caption={COMPARE.heading(pair.first, pair.second)}
					layout="compact"
					rowHeader="figure"
					columns={[
						{ id: "figure", label: COMPARE.column.figure, hideLabel: true },
						{
							id: "first",
							label: COMPARE.shortMonth(pair.first),
							align: "end",
						},
						{
							id: "second",
							label: COMPARE.shortMonth(pair.second),
							align: "end",
						},
						{ id: "change", label: COMPARE.column.change, align: "end" },
					]}
					groups={[
						{
							id: "rows",
							rows: ROWS.map((row) => {
								const [then, now] = [amountOf(row, a), amountOf(row, b)];
								const weight = row === "takeHome" ? "font-semibold" : "";
								return {
									id: row,
									cells: {
										figure: (
											<RACButton
												aria-expanded={open === row}
												className={rowButton()}
												onPress={() => setOpen(open === row ? null : row)}
											>
												<span className={weight}>
													{COMPARE.row[row]}{" "}
													{row === "intoEpf" ? (
														<span className="block text-caption font-normal text-content-secondary">
															{COMPARE.withEmployer}
														</span>
													) : null}
												</span>
												<ChevronDown
													aria-hidden="true"
													className="size-4 shrink-0 group-aria-expanded:rotate-180"
												/>
											</RACButton>
										),
										first: (
											<span className={weight} data-sen={then}>
												{COMPARE.bare(then)}
											</span>
										),
										second: (
											<span className={weight} data-sen={now}>
												{COMPARE.bare(now)}
											</span>
										),
										change: (
											<span className={weight} data-sen={now - then}>
												{COMPARE.difference(now - then)}
											</span>
										),
									},
									open:
										open === row ? (
											<p className="text-small text-content-secondary">
												{row in NAMED ? (
													<span className="block font-medium">
														{BREAKDOWN.rows[row as keyof typeof NAMED]}
													</span>
												) : null}
												{COMPARE.reason(
													row,
													reasonFor(row, a, b, {
														age: details.age,
														year: options.year,
													}),
													pair.first,
													pair.second,
												)}
											</p>
										) : undefined,
								};
							}),
						},
					]}
				/>
				{whole ? (
					<p className="text-body" data-note="full-year">
						{COMPARE.fullYear(
							whole.pcb,
							whole.takeHome,
							whole.pcb > b.pcb,
							options.year,
						)}
					</p>
				) : null}
			</Card>
		</section>
	);
}

function MonthPicker({
	label,
	value,
	other,
	onChange,
}: {
	label: string;
	value: Month;
	/** The month on the other side, which can't be picked here too. */
	other: Month;
	onChange: (month: Month) => void;
}) {
	const { COMPARE, SHEET } = useWords(PAY_CHANGES_WORDS);
	return (
		<Select
			label={label}
			placeholder={SHEET.choose}
			className="min-w-0 flex-[1_1_8rem]"
			selectedKey={String(value)}
			disabledKeys={[String(other)]}
			onSelectionChange={(key) => onChange(Number(key))}
		>
			{Array.from({ length: 12 }, (_, i) => (
				<SelectItem key={COMPARE.monthName(i + 1)} id={String(i + 1)}>
					{COMPARE.monthName(i + 1)}
				</SelectItem>
			))}
		</Select>
	);
}

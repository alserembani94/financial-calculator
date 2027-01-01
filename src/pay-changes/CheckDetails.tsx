import { useEffect, useId, useState } from "react";
import { flushSync } from "react-dom";
import type { Details, Year } from "#/breakdown";
import {
	AmountRow,
	DataTable,
	Disclosure,
	formatRinggit,
	Select,
	SelectItem,
} from "#/design-system";
import { useWords } from "#/site/page-language";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import { yearFigures } from "#/tax/figures";
import { isZakatEntry } from "#/tax/storage";
import type { PayChanges } from "./changes";
import { samePayslips } from "./months";
import { type ReliefsRead, settle } from "./settle";
import { PAY_CHANGES_WORDS } from "./words";
import { totals, type YearWorked } from "./year";

/** LINDUNG 24 Jam's first month, in 2026 (docs/research/socso.md). */
const LINDUNG = { year: 2026, from: 6 };

const HEADING = "text-body font-semibold text-content-primary";
const COLUMNS = ["pay", "epf", "socso", "eis", "pcb", "takeHome"] as const;

/**
 * "Check the details", closed (#584): what a person sets beside their own payslips. The year's
 * refund or tax left to pay, each different payslip, the year to date, and why a payslip can differ.
 */
export function CheckDetails({
	worked,
	details,
	changes,
	options,
	reliefs,
	zakat,
}: {
	worked: YearWorked;
	details: Details;
	changes: PayChanges;
	options: { year: Year; skbbk: boolean };
	reliefs: ReliefsRead;
	/** Salary takes zakat from pay, which Tax relief counts too. */
	zakat: boolean;
}) {
	const { CHECK } = useWords(PAY_CHANGES_WORDS);
	const [open, setOpen] = useState(false);
	// Paper has nothing to press, so a print holds the details whether or not they're open (#586). The
	// browser takes the page as it stands when `beforeprint` ends, hence `flushSync`.
	const [printing, setPrinting] = useState(false);
	useEffect(() => {
		const start = () => flushSync(() => setPrinting(true));
		const end = () => setPrinting(false);
		window.addEventListener("beforeprint", start);
		window.addEventListener("afterprint", end);
		return () => {
			window.removeEventListener("beforeprint", start);
			window.removeEventListener("afterprint", end);
		};
	}, []);
	const shown = open || printing;
	return (
		<Disclosure
			title={CHECK.title}
			level={2}
			isExpanded={shown}
			onExpandedChange={setOpen}
		>
			{/* Only while open: a closed panel's links and lists would be hidden but focusable to some
			    browsers (axe's aria-hidden-focus). */}
			{shown ? (
				<div className="flex flex-col gap-8 pt-2">
					<Settlement {...{ details, changes, options, reliefs, zakat }} />
					<Payslips worked={worked} options={options} />
					<YearToDate worked={worked} />
					<section className="flex flex-col gap-2">
						<h3 className={HEADING}>{CHECK.differs.title}</h3>
						<ul className="flex list-disc flex-col gap-1 ps-5">
							{CHECK.differs.reasons.map((reason) => (
								<li key={reason}>{reason}</li>
							))}
						</ul>
					</section>
				</div>
			) : null}
		</Disclosure>
	);
}

/** The refund or the tax left to pay, with the reliefs saved for the year on Tax relief. */
function Settlement({
	details,
	changes,
	options,
	reliefs,
	zakat,
}: {
	details: Details;
	changes: PayChanges;
	options: { year: Year; skbbk: boolean };
	reliefs: ReliefsRead;
	/** Salary takes zakat from pay, which Tax relief counts too. */
	zakat: boolean;
}) {
	const { CHECK } = useWords(PAY_CHANGES_WORDS);
	const { year } = options;
	const figures = yearFigures({
		...reliefs,
		year,
		salary: null,
		salaryPaid: null,
		earlier: year < new Date().getFullYear(),
	});
	const { pcb, tax, back, reliefsInPcb } = settle(
		details,
		changes,
		options,
		figures,
	);
	const added = figures.counting.length > 0;
	return (
		<section className="flex flex-col gap-2">
			<h3 className={HEADING}>{CHECK.settled.title(back, year)}</h3>
			<div className="divide-y divide-line-neutral">
				<AmountRow
					breakable
					title={CHECK.settled.pcb}
					basis={reliefsInPcb ? CHECK.settled.pcbWith[reliefsInPcb] : undefined}
					amount={pcb}
					figure="year-pcb"
				/>
				<AmountRow
					breakable
					title={CHECK.settled.tax}
					basis={
						added
							? CHECK.settled.withReliefs(year)
							: CHECK.settled.noReliefs(year)
					}
					amount={tax}
					figure="year-tax"
				/>
				<AmountRow
					breakable
					title={CHECK.settled.result(back)}
					amount={Math.abs(back)}
					// No fill of its own on the details' fill, where the quiet "RM" would be too faint in dark.
					emphasis="result"
					figure={back < 0 ? "left-to-pay" : "refund"}
				/>
			</div>
			<p>{CHECK.settled.estimate}</p>
			<p>{CHECK.settled.sameAllYear}</p>
			{zakat ||
			reliefs.lines.some(({ purpose }) => purpose === "zakat") ||
			figures.entries.some(isZakatEntry) ? (
				<p>{CHECK.settled.noZakat}</p>
			) : null}
			<ToolLinkLine page="tax-relief" sentence={CHECK.settled.edit} />
		</section>
	);
}

/** Each different payslip once, with the months that have it. */
function Payslips({
	worked: { months },
	options: { year, skbbk },
}: {
	worked: YearWorked;
	options: { year: Year; skbbk: boolean };
}) {
	const { CHECK, COMPARE } = useWords(PAY_CHANGES_WORDS);
	const groups = samePayslips(months);
	const beforeLindung =
		skbbk &&
		year === LINDUNG.year &&
		months.some(({ month, pay }) => month < LINDUNG.from && pay > 0);
	return (
		<section className="flex flex-col gap-2">
			<h3 className={HEADING}>{CHECK.payslips.title}</h3>
			<DataTable
				caption={CHECK.payslips.title}
				layout="stacked"
				className="max-w-md"
				rowHeader="months"
				columns={[
					{ id: "months", label: CHECK.payslips.months, hideLabel: true },
					...COLUMNS.map((id) => ({
						id,
						label: COMPARE.row[id],
						align: "end" as const,
					})),
				]}
				groups={[
					{
						id: "payslips",
						rows: groups.map(({ from, to, slip }) => ({
							id: String(from),
							cells: {
								months: (
									<span className="font-semibold text-content-primary">
										{CHECK.payslips.when(from, to)}
									</span>
								),
								...Object.fromEntries(
									COLUMNS.map((id) => [
										id,
										<span
											key={id}
											className="text-content-primary"
											data-sen={slip[id]}
										>
											{formatRinggit(slip[id])}
										</span>,
									]),
								),
							},
						})),
					},
				]}
			/>
			{isRounded(groups) ? <p>{CHECK.payslips.rounding}</p> : null}
			{beforeLindung ? <p>{CHECK.payslips.lindung}</p> : null}
		</section>
	);
}

/** Whether two breakdowns differ only by a few sen of PCB, which would look like a mistake. */
const isRounded = (groups: ReturnType<typeof samePayslips>) =>
	groups.some(({ slip: a }, at) =>
		groups
			.slice(at + 1)
			.some(
				({ slip: b }) =>
					a.pay === b.pay &&
					a.bonus === b.bonus &&
					a.epf === b.epf &&
					a.pcb !== b.pcb &&
					Math.abs(a.pcb - b.pcb) <= 10,
			),
	);

/** The totals a payslip prints as "YTD", up to a month. */
function YearToDate({ worked: { months } }: { worked: YearWorked }) {
	const { CHECK, COMPARE, SHEET } = useWords(PAY_CHANGES_WORDS);
	const headingId = useId();
	const [upTo, setUpTo] = useState(12);
	const sum = totals(months.slice(0, upTo));
	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-2">
			<h3 id={headingId} className={HEADING}>
				{CHECK.toDate.title}
			</h3>
			<Select
				label={CHECK.toDate.upTo}
				placeholder={SHEET.choose}
				className="max-w-xs"
				selectedKey={String(upTo)}
				onSelectionChange={(key) => setUpTo(Number(key))}
			>
				{months.map(({ month }) => (
					<SelectItem key={month} id={String(month)}>
						{COMPARE.monthName(month)}
					</SelectItem>
				))}
			</Select>
			<ul className="divide-y divide-line-neutral">
				{(["pay", "epf", "socso", "eis", "pcb"] as const).map((row) => (
					<AmountRow
						breakable
						key={row}
						as="li"
						title={COMPARE.row[row]}
						amount={sum[row]}
						figure={`to-date-${row}`}
					/>
				))}
			</ul>
		</section>
	);
}

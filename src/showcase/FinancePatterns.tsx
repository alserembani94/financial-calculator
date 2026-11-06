// Showcase only: the finance patterns with real figures. Breakdowns come from the
// reference calculator in tests/reference (age 28, single, 2026 rules); the
// savings and commitments figures are samples.

import { type ReactNode, useState } from "react";
import {
	AmountRow,
	AmountTable,
	BenchmarkScale,
	BreakdownBar,
	formatRinggit,
	MeasureCard,
	MoneyField,
	Radio,
	RadioGroup,
	ResultFigure,
	type Sen,
	Signal,
	SourceNote,
	TermHint,
} from "#/design-system";

interface Breakdown {
	gross: Sen;
	epf: Sen;
	socso: Sen;
	eis: Sen;
	pcb: Sen;
	takeHome: Sen;
	employer: { epf: Sen; socso: Sen; eis: Sen };
}

const breakdowns: Record<"4000" | "5000" | "9000", Breakdown> = {
	"4000": {
		gross: 400000,
		epf: 44000,
		socso: 4940,
		eis: 790,
		pcb: 1667,
		takeHome: 348603,
		employer: { epf: 52000, socso: 6915, eis: 790 },
	},
	"5000": {
		gross: 500000,
		epf: 55000,
		socso: 6190,
		eis: 990,
		pcb: 11000,
		takeHome: 426820,
		employer: { epf: 65000, socso: 8665, eis: 990 },
	},
	"9000": {
		gross: 900000,
		epf: 99000,
		socso: 7440,
		eis: 1190,
		pcb: 70417,
		takeHome: 721953,
		employer: { epf: 108000, socso: 10415, eis: 1190 },
	},
};

const epfBasicAt30 = 2630000;
const balances = { lower: 2450000, higher: 3100000 } as const;

function Block({
	title,
	note,
	children,
}: {
	title: string;
	note: string;
	children: ReactNode;
}) {
	return (
		<div className="flex min-w-0 flex-col gap-4">
			<div>
				<h3 className="text-title-sm">{title}</h3>
				<p className="mt-1 max-w-2xl text-small text-content-secondary">
					{note}
				</p>
			</div>
			{children}
		</div>
	);
}

function SalaryPatterns() {
	const [salary, setSalary] = useState<keyof typeof breakdowns>("5000");
	const [typed, setTyped] = useState<Sen | null>(500000);
	const b = breakdowns[salary];
	const deductions = b.epf + b.socso + b.eis + b.pcb;
	const employerTotal = b.employer.epf + b.employer.socso + b.employer.eis;

	return (
		<Block
			title="Salary: ResultFigure, BreakdownBar, AmountRow, TermHint, AmountTable, SourceNote"
			note="Switch the salary to see the motion: only the changed digits nudge, and the segments resize in place. Real 2026 figures, age 28, single."
		>
			<div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
				<div className="flex flex-col gap-6 self-start rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
					<RadioGroup
						label="Sample salary"
						variant="segmented"
						value={salary}
						onChange={(v) => setSalary(v as keyof typeof breakdowns)}
					>
						<Radio value="4000">RM 4,000</Radio>
						<Radio value="5000">RM 5,000</Radio>
						<Radio value="9000">RM 9,000</Radio>
					</RadioGroup>
					<MoneyField
						label="MoneyField"
						description={`Whole sen reach the app: ${typed === null ? "empty" : `${typed} sen`}.`}
						value={typed}
						onChange={setTyped}
					/>
				</div>
				<div className="flex flex-col gap-6">
					<ResultFigure
						label="Your take-home pay"
						amount={b.takeHome}
						context={`a month, from a gross salary of ${formatRinggit(b.gross)}`}
					/>
					<BreakdownBar
						caption={`Where your ${formatRinggit(b.gross)} goes`}
						segments={[
							{ series: "takehome", label: "Take-home", amount: b.takeHome },
							{ series: "epf", label: "EPF", amount: b.epf },
							{ series: "socso", label: "SOCSO", amount: b.socso },
							{ series: "eis", label: "EIS", amount: b.eis },
							{ series: "pcb", label: "PCB", amount: b.pcb },
						]}
					/>
					<div className="flex flex-col">
						<AmountRow
							title="Gross salary"
							basis="Before deductions, without allowances"
							amount={b.gross}
						/>
						<h4 className="mt-3 border-t border-line-neutral pt-4 text-small font-semibold text-content-secondary">
							Deductions
						</h4>
						<div className="divide-y divide-line-neutral">
							<AmountRow
								title="Employees Provident Fund (EPF)"
								basis={`11% of ${formatRinggit(b.gross)}`}
								amount={b.epf}
							/>
							<AmountRow
								title="Social security (SOCSO)"
								basis="From PERKESO's table, including LINDUNG 24 Jam"
								amount={b.socso}
							/>
							<AmountRow
								title="Employment Insurance (EIS)"
								basis="From PERKESO's EIS table"
								amount={b.eis}
								hint={
									<TermHint
										label="What is EIS?"
										title="Employment Insurance (EIS)"
									>
										Temporary income and help finding work if you lose your job.
										You and your employer each pay about 0.2% of your wages, up
										to a wage of RM 6,000.
									</TermHint>
								}
							/>
							<AmountRow
								title="Income tax (PCB)"
								basis="Your estimated yearly tax, spread over 12 months"
								amount={b.pcb}
							/>
						</div>
						<AmountRow
							title="Total deductions"
							amount={deductions}
							emphasis="total"
							className="mt-1"
						/>
						<AmountRow
							title="Take-home"
							amount={b.takeHome}
							emphasis="result"
							className="px-4"
						/>
					</div>
					<AmountTable
						caption="What you and your employer pay each month"
						rowHeader="Scheme"
						columns={[
							{ id: "you", label: "You pay" },
							{ id: "employer", label: "Your employer pays" },
						]}
						rows={[
							{
								id: "epf",
								label: "EPF",
								amounts: { you: b.epf, employer: b.employer.epf },
							},
							{
								id: "socso",
								label: "SOCSO",
								amounts: { you: b.socso, employer: b.employer.socso },
							},
							{
								id: "eis",
								label: "EIS",
								amounts: { you: b.eis, employer: b.employer.eis },
							},
						]}
						total={{
							id: "total",
							label: "Total",
							amounts: {
								you: b.epf + b.socso + b.eis,
								employer: employerTotal,
							},
						}}
					/>
					<SourceNote
						publisher="EPF, PERKESO and LHDN"
						title="2026 rules"
						checkedOn="2026-11-06"
					/>
				</div>
			</div>
		</Block>
	);
}

function MapPatterns() {
	const [balance, setBalance] = useState<keyof typeof balances>("lower");
	const epf = balances[balance];
	const below = epf < epfBasicAt30;

	return (
		<Block
			title="Your map: MeasureCard, Signal, BenchmarkScale"
			note="Switch the sample EPF balance: the marker slides on the gentle spring and the signal changes side. One signal per measure, no overall score. Savings and commitments are samples."
		>
			<RadioGroup
				label="Sample EPF balance"
				variant="segmented"
				value={balance}
				onChange={(v) => setBalance(v as keyof typeof balances)}
				className="max-w-md"
			>
				<Radio value="lower">RM 24,500</Radio>
				<Radio value="higher">RM 31,000</Radio>
			</RadioGroup>
			<div className="grid gap-4 md:grid-cols-2">
				<MeasureCard
					title="EPF savings"
					value={formatRinggit(epf)}
					context="At age 30"
					signal={{
						tone: below ? "concern" : "clear",
						label: below
							? "Below EPF's Basic Savings for age 30"
							: "Above EPF's Basic Savings for age 30",
					}}
					scale={
						<BenchmarkScale
							min={0}
							max={4000000}
							value={epf}
							benchmark={epfBasicAt30}
							concernSide="below"
							valueLabel={`You: ${formatRinggit(epf, { whole: true })}`}
							benchmarkLabel={`Basic Savings: ${formatRinggit(epfBasicAt30, { whole: true })}`}
						/>
					}
					source={
						<SourceNote
							publisher="EPF"
							title="Basic Savings by age, 2026"
							checkedOn="2026-11-06"
						/>
					}
				/>
				<MeasureCard
					title="Debt service ratio"
					value="26.9%"
					context="RM 1,150.00 of commitments a month, out of RM 4,268.20 take-home"
					signal={{
						tone: "clear",
						label: "Below BNM's 60% high-leverage marker",
					}}
					scale={
						<BenchmarkScale
							min={0}
							max={100}
							value={26.9}
							benchmark={60}
							concernSide="above"
							valueLabel="You: 26.9%"
							benchmarkLabel="BNM marker: 60%"
						/>
					}
					source={
						<SourceNote
							publisher="Bank Negara Malaysia"
							title="Financial Stability Review"
						/>
					}
				/>
				<MeasureCard
					title="Take-home pay"
					value="RM 4,268.20"
					context="A month, after EPF, SOCSO, EIS and PCB"
					signal={{
						tone: "none",
						label: "No published benchmark to compare with",
					}}
				/>
				<div className="flex flex-col gap-3 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
					<h4 className="text-title-sm">Signal tones</h4>
					<div className="flex flex-col items-start gap-2">
						<Signal tone="concern">Below EPF's Basic Savings for age 30</Signal>
						<Signal tone="clear">Below BNM's 60% high-leverage marker</Signal>
						<Signal tone="none">No published benchmark to compare with</Signal>
					</div>
					<p className="text-small text-content-secondary">
						Concern side: amber with a diamond. Clear side: blue with a dot. No
						benchmark: grey with a dash. Never red or green.
					</p>
				</div>
			</div>
		</Block>
	);
}

export function FinancePatterns() {
	return (
		<>
			<SalaryPatterns />
			<MapPatterns />
		</>
	);
}

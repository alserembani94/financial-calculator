// Showcase only: the finance patterns with real figures. Breakdowns come from the
// calculator in src/breakdown (age 28, single, 2026 rules); the
// savings and commitments figures are samples.

import { type ReactNode, useState } from "react";
import {
	AmountRow,
	AmountTable,
	BenchmarkScale,
	BreakdownBar,
	Button,
	formatRinggit,
	MeasureCard,
	MoneyField,
	ProjectionChart,
	type ProjectionPoint,
	Radio,
	RadioGroup,
	ResultFigure,
	type Sen,
	Signal,
	SourceNote,
	TermHint,
} from "#/design-system";
import { CHART } from "#/map/wording";
import { CONTROLS } from "#/site/wording";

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

/** The states that only show in a narrow container or at the edges of the figures. */
function NarrowPatterns() {
	const [year, setYear] = useState("2026");
	return (
		<Block
			title="Narrow and edge states"
			note="A 20rem column, as on a 320px phone: the take-home shrinks to fit, a long row's amount drops under its title, the legend wraps at the ·, the table stacks, and segmented options stack. Also a RM 0.00 part (no segment, still in the legend), a share under 0.1%, content as context, the label as a heading, a figure announced when it first appears (announceFirst), a row as a list item (as li), and a row in a description list (as dl), its name the term."
		>
			<div className="flex flex-wrap gap-6">
				<div className="flex w-80 flex-col gap-6 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
					<ResultFigure
						label="Take-home a month"
						headingLevel={3}
						announceFirst
						amount={7_021_953}
						context={
							<>
								70.2% of RM 100,000.00 ·{" "}
								<Button variant="tertiary">2026 rules</Button>
							</>
						}
					/>
					<ul
						aria-label="A list of one row"
						className="divide-y divide-line-neutral"
					>
						<AmountRow
							as="li"
							title="Social Security Organisation (SOCSO), including LINDUNG 24 Jam"
							amount={10_000_000}
						/>
					</ul>
					<dl className="divide-y divide-line-neutral">
						<AmountRow
							as="dl"
							title="Employees Provident Fund (EPF)"
							basis="11% of RM 5,000.00"
							hint={<span className="text-small">What is EPF?</span>}
							amount={55_000}
						/>
					</dl>
					<BreakdownBar
						segments={[
							{ series: "takehome", label: "Take-home", amount: 7_021_953 },
							{ series: "epf", label: "EPF", amount: 1_100_000 },
							{ series: "socso", label: "SOCSO", amount: 3_715 },
							{ series: "eis", label: "EIS", amount: 0 },
							{ series: "pcb", label: "PCB", amount: 1_874_332 },
						]}
						underShare={CONTROLS.underShare}
					/>
					<AmountTable
						caption="What you and your employer pay each month"
						rowHeader="Scheme"
						columns={[
							{ id: "you", label: "You" },
							{ id: "employer", label: "Your employer" },
						]}
						rows={[
							{
								id: "epf",
								label: "EPF",
								amounts: { you: 1_100_000, employer: 1_200_000 },
							},
						]}
					/>
					<RadioGroup
						label="Financial year"
						variant="segmented"
						stackWhenNarrow
						value={year}
						onChange={setYear}
					>
						<Radio value="2025">2025</Radio>
						<Radio value="2026">2026</Radio>
						<Radio value="2024">2024 (sample)</Radio>
					</RadioGroup>
				</div>
			</div>
		</Block>
	);
}

function SalaryPatterns() {
	const [salary, setSalary] = useState<keyof typeof breakdowns>("5000");
	const [typed, setTyped] = useState<Sen | null>(500000);
	const [live, setLive] = useState<Sen | null>(500000);
	const [fed, setFed] = useState<Sen | null>(null);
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
						description={`As typed (onLiveChange): ${live === null ? "not an amount yet" : `${live} sen`}. On leaving (onChange): ${typed === null ? "empty" : `${typed} sen`}.`}
						value={typed}
						onChange={setTyped}
						onLiveChange={setLive}
					/>
					<MoneyField
						label="MoneyField, controlled by its live value"
						description={`value={sen} onLiveChange={setSen}, as the salary screen wires it: what's typed stays as typed. Now ${fed === null ? "not an amount yet" : `${fed} sen`}.`}
						value={fed}
						onLiveChange={setFed}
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
						underShare={CONTROLS.underShare}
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
										closeLabel={CONTROLS.close}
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
						sourceLabel={CONTROLS.source}
						checkedLabel={CONTROLS.checked}
						newTabLabel={CONTROLS.newTab}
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
							sourceLabel={CONTROLS.source}
							checkedLabel={CONTROLS.checked}
							newTabLabel={CONTROLS.newTab}
						/>
					}
				/>
				<MeasureCard
					title="Debt service ratio"
					value="26.9%"
					context="RM 1,150.00 of commitments a month, out of RM 4,268.20 take-home"
					signal={{
						tone: "clear",
						label: "Below BNM's 60% high-DSR line",
					}}
					scale={
						<BenchmarkScale
							min={0}
							max={100}
							value={26.9}
							benchmark={60}
							concernSide="above"
							valueLabel="26.9%"
							benchmarkLabel="BNM 60%"
							band={{ from: 30, to: 40, label: "PIDM 30% to 40%" }}
						/>
					}
					source={
						<SourceNote
							publisher="Bank Negara Malaysia"
							title="Financial Stability Review"
							sourceLabel={CONTROLS.source}
							checkedLabel={CONTROLS.checked}
							newTabLabel={CONTROLS.newTab}
						/>
					}
				/>
				<MeasureCard
					title="EPF retirement savings at 60"
					value="About RM 691,000 to RM 952,000"
					context="A projection: its range as the value, its condition as the context, and its lines as children."
					signal={{
						tone: "none",
						label:
							"Above or below EPF's Basic Savings at 60, depending on dividends",
					}}
					source={
						<SourceNote
							publisher="EPF"
							title="Retirement Income Adequacy, 2026"
							checkedOn="2026-11-05"
							sourceLabel={CONTROLS.source}
							checkedLabel={CONTROLS.checked}
							newTabLabel={CONTROLS.newTab}
						/>
					}
				>
					<p className="text-small text-content-secondary">
						The benchmark's line, and the estimate line, go under the signal.
					</p>
				</MeasureCard>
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
						<Signal tone="clear">Below BNM's 60% high-DSR line</Signal>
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

/**
 * Showcase only: hand-shaped sample paths, not the projection (#87 owns that). Each line climbs
 * from today's savings by a set step a year, a little more each year, in whole sen rounded to
 * RM1,000 as the screen shows them.
 */
function samplePath(
	age: number,
	savings: Sen,
	[low, median, high]: [Sen, Sen, Sen],
): ProjectionPoint[] {
	const at = (step: Sen, years: number) =>
		Math.round((savings + step * years * (1 + years / 30)) / 100_000) * 100_000;
	return Array.from({ length: 61 - age }, (_, years) => ({
		age: age + years,
		low: at(low, years),
		median: at(median, years),
		high: at(high, years),
	}));
}

const samples = {
	"30-5000": {
		age: 30,
		path: samplePath(30, 4_500_000, [1_080_000, 1_240_000, 1_510_000]),
	},
	"30-9000": {
		age: 30,
		path: samplePath(30, 4_500_000, [1_940_000, 2_230_000, 2_720_000]),
	},
	"52-5000": {
		age: 52,
		path: samplePath(52, 18_000_000, [1_080_000, 1_240_000, 1_510_000]),
	},
} as const;

const epfTiers = [
	{ label: "Basic RM 270k", amount: 27_000_000 },
	{ label: "Adequate RM 650k", amount: 65_000_000 },
	{ label: "Enhanced RM 1.3m", amount: 130_000_000 },
];

function SampleChart({ sample }: { sample: keyof typeof samples }) {
	const { age, path } = samples[sample];
	return (
		<ProjectionChart
			points={path}
			tiers={epfTiers}
			markAge={55}
			label={`Your EPF retirement savings from age ${age} to 60, in today's ringgit`}
			startLabel={`Now, ${age}`}
			lineLabels={{
				low: "Low dividend, 5.20%",
				median: "Median, 5.90%",
				high: "High, 6.90%",
			}}
			tableCaption="EPF retirement savings by age, in today's ringgit"
			tableColumns={CHART.table.columns}
			readerLabel={CHART.reader}
			ageLabel={CHART.age}
			reading={(reading) => CHART.reading(reading, false)}
		/>
	);
}

function ProjectionPatterns() {
	const [sample, setSample] = useState<keyof typeof samples>("30-5000");
	return (
		<Block
			title="Your map: ProjectionChart"
			note="EPF retirement savings to 60 in three dividend scenarios, against EPF's tiers. Switch the sample: from RM 5,000 to RM 9,000 the lines slide (Chromium); to age 52 the path has fewer points, so it changes at once. Hover, drag, tap or use the arrow keys, Home and End to read an age. The right-hand chart is a 20rem column, as on a 320px phone. Sample figures, not the projection."
		>
			<RadioGroup
				label="Sample"
				variant="segmented"
				stackWhenNarrow
				value={sample}
				onChange={(v) => setSample(v as keyof typeof samples)}
				className="max-w-xl"
			>
				<Radio value="30-5000">Age 30, RM 5,000</Radio>
				<Radio value="30-9000">Age 30, RM 9,000</Radio>
				<Radio value="52-5000">Age 52, RM 5,000</Radio>
			</RadioGroup>
			<div className="flex flex-wrap items-start gap-6">
				<div className="flex w-full max-w-xl flex-col gap-3 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
					<SampleChart sample={sample} />
					<p className="text-small text-content-secondary">
						Shaded: from the low to the high dividend. Line: the median. Dashed:
						EPF's tiers at 60.
					</p>
				</div>
				<div className="flex w-80 flex-col gap-3 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
					<SampleChart sample={sample} />
				</div>
			</div>
		</Block>
	);
}

export function FinancePatterns() {
	return (
		<>
			<SalaryPatterns />
			<NarrowPatterns />
			<MapPatterns />
			<ProjectionPatterns />
		</>
	);
}

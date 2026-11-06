// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// Composed mock screens: how the pieces sit together in practice.

import type { ReactNode } from "react";
import {
	Button,
	Checkbox,
	InlineAlert,
	Mark,
	NumberField,
	Select,
	SelectItem,
	Switch,
	Wordmark,
} from "#/design-system";
import { icons } from "./brand";
import { MoneyInput, TermHint } from "./controls";
import {
	BenchmarkScale,
	CommitmentList,
	MeasureCard,
	ProjectionChart,
} from "./insights";
import {
	BreakdownBar,
	BreakdownList,
	EmployerTable,
	SourceNote,
	TakeHomeHero,
	ZakatCard,
} from "./money";
import {
	dsr,
	emergencySavings,
	epfBalance,
	epfBasicAt30,
	pct,
	rm,
	takeHome,
} from "./sample";

const sections = [
	{ id: "salary", label: "Salary", icon: icons.salary },
	{ id: "commitments", label: "Commitments", icon: icons.commitments },
	{ id: "savings", label: "Savings", icon: icons.savings },
	{ id: "map", label: "Your map", icon: icons.map },
] as const;
type SectionId = (typeof sections)[number]["id"];

export const eisHint = (
	<TermHint term="EIS">
		Employment Insurance (EIS) gives you temporary income and help finding work
		if you lose your job. You and your employer each pay about 0.2% of your
		wages, up to a wage of RM 6,000.
	</TermHint>
);

export function PhoneFrame({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<figure className="flex w-full max-w-[375px] flex-col gap-3 lg:max-w-[352px]">
			<div className="relative flex h-[740px] flex-col overflow-hidden rounded-[32px] border border-line-neutral bg-surface-screen">
				{children}
			</div>
			<figcaption className="text-center text-small text-content-secondary">
				{label}
			</figcaption>
		</figure>
	);
}

function PhoneHeader({ title }: { title: string }) {
	return (
		<header className="flex items-center gap-2 border-b border-line-neutral bg-surface-screen px-4 py-3">
			<Mark size="small" />
			<h3 className="text-title-sm">{title}</h3>
		</header>
	);
}

export function BottomNav({ active }: { active: SectionId }) {
	return (
		<nav
			aria-label="Sections"
			className="border-t border-line-neutral bg-surface-elevated pb-[env(safe-area-inset-bottom)]"
		>
			<ul className="grid grid-cols-4">
				{sections.map((s) => {
					const on = s.id === active;
					return (
						<li key={s.id}>
							<a
								href={`#${s.id}`}
								aria-current={on ? "page" : undefined}
								onClick={(e) => e.preventDefault()}
								className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 text-caption ${
									on ? "text-interactive-primary" : "text-content-secondary"
								}`}
							>
								<span
									className={`grid h-7 w-12 place-items-center rounded-full ${on ? "bg-interactive-subtle" : ""}`}
								>
									{s.icon}
								</span>
								{s.label}
							</a>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}

export function TopNav({ active }: { active: SectionId }) {
	return (
		<header className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line-neutral bg-surface-screen px-6 py-3">
			<Wordmark size="small" />
			<nav aria-label="Sections">
				<ul className="flex flex-wrap gap-1">
					{sections.map((s) => {
						const on = s.id === active;
						return (
							<li key={s.id}>
								<a
									href={`#${s.id}`}
									aria-current={on ? "page" : undefined}
									onClick={(e) => e.preventDefault()}
									className={`inline-flex min-h-11 items-center rounded-control px-3 text-small font-semibold ${
										on
											? "bg-interactive-subtle text-interactive-primary"
											: "text-content-secondary hover:bg-surface-neutral hover:text-content-primary"
									}`}
								>
									{s.id === "savings" ? "Savings and investments" : s.label}
								</a>
							</li>
						);
					})}
				</ul>
			</nav>
		</header>
	);
}

export function Footer() {
	return (
		<footer className="flex flex-col gap-2 border-t border-line-neutral pt-6 text-small text-content-secondary">
			<p className="flex items-center gap-2">
				{icons.lock}
				What you enter stays on this device. Petawang doesn't send it anywhere.
			</p>
			<p>
				Petawang gives estimates based on public rules and benchmarks, to help
				you understand your money. It isn't financial advice, and it only knows
				what you enter. Check important figures with the official source.
			</p>
		</footer>
	);
}

function DetailsForm() {
	return (
		<div className="flex flex-col gap-5">
			<MoneyInput
				label="Monthly salary"
				initial="5,000.00"
				helper="Before deductions, without any allowances, overtime or bonus."
			/>
			<NumberField label="Age" defaultValue={28} minValue={16} maxValue={100} />
			<Select label="Marital status" defaultSelectedKey="single">
				<SelectItem id="single">Single</SelectItem>
				<SelectItem id="married-spouse-not-working">
					Married, spouse not working
				</SelectItem>
				<SelectItem id="married-spouse-working">
					Married, spouse working
				</SelectItem>
				<SelectItem id="divorced-or-widowed">Divorced or widowed</SelectItem>
			</Select>
			<NumberField
				label="Children under 18"
				showStepper
				defaultValue={0}
				minValue={0}
				maxValue={20}
			/>
			<Switch
				defaultSelected
				description="SOCSO's 24-hour cover (SKBBK). It's on unless you've opted out."
			>
				Include LINDUNG 24 Jam
			</Switch>
			<Checkbox description="Information only. It isn't taken from the breakdown.">
				Show zakat on income
			</Checkbox>
		</div>
	);
}

export function SalaryDetailsPhone() {
	return (
		<PhoneFrame label="Phone · salary details, with the action pinned to the bottom">
			<PhoneHeader title="Salary" />
			<div className="flex-1 overflow-y-auto px-4 py-6">
				<h4 className="text-title-md">Your details</h4>
				<p className="mt-1 mb-6 text-small text-content-secondary">
					Using 2026 rules.
				</p>
				<DetailsForm />
			</div>
			<div className="border-t border-line-neutral bg-surface-screen p-4">
				<Button className="w-full">See your breakdown</Button>
			</div>
			<BottomNav active="salary" />
		</PhoneFrame>
	);
}

export function SalaryResultPhone() {
	return (
		<PhoneFrame label="Phone · the breakdown, one dominant result">
			<PhoneHeader title="Salary" />
			<div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-6 *:shrink-0">
				<TakeHomeHero />
				<BreakdownBar />
				<BreakdownList hints={{ eis: eisHint }} />
				<SourceNote>
					Using 2026 rules from EPF, PERKESO and LHDN. Checked 6 November 2026.
				</SourceNote>
				<Button variant="secondary" className="w-full">
					Change your details
				</Button>
			</div>
			<BottomNav active="salary" />
		</PhoneFrame>
	);
}

export function MapPhone() {
	return (
		<PhoneFrame label="Phone · your map, one signal per measure and no overall rating">
			<PhoneHeader title="Your map" />
			<div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-6 *:shrink-0">
				<div>
					<h4 className="text-title-md">Your map</h4>
					<p className="mt-1 text-small text-content-secondary">
						Each measure is compared with its own published benchmark. There's
						no overall score.
					</p>
				</div>
				<MapMeasures />
			</div>
			<BottomNav active="map" />
		</PhoneFrame>
	);
}

export function MapMeasures() {
	return (
		<>
			<MeasureCard
				title="Debt service ratio"
				value={pct(dsr)}
				context={`${rm(1150)} of commitments a month, out of ${rm(takeHome)} take-home`}
				signal={{
					tone: "within",
					label: "Below BNM's 60% high-leverage marker",
				}}
				scale={
					<BenchmarkScale
						min={0}
						max={100}
						value={dsr}
						marker={60}
						concern="above"
						valueLabel={`You: ${pct(dsr)}`}
						markerLabel="BNM marker: 60%"
					/>
				}
				source="Bank Negara Malaysia, Financial Stability Review."
			/>
			<MeasureCard
				title="EPF savings"
				value={rm(epfBalance)}
				context="At age 30"
				signal={{
					tone: "concern",
					label: "Below EPF's Basic Savings for age 30",
				}}
				scale={
					<BenchmarkScale
						min={0}
						max={40000}
						value={epfBalance}
						marker={epfBasicAt30}
						concern="below"
						valueLabel={`You: ${rm(epfBalance)}`}
						markerLabel={`Basic Savings: ${rm(epfBasicAt30)}`}
					/>
				}
				source="EPF, Basic Savings by age, 2026. Checked 6 November 2026."
			/>
			<MeasureCard
				title="Emergency savings"
				value={rm(emergencySavings)}
				context="Savings you could use straight away"
				signal={{
					tone: "within",
					label:
						"Covers the RM1,000 emergency level in FEN's national strategy",
				}}
				source="Financial Education Network, National Strategy for Financial Literacy (NS2.0)."
			/>
			<MeasureCard
				title="Take-home pay"
				value={rm(takeHome)}
				context="A month, after EPF, SOCSO, EIS and PCB"
				signal={{
					tone: "none",
					label: "No published benchmark to compare with",
				}}
				source="Your breakdown, using 2026 rules."
			/>
		</>
	);
}

export function SalaryDesktop() {
	return (
		<div className="overflow-hidden rounded-sheet border border-line-neutral bg-surface-screen">
			<TopNav active="salary" />
			<div className="grid grid-cols-[minmax(0,1fr)] gap-8 p-4 sm:p-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:p-8">
				<section className="flex flex-col gap-6 self-start rounded-card border border-line-neutral bg-surface-elevated p-6">
					<div>
						<h3 className="font-display text-title-lg">Your salary</h3>
						<p className="mt-1 text-small text-content-secondary">
							Using 2026 rules. Results update as you type.
						</p>
					</div>
					<DetailsForm />
				</section>
				<section className="flex flex-col gap-8">
					<TakeHomeHero large />
					<BreakdownBar />
					<BreakdownList hints={{ eis: eisHint }} />
					<div className="flex flex-col gap-4">
						<h3 className="font-display text-title-md">
							What your employer pays
						</h3>
						<EmployerTable />
					</div>
					<ZakatCard />
					<InlineAlert title="Proposed in Budget 2027, not yet law">
						Budget 2027 proposes changes to income tax. They aren't law yet, so
						this breakdown doesn't use them.
					</InlineAlert>
					<SourceNote>
						Using 2026 rules from EPF, PERKESO and LHDN. Checked 6 November
						2026.
					</SourceNote>
					<Footer />
				</section>
			</div>
		</div>
	);
}

export function SavingsDesktop() {
	return (
		<div className="overflow-hidden rounded-sheet border border-line-neutral bg-surface-screen">
			<TopNav active="savings" />
			<div className="grid grid-cols-[minmax(0,1fr)] gap-8 p-4 sm:p-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:p-8">
				<section className="flex flex-col gap-6">
					<h3 className="font-display text-title-lg">
						Savings and investments
					</h3>
					<ProjectionChart />
				</section>
				<section className="flex flex-col gap-6">
					<div className="flex flex-col gap-4 rounded-card border border-line-neutral bg-surface-elevated p-6">
						<h3 className="text-title-sm">Your commitments</h3>
						<CommitmentList />
					</div>
					<InlineAlert tone="warning" title="Withdrawals aren't included">
						Your EPF projection doesn't include any withdrawals. If you plan
						one, the savings at 60 would be lower.
					</InlineAlert>
				</section>
			</div>
		</div>
	);
}

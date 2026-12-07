// PROTOTYPE (#63), throwaway: "What does Your map look like?"
// Three structurally different layouts of Your map's first measure on /map, switchable with
// ?variant=A|B|C and ?case=… from the floating bar (development builds only). Copy is draft:
// the words are "What does the projection say?" (#64). Not for main.
import { useState } from "react";
import {
	AmountRow,
	Button,
	Card,
	formatRinggit,
	Link,
	MapSketch,
	MoneyField,
	Signal,
	SourceNote,
	type Sen,
	Wordmark,
} from "#/design-system";
import { DisplaySettings } from "#/site/DisplaySettings";
import { SiteFooter } from "#/site/SiteFooter";
import { load } from "#/salary/storage";
import { project, type ScenarioResult, sideOf, TIERS } from "./calc";
import { Switcher } from "./Switcher";
import { Milestones, PartsBars, PathChart } from "./Visuals";

const VARIANTS = [
	{ key: "A", name: "One card, range scale" },
	{ key: "B", name: "Two columns, tables" },
	{ key: "C", name: "Sentence and ladder" },
	{ key: "D", name: "Path to 60" },
	{ key: "E", name: "What it's made of" },
	{ key: "F", name: "Milestones" },
];
const CASES = [
	{ key: "saved", name: "Saved details" },
	{ key: "no-savings", name: "No savings entered" },
	{ key: "age-57", name: "Age 57" },
	{ key: "age-62", name: "Age 62" },
	{ key: "no-details", name: "No details" },
];

interface Person {
	salary: Sen;
	age: number;
	savings: Sen | null;
}

function personFor(c: string): Person | null {
	if (c === "no-details") return null;
	if (c === "age-57") return { salary: 600_000, age: 57, savings: 38_000_000 };
	if (c === "age-62") return { salary: 600_000, age: 62, savings: 45_000_000 };
	const l = load();
	const base =
		l.kind === "saved" && l.saved.salary !== null && l.saved.age !== null
			? { salary: l.saved.salary, age: l.saved.age }
			: { salary: 500_000, age: 30 };
	return { ...base, savings: c === "no-savings" ? null : 4_500_000 };
}

const param = (k: string, d: string) =>
	new URLSearchParams(window.location.search).get(k) ?? d;

const SCEN_NAMES = ["Low", "Median", "High"];
const pct = (r: number) => `${(r * 100).toFixed(2)}%`;
const year60 = (age: number) => new Date().getFullYear() + (60 - age);

const SIGNAL = {
	"above-all": { tone: "clear", label: "Above EPF's Basic Savings in all three" },
	"below-all": { tone: "concern", label: "Below EPF's Basic Savings in all three" },
	depends: { tone: "none", label: "Above or below Basic Savings, depending on dividends" },
} as const;

function savingsLabel(age: number) {
	return age < 55 ? "Akaun Persaraan now" : "Akaun 55 and Akaun Emas now";
}
function savingsHelp(age: number) {
	return age < 55 ? "Shown in the KWSP app and i-Akaun." : "Add the two together.";
}

function SavingsField({
	age,
	value,
	onChange,
	className,
}: {
	age: number;
	value: Sen | null;
	onChange: (v: Sen | null) => void;
	className?: string;
}) {
	return (
		<MoneyField
			className={className}
			label={savingsLabel(age)}
			description={savingsHelp(age)}
			value={value}
			onLiveChange={onChange}
			onChange={onChange}
			minValue={0}
			maxValue={500_000_000}
		/>
	);
}

function Assumptions({ age }: { age: number }) {
	return (
		<ul className="flex list-disc flex-col gap-1 ps-5 text-small text-content-secondary">
			<li>Your salary keeps today's buying power until 60.</li>
			<li>{new Date().getFullYear()}'s EPF rules for every year.</li>
			<li>
				{age < 55
					? "75% of contributions to Akaun Persaraan until 55, then all of it to Akaun Emas. Akaun Sejahtera and Fleksibel aren't counted."
					: "All contributions to Akaun Emas until 60."}
			</li>
			<li>Inflation of 1.8% a year, DOSM's average for 2016 to 2025.</li>
			<li>Past dividends don't promise future ones.</li>
		</ul>
	);
}

function Sources() {
	return (
		<div className="flex flex-col gap-2">
			<SourceNote publisher="EPF" title="Dividend rates, 2016 to 2025" checkedOn="2026-12-07" />
			<SourceNote publisher="EPF" title="Retirement Income Adequacy, Basic Savings 2026" checkedOn="2026-12-07" />
			<SourceNote publisher="DOSM" title="Consumer Price Index, annual" checkedOn="2026-12-07" />
		</div>
	);
}

/** A band from the low to the high scenario on a 0 to Enhanced scale, with the tiers as ticks. */
function RangeScale({ r }: { r: ScenarioResult[] }) {
	const max = TIERS.enhanced * 1.05;
	const at = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
	const lo = r[0].today;
	const hi = r[2].today;
	return (
		<div
			role="img"
			aria-label={`From ${formatRinggit(lo)} to ${formatRinggit(hi)}. Basic Savings ${formatRinggit(TIERS.basic)}.`}
			className="relative mt-2 pt-6 pb-10"
		>
			<div className="relative h-2 rounded-full bg-surface-neutral">
				<div
					className="absolute inset-y-0 left-0 rounded-full bg-hatch-concern opacity-70"
					style={{ width: at(TIERS.basic) }}
				/>
				<div
					className="absolute -inset-y-1 rounded-full bg-content-primary"
					style={{ left: at(lo), width: `calc(${at(hi)} - ${at(lo)})` }}
				/>
				{(["basic", "adequate", "enhanced"] as const).map((t, i) => (
					<div key={t} className="absolute -top-1.5 h-5 w-0.5 bg-content-secondary" style={{ left: at(TIERS[t]) }}>
						<span
							className={`absolute top-6 whitespace-nowrap text-caption text-content-secondary ${i === 2 ? "right-0" : "-translate-x-1/2"}`}
						>
							{["Basic", "Adequate", "Enhanced"][i]}
						</span>
					</div>
				))}
			</div>
			<span
				className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-caption font-semibold"
				style={{ left: `clamp(15%, calc((${at(lo)} + ${at(hi)}) / 2), 85%)` }}
			>
				Your range
			</span>
		</div>
	);
}

/** A: one column. The field card, then one measure card holding everything. */
function VariantA({ p, r, setSavings }: Body) {
	return (
		<div className="flex flex-col gap-6">
			<Card>
				<h2 className="text-title-sm">Your EPF retirement savings</h2>
				<SavingsField age={p.age} value={p.savings} onChange={setSavings} />
			</Card>
			{r ? (
				<Card>
					<h3 className="text-small font-semibold text-content-secondary">EPF retirement savings at 60</h3>
					<p className="text-title-md-fit tabular-nums">
						{formatRinggit(r[0].today)} to {formatRinggit(r[2].today)}
					</p>
					<p className="text-small text-content-secondary">In today's money, in {year60(p.age)}</p>
					<div>
						<Signal tone={SIGNAL[sideOf(r)].tone}>{SIGNAL[sideOf(r)].label}</Signal>
					</div>
					<RangeScale r={r} />
					<ul className="flex flex-col">
						{r.map((s, i) => (
							<AmountRow
								as="li"
								key={s.rate}
								title={`${SCEN_NAMES[i]} dividend, ${pct(s.rate)}`}
								amount={s.today}
								basis={`${formatRinggit(s.future)} in ${year60(p.age)} ringgit`}
							/>
						))}
					</ul>
					<p className="text-small text-content-secondary">
						EPF's Basic Savings at 60 is {formatRinggit(TIERS.basic)} this year. Adequate{" "}
						{formatRinggit(TIERS.adequate)}, Enhanced {formatRinggit(TIERS.enhanced)}.
					</p>
					<Assumptions age={p.age} />
					<Sources />
				</Card>
			) : null}
		</div>
	);
}

/** B: two columns from wide screens. Field and assumptions on the left; tables on the right. */
function VariantB({ p, r, setSavings }: Body) {
	return (
		<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
			<Card className="lg:sticky lg:top-8 lg:w-88 lg:shrink-0">
				<h2 className="text-title-sm">Your EPF retirement savings</h2>
				<SavingsField age={p.age} value={p.savings} onChange={setSavings} />
				<Assumptions age={p.age} />
			</Card>
			{r ? (
				<div className="flex min-w-0 flex-1 flex-col gap-6">
					<Card>
						<h3 className="text-title-sm">By 60, in {year60(p.age)}</h3>
						<div>
							<Signal tone={SIGNAL[sideOf(r)].tone}>{SIGNAL[sideOf(r)].label}</Signal>
						</div>
						<table className="w-full text-body tabular-nums">
							<caption className="sr-only">EPF retirement savings at 60, by dividend</caption>
							<thead className="text-small text-content-secondary">
								<tr>
									<th className="py-2 text-start font-normal">Dividend</th>
									<th className="py-2 text-end font-normal">Today's money</th>
									<th className="py-2 text-end font-normal">{year60(p.age)} ringgit</th>
								</tr>
							</thead>
							<tbody>
								{r.map((s, i) => (
									<tr key={s.rate} className="border-t border-line-neutral">
										<th className="py-2 text-start font-normal">
											{SCEN_NAMES[i]}
											<span className="block text-small text-content-secondary">{pct(s.rate)}</span>
										</th>
										<td className="py-2 text-end font-semibold">{formatRinggit(s.today)}</td>
										<td className="py-2 text-end text-content-secondary">{formatRinggit(s.future)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</Card>
					<Card>
						<h3 className="text-title-sm">EPF's adequacy tiers at 60</h3>
						<table className="w-full text-body tabular-nums">
							<tbody>
								{(["basic", "adequate", "enhanced"] as const).map((t, i) => (
									<tr key={t} className="border-t border-line-neutral first:border-t-0">
										<th className="py-2 text-start font-normal">{["Basic", "Adequate", "Enhanced"][i]}</th>
										<td className="py-2 text-end">{formatRinggit(TIERS[t])}</td>
										<td className="py-2 ps-3 text-end text-small text-content-secondary">
											{r.filter((s) => s.today >= TIERS[t]).length} of 3 reach it
										</td>
									</tr>
								))}
							</tbody>
						</table>
						<Sources />
					</Card>
				</div>
			) : null}
		</div>
	);
}

/** C: a sentence with the field in it, then a vertical ladder of tiers with the three results on it. */
function VariantC({ p, r, setSavings }: Body) {
	const max = TIERS.enhanced * 1.05;
	const pos = (n: number) => `${100 - Math.min(100, (n / max) * 100)}%`;
	return (
		<div className="flex flex-col gap-6">
			<Card>
				<p className="text-title-sm">
					With your salary and what's in EPF now, here's where your retirement savings could be by 60.
				</p>
				<SavingsField age={p.age} value={p.savings} onChange={setSavings} className="max-w-xs" />
			</Card>
			{r ? (
				<Card>
					<div>
						<Signal tone={SIGNAL[sideOf(r)].tone}>{SIGNAL[sideOf(r)].label}</Signal>
					</div>
					<div className="grid gap-4 sm:grid-cols-[1fr_auto]">
						<div role="img" aria-label="Your three results against EPF's tiers" className="relative h-72 border-s-2 border-line-neutral">
							{(["basic", "adequate", "enhanced"] as const).map((t, i) => (
								<div key={t} className="absolute inset-x-0 border-t border-dashed border-content-secondary" style={{ top: pos(TIERS[t]) }}>
									<span className="absolute start-1 -top-5 text-caption text-content-secondary">
										{["Basic", "Adequate", "Enhanced"][i]} {formatRinggit(TIERS[t])}
									</span>
								</div>
							))}
							{r.map((s, i) => (
								<div key={s.rate} className="absolute flex -translate-y-1/2 items-center gap-2" style={{ top: pos(s.today), left: `${52 + i * 16}%` }}>
									<span className="size-3 rounded-full bg-content-primary" />
									<span className="text-caption font-semibold">{SCEN_NAMES[i]}</span>
								</div>
							))}
						</div>
						<ul className="flex flex-col justify-center gap-3 text-end tabular-nums">
							{[...r].reverse().map((s, i) => (
								<li key={s.rate}>
									<span className="block text-small text-content-secondary">
										{SCEN_NAMES[2 - i]}, {pct(s.rate)}
									</span>
									<span className="block font-semibold">{formatRinggit(s.today)}</span>
									<span className="block text-small text-content-secondary">
										{formatRinggit(s.future)} in {year60(p.age)}
									</span>
								</li>
							))}
						</ul>
					</div>
					<details>
						<summary className="cursor-pointer text-small font-semibold">How this is worked out</summary>
						<div className="mt-2 flex flex-col gap-3">
							<Assumptions age={p.age} />
							<Sources />
						</div>
					</details>
				</Card>
			) : null}
		</div>
	);
}

/** D, E, F: the field card, then the visual, then how it's worked out. */
function visual(Chart: (props: { r: ScenarioResult[]; age: number }) => React.ReactNode) {
	return function Visual({ p, r, setSavings }: Body) {
		return (
			<div className="flex flex-col gap-6">
				<Card>
					<h2 className="text-title-sm">Your EPF retirement savings</h2>
					<SavingsField age={p.age} value={p.savings} onChange={setSavings} className="max-w-sm" />
				</Card>
				{r ? (
					<>
						<Chart r={r} age={p.age} />
						<Card>
							<details>
								<summary className="cursor-pointer text-small font-semibold">How this is worked out</summary>
								<div className="mt-2 flex flex-col gap-3">
									<Assumptions age={p.age} />
									<Sources />
								</div>
							</details>
						</Card>
					</>
				) : null}
			</div>
		);
	};
}

const VisualD = visual(PathChart);
const VisualE = visual(PartsBars);
const VisualF = visual(Milestones);

interface Body {
	p: Person;
	r: ScenarioResult[] | null;
	setSavings: (v: Sen | null) => void;
}

export function MapPrototype() {
	const [variant, setVariant] = useState(() => param("variant", "A"));
	const [kase, setKase] = useState(() => param("case", "saved"));
	const [savingsEdit, setSavingsEdit] = useState<{ kase: string; v: Sen | null } | null>(null);
	const base = personFor(kase);
	const p = base && savingsEdit?.kase === kase ? { ...base, savings: savingsEdit.v } : base;
	const go = (k: string, v: string) => {
		const u = new URL(window.location.href);
		u.searchParams.set(k, v);
		window.history.replaceState(null, "", u);
	};
	const r = p && p.age < 60 && p.savings !== null ? project(p.salary, p.age, p.savings, "conventional") : null;
	const Variant =
		variant === "B" ? VariantB : variant === "C" ? VariantC : variant === "D" ? VisualD : variant === "E" ? VisualE : variant === "F" ? VisualF : VariantA;

	return (
		<div className="flex min-h-full flex-col">
			<header className="border-b border-line-neutral bg-surface-screen">
				<div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-(--gutter-page) py-3 lg:max-w-6xl">
					<Wordmark href="/" ping />
					<DisplaySettings />
				</div>
			</header>
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 pb-24 lg:max-w-6xl">
				<div className="flex flex-col gap-2">
					<Link href="/salary" className="text-small">
						← Back to your salary
					</Link>
					<h1 className="text-title-lg">Your map</h1>
				</div>
				{!p ? (
					<Card>
						<MapSketch drawIn={false} className="w-40 max-w-full" />
						<h2 className="text-title-sm">Your map starts from your salary</h2>
						<p className="text-body text-content-secondary">
							Add your salary and age, and Your map shows where your EPF retirement savings could be by 60,
							next to EPF's own benchmark.
						</p>
						<div>
							<Button variant="primary" onPress={() => window.location.assign("/salary")}>
								Add your salary
							</Button>
						</div>
					</Card>
				) : p.age >= 60 ? (
					<Card>
						<h2 className="text-title-sm">EPF retirement savings at 60</h2>
						<p className="text-body text-content-secondary">
							You're {p.age}, so there's nothing to project. From 60 you pay no EPF and your employer pays
							4%.
						</p>
					</Card>
				) : (
					<>
						<Variant p={p} r={r} setSavings={(v) => setSavingsEdit({ kase, v })} />
						{p.savings === null ? (
							<Card>
								<p className="text-body text-content-secondary">
									Add your {p.age < 55 ? "Akaun Persaraan" : "Akaun 55 and Akaun Emas"} to see where it could
									be by 60.
								</p>
							</Card>
						) : null}
					</>
				)}
				<p className="text-small text-content-secondary">
					Your details stay in this browser. Nothing is sent anywhere.{" "}
					<Button variant="tertiary" className="inline-flex px-0">
						Clear saved details
					</Button>
				</p>
			</main>
			<SiteFooter />
			<Switcher
				variants={VARIANTS}
				variant={variant}
				onVariant={(k) => {
					setVariant(k);
					go("variant", k);
				}}
				cases={CASES}
				current={kase}
				onCase={(k) => {
					setKase(k);
					go("case", k);
				}}
			/>
		</div>
	);
}

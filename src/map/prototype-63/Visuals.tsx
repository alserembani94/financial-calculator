// PROTOTYPE (#63), throwaway: the more visual layouts D, E and F. Chart colours borrow the
// breakdown's chart tokens for now; a real build would add projection tokens and validate them.
import { useState } from "react";
import { Card, formatRinggit, type Sen, Signal } from "#/design-system";
import { BASIC_BY_AGE, type ScenarioResult, sideOf, TIERS } from "./calc";

const NAMES = ["Low", "Median", "High"];
const TIER_NAMES = { basic: "Basic", adequate: "Adequate", enhanced: "Enhanced" } as const;
const pct = (r: number) => `${(r * 100).toFixed(2)}%`;
const short = (sen: Sen) => {
	const rm = sen / 100;
	return rm >= 1_000_000 ? `RM${(rm / 1_000_000).toFixed(2)}m` : `RM${Math.round(rm / 1000)}k`;
};
const SIG = {
	"above-all": { tone: "clear", label: "Above EPF's Basic Savings in all three" },
	"below-all": { tone: "concern", label: "Below EPF's Basic Savings in all three" },
	depends: { tone: "none", label: "Above or below Basic Savings, depending on dividends" },
} as const;

function Head({ r, age }: { r: ScenarioResult[]; age: number }) {
	return (
		<div className="flex flex-col gap-2">
			<h3 className="text-small font-semibold text-content-secondary">EPF retirement savings at 60</h3>
			<p className="text-title-md-fit tabular-nums">
				{formatRinggit(r[0].today)} to {formatRinggit(r[2].today)}
			</p>
			<p className="text-small text-content-secondary">
				In today's money, in {new Date().getFullYear() + 60 - age}. Dividends {pct(r[0].rate)} to {pct(r[2].rate)}.
			</p>
			<div>
				<Signal tone={SIG[sideOf(r)].tone}>{SIG[sideOf(r)].label}</Signal>
			</div>
		</div>
	);
}

/** D: the path to 60. A band from the low to the high scenario, the median as a line, the tiers as rules. */
export function PathChart({ r, age }: { r: ScenarioResult[]; age: number }) {
	const [hover, setHover] = useState<number | null>(null);
	const W = 400;
	const H = 260;
	const L = 8;
	const R = 64;
	const T = 16;
	const B = 28;
	const n = 60 - age;
	const top = Math.max(TIERS.enhanced, r[2].today) * 1.08;
	const x = (i: number) => L + ((W - L - R) * i) / n;
	const y = (v: number) => T + (H - T - B) * (1 - v / top);
	const line = (p: number[]) => p.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
	const band = `${line(r[2].path)}L${[...r[0].path].map((v, i) => `${x(i)},${y(v)}`).reverse().join("L")}Z`;
	const at55 = 55 - age;
	const hi = hover ?? n;
	return (
		<Card>
			<Head r={r} age={age} />
			<div className="relative max-w-xl">
				<svg
					viewBox={`0 0 ${W} ${H}`}
					className="w-full"
					role="img"
					aria-label={`Your EPF retirement savings from age ${age} to 60, in today's money: ${formatRinggit(r[0].today)} to ${formatRinggit(r[2].today)} at 60, against EPF's tiers.`}
					onPointerMove={(e) => {
						const box = e.currentTarget.getBoundingClientRect();
						const px = ((e.clientX - box.left) / box.width) * W;
						setHover(Math.max(0, Math.min(n, Math.round(((px - L) / (W - L - R)) * n))));
					}}
					onPointerLeave={() => setHover(null)}
				>
					{(["basic", "adequate", "enhanced"] as const).map((t) => (
						<g key={t}>
							<line x1={L} x2={W - R} y1={y(TIERS[t])} y2={y(TIERS[t])} className="stroke-content-tertiary" strokeDasharray="4 4" strokeWidth={1} />
							<text x={W - R + 6} y={y(TIERS[t]) + 4} className="fill-content-secondary text-[12px]">
								{TIER_NAMES[t]}
							</text>
						</g>
					))}
					{at55 > 0 ? (
						<g>
							<line x1={x(at55)} x2={x(at55)} y1={T} y2={H - B} className="stroke-line-neutral" strokeWidth={1} />
							<text x={x(at55)} y={H - 10} textAnchor="middle" className="fill-content-secondary text-[12px]">
								55
							</text>
						</g>
					) : null}
					<path d={band} className="fill-chart-epf" opacity={0.18} />
					<path d={line(r[1].path)} className="stroke-chart-epf" fill="none" strokeWidth={2} />
					<path d={line(r[0].path)} className="stroke-chart-epf" fill="none" strokeWidth={1} opacity={0.5} />
					<path d={line(r[2].path)} className="stroke-chart-epf" fill="none" strokeWidth={1} opacity={0.5} />
					<line x1={L} x2={W - R} y1={H - B} y2={H - B} className="stroke-line-neutral" strokeWidth={1} />
					<text x={L} y={H - 10} className="fill-content-secondary text-[12px]">
						Now, {age}
					</text>
					<text x={W - R} y={H - 10} textAnchor="end" className="fill-content-secondary text-[12px]">
						60
					</text>
					<line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} className="stroke-content-secondary" strokeWidth={1} opacity={hover === null ? 0 : 1} />
					{r.map((s) => (
						<circle key={s.rate} cx={x(hi)} cy={y(s.path[hi])} r={4} className="fill-chart-epf stroke-surface-elevated" strokeWidth={2} />
					))}
				</svg>
				<div className="mt-2 grid grid-cols-3 gap-2 text-small tabular-nums">
					{r.map((s, i) => (
						<div key={s.rate}>
							<span className="block text-content-secondary">
								{NAMES[i]}, at {age + hi}
							</span>
							<span className="block font-semibold">{short(s.path[hi])}</span>
						</div>
					))}
				</div>
			</div>
			<p className="text-small text-content-secondary">
				Shaded: between the low and high dividends. Line: the median. Dashed: EPF's tiers at 60. Touch or hover to read any age.
			</p>
		</Card>
	);
}

/** E: what each scenario is made of, as stacked bars on one scale, with the tiers as ticks. */
export function PartsBars({ r, age }: { r: ScenarioResult[]; age: number }) {
	const top = Math.max(TIERS.enhanced, r[2].today) * 1.05;
	const w = (v: number) => `${(Math.max(0, v) / top) * 100}%`;
	const PARTS = [
		{ key: "savings", label: "What you have now", cls: "bg-chart-takehome" },
		{ key: "you", label: "Your contributions", cls: "bg-chart-epf" },
		{ key: "employer", label: "Your employer's", cls: "bg-chart-eis" },
		{ key: "dividends", label: "Dividends, after inflation", cls: "bg-chart-socso" },
	] as const;
	return (
		<Card>
			<Head r={r} age={age} />
			<ul className="flex flex-wrap gap-x-4 gap-y-1 text-small text-content-secondary">
				{PARTS.map((p) => (
					<li key={p.key} className="flex items-center gap-1.5">
						<span className={`size-3 rounded-sm ${p.cls}`} />
						{p.label}
					</li>
				))}
			</ul>
			<div className="relative flex flex-col gap-5 pt-5 pb-6">
				{(["basic", "adequate", "enhanced"] as const).map((t) => (
					<div key={t} className="absolute inset-y-0 border-s border-dashed border-content-tertiary" style={{ left: w(TIERS[t]) }}>
						<span className={`absolute bottom-0 whitespace-nowrap text-caption text-content-secondary ${t === "enhanced" ? "end-1" : "start-1"}`}>
							{TIER_NAMES[t]}
						</span>
					</div>
				))}
				{r.map((s, i) => (
					<div key={s.rate} className="relative flex flex-col gap-1">
						<div className="flex justify-between text-small tabular-nums">
							<span>
								{NAMES[i]}, {pct(s.rate)}
							</span>
							<span className="font-semibold">{short(s.today)}</span>
						</div>
						<div className="flex h-4 gap-0.5" role="img" aria-label={`${NAMES[i]}: ${PARTS.map((p) => `${p.label} ${formatRinggit(s.parts[p.key])}`).join(", ")}`}>
							{PARTS.map((p) => (
								<div key={p.key} className={`h-full rounded-[2px] ${p.cls}`} style={{ width: w(s.parts[p.key]) }} />
							))}
						</div>
					</div>
				))}
			</div>
		</Card>
	);
}

/** F: milestones. At each age, the range of the three scenarios against EPF's Basic Savings for that age. */
export function Milestones({ r, age }: { r: ScenarioResult[]; age: number }) {
	const ages = [age, ...[35, 40, 45, 50, 55].filter((a) => a > age), 60];
	const top = Math.max(TIERS.basic, r[2].today) * 1.08;
	const w = (v: number) => `${(v / top) * 100}%`;
	return (
		<Card>
			<Head r={r} age={age} />
			<ol className="relative flex flex-col gap-5 border-s-2 border-line-neutral ps-5">
				{ages.map((a) => {
					const i = a - age;
					const lo = r[0].path[i];
					const hi = r[2].path[i];
					const basic = BASIC_BY_AGE[a];
					return (
						<li key={a} className="relative flex flex-col gap-1">
							<span className="absolute -start-[1.6rem] top-1 size-3 rounded-full border-2 border-surface-elevated bg-content-primary" />
							<div className="flex justify-between text-small tabular-nums">
								<span className="font-semibold">
									{a === age ? `Now, ${a}` : a === 55 ? "55: Akaun 55 and Akaun Emas" : a === 60 ? "60" : a}
								</span>
								<span>{lo === hi ? short(lo) : `${short(lo)} to ${short(hi)}`}</span>
							</div>
							<div className="relative h-3 rounded-full bg-surface-neutral">
								<div className="absolute inset-y-0 rounded-full bg-chart-epf" style={{ left: w(lo), width: `max(0.5rem, calc(${w(hi)} - ${w(lo)}))` }} />
								{basic ? <div className="absolute -inset-y-1 w-0.5 bg-content-primary" style={{ left: w(basic) }} /> : null}
							</div>
							{basic ? (
								<span className="text-caption text-content-secondary">Basic Savings for {a}: {short(basic)}</span>
							) : null}
						</li>
					);
				})}
			</ol>
		</Card>
	);
}

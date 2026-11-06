// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// Mock money components for the showcase.

import { type ReactNode, useState } from "react";
import { ContourLines, icons } from "./brand";
import {
	deductions,
	employer,
	employerCost,
	gross,
	pct,
	rm,
	type Scheme,
	takeHome,
	totalDeductions,
	zakat,
} from "./sample";

/** Chart colours follow the deduction, never its size or rank. */
export const chartFill: Record<Scheme | "takehome", string> = {
	takehome: "bg-chart-takehome",
	epf: "bg-chart-epf",
	socso: "bg-chart-socso",
	eis: "bg-chart-eis",
	pcb: "bg-chart-pcb",
};

export function TakeHomeHero({ large = false }: { large?: boolean }) {
	return (
		<section
			aria-label="Your take-home pay"
			className="relative isolate overflow-hidden rounded-card bg-surface-accent p-6"
		>
			<ContourLines className="absolute inset-0 -z-10 h-full w-full opacity-60" />
			<p className="text-small font-medium text-content-secondary">
				Your take-home pay
			</p>
			<p
				aria-live="polite"
				className={`mt-1 whitespace-nowrap tabular-nums text-content-primary ${
					large ? "text-amount-hero md:text-amount-hero-lg" : "text-amount-hero"
				}`}
			>
				{rm(takeHome)}
			</p>
			<p className="mt-1 text-small text-content-secondary">
				a month, from a gross salary of {rm(gross)}
			</p>
		</section>
	);
}

/** Stacked bar: 2px gaps, 4px rounded ends, a legend always, hover for detail. */
export function BreakdownBar() {
	const [hover, setHover] = useState<string | null>(null);
	const segments = [
		{ id: "takehome" as const, short: "Take-home", amount: takeHome },
		...deductions.map((d) => ({ id: d.id, short: d.short, amount: d.amount })),
	];
	const active = segments.find((s) => s.id === hover);
	return (
		<figure className="@container flex flex-col gap-3">
			<figcaption className="text-title-sm">
				Where your {rm(gross)} goes
			</figcaption>
			<div className="relative">
				<div
					className="flex h-4 gap-0.5"
					role="img"
					aria-label={segments
						.map((s) => `${s.short} ${rm(s.amount)}`)
						.join(", ")}
				>
					{segments.map((s) => (
						// biome-ignore lint/a11y/noStaticElementInteractions: hover adds detail only; the legend below carries the same figures
						<div
							key={s.id}
							onMouseEnter={() => setHover(s.id)}
							onMouseLeave={() => setHover(null)}
							className={`${chartFill[s.id]} min-w-1 rounded-[4px] transition-opacity duration-150 ${
								hover && hover !== s.id ? "opacity-40" : ""
							}`}
							style={{ flexGrow: s.amount, flexBasis: 0 }}
						/>
					))}
				</div>
				{active ? (
					<div className="pointer-events-none absolute -top-2 end-0 -translate-y-full rounded-chip border border-line-neutral bg-surface-elevated px-3 py-2 text-small shadow-overlay">
						<span className="font-semibold">{active.short}</span>{" "}
						<span className="tabular-nums">{rm(active.amount)}</span>{" "}
						<span className="text-content-secondary">
							({pct((active.amount / gross) * 100)})
						</span>
					</div>
				) : null}
			</div>
			<ul className="grid max-w-2xl grid-cols-1 gap-x-8 gap-y-1.5 @lg:grid-cols-2">
				{segments.map((s) => (
					<li
						key={s.id}
						className="flex items-center gap-2 text-caption text-content-secondary"
					>
						<span
							className={`size-2.5 shrink-0 rounded-full ${chartFill[s.id]}`}
							aria-hidden="true"
						/>
						<span className="text-content-primary">{s.short}</span>
						<span className="ms-auto whitespace-nowrap tabular-nums">
							{rm(s.amount)} · {pct((s.amount / gross) * 100)}
						</span>
					</li>
				))}
			</ul>
		</figure>
	);
}

export function Row({
	title,
	subtitle,
	amount,
	strong = false,
	hint,
}: {
	title: string;
	subtitle?: string;
	amount: number;
	strong?: boolean;
	hint?: ReactNode;
}) {
	return (
		<div className="grid grid-cols-[minmax(0,1fr)_max-content] items-baseline gap-x-4 py-3 max-[320px]:grid-cols-1">
			<div className="min-w-0">
				<p className={strong ? "text-body font-semibold" : "text-body"}>
					{title}
				</p>
				{subtitle ? (
					<p className="mt-0.5 text-small text-content-secondary">{subtitle}</p>
				) : null}
				{hint ? <div className="mt-0.5">{hint}</div> : null}
			</div>
			<p className="row-start-1 col-start-2 whitespace-nowrap text-end text-amount-row tabular-nums max-[320px]:col-start-1 max-[320px]:row-start-auto max-[320px]:text-start">
				{rm(amount)}
			</p>
		</div>
	);
}

export function BreakdownList({
	hints,
}: {
	hints?: Partial<Record<Scheme, ReactNode>>;
}) {
	return (
		<div className="flex flex-col">
			<Row
				title="Gross salary"
				subtitle="Before deductions, without allowances"
				amount={gross}
			/>
			<h4 className="mt-3 border-t border-line-neutral pt-4 text-small font-semibold text-content-secondary">
				Deductions
			</h4>
			<div className="divide-y divide-line-neutral">
				{deductions.map((d) => (
					<Row
						key={d.id}
						title={d.name}
						subtitle={d.basis}
						amount={d.amount}
						hint={hints?.[d.id]}
					/>
				))}
			</div>
			<div className="mt-1 rounded-control bg-surface-neutral px-4">
				<Row title="Total deductions" amount={totalDeductions} strong />
			</div>
			<div className="px-4">
				<Row title="Take-home" amount={takeHome} strong />
			</div>
		</div>
	);
}

/** A table, because it compares across columns. Scrolls sideways on narrow screens. */
export function EmployerTable() {
	const youTotal = employer.reduce((s, r) => s + r.you, 0);
	const employerTotal = employer.reduce((s, r) => s + r.employer, 0);
	return (
		<div className="flex flex-col gap-3">
			<div className="overflow-x-auto rounded-card border border-line-neutral">
				<table className="w-full min-w-[22rem] border-collapse text-body">
					<caption className="sr-only">
						What you and your employer pay each month
					</caption>
					<thead className="bg-surface-neutral text-small text-content-secondary">
						<tr>
							<th scope="col" className="px-4 py-3 text-start font-semibold">
								Scheme
							</th>
							<th scope="col" className="px-4 py-3 text-end font-semibold">
								You pay
							</th>
							<th scope="col" className="px-4 py-3 text-end font-semibold">
								Your employer pays
							</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-line-neutral">
						{employer.map((r) => (
							<tr key={r.name}>
								<th scope="row" className="px-4 py-3 text-start font-normal">
									{r.name}
								</th>
								<td className="whitespace-nowrap px-4 py-3 text-end font-semibold tabular-nums">
									{rm(r.you)}
								</td>
								<td className="whitespace-nowrap px-4 py-3 text-end font-semibold tabular-nums">
									{rm(r.employer)}
								</td>
							</tr>
						))}
						<tr className="bg-surface-neutral">
							<th scope="row" className="px-4 py-3 text-start font-semibold">
								Total
							</th>
							<td className="whitespace-nowrap px-4 py-3 text-end font-semibold tabular-nums">
								{rm(youTotal)}
							</td>
							<td className="whitespace-nowrap px-4 py-3 text-end font-semibold tabular-nums">
								{rm(employerTotal)}
							</td>
						</tr>
					</tbody>
				</table>
			</div>
			<p className="text-small text-content-secondary">
				Your employer's total cost is {rm(employerCost)} a month. {rm(1200)}{" "}
				goes into your EPF account.
			</p>
		</div>
	);
}

type Tone = "info" | "warning" | "error" | "success";
const toneStyle: Record<Tone, { box: string; icon: ReactNode; text: string }> =
	{
		info: {
			box: "bg-surface-neutral",
			icon: icons.info,
			text: "text-content-primary",
		},
		warning: {
			box: "bg-warning-surface",
			icon: icons.warning,
			text: "text-warning-content",
		},
		error: {
			box: "bg-negative-surface",
			icon: icons.error,
			text: "text-negative",
		},
		success: {
			box: "bg-positive-surface",
			icon: icons.success,
			text: "text-positive",
		},
	};

/** Status always comes with an icon and words, never colour alone. */
export function InfoPrompt({
	tone = "info",
	title,
	children,
}: {
	tone?: Tone;
	title: string;
	children: ReactNode;
}) {
	const t = toneStyle[tone];
	return (
		<div className={`flex gap-3 rounded-card p-4 ${t.box}`}>
			<span
				className={`mt-0.5 ${tone === "info" ? "text-content-secondary" : t.text}`}
			>
				{t.icon}
			</span>
			<div className="flex flex-col gap-1">
				<p className={`text-body font-semibold ${t.text}`}>{title}</p>
				<div
					className={`text-small ${tone === "info" ? "text-content-secondary" : t.text}`}
				>
					{children}
				</div>
			</div>
		</div>
	);
}

export function SourceNote({ children }: { children: ReactNode }) {
	return (
		<p className="flex items-start gap-2 text-small text-content-secondary">
			<span className="mt-0.5">{icons.source}</span>
			<span>{children}</span>
		</p>
	);
}

export function ZakatCard() {
	return (
		<section className="flex flex-col gap-3 rounded-card border border-line-neutral bg-surface-elevated p-5">
			<div>
				<h4 className="text-title-sm">Zakat on income</h4>
				<p className="text-small text-content-secondary">
					Information only. Not taken from your salary in this breakdown.
				</p>
			</div>
			<div className="divide-y divide-line-neutral">
				<Row
					title="About a month"
					subtitle="Wilayah Persekutuan, Kaedah 2, 2.5%"
					amount={zakat.monthly}
				/>
				<Row title="About a year" amount={zakat.annual} />
				<Row
					title="Left after zakat"
					subtitle="Take-home less the monthly zakat"
					amount={zakat.leftAfter}
					strong
				/>
			</div>
			<p className="text-small text-content-secondary">
				If you pay it yourself, you can claim it back as a tax rebate when you
				e-file, up to your tax for the year.
			</p>
		</section>
	);
}

// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// Mock insight components: signals, benchmark scales, projections.
// One signal per measure, never one for the whole person (ADR-0001).

import {
	type PointerEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { Button } from "#/design-system";
import { Row, SourceNote } from "./money";
import {
	commitments,
	dsr,
	pct,
	projection,
	rm0,
	totalCommitments,
} from "./sample";

export type SignalTone = "concern" | "within" | "none";

const signalStyle: Record<SignalTone, string> = {
	concern: "bg-signal-concern-surface text-signal-concern",
	within: "bg-signal-within-surface text-signal-within",
	none: "bg-surface-neutral text-content-secondary",
};

function SignalIcon({ tone }: { tone: SignalTone }) {
	return (
		<svg
			width="14"
			height="14"
			viewBox="0 0 14 14"
			aria-hidden="true"
			className="shrink-0"
		>
			{tone === "concern" ? (
				<path d="M7 1.5 12.5 7 7 12.5 1.5 7z" fill="currentColor" />
			) : tone === "within" ? (
				<circle cx="7" cy="7" r="5.5" fill="currentColor" />
			) : (
				<path
					d="M2.5 7h9"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
				/>
			)}
		</svg>
	);
}

/** A short label: the position and the benchmark, nothing more. Shape + words, never colour alone. */
export function Signal({
	tone,
	children,
}: {
	tone: SignalTone;
	children: ReactNode;
}) {
	return (
		<span
			className={`inline-flex max-w-full items-start gap-1.5 rounded-chip px-2 py-1 text-small font-semibold ${signalStyle[tone]}`}
		>
			<span className="mt-[3px]">
				<SignalIcon tone={tone} />
			</span>
			<span>{children}</span>
		</span>
	);
}

/** Where one value sits against one benchmark. The hatched side is the publisher's concern side. */
export function BenchmarkScale({
	min,
	max,
	value,
	marker,
	concern,
	valueLabel,
	markerLabel,
}: {
	min: number;
	max: number;
	value: number;
	marker: number;
	concern: "above" | "below";
	valueLabel: string;
	markerLabel: string;
}) {
	const pos = (n: number) =>
		Math.min(100, Math.max(0, ((n - min) / (max - min)) * 100));
	const clampLabel = (p: number) => Math.min(88, Math.max(12, p));
	const v = pos(value);
	const m = pos(marker);
	return (
		<div
			className="relative pt-7 pb-7"
			role="img"
			aria-label={`${valueLabel}. ${markerLabel}.`}
		>
			<span
				className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-caption font-semibold text-content-primary"
				style={{ left: `${clampLabel(v)}%` }}
			>
				{valueLabel}
			</span>
			<div className="relative h-2 rounded-full bg-surface-neutral">
				<div
					className="absolute inset-y-0 rounded-full opacity-70"
					style={{
						left: concern === "above" ? `${m}%` : 0,
						right: concern === "above" ? 0 : `${100 - m}%`,
						backgroundImage:
							"repeating-linear-gradient(135deg, var(--app-signal-concern) 0 1.5px, transparent 1.5px 6px)",
					}}
				/>
				<div
					className="absolute -top-1.5 h-5 w-0.5 -translate-x-1/2 rounded-full bg-content-secondary"
					style={{ left: `${m}%` }}
				/>
				<div
					className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-elevated bg-content-primary"
					style={{ left: `${v}%` }}
				/>
			</div>
			<span
				className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-caption text-content-secondary"
				style={{ left: `${clampLabel(m)}%` }}
			>
				{markerLabel}
			</span>
		</div>
	);
}

export function MeasureCard({
	title,
	value,
	context,
	signal,
	scale,
	source,
}: {
	title: string;
	value: string;
	context: string;
	signal: { tone: SignalTone; label: string };
	scale?: ReactNode;
	source: string;
}) {
	return (
		<article className="flex flex-col gap-3 rounded-card border border-line-neutral bg-surface-elevated p-5">
			<div className="flex flex-col gap-1">
				<h4 className="text-small font-semibold text-content-secondary">
					{title}
				</h4>
				<p className="text-title-md tabular-nums">{value}</p>
				<p className="text-small text-content-secondary">{context}</p>
			</div>
			<div>
				<Signal tone={signal.tone}>{signal.label}</Signal>
			</div>
			{scale}
			<SourceNote>{source}</SourceNote>
		</article>
	);
}

export function CommitmentList() {
	return (
		<div className="flex flex-col">
			<div className="divide-y divide-line-neutral">
				{commitments.map((c) => (
					<Row
						key={c.name}
						title={c.name}
						subtitle={c.detail}
						amount={c.amount}
					/>
				))}
			</div>
			<div className="mt-1 rounded-control bg-surface-neutral px-4">
				<Row
					title="Total commitments"
					subtitle={`${pct(dsr)} of your take-home`}
					amount={totalCommitments}
					strong
				/>
			</div>
		</div>
	);
}

function useWidth<T extends HTMLElement>() {
	const ref = useRef<T>(null);
	const [width, setWidth] = useState(600);
	useEffect(() => {
		if (!ref.current) return;
		const ro = new ResizeObserver(([entry]) =>
			setWidth(entry.contentRect.width),
		);
		ro.observe(ref.current);
		return () => ro.disconnect();
	}, []);
	return [ref, width] as const;
}

/** Scenarios, not one number; today's ringgit; assumptions next to the result (ADR-0003). */
export function ProjectionChart() {
	const [ref, width] = useWidth<HTMLDivElement>();
	const [hover, setHover] = useState<number | null>(null);
	const [asTable, setAsTable] = useState(false);
	const height = 260;
	const m = { top: 16, right: 16, bottom: 32, left: 64 };
	const w = Math.max(240, width) - m.left - m.right;
	const h = height - m.top - m.bottom;
	const yMax = 900000;
	const x = (age: number) => m.left + ((age - 30) / 30) * w;
	const y = (n: number) => m.top + h - (n / yMax) * h;
	const line = (key: "low" | "mid" | "high" | "basic") =>
		projection
			.map((p, i) => `${i ? "L" : "M"}${x(p.age)} ${y(p[key])}`)
			.join(" ");
	const band = `${line("high")} ${[...projection]
		.reverse()
		.map((p) => `L${x(p.age)} ${y(p.low)}`)
		.join(" ")} Z`;
	const point = hover === null ? null : projection[hover];
	const last = projection[projection.length - 1];

	const onMove = (e: PointerEvent<SVGRectElement>) => {
		const box = e.currentTarget.getBoundingClientRect();
		const age = 30 + ((e.clientX - box.left) / box.width) * 30;
		setHover(Math.round((age - 30) / 5));
	};

	return (
		<figure className="flex flex-col gap-4">
			<div>
				<figcaption className="text-title-sm">
					Your EPF savings, projected to 60
				</figcaption>
				<p className="mt-1 text-body text-content-secondary">
					If your salary and contributions carry on as assumed below, your EPF
					savings at 60 would be about{" "}
					<strong className="whitespace-nowrap font-semibold text-content-primary">
						{rm0(last.low)}
					</strong>{" "}
					to{" "}
					<strong className="whitespace-nowrap font-semibold text-content-primary">
						{rm0(last.high)}
					</strong>{" "}
					in today's ringgit.
				</p>
			</div>

			{asTable ? (
				<div className="overflow-x-auto rounded-card border border-line-neutral">
					<table className="w-full min-w-[30rem] text-small">
						<thead className="bg-surface-neutral text-content-secondary">
							<tr>
								<th scope="col" className="px-3 py-2 text-start font-semibold">
									Age
								</th>
								<th scope="col" className="px-3 py-2 text-end font-semibold">
									Lower
								</th>
								<th scope="col" className="px-3 py-2 text-end font-semibold">
									Middle
								</th>
								<th scope="col" className="px-3 py-2 text-end font-semibold">
									Higher
								</th>
								<th scope="col" className="px-3 py-2 text-end font-semibold">
									EPF Basic Savings
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-line-neutral tabular-nums">
							{projection.map((p) => (
								<tr key={p.age}>
									<th scope="row" className="px-3 py-2 text-start font-normal">
										{p.age}
									</th>
									<td className="px-3 py-2 text-end">{rm0(p.low)}</td>
									<td className="px-3 py-2 text-end">{rm0(p.mid)}</td>
									<td className="px-3 py-2 text-end">{rm0(p.high)}</td>
									<td className="px-3 py-2 text-end">{rm0(p.basic)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			) : (
				<div ref={ref} className="relative">
					<svg
						width="100%"
						height={height}
						role="img"
						aria-label="Projected EPF savings by age, three scenarios, with EPF Basic Savings"
					>
						{[0, 300000, 600000, 900000].map((t) => (
							<g key={t}>
								<line
									x1={m.left}
									x2={m.left + w}
									y1={y(t)}
									y2={y(t)}
									className="stroke-line-neutral"
								/>
								<text
									x={m.left - 8}
									y={y(t) + 4}
									textAnchor="end"
									className="fill-content-secondary text-caption"
								>
									{t === 0 ? "RM 0" : `RM ${t / 1000}k`}
								</text>
							</g>
						))}
						{projection.map((p) => (
							<text
								key={p.age}
								x={x(p.age)}
								y={height - 8}
								textAnchor="middle"
								className="fill-content-secondary text-caption"
							>
								{p.age}
							</text>
						))}
						<path d={band} className="fill-chart-epf" opacity="0.16" />
						<path
							d={line("low")}
							fill="none"
							strokeWidth="1"
							className="stroke-chart-epf"
							strokeDasharray="3 3"
						/>
						<path
							d={line("high")}
							fill="none"
							strokeWidth="1"
							className="stroke-chart-epf"
							strokeDasharray="3 3"
						/>
						<path
							d={line("mid")}
							fill="none"
							strokeWidth="2"
							className="stroke-chart-epf"
							strokeLinejoin="round"
						/>
						<path
							d={line("basic")}
							fill="none"
							strokeWidth="1.5"
							className="stroke-content-secondary"
							strokeDasharray="6 4"
						/>
						<text
							x={x(60) - 4}
							y={y(last.basic) - 8}
							textAnchor="end"
							className="fill-content-secondary text-caption"
						>
							EPF Basic Savings
						</text>

						{point ? (
							<g>
								<line
									x1={x(point.age)}
									x2={x(point.age)}
									y1={m.top}
									y2={m.top + h}
									className="stroke-content-tertiary"
								/>
								{(["low", "mid", "high"] as const).map((k) => (
									<circle
										key={k}
										cx={x(point.age)}
										cy={y(point[k])}
										r="4"
										strokeWidth="2"
										className="fill-chart-epf stroke-surface-elevated"
									/>
								))}
								<circle
									cx={x(point.age)}
									cy={y(point.basic)}
									r="4"
									strokeWidth="2"
									className="fill-content-secondary stroke-surface-elevated"
								/>
							</g>
						) : null}
						<rect
							x={m.left}
							y={m.top}
							width={w}
							height={h}
							fill="transparent"
							onPointerMove={onMove}
							onPointerLeave={() => setHover(null)}
						/>
					</svg>
					{point ? (
						<div
							className="pointer-events-none absolute top-2 w-52 rounded-chip border border-line-neutral bg-surface-elevated p-3 text-small shadow-overlay"
							style={{
								left: Math.min(
									Math.max(0, x(point.age) + 12),
									Math.max(0, width - 216),
								),
							}}
						>
							<p className="font-semibold">At {point.age}</p>
							<dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 tabular-nums">
								<dt className="text-content-secondary">Higher</dt>
								<dd className="text-end">{rm0(point.high)}</dd>
								<dt className="text-content-secondary">Middle</dt>
								<dd className="text-end font-semibold">{rm0(point.mid)}</dd>
								<dt className="text-content-secondary">Lower</dt>
								<dd className="text-end">{rm0(point.low)}</dd>
								<dt className="text-content-secondary">Basic Savings</dt>
								<dd className="text-end">{rm0(point.basic)}</dd>
							</dl>
						</div>
					) : null}
				</div>
			)}

			<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-content-secondary">
				<span className="inline-flex items-center gap-2">
					<span className="h-0.5 w-5 bg-chart-epf" aria-hidden="true" />
					Middle scenario
				</span>
				<span className="inline-flex items-center gap-2">
					<span
						className="h-3 w-5 rounded-[3px] bg-chart-epf opacity-30"
						aria-hidden="true"
					/>
					Lower to higher
				</span>
				<span className="inline-flex items-center gap-2">
					<span
						className="w-5 border-t-[1.5px] border-dashed border-content-secondary"
						aria-hidden="true"
					/>
					EPF Basic Savings
				</span>
				<span className="ms-auto">
					<Button variant="tertiary" onPress={() => setAsTable(!asTable)}>
						{asTable ? "Show as chart" : "Show as table"}
					</Button>
				</span>
			</div>

			<details className="rounded-card bg-surface-neutral p-4 text-small text-content-secondary">
				<summary className="cursor-pointer font-semibold text-content-primary">
					Assumptions used
				</summary>
				<ul className="mt-2 list-disc ps-5">
					<li>
						Sample figures for the showcase: EPF dividends of 4.5%, 5.5% and
						6.3% a year.
					</li>
					<li>Salary rising 3% a year, with 24% of salary going into EPF.</li>
					<li>
						Inflation of 2.5% a year, so every amount is in today's ringgit.
					</li>
					<li>No withdrawals before 60.</li>
				</ul>
			</details>
			<p className="text-small text-content-secondary">
				This is an estimate, not a prediction. It uses the assumptions shown,
				and real results will differ.
			</p>
		</figure>
	);
}

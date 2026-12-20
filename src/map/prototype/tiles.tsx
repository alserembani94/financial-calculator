// PROTOTYPE (#408, #414), throwaway. What each Your map tile shows, by size, in the survey-map
// look: an icon per tile (the Tools menu's and pickers' own), a small picture drawn from the tile's
// own figures, and one hero tile (Left after commitments) with the contour lines.
//
// Colour rules kept: chart colours only for what they already mean (take-home teal, EPF indigo and
// the deductions); everything else is ink on paper. No red or green, no colour fields, no score.
import {
	Briefcase,
	CalendarRange,
	Car,
	Coins,
	House,
	Landmark,
	type LucideIcon,
	ReceiptText,
	ShieldCheck,
	Wallet,
} from "lucide-react";
import { BenchmarkScale, BreakdownBar, ContourLines } from "#/design-system";
import type { Sen } from "#/design-system/lib/money";
import type { TileId } from "./engine";
import type { Lang } from "./words";

export const TILE_ICON: Record<TileId, LucideIcon> = {
	left: Wallet, // Commitments' icon
	takehome: Briefcase, // Salary
	buffer: CalendarRange, // counted in months
	retire: ShieldCheck, // EPF's own icon
	owe: Landmark,
	networth: Coins, // What you own's icon
	tax: ReceiptText, // Tax relief's icon
};

/** The tile that carries the page's one hero treatment. */
export const HERO: TileId = "left";

type Size = { w: number; h: number };
type DataCase = "full" | "partial" | "empty" | "prefill";
const t = (lang: Lang, en: string, ms: string) => (lang === "en" ? en : ms);

export function TileIcon({ id, hero }: { id: TileId; hero?: boolean }) {
	const Icon = TILE_ICON[id];
	return (
		<span
			aria-hidden
			className={`grid size-9 shrink-0 place-items-center rounded-control ${hero ? "bg-surface-elevated text-interactive-primary" : "bg-surface-neutral text-content-secondary"}`}
		>
			<Icon size={18} strokeWidth={1.5} />
		</span>
	);
}

/** The hero's contour lines, kept to the hero tile (one surface per screen). */
export function HeroBackdrop() {
	return (
		// Kept to the top-end corner, away from the text, and left out on narrow tiles,
		// so no line ever crosses a figure or label (text contrast stays measurable).
		<div
			aria-hidden
			className="absolute end-0 top-0 -z-10 hidden h-2/5 w-1/3 @[28rem]:block"
		>
			<ContourLines
				className="size-full opacity-60"
				centerX={400}
				centerY={0}
				rings={6}
			/>
		</div>
	);
}

function Figure({
	children,
	size = "md",
}: {
	children: React.ReactNode;
	size?: "md" | "hero";
}) {
	return (
		<p
			className={
				size === "hero"
					? "font-sans text-title-md tabular-nums @[16rem]:text-title-lg @[24rem]:text-amount-hero"
					: "font-sans text-title-sm font-semibold tabular-nums @[12rem]:text-title-md"
			}
		>
			{/* Keep "RM" with its amount; the unit may wrap under it. */}
			{Array.isArray(children) || typeof children === "string"
				? [children]
						.flat()
						.map((c) =>
							typeof c === "string" ? c.replace("RM ", "RM\u00a0") : c,
						)
				: children}
		</p>
	);
}
function Unit({ children }: { children: React.ReactNode }) {
	return (
		<>
			{" "}
			<span className="text-body font-normal text-content-secondary">
				{children}
			</span>
		</>
	);
}
function Line({ children }: { children: React.ReactNode }) {
	return <p className="mt-1 text-small text-content-secondary">{children}</p>;
}
function Prompt({ children }: { children: React.ReactNode }) {
	return <p className="mt-2 text-content-secondary">{children}</p>;
}

export function TileView({
	id,
	size,
	lang,
	dataCase,
}: {
	id: TileId;
	size: Size;
	lang: Lang;
	dataCase: DataCase;
}) {
	const wide = size.w > 1;
	const tall = size.h > 1;
	const strip = size.w >= 3;
	const partial = dataCase === "partial";
	switch (id) {
		case "left": {
			if (partial)
				return (
					<>
						<Figure size="hero">RM 4,612.30</Figure>
						<Line>
							{t(
								lang,
								"Take-home, before any commitments",
								"Gaji bersih, sebelum komitmen",
							)}
						</Line>
						<Prompt>
							{t(
								lang,
								"Add commitments to see what's left.",
								"Tambah komitmen untuk melihat bakinya.",
							)}
						</Prompt>
					</>
				);
			const figure = (
				<div>
					<Figure size="hero">
						RM 2,762.30<Unit>{t(lang, "a month", "sebulan")}</Unit>
					</Figure>
					<Line>
						{t(
							lang,
							"Take-home RM 4,612.30 minus commitments RM 1,850.00",
							"Gaji bersih RM 4,612.30 tolak komitmen RM 1,850.00",
						)}
					</Line>
				</div>
			);
			const scale = (
				<div>
					<p className="text-small">
						{t(lang, "Debt service ratio (DSR)", "Nisbah khidmat hutang (DSR)")}
						: <strong className="tabular-nums">34%</strong>
					</p>
					<BenchmarkScale
						className="mt-2"
						min={0}
						max={100}
						value={34}
						benchmark={60}
						concernSide="above"
						valueLabel="34%"
						benchmarkLabel="BNM 60%"
						band={{
							from: 30,
							to: 40,
							label: t(lang, "PIDM 30% to 40%", "PIDM 30% hingga 40%"),
						}}
					/>
				</div>
			);
			if (strip)
				return (
					<div className="grid grid-cols-2 items-center gap-6">
						<div>
							{figure}
							<Split lang={lang} />
						</div>
						{scale}
					</div>
				);
			return (
				<>
					{figure}
					{tall && <Split lang={lang} />}
					<div className="mt-4">{scale}</div>
					{tall && (
						<Line>
							{t(
								lang,
								"Net disposable income (NDI): RM 2,762.30 a month",
								"Pendapatan boleh guna bersih (NDI): RM 2,762.30 sebulan",
							)}
						</Line>
					)}
				</>
			);
		}
		case "takehome":
			return (
				<>
					<Figure>
						RM 4,612.30<Unit>{t(lang, "a month", "sebulan")}</Unit>
					</Figure>
					{!wide && (
						<Line>
							{t(
								lang,
								"From RM 6,000.00 gross",
								"Daripada gaji kasar RM 6,000.00",
							)}
						</Line>
					)}
					{wide && !tall && <PayStrip lang={lang} />}
					{tall && (
						<BreakdownBar
							className="mt-3"
							underShare={(s) => t(lang, `under ${s}`, `bawah ${s}`)}
							segments={[
								{
									series: "takehome",
									label: t(lang, "Take-home", "Gaji bersih"),
									amount: 461230 as Sen,
								},
								{ series: "epf", label: "EPF", amount: 66000 as Sen },
								{ series: "socso", label: "SOCSO", amount: 2975 as Sen },
								{ series: "eis", label: "EIS", amount: 1190 as Sen },
								{ series: "pcb", label: "PCB", amount: 68605 as Sen },
							]}
						/>
					)}
				</>
			);
		case "buffer":
			if (partial)
				return (
					<Prompt>
						{t(
							lang,
							"Add what you own to see this.",
							"Tambah apa yang anda miliki untuk melihat angka ini.",
						)}
					</Prompt>
				);
			return (
				<>
					<Figure>
						6.7<Unit>{t(lang, "months", "bulan")}</Unit>
					</Figure>
					<Line>
						{wide
							? t(
									lang,
									"RM 12,400 you can use now covers about 6.7 months of your commitments",
									"RM 12,400 yang boleh digunakan sekarang cukup untuk lebih kurang 6.7 bulan komitmen anda",
								)
							: t(
									lang,
									"of commitments, from RM 12,400",
									"komitmen, daripada RM 12,400",
								)}
					</Line>
					{wide && <Months covered={6.7} lang={lang} />}
				</>
			);
		case "retire":
			return (
				<>
					<Figure>RM 58,300</Figure>
					<Line>
						{t(lang, "In Persaraan now", "Dalam Akaun Persaraan sekarang")}
					</Line>
					{wide && <Curve lang={lang} tall={tall} />}
				</>
			);
		case "owe":
			if (partial)
				return (
					<Prompt>
						{t(
							lang,
							"Add commitments to see this.",
							"Tambah komitmen untuk melihat angka ini.",
						)}
					</Prompt>
				);
			return (
				<>
					<Figure>RM 186,500</Figure>
					<Line>{t(lang, "Across 2 loans", "Bagi 2 pinjaman")}</Line>
					{wide && <Loans lang={lang} />}
				</>
			);
		case "networth":
			if (partial)
				return (
					<Prompt>
						{t(
							lang,
							"Add what you own to see this.",
							"Tambah apa yang anda miliki untuk melihat angka ini.",
						)}
					</Prompt>
				);
			return (
				<>
					<Figure>RM 74,900</Figure>
					<Line>
						{t(lang, "Without EPF: RM 16,600", "Tanpa KWSP: RM 16,600")}
					</Line>
					{wide && <OwnOwe lang={lang} />}
				</>
			);
		case "tax":
			if (partial)
				return (
					<>
						<Figure>RM 0</Figure>
						<Line>
							{t(lang, "No reliefs added yet", "Belum ada pelepasan ditambah")}
						</Line>
					</>
				);
			return (
				<>
					<Figure>RM 14,250</Figure>
					<Line>
						{t(
							lang,
							"Relief used so far · possible refund about RM 620",
							"Pelepasan digunakan setakat ini · anggaran bayaran balik lebih kurang RM 620",
						)}
					</Line>
					{wide && <Reliefs lang={lang} />}
				</>
			);
	}
}

/** Take-home split into commitments and what's left: one track, two parts, named in place. */
function Split({ lang }: { lang: Lang }) {
	return (
		<div
			className="mt-4"
			role="img"
			aria-label={t(
				lang,
				"Of RM 4,612.30 take-home, RM 1,850.00 goes to commitments and RM 2,762.30 is left.",
				"Daripada gaji bersih RM 4,612.30, RM 1,850.00 untuk komitmen dan RM 2,762.30 berbaki.",
			)}
		>
			<div className="flex h-3 gap-0.5">
				<div
					className="rounded-bar bg-content-tertiary"
					style={{ flexGrow: 1850 }}
				/>
				<div
					className="rounded-bar bg-chart-takehome"
					style={{ flexGrow: 2762 }}
				/>
			</div>
			<div
				className="mt-1.5 flex flex-wrap justify-between gap-x-2 text-caption text-content-secondary"
				aria-hidden
			>
				<span>{t(lang, "Commitments", "Komitmen")}</span>
				<span>{t(lang, "Left", "Baki")}</span>
			</div>
		</div>
	);
}

/** The payslip in one thin strip, with its two biggest parts named. */
function PayStrip({ lang }: { lang: Lang }) {
	const parts: [string, number][] = [
		["bg-chart-takehome", 461230],
		["bg-chart-epf", 66000],
		["bg-chart-socso", 2975],
		["bg-chart-eis", 1190],
		["bg-chart-pcb", 68605],
	];
	return (
		<div className="mt-3">
			<div className="flex h-2.5 gap-0.5" aria-hidden>
				{parts.map(([c, v]) => (
					<div
						key={c}
						className={`min-w-1 rounded-bar ${c}`}
						style={{ flexGrow: v }}
					/>
				))}
			</div>
			<p className="mt-1.5 text-caption text-content-secondary">
				{t(
					lang,
					"77% take-home · 11% EPF · 11% PCB · from RM 6,000.00 gross",
					"77% gaji bersih · 11% KWSP · 11% PCB · daripada gaji kasar RM 6,000.00",
				)}
			</p>
		</div>
	);
}

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** A year of months as cells, filled as far as the buffer covers. No target, no colour signal. */
function Months({ covered, lang }: { covered: number; lang: Lang }) {
	return (
		<div
			className="mt-3"
			role="img"
			aria-label={t(
				lang,
				`About ${covered} of 12 months covered.`,
				`Lebih kurang ${covered} daripada 12 bulan.`,
			)}
		>
			<div className="grid grid-cols-12 gap-1">
				{MONTHS.map((m) => {
					const fill = Math.max(0, Math.min(1, covered - (m - 1)));
					return (
						<div
							key={m}
							className="relative h-5 overflow-hidden rounded-sm border border-content-tertiary"
						>
							<div
								className="absolute inset-y-0 left-0 bg-content-secondary"
								style={{ width: `${fill * 100}%` }}
							/>
						</div>
					);
				})}
			</div>
			<div
				className="mt-1 flex justify-between text-caption text-content-tertiary"
				aria-hidden
			>
				<span>{t(lang, "1 month", "1 bulan")}</span>
				<span>{t(lang, "12 months", "12 bulan")}</span>
			</div>
		</div>
	);
}

/** Persaraan from now to 60, with KWSP's Basic Savings line. Indigo, as on Your map and the Simulator. */
function Curve({ lang, tall }: { lang: Lang; tall: boolean }) {
	return (
		<div className="mt-3">
			<svg
				viewBox="0 0 300 100"
				preserveAspectRatio="none"
				className={`w-full overflow-visible ${tall ? "h-32" : "h-14"}`}
				role="img"
				aria-label={t(
					lang,
					"Persaraan projected from RM 58,300 now to RM 612,400 at 60, above Basic Savings of RM 270,000.",
					"Unjuran Akaun Persaraan daripada RM 58,300 sekarang kepada RM 612,400 pada umur 60, melebihi Simpanan Asas RM 270,000.",
				)}
			>
				<path
					d="M0 95 C 90 92, 190 70, 300 8 L 300 100 L 0 100 Z"
					className="fill-chart-projection-band"
				/>
				<line
					x1="0"
					y1="56"
					x2="300"
					y2="56"
					className="stroke-content-tertiary"
					strokeDasharray="5 4"
					vectorEffect="non-scaling-stroke"
				/>
				<path
					d="M0 95 C 90 92, 190 70, 300 8"
					fill="none"
					className="stroke-chart-projection"
					strokeWidth="2.5"
					vectorEffect="non-scaling-stroke"
				/>
			</svg>
			<div
				className="mt-1 flex justify-between gap-2 text-caption text-content-secondary"
				aria-hidden
			>
				<span>{t(lang, "Now, 32", "Sekarang, 32")}</span>
				<span className="text-end">
					{t(lang, "At 60: RM 612,400", "Pada umur 60: RM 612,400")}
				</span>
			</div>
			{tall && (
				<p className="mt-2 text-caption text-content-tertiary">
					{t(
						lang,
						"Dashed line: Basic Savings at 60, RM 270,000 (KWSP, 2026)",
						"Garis putus-putus: Simpanan Asas pada umur 60, RM 270,000 (KWSP, 2026)",
					)}
				</p>
			)}
		</div>
	);
}

/** Each loan as its share of what's owed, named with its kind's own icon. Ink only. */
function Loans({ lang }: { lang: Lang }) {
	const loans: [LucideIcon, string, number][] = [
		[House, t(lang, "House", "Rumah"), 158000],
		[Car, t(lang, "Car", "Kereta"), 28500],
	];
	return (
		<div className="mt-3">
			<div className="flex h-2.5 gap-0.5" aria-hidden>
				{loans.map(([, n, v], i) => (
					<div
						key={n}
						className={`rounded-bar ${i === 0 ? "bg-content-secondary" : "bg-content-tertiary"}`}
						style={{ flexGrow: v }}
					/>
				))}
			</div>
			<ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-caption text-content-secondary">
				{loans.map(([Icon, n, v]) => (
					<li key={n} className="inline-flex items-center gap-1">
						<Icon aria-hidden size={14} strokeWidth={1.5} />
						{n} RM {v.toLocaleString("en-MY")}
					</li>
				))}
			</ul>
		</div>
	);
}

/** What you own against what you owe, on one scale; the EPF part of owning in EPF's indigo. */
function OwnOwe({ lang }: { lang: Lang }) {
	const max = 261400;
	return (
		<div className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5 text-caption text-content-secondary">
			<span>{t(lang, "Own", "Milik")}</span>
			<div className="flex h-2.5 gap-0.5" aria-hidden>
				<div
					className="rounded-bar bg-chart-epf"
					style={{ width: `${(58300 / max) * 100}%` }}
				/>
				<div
					className="rounded-bar bg-content-secondary"
					style={{ width: `${(203100 / max) * 100}%` }}
				/>
			</div>
			<span>{t(lang, "Owe", "Hutang")}</span>
			<div className="flex h-2.5" aria-hidden>
				<div
					className="rounded-bar bg-content-tertiary"
					style={{ width: `${(186500 / max) * 100}%` }}
				/>
			</div>
			<span />
			<span>
				{t(
					lang,
					"Own RM 261,400 (EPF RM 58,300) · owe RM 186,500",
					"Milik RM 261,400 (KWSP RM 58,300) · hutang RM 186,500",
				)}
			</span>
		</div>
	);
}

/** The main relief types as marks: full = limit reached, half = room left, ring = none claimed. No names. */
function Reliefs({ lang }: { lang: Lang }) {
	const marks = [
		"full",
		"full",
		"full",
		"full",
		"half",
		"half",
		"half",
		"none",
		"none",
		"none",
		"none",
		"none",
	].map((m, n) => ({ m, k: `r${n}` }));
	return (
		<div className="mt-3">
			<div
				className="flex flex-wrap gap-1.5"
				role="img"
				aria-label={t(
					lang,
					"4 relief types at their limit, 3 with room left, 5 not claimed.",
					"4 jenis pelepasan sudah penuh, 3 masih ada baki, 5 belum dituntut.",
				)}
			>
				{marks.map(({ m, k }) => (
					<span
						key={k}
						className={`size-3.5 rounded-full border-2 border-content-secondary ${m === "full" ? "bg-content-secondary" : m === "half" ? "bg-[linear-gradient(90deg,var(--app-content-secondary)_50%,transparent_50%)]" : ""}`}
					/>
				))}
			</div>
			<p className="mt-1.5 text-caption text-content-secondary">
				{t(
					lang,
					"3 relief types still have room",
					"3 jenis pelepasan masih ada baki",
				)}
			</p>
		</div>
	);
}

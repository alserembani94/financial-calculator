// Your map's overview (#419, spec #415): the seven tiles on the bento grid, in default layout A.
// Left after commitments and Take-home show their figures, from Commitments' and Salary's own
// modules; the other five are prompts until their tickets (#420 to #422). Display only: arranging
// is #424.

import {
	Briefcase,
	CalendarRange,
	Coins,
	Landmark,
	type LucideIcon,
	ReceiptText,
	ShieldCheck,
	Wallet,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import type { Line } from "#/commitments/index";
import { DSR_TONE } from "#/commitments/MeasureCards";
import { BENCHMARKS } from "#/commitments/sources";
import { thisMonth } from "#/commitments/storage";
import { commitmentsAgainst, type Pay } from "#/commitments/take-home";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import {
	BenchmarkScale,
	BentoGrid,
	type BentoItem,
	BreakdownBar,
	type BreakdownSegment,
	formatRinggit,
	Signal,
	SplitBar,
	Tile,
	TileFigure,
	type TileVariant,
} from "#/design-system";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { EPF_HASH } from "#/what-you-own/epf";
import { placesByColumns, TILE_IDS, type TileId } from "./layout";
import { OVERVIEW_WORDS } from "./words";

/** Each tile's icon: its source page's own (spec #415, "Tile look"). */
export const TILE_ICON: Record<TileId, LucideIcon> = {
	left: Wallet,
	takehome: Briefcase,
	buffer: CalendarRange,
	retire: ShieldCheck,
	owe: Landmark,
	networth: Coins,
	tax: ReceiptText,
};

/** The scale runs from 0% to 100%, as Commitments' does: a DSR above it sits at the end. */
const SCALE_MAX = 10_000;

/** One tile's content: everything but its title and icon, which come from its id. */
interface TileContent {
	variant: TileVariant;
	href: string;
	see: string;
	figure?: ReactNode;
	line?: ReactNode;
	children?: ReactNode;
}

export interface OverviewProps {
	/** The take-home of the Details shown, with Salary's breakdown; null with none. */
	pay: Pay | null;
	/** The commitments shown: the saved ones, or a link's while they show (#229). */
	lines: readonly Line[];
	/**
	 * Commitments were saved, even with no lines, or a link's show: they count as RM 0 then
	 * (story 42), so the tile shows a DSR of 0% rather than asking for commitments.
	 */
	hasCommitments: boolean;
}

/** The overview's bento grid, in the default layout. */
export function Overview({ pay, lines, hasCommitments }: OverviewProps) {
	const { OVERVIEW, TITLE } = useWords(OVERVIEW_WORDS);
	const left = useLeftTile(pay, lines, hasCommitments);
	const takehome = useTakeHomeTile(pay);
	const prompts = usePromptTiles();
	const content: Record<TileId, TileContent> = {
		left,
		takehome,
		...prompts,
	};
	const places = placesByColumns();
	const items: BentoItem[] = TILE_IDS.flatMap((id) => {
		const at = places.get(id);
		if (!at) return [];
		const { variant, href, see, figure, line, children } = content[id];
		return [
			{
				id,
				at,
				children: (
					<Tile
						variant={variant}
						title={TITLE[id]}
						icon={TILE_ICON[id]}
						href={href}
						see={see}
						figure={figure}
						line={line}
					>
						{children}
					</Tile>
				),
			},
		];
	});
	return <BentoGrid aria-label={OVERVIEW} items={items} />;
}

/**
 * Left after commitments (stories 8 to 16, 41, 42): always the hero. With a salary and
 * commitments (saved, even none, or a link's), what's left a month with the line under it,
 * Commitments' split as two parts, the DSR against BNM's 60% line with PIDM's band unlabelled,
 * Commitments' signal, the sources, the NDI line as BNM's measure, and BNM's pair note only when
 * it applies. Every figure and word is Commitments' (`commitmentsAgainst`, its wording).
 */
function useLeftTile(
	pay: Pay | null,
	lines: readonly Line[],
	hasCommitments: boolean,
): TileContent {
	const { A_MONTH, LEFT, SEE } = useWords(OVERVIEW_WORDS);
	const { DSR, HERO, NDI } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	// This month, read once as the page arrives, as Commitments reads it.
	const [month] = useState(() => thisMonth());
	if (pay === null)
		return {
			variant: "hero",
			href: href("/salary"),
			see: SEE.salary,
			line: LEFT.noSalary,
		};
	const { takeHome } = pay;
	if (!hasCommitments && lines.length === 0)
		return {
			variant: "hero",
			href: href("/commitments"),
			see: SEE.commitments,
			figure: (
				<TileFigure
					size="hero"
					unit={A_MONTH}
					data={{ "data-figure": "take-home", "data-sen": takeHome.amount }}
				>
					{formatRinggit(takeHome.amount)}
				</TileFigure>
			),
			line: LEFT.beforeCommitments,
			children: <p className="text-body">{LEFT.addCommitments}</p>,
		};
	const { leftAfter, measures, total } = commitmentsAgainst(
		lines,
		takeHome,
		month,
	);
	const { amounts, over } = leftAfter;
	// Saved with no loans and credit: RM 0 of them, a DSR of 0% and NDI of all of take-home (story
	// 42). With loans, Commitments' own measures.
	const dsr = measures?.dsr ?? { basisPoints: 0, side: "below" as const };
	const ndi = measures?.ndi ?? { sen: takeHome.amount, side: "clear" as const };
	return {
		variant: "hero",
		href: href("/commitments"),
		see: SEE.commitments,
		figure: (
			<TileFigure
				size="hero"
				unit={A_MONTH}
				data={{ "data-figure": "left-after", "data-sen": amounts.left }}
			>
				{formatRinggit(amounts.left)}
			</TileFigure>
		),
		line: (
			<>
				<p data-figure="take-home" data-sen={takeHome.amount}>
					{HERO.from(takeHome.amount, total)}
				</p>
				{over > 0 ? (
					<p
						className="text-content-primary"
						data-figure="over"
						data-sen={over}
					>
						{HERO.over(over)}
					</p>
				) : null}
			</>
		),
		children: (
			<div className="flex flex-col gap-4">
				<SplitBar
					label={HERO.bar(leftAfter)}
					parts={[
						{
							label: LEFT.split.commitments,
							amount: amounts.loans + amounts.payments,
							series: "ink",
						},
						{
							label: LEFT.split.left,
							amount: amounts.left,
							series: "takehome",
						},
					]}
				/>
				<div className="flex flex-col gap-1">
					<p className="text-small font-semibold">{DSR.title}</p>
					<p
						className="text-title-sm tabular-nums"
						data-figure="dsr"
						data-basis-points={dsr.basisPoints}
					>
						{DSR.percent(dsr.basisPoints)}
					</p>
					<Signal tone={DSR_TONE[dsr.side]} className="self-start">
						{DSR.signal[dsr.side]}
					</Signal>
					<BenchmarkScale
						min={0}
						max={SCALE_MAX}
						value={dsr.basisPoints}
						benchmark={BENCHMARKS.dsrHigh.basisPoints}
						concernSide="above"
						valueLabel={DSR.percent(dsr.basisPoints)}
						benchmarkLabel={DSR.marker}
						// PIDM's range, shaded and unlabelled (story 10): the sources line names PIDM.
						band={{
							from: BENCHMARKS.pidmAdvisable.from,
							to: BENCHMARKS.pidmAdvisable.to,
						}}
						label={DSR.scale(dsr.basisPoints)}
					/>
					<p className="text-caption text-content-secondary">{LEFT.sources}</p>
				</div>
				<div className="flex flex-col gap-1">
					<p
						className="text-small text-content-secondary"
						data-figure="ndi"
						data-sen={ndi.sen}
					>
						{LEFT.ndi(ndi.sen)}
					</p>
					{/* BNM's pair note, only when NDI is under RM 1,000 with a DSR above 60% (story 14). */}
					{ndi.side === "concern" ? (
						<Signal tone="concern" className="self-start">
							{NDI.signal.concern}
						</Signal>
					) : null}
				</div>
			</div>
		),
	};
}

/**
 * Take-home (stories 20 to 22): the figure a month, from Salary's breakdown of the Details shown,
 * with the gross under it; a thin strip of the five parts, which becomes Salary's BreakdownBar in
 * a large tile (tile-lg and wider).
 */
function useTakeHomeTile(pay: Pay | null): TileContent {
	const { A_MONTH, SEE, TAKE_HOME } = useWords(OVERVIEW_WORDS);
	const { BREAKDOWN } = useWords(SALARY_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const href = usePageHref();
	if (pay === null)
		return {
			variant: "prompt",
			href: href("/salary"),
			see: SEE.salary,
			line: TAKE_HOME.noSalary,
		};
	const b = pay.breakdown;
	const segments: BreakdownSegment[] = [
		{ series: "takehome", label: BREAKDOWN.bar.takehome, amount: b.takeHome },
		{ series: "epf", label: BREAKDOWN.bar.epf, amount: b.epf.employee },
		{ series: "socso", label: BREAKDOWN.bar.socso, amount: b.socso.employee },
		{ series: "eis", label: BREAKDOWN.bar.eis, amount: b.eis.employee },
		{ series: "pcb", label: BREAKDOWN.bar.pcb, amount: b.pcb.amount },
	];
	return {
		variant: "plain",
		href: href("/salary"),
		see: SEE.salary,
		figure: (
			<TileFigure
				unit={A_MONTH}
				data={{ "data-figure": "take-home", "data-sen": pay.takeHome.amount }}
			>
				{formatRinggit(pay.takeHome.amount)}
			</TileFigure>
		),
		line: (
			<p data-figure="gross" data-sen={b.grossSalary}>
				{TAKE_HOME.from(b.grossSalary)}
			</p>
		),
		children: (
			<>
				<div
					role="img"
					aria-label={TAKE_HOME.strip(b.grossSalary, segments)}
					data-picture="strip"
					className="flex h-2.5 gap-0.5 @tile-lg/tile:hidden"
				>
					{segments
						.filter((s) => s.amount > 0)
						.map((s) => (
							<div
								key={s.series}
								className={`min-w-1 rounded-bar ${STRIP_FILL[s.series]}`}
								style={{ flexGrow: s.amount, flexBasis: 0 }}
							/>
						))}
				</div>
				<div data-picture="breakdown" className="hidden @tile-lg/tile:block">
					<BreakdownBar segments={segments} underShare={CONTROLS.underShare} />
				</div>
			</>
		),
	};
}

const STRIP_FILL: Record<BreakdownSegment["series"], string> = {
	takehome: "bg-chart-takehome",
	epf: "bg-chart-epf",
	socso: "bg-chart-socso",
	eis: "bg-chart-eis",
	pcb: "bg-chart-pcb",
};

/** The five tiles still to come (#420 to #422), as prompts: a dashed edge, a line and the page. */
function usePromptTiles(): Record<
	"buffer" | "retire" | "owe" | "networth" | "tax",
	TileContent
> {
	const { PROMPT, SEE } = useWords(OVERVIEW_WORDS);
	const href = usePageHref();
	const own = href("/what-you-own");
	const prompt = (line: string, to: string, see: string): TileContent => ({
		variant: "prompt",
		href: to,
		see,
		line,
	});
	return {
		buffer: prompt(PROMPT.buffer, own, SEE.whatYouOwn),
		retire: prompt(PROMPT.retire, `${own}${EPF_HASH}`, SEE.whatYouOwn),
		owe: prompt(PROMPT.owe, href("/commitments"), SEE.commitments),
		networth: prompt(PROMPT.networth, own, SEE.whatYouOwn),
		tax: prompt(PROMPT.tax, href("/tax-relief"), SEE.taxRelief),
	};
}

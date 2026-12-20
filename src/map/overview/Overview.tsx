// Your map's overview (#419, spec #415): the seven tiles on the bento grid, in default layout A.
// Left after commitments and Take-home show their figures, from Commitments' and Salary's own
// modules; Safety buffer, What you owe and Net worth (#420) What you own's, from its own measures;
// the other two are prompts until their tickets (#421, #422). Display only: arranging is #424.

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
import { KIND_ICONS } from "#/commitments/kind-icons";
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
	type KindBar,
	KindBars,
	MonthCells,
	OwnOweBar,
	Signal,
	SplitBar,
	Tile,
	TileFigure,
	type TileVariant,
} from "#/design-system";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { type WhatYouOwn, whatYouOwn } from "#/what-you-own/calculate";
import { EPF_HASH } from "#/what-you-own/epf";
import { withFigures } from "#/what-you-own/form-parts";
import type { Item } from "#/what-you-own/index";
import { formatTenths, measures } from "#/what-you-own/measures";
import { WHAT_YOU_OWN_WORDS } from "#/what-you-own/words";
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
	/** What you own's list as shown: the saved one, or a link's while it shows (#320). */
	ownItems: readonly Item[];
	/** The age saved with Salary's details, as What you own reads EPF's accounts by it. */
	age: number | null;
}

/** The overview's bento grid, in the default layout. */
export function Overview({
	pay,
	lines,
	hasCommitments,
	ownItems,
	age,
}: OverviewProps) {
	const { OVERVIEW, TITLE } = useWords(OVERVIEW_WORDS);
	// This month, read once as the page arrives, as Commitments and What you own read it.
	const [month] = useState(thisMonth);
	// What you own's figures, as that page works them out from the same list, age, lines and month.
	const own = whatYouOwn(ownItems, { age, lines, month });
	const left = useLeftTile(pay, lines, hasCommitments, month);
	const takehome = useTakeHomeTile(pay);
	const buffer = useBufferTile(own, pay, lines, hasCommitments, ownItems, {
		age,
		month,
	});
	const owe = useOweTile(own, hasCommitments);
	const networth = useNetWorthTile(own, ownItems);
	const prompts = usePromptTiles();
	const content: Record<TileId, TileContent> = {
		left,
		takehome,
		buffer,
		owe,
		networth,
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
	month: string,
): TileContent {
	const { A_MONTH, LEFT, SEE } = useWords(OVERVIEW_WORDS);
	const { DSR, HERO, NDI } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	if (pay === null)
		return {
			variant: "hero",
			href: href("/salary"),
			see: SEE.salary,
			line: LEFT.noSalary,
		};
	const { takeHome } = pay;
	if (!hasCommitments)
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
				<div data-picture="strip" className="@tile-lg/tile:hidden">
					<BreakdownBar
						variant="strip"
						segments={segments}
						label={TAKE_HOME.strip(b.grossSalary, segments)}
					/>
				</div>
				<div data-picture="breakdown" className="hidden @tile-lg/tile:block">
					<BreakdownBar segments={segments} underShare={CONTROLS.underShare} />
				</div>
			</>
		),
	};
}

/**
 * A line with amounts in it, for a tile, as What you own shows its lines (`withFigures`): an amount
 * breaks only after a comma, and a minus stays with the "RM" after it, so a figure below zero never
 * breaks after its sign (RE419-2; #430 will keep it so in `formatRinggit`, on every page).
 */
const amountsLine = (text: string) =>
	withFigures(text.replaceAll("-RM", "-\u2060RM"));

/** Where What you own's measures start a figure's tile: the figures only, to show. */
const MEASURES_PICTURE = "hidden @tile-sm/tile:block";

/**
 * Safety buffer (stories 23 to 27; decision #403): What you own's "available now" group over
 * commitments a month (loans and credit and other payments, Salary's zakat line in, ended lines
 * out, as Commitments' total), in months to one decimal: What you own's own measure
 * (`measures().months`), so the two pages give one figure. Months only: no bands, no target.
 * - No Commitments saved: a prompt to add them, leading to Commitments.
 * - Saved, with nothing counting this month: "No commitments to cover", no figure (story 26).
 * - Nothing available now (or nothing on What you own): 0.0 months.
 * Month cells from tile-sm (16rem), up to 12.
 */
function useBufferTile(
	own: WhatYouOwn,
	pay: Pay | null,
	lines: readonly Line[],
	hasCommitments: boolean,
	items: readonly Item[],
	{ age, month }: { age: number | null; month: string },
): TileContent {
	const { BUFFER, SEE } = useWords(OVERVIEW_WORDS);
	const { MEASURES } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	if (!hasCommitments)
		return {
			variant: "prompt",
			href: href("/commitments"),
			see: SEE.commitments,
			line: BUFFER.addCommitments,
		};
	const takeHome = pay?.takeHome ?? null;
	// Commitments a month as Commitments' hero counts them, as What you own's measure takes them.
	const { total } = commitmentsAgainst(lines, takeHome, month);
	const { months } = measures(own, items, {
		commitments: total,
		takeHome: takeHome?.amount ?? null,
		age,
	});
	const to = href("/what-you-own");
	if (months === null)
		return {
			variant: "plain",
			href: to,
			see: SEE.whatYouOwn,
			line: <p data-note="no-commitments">{BUFFER.noCommitments}</p>,
		};
	return {
		variant: "plain",
		href: to,
		see: SEE.whatYouOwn,
		figure: (
			<TileFigure
				unit={BUFFER.unit}
				data={{ "data-figure": "months", "data-tenths": months.tenths }}
			>
				{formatTenths(months.tenths)}
			</TileFigure>
		),
		line: (
			<>
				<p>{BUFFER.covers(months.tenths)}</p>
				<p
					data-figure="available"
					data-sen={months.available}
					data-commitments={months.commitments}
				>
					{amountsLine(
						MEASURES.monthsWorking(months.available, months.commitments),
					)}
				</p>
			</>
		),
		children: (
			<div data-picture="months" className={MEASURES_PICTURE}>
				<MonthCells
					tenths={months.tenths}
					label={BUFFER.cells(months.tenths)}
					endLabel={BUFFER.cellsEnd}
				/>
			</div>
		),
	};
}

/**
 * What you owe (story 33): what's still owed on Commitments' loans and cards, as What you own
 * counts it (`whatYouOwn().owe`, from Commitments' `owed`), with how many lines it's from and the
 * ones left out for want of an amount, in What you own's words. Loans by kind (KindBars) in a large
 * tile (tile-md, 24rem, and wider). No Commitments saved: the prompt, leading to Commitments.
 */
function useOweTile(own: WhatYouOwn, hasCommitments: boolean): TileContent {
	const { OWE, PROMPT, SEE } = useWords(OVERVIEW_WORDS);
	const { HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const { KIND_NAMES } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const to = href("/commitments");
	if (!hasCommitments)
		return {
			variant: "prompt",
			href: to,
			see: SEE.commitments,
			line: PROMPT.owe,
		};
	const counted = own.owed.filter(({ owed }) => owed !== null);
	// Each kind once, in the order its first line was added, with what's owed on it in total.
	const kinds: KindBar[] = [];
	for (const { line, owed } of counted) {
		const kind = kinds.find(({ id }) => id === line.kind);
		if (kind) kind.amount += owed ?? 0;
		else
			kinds.push({
				id: line.kind,
				label: KIND_NAMES[line.kind],
				icon: KIND_ICONS[line.kind],
				amount: owed ?? 0,
			});
	}
	return {
		variant: "plain",
		href: to,
		see: SEE.commitments,
		figure: (
			<TileFigure data={{ "data-figure": "owe", "data-sen": own.owe }}>
				{formatRinggit(own.owe)}
			</TileFigure>
		),
		line: (
			<>
				{own.owed.length === 0 ? (
					<p data-note="none-owed">{OWE.none}</p>
				) : counted.length > 0 ? (
					<p>{OWE.from(counted.length)}</p>
				) : null}
				{own.uncounted > 0 ? (
					<p data-note="uncounted">{HERO.uncounted(own.uncounted)}</p>
				) : null}
			</>
		),
		children:
			kinds.length > 0 ? (
				<div data-picture="kinds" className="hidden @tile-md/tile:block">
					<KindBars kinds={kinds} label={OWE.kinds} />
				</div>
			) : undefined,
	};
}

/**
 * Net worth (stories 34, 35): What you own's net worth and the figure without EPF, from the same
 * list, age, lines and month (`whatYouOwn`), so the two pages never give two figures; below zero,
 * What you own's plain sentence. It has no published benchmark, and says so: no signal. What's
 * owned against what's owed (OwnOweBar) from tile-sm (16rem). Nothing entered on What you own: the
 * prompt, as What you own shows its empty state then (EPF entered, even at 0.00, is something).
 */
function useNetWorthTile(own: WhatYouOwn, items: readonly Item[]): TileContent {
	const { NET_WORTH, PROMPT, SEE } = useWords(OVERVIEW_WORDS);
	const { HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const to = href("/what-you-own");
	if (items.length === 0)
		return {
			variant: "prompt",
			href: to,
			see: SEE.whatYouOwn,
			line: PROMPT.networth,
		};
	return {
		variant: "plain",
		href: to,
		see: SEE.whatYouOwn,
		figure: (
			<TileFigure data={{ "data-figure": "net-worth", "data-sen": own.net }}>
				{formatRinggit(own.net)}
			</TileFigure>
		),
		line: (
			<>
				<p data-figure="without-epf" data-sen={own.withoutEpf}>
					{amountsLine(NET_WORTH.withoutEpf(own.withoutEpf))}
				</p>
				{own.net < 0 ? <p>{HERO.negative}</p> : null}
				<p data-note="no-benchmark">{NET_WORTH.noBenchmark}</p>
			</>
		),
		children: (
			<div data-picture="own-owe" className={MEASURES_PICTURE}>
				<OwnOweBar
					own={{ label: NET_WORTH.bar.own, amount: own.own }}
					owe={{ label: NET_WORTH.bar.owe, amount: own.owe }}
					label={HERO.ownOwe(own.own, own.owe)}
				/>
			</div>
		),
	};
}

/** The two tiles still to come (#421, #422), as prompts: a dashed edge, a line and the page. */
function usePromptTiles(): Record<"retire" | "tax", TileContent> {
	const { PROMPT, SEE } = useWords(OVERVIEW_WORDS);
	const href = usePageHref();
	const prompt = (line: string, to: string, see: string): TileContent => ({
		variant: "prompt",
		href: to,
		see,
		line,
	});
	return {
		retire: prompt(
			PROMPT.retire,
			`${href("/what-you-own")}${EPF_HASH}`,
			SEE.whatYouOwn,
		),
		tax: prompt(PROMPT.tax, href("/tax-relief"), SEE.taxRelief),
	};
}

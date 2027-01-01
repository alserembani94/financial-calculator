// Your map's overview (#419, spec #415): the seven tiles on the bento grid, in default layout A.
// Left after commitments and Take-home show their figures, from Commitments' and Salary's own
// modules; Safety buffer, What you owe and Net worth (#420) What you own's, from its own measures;
// EPF retirement savings (#421) Your map's own projection, the Simulator's line under EPF's
// benchmarks; Tax relief this year (#422) the Tax relief page's. Arranged in ./Arrange.tsx (#424).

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
import { countedPay, type Details, type Year } from "#/breakdown";
import { EPF_STOPS_AT_AGE } from "#/breakdown/details";
import type { Line, SalaryPaid } from "#/commitments/index";
import { KIND_ICONS } from "#/commitments/kind-icons";
import { DSR_TONE } from "#/commitments/MeasureCards";
import { BENCHMARKS } from "#/commitments/sources";
import { thisMonth } from "#/commitments/storage";
import {
	commitmentsAgainst,
	type Pay,
	type TakeHome,
} from "#/commitments/take-home";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import {
	BenchmarkScale,
	BreakdownBar,
	type BreakdownSegment,
	formatRinggit,
	type KindBar,
	KindBars,
	MiniCurve,
	MonthCells,
	OwnOweBar,
	ReliefMarks,
	type Sen,
	Signal,
	type SignalTone,
	SplitBar,
	Tile,
	TileFigure,
	type TileVariant,
} from "#/design-system";
import { MAP_WORDS } from "#/map/words";
import {
	ALL_COUNTED_FROM_AGE,
	DATA_SOURCES,
	DIVIDEND_YEARS,
	LAST_PUBLISHED_BASIC_SAVINGS,
	projection,
	type Savings,
	type Side,
	shownAmount,
} from "#/projection";
import { countsCommission, hasOtherPay } from "#/salary/facts";
import { SALARY_WORDS } from "#/salary/words";
import { usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { type SalaryShown, withRoom, yearFigures } from "#/tax/figures";
import { isZakatEntry, type TaxRecord, type YesNo } from "#/tax/storage";
import { TAX_WORDS } from "#/tax/words";
import { chosenYear, openingYear } from "#/tax/year";
import type { WhatYouOwn } from "#/what-you-own/calculate";
import { accountsAt, EPF_HASH, epfTotal, isFrom55 } from "#/what-you-own/epf";
import { ownFigures } from "#/what-you-own/figures";
import { withFigures } from "#/what-you-own/form-parts";
import { type Item, isEpfItem } from "#/what-you-own/index";
import { formatTenths, type MonthsCovered } from "#/what-you-own/measures";
import {
	type ProjectionSettings,
	projectionPlan,
} from "#/what-you-own/projections";
import { WHAT_YOU_OWN_WORDS } from "#/what-you-own/words";
import { ArrangedTiles } from "./Arrange";
import type { TileId } from "./layout";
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
	/** How Salary's zakat is paid (#653): what commitments and the refund count. */
	salaryPaid: SalaryPaid | null;
	/** The age saved with Salary's details, as What you own reads EPF's accounts by it. */
	age: number | null;
	/** What the EPF retirement savings tile projects from (#421). */
	retire: RetireInput;
	/** What the Tax relief this year tile works out from (#422). */
	tax: TaxInput;
}

/**
 * What the Tax relief this year tile reads (#422), as the Tax relief page reads it: the salary shown
 * (`salaryFrom`: a link's, unsaved, while it shows) and the page's own record (`openRecord`), with
 * a link's answers about its lines while they show (#332). The lines are the overview's.
 */
export interface TaxInput {
	salary: SalaryShown | null;
	/** The salary is a prefilled link's, unsaved (#332): the refund's line says so (PM422-3). */
	salaryFromLink: boolean;
	/** The page's own record: each year's entries and answers. */
	record: TaxRecord;
	/** The record the answers about lines come from: with a link's lines, the link's own. */
	lineRecord: TaxRecord;
	/**
	 * The year a prefilled link asked for, while Tax relief offers it (#423): Tax relief opens on it
	 * then (CR332-2), so the tile does too. Null otherwise, and after Discard.
	 */
	linkYear: Year | null;
	/** SSPN's "For your own child?" (#439): a link's answer while its What you own part shows, else saved. */
	ownChild: YesNo | undefined;
}

/**
 * What the EPF retirement savings tile reads (#421): what Your map projected from before the
 * tile, the Details shown (a link's, unsaved, while they show) with EPF retirement savings now, and
 * What you own's projection settings, for its EPF figure.
 */
export interface RetireInput {
	/** The Details shown, whole; null without a salary and age. */
	details: Details | null;
	/**
	 * EPF retirement savings now: What you own's EPF item's Akaun Persaraan, or Akaun 55 and Akaun
	 * Emas together from 55 (`sharedSavings`), or a link's; null with none entered.
	 */
	savingsNow: Sen | null;
	/** Salary's saved option (a link's while it shows): EPF's dividend record. */
	savingsType: Savings;
	/** The rules year a link asked for; otherwise the latest. */
	rulesYear: Year | undefined;
	/** What you own's projection settings, as that page reads them (`savedSettings`). */
	settings: ProjectionSettings;
}

/** The overview's bento grid, in the default layout. */
export function Overview({
	pay,
	lines,
	salaryPaid,
	hasCommitments,
	ownItems,
	age,
	retire,
	tax,
}: OverviewProps) {
	const { OVERVIEW, TITLE } = useWords(OVERVIEW_WORDS);
	// This month, read once as the page arrives, as Commitments and What you own read it.
	const [month] = useState(thisMonth);
	// What you own's figures, worked out by What you own's own function from the same list, age,
	// take-home, lines and month, so the two pages give one figure.
	const { result: own, measured } = ownFigures(ownItems, {
		age,
		lines,
		takeHome: pay?.takeHome ?? null,
		salaryPaid,
		month,
	});
	const left = useLeftTile(pay, lines, salaryPaid, hasCommitments, month);
	const takehome = useTakeHomeTile(pay);
	const buffer = useBufferTile(measured.months, hasCommitments);
	const owe = useOweTile(own, hasCommitments);
	const networth = useNetWorthTile(own, ownItems.length === 0);
	const retireTile = useRetireTile(retire, ownItems, Number(month.slice(0, 4)));
	const taxTile = useTaxTile(tax, lines, salaryPaid, ownItems, month);
	const content: Record<TileId, TileContent> = {
		left,
		takehome,
		buffer,
		retire: retireTile,
		owe,
		networth,
		tax: taxTile,
	};
	// The grid in the kept layout, arranged from "Arrange tiles" (#424, ./Arrange.tsx).
	return (
		<ArrangedTiles
			label={OVERVIEW}
			titles={TITLE}
			icons={TILE_ICON}
			tile={(id, { rows, arrange }) => {
				const { variant, href, see, figure, line, children } = content[id];
				return (
					<Tile
						variant={variant}
						title={TITLE[id]}
						icon={TILE_ICON[id]}
						href={href}
						see={see}
						figure={figure}
						line={line}
						rows={rows}
						arrange={arrange}
					>
						{children}
					</Tile>
				);
			}}
		/>
	);
}

/** Under a figure that counts overtime or commission (#568); nothing without them. */
function VaryingNote({ takeHome }: { takeHome: TakeHome }) {
	const { VARYING } = useWords(SALARY_WORDS);
	return takeHome.varying ? (
		<p data-note="varying">{VARYING.counted(takeHome.varying.kinds)}</p>
	) : null;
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
	salaryPaid: SalaryPaid | null,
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
			line: (
				<>
					<p>{LEFT.beforeCommitments}</p>
					<VaryingNote takeHome={takeHome} />
				</>
			),
			children: <p className="text-body">{LEFT.addCommitments}</p>,
		};
	const { leftAfter, measures, total } = commitmentsAgainst(
		lines,
		takeHome,
		month,
		salaryPaid,
	);
	const { amounts, over } = leftAfter;
	// Saved with no loans and credit: RM 0 of them, a DSR of 0% and NDI of all of take-home (story
	// 42). With loans, Commitments' own measures. Neither with a take-home of RM0 or less: a DSR of
	// 0% there would put loans on the good side of BNM's line.
	const dsr =
		measures && (measures.dsr ?? { basisPoints: 0, side: "below" as const });
	const ndi =
		measures &&
		(measures.ndi ?? { sen: takeHome.amount, side: "clear" as const });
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
				<VaryingNote takeHome={takeHome} />
			</>
		),
		// Detail by size (#424): a one-row tile (2x1) keeps the figures, the DSR with its signal and
		// its scale with BNM's 60% line (stories 9, 66: Left is never narrower than 2 columns so
		// that its DSR bar always fits; CR424-5), and the NDI line, and leaves out only the split
		// bar; the row grows to hold it. A one-row tile from tile-xl (full width) shows everything,
		// side by side. Widths can't tell 2x1 from 2x2, so the tile's rows say (`data-rows`).
		children: (
			<div className="flex flex-col gap-4 group-data-[rows=1]/tile:@tile-xl/tile:grid group-data-[rows=1]/tile:@tile-xl/tile:grid-cols-3 group-data-[rows=1]/tile:@tile-xl/tile:items-start group-data-[rows=1]/tile:@tile-xl/tile:gap-x-6">
				<div
					data-picture="split"
					className="group-data-[rows=1]/tile:hidden group-data-[rows=1]/tile:@tile-xl/tile:block"
				>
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
				</div>
				{dsr && ndi ? (
					<>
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
							<div data-picture="scale">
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
							</div>
							<p className="text-caption text-content-secondary">
								{LEFT.sources}
							</p>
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
					</>
				) : (
					<p
						className="text-small text-content-secondary"
						data-note="no-measures"
					>
						{HERO.noMeasures}
					</p>
				)}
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
	const usual = hasOtherPay(b);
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
			<>
				<p data-figure={usual ? "total-pay" : "gross"} data-sen={b.pay.total}>
					{usual
						? TAKE_HOME.fromTotal(b.pay.total)
						: TAKE_HOME.from(b.grossSalary)}
				</p>
				<VaryingNote takeHome={pay.takeHome} />
			</>
		),
		children: (
			<>
				<div data-picture="strip" className="@tile-lg/tile:hidden">
					<BreakdownBar
						variant="strip"
						segments={segments}
						label={TAKE_HOME.strip(b.pay.total, segments, usual)}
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

/** Pictures shown from a 16rem tile (tile-sm): below it, the figure and its lines only. */
const PICTURE_FROM_SM = "hidden @tile-sm/tile:block";

/**
 * Safety buffer (stories 23 to 27; decision #403): What you own's "available now" group over
 * commitments a month (loans and credit and other payments, Salary's zakat line in, ended lines
 * out, as Commitments' total), in months to one decimal: What you own's own measure
 * (`ownFigures().measured.months`), so the two pages give one figure. The group is What you own's
 * whole "available now" group, unit trusts, shares and gold in (owner, 2026-12-20). Months only: no
 * bands, no target.
 * - No Commitments saved: a prompt to add them, leading to Commitments.
 * - Saved, with nothing counting this month: "No commitments to cover", no figure (story 26).
 * - Nothing available now (or nothing on What you own): 0.0 months, said as "Nothing available
 *   now covers your commitments" (PM420-6).
 * Month cells from tile-sm (16rem), up to 12.
 */
function useBufferTile(
	months: MonthsCovered | null,
	hasCommitments: boolean,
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
				{months.available === 0 ? (
					<p data-note="nothing-now">{BUFFER.nothingNow}</p>
				) : (
					<p>{BUFFER.covers(months.tenths)}</p>
				)}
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
			<div data-picture="months" className={PICTURE_FROM_SM}>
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
 * ones left out for want of an amount, in What you own's words. Loans by kind (KindBars) from
 * tile-sm (16rem), as the other pictures (owner, 2026-12-20). No Commitments saved: the prompt,
 * leading to Commitments.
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
				<div data-picture="kinds" className={PICTURE_FROM_SM}>
					<KindBars kinds={kinds} label={OWE.kinds} />
				</div>
			) : undefined,
	};
}

/**
 * Net worth (stories 34, 35): What you own's net worth and the figure without EPF, from the same
 * list, age, lines and month (`ownFigures`), so the two pages never give two figures; below zero,
 * What you own's plain sentence. "Without EPF" shows only when it differs (EPF listed with an
 * amount): otherwise it repeats the figure (PM420-6). It has no published benchmark, and says so:
 * no signal. What's owned against what's owed, each with its amount (OwnOweBar), from tile-sm
 * (16rem). A prompt only with nothing on What you own's list AND nothing owed: loans owed with an
 * empty list give a net worth below zero, as What you own shows it (PM420-2). EPF entered, even at
 * 0.00, is something entered.
 */
function useNetWorthTile(own: WhatYouOwn, emptyList: boolean): TileContent {
	const { NET_WORTH, PROMPT, SEE } = useWords(OVERVIEW_WORDS);
	const { HERO } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const to = href("/what-you-own");
	if (emptyList && own.owe === 0)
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
				{own.withoutEpf !== own.net ? (
					<p data-figure="without-epf" data-sen={own.withoutEpf}>
						{amountsLine(NET_WORTH.withoutEpf(own.withoutEpf))}
					</p>
				) : null}
				{own.net < 0 ? <p>{HERO.negative}</p> : null}
				<p data-note="no-benchmark">{NET_WORTH.noBenchmark}</p>
			</>
		),
		children: (
			<div data-picture="own-owe" className={PICTURE_FROM_SM}>
				<OwnOweBar
					own={{ label: NET_WORTH.bar.own, amount: own.own }}
					owe={{ label: NET_WORTH.bar.owe, amount: own.owe }}
					label={HERO.ownOwe(own.own, own.owe)}
				/>
			</div>
		),
	};
}

/** Your map's signal tones by the side of Basic Savings at 60 (W3), the same in every language. */
const RETIRE_TONE: Record<Side, SignalTone> = {
	"above-all": "clear",
	"below-all": "concern",
	depends: "none",
};

/**
 * What you own's EPF figure (#316): every account, on EPF's record or the person's own rate, at the
 * retirement age What you own uses (the Simulator's), low and high, exact, as its EPF row works it
 * out from the same list and settings. Null when What you own projects no EPF.
 */
function ownEpfAt(
	items: readonly Item[],
	saved: ProjectionSettings,
): { low: Sen; high: Sen } | null {
	const epf = items.find(isEpfItem);
	if (!epf) return null;
	// What you own's own plan (CR421-5): the same settings, years and contributions as its EPF row.
	const entry = projectionPlan(items, saved).entries.get(epf.id);
	if (entry?.state !== "projected") return null;
	return {
		low: entry.projection.low.todaysMoney,
		high: entry.projection.high.todaysMoney,
	};
}

/**
 * The EPF tile's detail from a 28rem tile (tile-lg, QA421-1, RE421-2), where it sits in two
 * columns: below it, the figure, its line and the estimate's first sentence. In one column (a 16 to
 * 28rem tile, as a 1x1 tile is at 200% text on a laptop) the detail made the tile three times its
 * row's height.
 */
const DETAIL_FROM_LG = "hidden @tile-lg/tile:block";

/**
 * EPF retirement savings (#421, stories 28 to 32; owner, Q18): Your map's own projection
 * (`projection`, ADR-0007), the figure EPF's Basic Savings measures: Akaun Persaraan (Akaun 55
 * and Akaun Emas from 55) at 60, on EPF's own assumptions, from the Details shown and Salary's
 * dividend option. It is the Simulator's figure under EPF's benchmarks (`yourMapAt60`, the same
 * function on the same record), and the old Your map's. The figure is the low to the high
 * scenario (Q-B, PM421-2), each shown to RM1,000 never across Basic Savings (`shownAmount`), as
 * the Simulator's line says it; the line under it names the accounts and the dividend record
 * (PM421-4).
 *
 * From a 28rem tile only (tile-lg, QA421-1, RE421-2), the detail: the line on What you own's figure, Your
 * map's signal with Basic Savings' line and its source (always together: a benchmark is shown
 * with its source), the median's path as a MiniCurve with Basic Savings dashed, the assumptions
 * with their sources (CR421-2), and the estimate line. The tile opens the Simulator, where the
 * retirement age and the raise are tried (story 31).
 * - No salary and age: the prompt to add the salary, leading to Salary.
 * - From 60: Your map's words for no projection from 60.
 * - No EPF retirement savings now: the prompt to add EPF on What you own's EPF form.
 * - EPF's other accounts but Akaun Persaraan at 0.00 (a link of `epfs` or `epff` only, with none
 *   kept, or What you own so): the prompt to add Akaun Persaraan, not a projection from RM 0
 *   (CR423-5).
 * No by-age line (#404, until KWSP agrees), no "on track".
 */
function useRetireTile(
	input: RetireInput,
	ownItems: readonly Item[],
	year: number,
): TileContent {
	const { PROMPT, RETIRE, SEE } = useWords(OVERVIEW_WORDS);
	const { VARYING } = useWords(SALARY_WORDS);
	const {
		ESTIMATE,
		ESTIMATE_SHORT,
		SIGNAL,
		STATES,
		WORKING,
		basicSavingsLine,
	} = useWords(MAP_WORDS);
	const href = usePageHref();
	const simulator = href("/simulator");
	const { details, savingsNow, savingsType, rulesYear } = input;
	if (details === null)
		return {
			variant: "prompt",
			href: href("/salary"),
			see: SEE.salary,
			line: RETIRE.noSalary,
		};
	const epf = ownItems.find(isEpfItem);
	const accounts = epf
		? accountsAt(epf.epf, details.age, epf.combined).accounts
		: null;
	if (
		savingsNow === 0 &&
		accounts !== null &&
		!isFrom55(accounts) &&
		epfTotal(accounts) > 0
	)
		return {
			variant: "prompt",
			href: `${href("/what-you-own")}${EPF_HASH}`,
			see: SEE.whatYouOwn,
			line: RETIRE.noPersaraan,
		};
	const result = projection(details, savingsNow, {
		savings: savingsType,
		year,
		rulesYear,
	});
	if (result.reason === "age-60-or-over")
		return {
			variant: "plain",
			href: simulator,
			see: SEE.simulator,
			line: (
				<p data-note="sixty-or-over">
					{STATES.sixtyOrOver(details.age >= EPF_STOPS_AT_AGE)}
				</p>
			),
		};
	if (result.reason !== null)
		return {
			variant: "prompt",
			href: `${href("/what-you-own")}${EPF_HASH}`,
			see: SEE.whatYouOwn,
			line: PROMPT.retire,
		};
	const { scenarios, tiers, side } = result;
	const epfPay = countedPay(details, result.rulesYear).epf;
	const basic = tiers.basic.amount;
	const from55 = details.age >= ALL_COUNTED_FROM_AGE;
	const median = shownAmount(scenarios.median.todaysMoney, basic);
	const low = shownAmount(scenarios.low.todaysMoney, basic);
	const high = shownAmount(scenarios.high.todaysMoney, basic);
	// The curve's points as the old chart drew them: savings now as entered, then each age shown.
	const points = scenarios.median.path.map(({ age }, i) => {
		const at = (amount: Sen) => (i === 0 ? amount : shownAmount(amount, basic));
		return {
			age,
			low: at(scenarios.low.path[i].amount),
			median: at(scenarios.median.path[i].amount),
			high: at(scenarios.high.path[i].amount),
		};
	});
	const own = ownEpfAt(ownItems, input.settings);
	const differs =
		own !== null &&
		(own.low !== scenarios.low.todaysMoney ||
			own.high !== scenarios.high.todaysMoney);
	const { basicSavings, dividends, prices } = DATA_SOURCES;
	const dividendYears = DIVIDEND_YEARS[savingsType];
	const publisher = WORKING.sources.publisher;
	return {
		variant: "plain",
		href: simulator,
		see: SEE.simulator,
		figure: (
			// The range as the figure (Q-B), each amount whole on its own line when they don't fit on one.
			<>
				<TileFigure
					unit={RETIRE.to}
					data={{
						"data-figure": "retire",
						// The median, as the curve draws it; the low and high, as shown.
						"data-sen": median,
						"data-low": low,
						"data-high": high,
						// EPF retirement savings now, as projected from (whole sen), and the rules year used.
						"data-now": points[0].median,
						"data-rules-year": result.rulesYear,
					}}
				>
					{formatRinggit(low, { whole: true })}
				</TileFigure>
				<TileFigure unit={RETIRE.unit} data={{ "data-figure": "retire-high" }}>
					{formatRinggit(high, { whole: true })}
				</TileFigure>
			</>
		),
		line: (
			<>
				<p data-note="about">{RETIRE.about(from55, savingsType)}</p>
				{differs ? (
					<p data-note="all-accounts" className={DETAIL_FROM_LG}>
						{RETIRE.allAccounts}
					</p>
				) : null}
				{/* brand.md's line next to a projection at every size (RE421-1): its first sentence
				    below 28rem, where the assumptions are hidden; the whole line with them from there. */}
				<p
					data-note="estimate-short"
					className="text-caption @tile-lg/tile:hidden"
				>
					{ESTIMATE_SHORT}
				</p>
				{/* At every size (#568): the other assumptions show only from 28rem. */}
				{countsCommission(details) ? (
					<p data-note="commission" className="text-caption">
						{VARYING.epf}
					</p>
				) : null}
			</>
		),
		children: (
			<div data-detail="retire" className={DETAIL_FROM_LG}>
				{/* The benchmark and the assumptions side by side, so a wide tile isn't twice as tall as
				    its row (QA421-1). */}
				<div className="flex flex-col gap-2 @tile-lg/tile:grid @tile-lg/tile:grid-cols-2 @tile-lg/tile:gap-x-6">
					<div className="flex min-w-0 flex-col gap-2">
						<p data-signal={side}>
							<Signal tone={RETIRE_TONE[side]}>{SIGNAL[side]}</Signal>
						</p>
						<div data-picture="curve" className={PICTURE_FROM_SM}>
							<MiniCurve
								points={points}
								mark={basic}
								label={RETIRE.curve(
									details.age,
									points[0].median,
									median,
									basic,
								)}
							/>
						</div>
						<p
							className="text-small text-content-secondary"
							data-figure="basic"
							data-sen={basic}
							data-year={tiers.basic.year}
						>
							{amountsLine(
								basicSavingsLine(tiers.basic, LAST_PUBLISHED_BASIC_SAVINGS),
							)}
						</p>
						<p
							className="text-caption text-content-secondary"
							data-note="source"
						>
							{RETIRE.source(
								publisher(basicSavings.publisher),
								WORKING.sources.basicSavings(tiers.basic.year),
								basicSavings.checkedOn,
							)}
						</p>
					</div>
					<div className="flex min-w-0 flex-col gap-2">
						<p
							className="text-caption text-content-secondary"
							data-note="assumptions"
						>
							{withFigures(
								RETIRE.assumptions({
									pay: epfPay,
									otherPay: epfPay !== details.salary,
									rulesYear: result.rulesYear,
									rates: {
										low: scenarios.low.dividend,
										high: scenarios.high.dividend,
									},
									savings: savingsType,
									dividendYears,
									inflation: result.inflation,
									priceYears: prices.coversYears,
								}),
							)}{" "}
							{RETIRE.source(
								publisher(dividends.publisher),
								WORKING.sources.dividends(savingsType, dividendYears),
								dividends.checkedOn,
							)}{" "}
							{RETIRE.source(
								publisher(prices.publisher),
								WORKING.sources.prices(prices.coversYears),
								prices.checkedOn,
							)}
						</p>
						<p
							className="text-caption text-content-secondary"
							data-note="estimate"
						>
							{ESTIMATE}
						</p>
					</div>
				</div>
			</div>
		),
	};
}

/**
 * Tax relief this year (#422, stories 36 to 38; decision #401): the Tax relief page's own figures
 * for the year the page opens on (a year chosen there earlier in this tab, #449, else `openingYear`: the year being filed for from January to April,
 * else the latest year whose rules are law), from `yearFigures`, the function the page calls, so
 * the two give one figure:
 * the possible refund (the result card's), the reliefs counted (its working's "Less tax reliefs")
 * and how many of the limits in Limits used still have room (`withRoom`, and donations to approved
 * bodies' 10% once there's a salary; a yes-or-no relief's fixed amount isn't a limit). No relief's name, no product or scheme, no amount left to spend: those stay
 * on the page. The marks (ReliefMarks, one a limit, filled once reached) from tile-sm (16rem), as the
 * other pictures. The tile opens Tax relief.
 * - No salary, nothing added: the prompt to add it, leading to Salary.
 * - No salary, something added: the count, and that the refund needs the salary (CR422-4).
 * - A salary, nothing added: the refund from Salary's own reliefs, and "No reliefs added" (#406, 3).
 * - A refund of 0: the page's reason under it, TP1's when answered Yes (PM422-4).
 * - A link's salary: the refund's line says the estimate is from it (PM422-3).
 * - A link's year that Tax relief offers: that year, as the page opens on it (#423).
 */
function useTaxTile(
	{ salary, salaryFromLink, record, lineRecord, linkYear, ownChild }: TaxInput,
	lines: readonly Line[],
	salaryPaid: SalaryPaid | null,
	ownItems: readonly Item[],
	month: string,
): TileContent {
	const { SEE, TAX } = useWords(OVERVIEW_WORDS);
	const { RESULT } = useWords(TAX_WORDS);
	const href = usePageHref();
	const to = href("/tax-relief");
	// The year Tax relief opens on this month (CR422-1): in the filing season (January to April) the
	// year being filed for, else the latest year whose rules are law, so the tile and the page give
	// one figure, and a new year whose rules aren't in Petawang yet never empties the tile.
	// A prefilled link's year, when Tax relief offers it, as the page opens on it (#423); else a year
	// chosen on Tax relief earlier in this tab (#449).
	const calendar = Number(month.slice(0, 4));
	const [chosen] = useState(chosenYear);
	const year =
		linkYear ??
		chosen ??
		openingYear(new Date(calendar, Number(month.slice(5, 7)) - 1, 1)).year;
	const {
		entries,
		figures,
		limits: all,
		donations,
	} = yearFigures({
		year,
		record,
		lineRecord,
		lines,
		salary,
		salaryPaid,
		// As the page: an earlier year's line figures are the whole year's.
		earlier: year < calendar,
		// What you own's figures for the year count there too (#439).
		ownItems,
		ownChild,
	});
	// The limits counted, as Limits used shows them: a yes-or-no relief is a fixed amount, not a
	// limit (#328: the page never shows it reached), so it isn't one (PM422-1). That takes in a
	// disabled spouse's yes where spouse relief doesn't apply, which counts nothing ("Not counted",
	// CR422-2): `notApplied` is only ever on a fixed row. Voluntary EPF reaching into life
	// insurance's limit uses both, as the page lists both (PM422-6).
	const reliefLimits = all.filter((limit) => !limit.fixed);
	// Donations to approved bodies have a limit too once there's a salary, 10% of it: Limits used
	// draws their row with a bar and "Limit reached" as it does a relief's, so it's one of the
	// limits used; without a salary the page shows no limit for them, and neither does the count
	// (RE422-1). Donations to the government have none ("no limit").
	const approvedLimit =
		donations.approvedCap !== null && donations.approvedEntries.length > 0;
	const of = reliefLimits.length + (approvedLimit ? 1 : 0);
	const room =
		withRoom(reliefLimits).length +
		(approvedLimit && donations.approved < (donations.approvedCap ?? 0)
			? 1
			: 0);
	// Anything added for the year: a relief, or a donation, which isn't a relief type but is the
	// person's own entry there and counts (PM422-5).
	const added = all.length > 0 || donations.approved + donations.government > 0;
	const count = !added ? (
		<p data-note="nothing-added">{TAX.nothingAdded(year)}</p>
	) : of === 0 ? null : (
		<p data-figure="room" data-room={room} data-of={of}>
			{TAX.room(room, of)}
		</p>
	);
	const marks =
		of > 0 ? (
			<div data-picture="marks" className={PICTURE_FROM_SM}>
				<ReliefMarks
					total={of}
					filled={of - room}
					label={TAX.marks(room, of)}
				/>
			</div>
		) : undefined;
	if (figures === null)
		// Zakat paid once (#656) isn't a relief, but it's on Tax relief too, so the tile opens that.
		return !added && !entries.some(isZakatEntry)
			? {
					variant: "prompt",
					href: href("/salary"),
					see: SEE.salary,
					line: TAX.noSalary,
				}
			: {
					// The tile opens Tax relief, where the entries are, so the line is a note on what the
					// refund needs, not a prompt to another page (CR422-4).
					variant: "plain",
					href: to,
					see: SEE.taxRelief,
					line: (
						<>
							{added ? count : null}
							<p data-note="no-salary">{TAX.needsSalary}</p>
						</>
					),
					children: marks,
				};
	// No refund: the page's own reason, as its result card gives it (PM422-4).
	const none =
		figures.refund > 0 ? null : figures.tp1 ? (
			<p data-note="tp1-yes">
				{figures.alimonyRebate > 0 ? RESULT.tp1YesAlimonyRebate : RESULT.tp1Yes}
			</p>
		) : (
			<p data-note="none">{RESULT.none}</p>
		);
	return {
		variant: "plain",
		href: to,
		see: SEE.taxRelief,
		figure: (
			<TileFigure
				data={{ "data-figure": "refund", "data-sen": figures.refund }}
			>
				{formatRinggit(figures.refund)}
			</TileFigure>
		),
		line: (
			<>
				<p data-note="refund">{TAX.refund(year, salaryFromLink)}</p>
				{none}
				<p data-figure="reliefs" data-sen={figures.working.reliefs}>
					{amountsLine(TAX.reliefs(figures.working.reliefs))}
				</p>
				{count}
			</>
		),
		children: marks,
	};
}

// The showcase's overview patterns (#419): Tile in its three variants, TileFigure's steps, the
// bento grid at the widths it changes at, SplitBar, ContourLines in a corner and BenchmarkScale's
// unlabelled band; the tile pictures (#420): MonthCells, KindBars and OwnOweBar; MiniCurve and the
// EPF retirement savings tile (#421); ReliefMarks and the Tax relief this year tile (#422).
// Development only, English only, like the rest of the showcase.

import {
	Briefcase,
	CalendarRange,
	Car,
	Coins,
	CreditCard,
	House,
	Landmark,
	MoveDiagonal2,
	ReceiptText,
	ShieldCheck,
	Wallet,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import {
	BenchmarkScale,
	type BentoColumns,
	BentoGrid,
	type BentoPlace,
	formatRinggit,
	KindBars,
	MiniCurve,
	MonthCells,
	OwnOweBar,
	type ProjectionPoint,
	ReliefMarks,
	SplitBar,
	Tile,
	type TileArrange,
	TileFigure,
} from "#/design-system";

const p = (row: number, col: number, w: number, h: number): BentoPlace => ({
	row,
	col,
	w,
	h,
});

/** Layout A's places, written out so the showcase needs no app code. */
const PLACES: Record<string, Record<BentoColumns, BentoPlace>> = {
	left: {
		1: p(0, 0, 1, 2),
		2: p(0, 0, 2, 2),
		3: p(0, 0, 2, 2),
		4: p(0, 0, 2, 2),
	},
	takehome: {
		1: p(2, 0, 1, 1),
		2: p(2, 0, 2, 1),
		3: p(2, 0, 2, 1),
		4: p(0, 2, 2, 1),
	},
	buffer: {
		1: p(3, 0, 1, 1),
		2: p(3, 0, 1, 1),
		3: p(0, 2, 1, 1),
		4: p(1, 2, 1, 1),
	},
	retire: {
		1: p(4, 0, 1, 1),
		2: p(3, 1, 1, 1),
		3: p(3, 0, 2, 1),
		4: p(2, 0, 2, 1),
	},
	owe: {
		1: p(5, 0, 1, 1),
		2: p(4, 0, 1, 1),
		3: p(1, 2, 1, 1),
		4: p(1, 3, 1, 1),
	},
	networth: {
		1: p(6, 0, 1, 1),
		2: p(4, 1, 1, 1),
		3: p(2, 2, 1, 1),
		4: p(2, 2, 1, 1),
	},
	tax: {
		1: p(7, 0, 1, 1),
		2: p(5, 0, 2, 1),
		3: p(3, 2, 1, 1),
		4: p(2, 3, 1, 1),
	},
};

function HeroSample() {
	return (
		<Tile
			variant="hero"
			title="Left after commitments"
			icon={Wallet}
			href="#tiles"
			see="See Commitments"
			figure={
				<TileFigure size="hero" unit="a month">
					{formatRinggit(211337)}
				</TileFigure>
			}
			line="From RM 4,268.20 take-home, after RM 2,154.83 of commitments"
		>
			<SplitBar
				label="Of RM 4,268.20 take-home: RM 2,154.83 to commitments, RM 2,113.37 left."
				parts={[
					{ label: "Commitments", amount: 215483, series: "ink" },
					{ label: "Left", amount: 211337, series: "takehome" },
				]}
			/>
			<BenchmarkScale
				min={0}
				max={100}
				value={27.06}
				benchmark={60}
				concernSide="above"
				valueLabel="27.06%"
				benchmarkLabel="BNM 60%"
				band={{ from: 30, to: 40 }}
				label="27.06%. BNM 60%. PIDM 30% to 40%, unlabelled on the scale."
			/>
		</Tile>
	);
}

const prompt = (title: string, icon: typeof Wallet, line: string) => (
	<Tile
		variant="prompt"
		title={title}
		icon={icon}
		href="#tiles"
		see="See the page"
		line={line}
	/>
);

/** Safety buffer as Your map shows it: 2.5 months, with the cells from 16rem. */
function BufferSample() {
	return (
		<Tile
			title="Safety buffer"
			icon={CalendarRange}
			href="#tiles"
			see="See What you own"
			figure={<TileFigure unit="months">2.5</TileFigure>}
			line="Covers about 2.5 months of your commitments"
		>
			<div className="hidden @tile-sm/tile:block">
				<MonthCells
					tenths={25}
					label="2.5 of 12 month cells filled"
					endLabel="12 months"
				/>
			</div>
		</Tile>
	);
}

const LOANS = [
	{ id: "house", label: "House loan", icon: House, amount: 15_000_000 },
	{ id: "car", label: "Car or motorbike loan", icon: Car, amount: 2_850_000 },
	{ id: "card", label: "Credit card", icon: CreditCard, amount: 620_000 },
];

/**
 * A path from RM 45,000 at 30 to 60, for MiniCurve: made up for the showcase, growing a little
 * faster in the high scenario than the low. Whole sen, as every amount.
 */
const CURVE: ProjectionPoint[] = Array.from({ length: 31 }, (_, i) => ({
	age: 30 + i,
	low: Math.round(4_500_000 + 2_150_000 * i * 1.03 ** i * 0.5),
	median: Math.round(4_500_000 + 2_150_000 * i * 1.04 ** i * 0.5),
	high: Math.round(4_500_000 + 2_150_000 * i * 1.05 ** i * 0.5),
}));
const CURVE_AT_60 = CURVE[CURVE.length - 1];
const BASIC = 39_000_000;
const curveLabel = `Your EPF retirement savings from RM 45,000 now, at 30, to about ${formatRinggit(CURVE_AT_60.median, { whole: true })} at 60 at the median dividend. The dashed line is EPF's Basic Savings at 60, ${formatRinggit(BASIC, { whole: true })}.`;

/**
 * EPF retirement savings as Your map shows it (#421): Akaun Persaraan at 60, the low to the high
 * scenario as two TileFigures (each amount whole, on its own line when they don't fit on one), the
 * curve from 16rem.
 */
function RetireSample() {
	return (
		<Tile
			title="EPF retirement savings"
			icon={ShieldCheck}
			href="#tiles"
			see="See the Simulator"
			figure={
				<>
					<TileFigure unit="to">
						{formatRinggit(CURVE_AT_60.low, { whole: true })}
					</TileFigure>
					<TileFigure unit="at 60">
						{formatRinggit(CURVE_AT_60.high, { whole: true })}
					</TileFigure>
				</>
			}
			line="Akaun Persaraan only, from EPF's lowest to highest dividend for conventional savings, in today's ringgit."
		>
			<div className="hidden @tile-sm/tile:block">
				<MiniCurve points={CURVE} mark={BASIC} label={curveLabel} />
			</div>
		</Tile>
	);
}

/** What you owe: the total, and loans by kind from 16rem. */
function OweSample() {
	return (
		<Tile
			title="What you owe"
			icon={Landmark}
			href="#tiles"
			see="See Commitments"
			figure={<TileFigure>{formatRinggit(18_470_000)}</TileFigure>}
			line="On 3 loans and cards on Commitments"
		>
			<div className="hidden @tile-sm/tile:block">
				<KindBars kinds={LOANS} label="What you owe by kind" />
			</div>
		</Tile>
	);
}

/** Net worth: the figure, the line without EPF and that it has no benchmark, own against owe. */
function NetWorthSample() {
	return (
		<Tile
			title="Net worth"
			icon={Coins}
			href="#tiles"
			see="See What you own"
			figure={<TileFigure>{formatRinggit(11_780_051)}</TileFigure>}
			line="Net worth has no published benchmark, so it has no signal."
		>
			<div className="hidden @tile-sm/tile:block">
				<OwnOweBar
					own={{ label: "What you own", amount: 30_250_051 }}
					owe={{ label: "What you owe", amount: 18_470_000 }}
					label="What you own RM 302,500.51, minus what you owe RM 184,700.00"
				/>
			</div>
		</Tile>
	);
}

/**
 * Tax relief this year as Your map shows it (#422): the possible refund, the reliefs counted, and
 * how many of the relief types added still have room, with the marks from 16rem. No relief named.
 */
function TaxSample() {
	return (
		<Tile
			title="Tax relief this year"
			icon={ReceiptText}
			href="#tiles"
			see="See Tax relief"
			figure={<TileFigure>{formatRinggit(48_250)}</TileFigure>}
			line={
				<>
					<p>
						Possible refund when you file for 2026. An estimate from what's
						saved.
					</p>
					<p>Tax reliefs counted: RM 24,350.00</p>
					<p>3 of the 4 limits you're using still have room.</p>
				</>
			}
		>
			<div className="hidden @tile-sm/tile:block">
				<ReliefMarks
					total={4}
					filled={1}
					label="4 limits used: 3 with room, 1 reached."
				/>
			</div>
		</Tile>
	);
}

export function TilePatterns() {
	const takehome = (
		<Tile
			title="Take-home"
			icon={Briefcase}
			href="#tiles"
			see="See Salary"
			figure={<TileFigure unit="a month">{formatRinggit(426820)}</TileFigure>}
			line="From RM 5,000.00 gross"
		/>
	);
	const children: Record<string, ReactNode> = {
		left: <HeroSample />,
		takehome,
		buffer: <BufferSample />,
		retire: <RetireSample />,
		owe: <OweSample />,
		networth: <NetWorthSample />,
		tax: <TaxSample />,
	};
	const items = Object.keys(PLACES).map((id) => ({
		id,
		at: PLACES[id],
		children: children[id],
	}));
	return (
		<div className="flex flex-col gap-10" data-testid="tile-patterns">
			<div className="flex flex-col gap-4">
				<h3 className="text-title-sm">Tile: plain, hero and prompt</h3>
				<p className="max-w-2xl text-small text-content-secondary">
					A title link with the source page's icon (Tab to it: the ring goes
					around the whole tile), a figure with its unit, a line, a picture, and
					"See …" from 12rem. The hero is the accent surface with contour lines
					in its own top-end column, from 28rem only, never behind text. Prompts
					have a dashed 3:1 edge.
				</p>
				<div className="grid gap-4 md:grid-cols-3">
					{takehome}
					<HeroSample />
					{prompt("Net worth", Coins, "Add what you own to see this.")}
				</div>
			</div>
			<div className="flex flex-col gap-4">
				<h3 className="text-title-sm">TileFigure in narrow tiles</h3>
				<p className="max-w-2xl text-small text-content-secondary">
					The same hero tile at 11, 15, 20 and 30rem wide, border and padding
					included: the figure steps from title-sm to title-md (12rem), title-lg
					(16rem) and amount-hero (24rem), and never breaks inside the amount;
					the title stacks under its icon below 12rem; the contour lines show
					from 28rem, so only in the 30rem tile.
				</p>
				<div className="flex flex-wrap items-start gap-4">
					{[11, 15, 20, 30].map((rem) => (
						<div
							key={rem}
							className="max-w-full"
							style={{ width: `${rem}rem` }}
						>
							<HeroSample />
						</div>
					))}
				</div>
			</div>
			<div className="flex flex-col gap-4" data-testid="tile-pictures">
				<h3 className="text-title-sm">
					Tile pictures: MonthCells, KindBars, OwnOweBar, MiniCurve, ReliefMarks
				</h3>
				<p className="max-w-2xl text-small text-content-secondary">
					Small pictures inside a tile, each with a text alternative and never
					colour alone. Marks are the 3:1 ink (content-tertiary); empty month
					cells keep a 3:1 edge (line-mark). MonthCells: up to 12 cells, partly
					filled, every cell full past the last. KindBars: each kind's name and
					amount as text, a bar as its share of the largest. OwnOweBar: KindBars
					with two rows, both sides on one scale, each with its amount.
					MiniCurve: ProjectionChart's line and band on the chart's own scale,
					with no axes or labels, a dashed 3:1 line for a published benchmark,
					and one text alternative; its figures are in text beside it.
					ReliefMarks: a count as dots, filled (3:1 ink) then hollow (3:1 ring),
					one text alternative; the count is in text beside it.
				</p>
				<div className="grid max-w-3xl gap-6 md:grid-cols-2">
					<div className="flex flex-col gap-2">
						<p className="text-small font-semibold">
							MonthCells: 0, 2.5, 12.0 and 15.3
						</p>
						{[0, 25, 120, 153].map((tenths) => (
							<MonthCells
								key={tenths}
								tenths={tenths}
								label={`${tenths / 10} months`}
								endLabel="12 months"
							/>
						))}
					</div>
					<div className="flex flex-col gap-4">
						<p className="text-small font-semibold">KindBars</p>
						<KindBars kinds={LOANS} label="Loans by kind" />
						<p className="text-small font-semibold">
							OwnOweBar: more owned, more owed
						</p>
						<OwnOweBar
							own={{ label: "What you own", amount: 30_250_051 }}
							owe={{ label: "What you owe", amount: 10_620_000 }}
							label="What you own RM 302,500.51, minus what you owe RM 106,200.00"
						/>
						<OwnOweBar
							own={{ label: "What you own", amount: 1_250_050 }}
							owe={{ label: "What you owe", amount: 10_000_000 }}
							label="What you own RM 12,500.50, minus what you owe RM 100,000.00"
						/>
					</div>
					<div className="flex flex-col gap-2" data-testid="mini-curve">
						<p className="text-small font-semibold">
							MiniCurve: with Basic Savings, and with none
						</p>
						<MiniCurve points={CURVE} mark={BASIC} label={curveLabel} />
						<MiniCurve
							points={CURVE}
							label="The same path with no benchmark line."
						/>
					</div>
					<div className="flex flex-col gap-2" data-testid="relief-marks">
						<p className="text-small font-semibold">
							ReliefMarks: 1 of 4, none of 3, all of 2, 18
						</p>
						<ReliefMarks total={4} filled={1} label="1 of 4 filled" />
						<ReliefMarks total={3} filled={0} label="None of 3 filled" />
						<ReliefMarks total={2} filled={2} label="All 2 filled" />
						<ReliefMarks total={18} filled={5} label="5 of 18 filled" />
					</div>
				</div>
				<p className="max-w-2xl text-small text-content-secondary">
					The five tiles at 15 and 30rem: the cells, the loans by kind, the
					own-versus-owe bars, the curve and the relief marks show from 16rem.
				</p>
				<div className="flex flex-wrap items-start gap-4">
					{[15, 30].map((rem) => (
						<div
							key={rem}
							className="flex max-w-full flex-col gap-4"
							style={{ width: `${rem}rem` }}
						>
							<BufferSample />
							<OweSample />
							<NetWorthSample />
							<RetireSample />
							<TaxSample />
						</div>
					))}
				</div>
			</div>
			<div className="flex flex-col gap-4">
				<h3 className="text-title-sm">BentoGrid, layout A</h3>
				<p className="max-w-2xl text-small text-content-secondary">
					1 column below 18rem, 2 from 18rem, 3 from 49.5rem and 4 from 68rem of
					the grid's own width. Resize the window to see each.
				</p>
				<BentoGrid aria-label="Overview sample" items={items} />
			</div>
			<ArrangePatterns />
		</div>
	);
}

/** A tile's arranging as Your map draws it on wider grids: a title button, the corner handle. */
const arranged = (
	label: string,
	state: Partial<TileArrange> = {},
): TileArrange => ({
	label,
	picked: false,
	onPress: () => {},
	onKeyDown: () => {},
	draggable: true,
	corner: (
		<span
			aria-hidden="true"
			className="grid size-11 cursor-nwse-resize place-items-end rounded-card p-1.5 text-content-secondary"
		>
			<MoveDiagonal2 size={16} strokeWidth={1.75} />
		</span>
	),
	...state,
});

const small = (
	title: string,
	icon: typeof Wallet,
	amount: number,
	arrange: TileArrange,
) => (
	<Tile
		title={title}
		icon={icon}
		href="#tiles"
		see="See the page"
		figure={<TileFigure>{formatRinggit(amount)}</TileFigure>}
		line="A sample line"
		arrange={arrange}
	/>
);

/** A cell by its index at `cols` columns, one cell each. */
const cellAt = (index: number, cols: BentoColumns): BentoPlace =>
	p(Math.floor(index / cols), index % cols, 1, 1);

/**
 * Arranging with a mouse (#425): TileArrange's states (draggable at rest, picked up with the
 * keyboard, being dragged, with the corner handle) and BentoGrid's drop spot with `order="given"`.
 * Development only, English only.
 */
export function ArrangePatterns() {
	const [cols, setCols] = useState<BentoColumns | null>(null);
	const ids = ["takehome", "owe", "networth"] as const;
	const titles = {
		takehome: "Take-home",
		owe: "What you owe",
		networth: "Net worth",
	};
	const icons = { takehome: Briefcase, owe: CreditCard, networth: Coins };
	const all = [1, 2, 3, 4] as const;
	// Net worth is being dragged: the others have moved up, and the spot is the next cell.
	const items = ids.map((id, i) => ({
		id,
		at: Object.fromEntries(all.map((c) => [c, cellAt(i, c)])),
		children: small(
			titles[id],
			icons[id],
			100_000 * (i + 1),
			arranged(`${titles[id]}, row 1 column ${i + 1}, size small`, {
				dragging: id === "networth",
			}),
		),
	}));
	return (
		<div className="flex flex-col gap-4" data-testid="arrange-patterns">
			<h3 className="text-title-sm">
				Arranging: TileArrange and the drop spot
			</h3>
			<p className="max-w-2xl text-small text-content-secondary">
				While arranging, the title is a button. On wider grids a tile can be
				dragged (a grab cursor, no text selection) and has a 44px corner handle
				for its size, pointer only: the options menu does the same. Picked up
				with the keyboard or being dragged, it's pressed, with a dashed ring;
				dragged, it's lifted with a shadow. The grid's drop spot is a dashed
				cell, hidden from screen readers, drawn under the tiles; mid-drag the
				grid keeps its DOM order (order given).
			</p>
			<div className="grid gap-4 md:grid-cols-3">
				{small("Take-home", Briefcase, 426_820, arranged("Take-home, at rest"))}
				{small(
					"Safety buffer",
					ShieldCheck,
					1_200_000,
					arranged("Safety buffer, picked up", { picked: true }),
				)}
				{small(
					"Net worth",
					Coins,
					30_000_000,
					arranged("Net worth, being dragged", { dragging: true }),
				)}
			</div>
			<BentoGrid
				aria-label="Arranging sample"
				items={items}
				order="given"
				onColumns={setCols}
				spot={
					cols === null
						? undefined
						: {
								at: cellAt(ids.length, cols),
								children: (
									<div className="grid place-items-center rounded-card border-2 border-dashed border-interactive-primary bg-surface-accent p-(--padding-card) text-center text-small font-semibold text-interactive-primary">
										Drops here
									</div>
								),
							}
				}
			/>
		</div>
	);
}

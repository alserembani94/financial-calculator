// The showcase's overview patterns (#419): Tile in its three variants, TileFigure's steps, the
// bento grid at the widths it changes at, SplitBar, ContourLines in a corner and BenchmarkScale's
// unlabelled band. Development only, English only, like the rest of the showcase.

import {
	Briefcase,
	CalendarRange,
	Coins,
	Landmark,
	ReceiptText,
	ShieldCheck,
	Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import {
	BenchmarkScale,
	type BentoColumns,
	BentoGrid,
	type BentoPlace,
	formatRinggit,
	SplitBar,
	Tile,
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
		buffer: prompt(
			"Safety buffer",
			CalendarRange,
			"Add what you own to see this.",
		),
		retire: prompt(
			"EPF retirement savings",
			ShieldCheck,
			"Add your EPF savings to see this.",
		),
		owe: prompt("What you owe", Landmark, "Add your loans to see this."),
		networth: prompt("Net worth", Coins, "Add what you own to see this."),
		tax: prompt(
			"Tax relief this year",
			ReceiptText,
			"Add your tax reliefs to see this.",
		),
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
			<div className="flex flex-col gap-4">
				<h3 className="text-title-sm">BentoGrid, layout A</h3>
				<p className="max-w-2xl text-small text-content-secondary">
					1 column below 18rem, 2 from 18rem, 3 from 52.5rem and 4 from 72.5rem
					of the grid's own width. Resize the window to see each.
				</p>
				<BentoGrid aria-label="Overview sample" items={items} />
			</div>
		</div>
	);
}

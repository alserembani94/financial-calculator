import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import {
	Button,
	Checkbox,
	ContourLines,
	InlineAlert,
	Mark,
	NumberField,
	Radio,
	RadioGroup,
	Select,
	SelectItem,
	Switch,
	ThemeSwitcher,
	Wordmark,
} from "#/design-system";
import { icons } from "#/showcase/_reference/brand";
import { MoneyInput } from "#/showcase/_reference/controls";
import {
	BenchmarkScale,
	CommitmentList,
	ProjectionChart,
	Signal,
} from "#/showcase/_reference/insights";
import {
	BreakdownBar,
	BreakdownList,
	EmployerTable,
	Row,
	SourceNote,
	TakeHomeHero,
	ZakatCard,
} from "#/showcase/_reference/money";
import {
	BottomNav,
	eisHint,
	Footer,
	MapMeasures,
	MapPhone,
	SalaryDesktop,
	SalaryDetailsPhone,
	SalaryResultPhone,
	SavingsDesktop,
	TopNav,
} from "#/showcase/_reference/screens";

export const Route = createFileRoute("/showcase/reference")({
	component: Showcase,
});

const colourGroups: {
	name: string;
	tokens: [string, string, string, string][];
}[] = [
	{
		name: "Content",
		tokens: [
			["content-primary", "#14212b", "#eef2f1", "Headings, amounts, body"],
			["content-secondary", "#4a5762", "#b8c3c5", "Subtitles, helper text"],
			["content-tertiary", "#5e6871", "#8e9b9e", "Placeholders only"],
		],
	},
	{
		name: "Interactive",
		tokens: [
			["interactive-primary", "#0a6b6c", "#5fcfc8", "The one colour of action"],
			["interactive-primary-hover", "#08595a", "#82dbd5", "Hover"],
			["interactive-primary-active", "#064849", "#a6e7e2", "Pressed"],
			["on-interactive", "#ffffff", "#0e1a20", "Text on an action fill"],
			["interactive-secondary", "#858e95", "#7c8a8f", "Control edges at rest"],
			[
				"interactive-subtle",
				"#0a6b6c 8%",
				"#5fcfc8 12%",
				"Hover fill, selected nav",
			],
		],
	},
	{
		name: "Surface and line",
		tokens: [
			["surface-screen", "#f8f6f1", "#0e1a20", "The page: warm map paper"],
			["surface-elevated", "#ffffff", "#16242b", "Cards, sheets, popovers"],
			[
				"surface-neutral",
				"#efece4",
				"white 7%",
				"Input fills, totals, headers",
			],
			["surface-accent", "#dcefeb", "#123b3b", "The one result card"],
			["line-neutral", "ink 12%", "white 18%", "Dividers and outlines"],
		],
	},
	{
		name: "Signal",
		tokens: [
			[
				"signal-concern",
				"#8a4b00",
				"#f5c46e",
				"On the publisher's concern side",
			],
			["signal-concern-surface", "#fbebd2", "#3a2a10", ""],
			["signal-within", "#1f4f7a", "#9fc9f0", "On the other side"],
			["signal-within-surface", "#e3edf7", "#13283a", ""],
		],
	},
	{
		name: "Status (forms and system messages only)",
		tokens: [
			["negative", "#b42318", "#ff9b8f", "Input errors"],
			["warning-content", "#5c3d00", "#ffd479", "Notes that change a result"],
			["positive", "#1d6b45", "#8bd6a8", "Saved, done"],
		],
	},
	{
		name: "Brand and chart",
		tokens: [
			["brand-contour", "#b7791f", "#e0a649", "Contour lines, decoration only"],
			["chart-takehome", "#00948e", "#1ba79f", "Take-home"],
			["chart-epf", "#3d5abd", "#5e72cc", "EPF"],
			["chart-socso", "#dc7533", "#d5753a", "SOCSO"],
			["chart-eis", "#9a4694", "#b663ab", "EIS"],
			["chart-pcb", "#ac8717", "#b0902c", "PCB"],
		],
	},
];

const typeStyles: {
	name: string;
	className: string;
	sample: string;
	spec: string;
}[] = [
	{
		name: "display",
		className: "font-display text-display",
		sample: "Your money, mapped",
		spec: "Fraunces 40/48 · 600 · covers and empty states",
	},
	{
		name: "title-lg",
		className: "font-display text-title-lg",
		sample: "Your salary",
		spec: "Fraunces 32/40 · 600 · page title",
	},
	{
		name: "title-md",
		className: "font-display text-title-md",
		sample: "What your employer pays",
		spec: "Fraunces 24/32 · 600 · sections",
	},
	{
		name: "title-sm",
		className: "text-title-sm",
		sample: "Deductions",
		spec: "Inter 18/26 · 600 · cards and groups",
	},
	{
		name: "amount-hero",
		className: "text-amount-hero tabular-nums",
		sample: "RM 4,268.20",
		spec: "Inter 40/44 · 600 · the one result (48 from 840px)",
	},
	{
		name: "amount-row",
		className: "text-amount-row tabular-nums",
		sample: "RM 550.00",
		spec: "Inter 16/24 · 600 · amounts in rows",
	},
	{
		name: "body",
		className: "text-body",
		sample: "Employees Provident Fund (EPF)",
		spec: "Inter 16/24 · 400",
	},
	{
		name: "small",
		className: "text-small text-content-secondary",
		sample: "11% of RM 5,000.00",
		spec: "Inter 14/20 · 400 · subtitles, helper text",
	},
	{
		name: "caption",
		className: "text-caption text-content-secondary",
		sample: "EPF RM 550 · 11%",
		spec: "Inter 12/16 · 500 · chart labels only",
	},
];

const toc = [
	["direction", "Visual direction"],
	["foundations", "Foundations"],
	["components", "Components"],
	["practice", "In practice"],
] as const;

function Section({
	id,
	title,
	intro,
	children,
}: {
	id: string;
	title: string;
	intro?: string;
	children: ReactNode;
}) {
	return (
		<section id={id} className="scroll-mt-6 border-t border-line-neutral pt-10">
			<h2 className="font-display text-title-lg">{title}</h2>
			{intro ? (
				<p className="mt-2 max-w-[65ch] text-body text-content-secondary">
					{intro}
				</p>
			) : null}
			<div className="mt-8 flex flex-col gap-12">{children}</div>
		</section>
	);
}

function Block({
	title,
	note,
	children,
}: {
	title: string;
	note?: string;
	children: ReactNode;
}) {
	return (
		<div className="flex min-w-0 flex-col gap-4">
			<div>
				<h3 className="text-title-sm">{title}</h3>
				{note ? (
					<p className="mt-1 max-w-[65ch] text-small text-content-secondary">
						{note}
					</p>
				) : null}
			</div>
			{children}
		</div>
	);
}

function Card({
	children,
	className = "",
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={`rounded-card border border-line-neutral bg-surface-elevated p-5 sm:p-6 ${className}`}
		>
			{children}
		</div>
	);
}

function Swatch({
	token,
	light,
	dark,
	usage,
}: {
	token: string;
	light: string;
	dark: string;
	usage: string;
}) {
	return (
		<li className="flex items-center gap-3">
			<span
				className="size-11 shrink-0 rounded-control border border-line-neutral"
				style={{
					background: `var(--app-${token}, var(--app-interactive-primary))`,
				}}
			/>
			<span className="min-w-0">
				<span className="block break-words font-numeric text-small text-content-primary">
					{token}
				</span>
				<span className="block text-caption text-content-secondary">
					{light} · {dark}
					{usage ? ` · ${usage}` : ""}
				</span>
			</span>
		</li>
	);
}

function Showcase() {
	const [year, setYear] = useState<"2025" | "2026">("2026");
	return (
		<div className="mx-auto flex max-w-[1160px] flex-col gap-12 px-4 py-8 sm:px-6 lg:px-8">
			<header className="relative isolate flex flex-col gap-6 overflow-hidden rounded-sheet bg-surface-accent p-6 sm:p-10">
				<ContourLines
					className="absolute inset-0 -z-10 h-full w-full opacity-50"
					rings={9}
					centerX={340}
					centerY={60}
				/>
				<Wordmark size="medium" />
				<div className="max-w-[40rem]">
					<h1 className="font-display text-display">Your money, mapped.</h1>
					<p className="mt-3 text-body text-content-secondary">
						A working showcase of Petawang's design system: the visual
						direction, the tokens, every mock component, and how they come
						together on real screens. The breakdown figures are real (RM 5,000,
						age 28, single, 2026 rules); the savings and projection figures are
						samples.
					</p>
				</div>
				<ThemeSwitcher className="max-w-md" />
				<nav aria-label="On this page">
					<ul className="flex flex-wrap gap-2">
						{toc.map(([id, label]) => (
							<li key={id}>
								<a
									href={`#${id}`}
									className="inline-flex min-h-11 items-center rounded-control bg-surface-elevated px-4 text-small font-semibold text-interactive-primary hover:bg-interactive-subtle"
								>
									{label}
								</a>
							</li>
						))}
					</ul>
				</nav>
			</header>

			<Section
				id="direction"
				title="Visual direction: the survey map"
				intro="Petawang means money map, so the look borrows from survey maps: warm paper, deep ink, one sea-teal for anything you can act on, and ochre contour lines as the only decoration. It should feel calm and trustworthy, like a well-made map, not like a bank or a trading app."
			>
				<div className="grid gap-4 md:grid-cols-3">
					<Card>
						<h3 className="text-title-sm">Paper and ink</h3>
						<p className="mt-2 text-small text-content-secondary">
							The page is warm paper (surface-screen), cards are white, and text
							is a blue-black ink. In dark mode the map goes to night: deep
							ink-teal, with cards lifting lighter.
						</p>
						<div className="mt-4 flex gap-2">
							{[
								"surface-screen",
								"surface-elevated",
								"content-primary",
								"surface-accent",
							].map((t) => (
								<span
									key={t}
									className="h-10 flex-1 rounded-chip border border-line-neutral"
									style={{ background: `var(--app-${t})` }}
								/>
							))}
						</div>
					</Card>
					<Card>
						<h3 className="text-title-sm">One sea, one ochre</h3>
						<p className="mt-2 text-small text-content-secondary">
							Sea-teal is the only colour of action. Ochre draws the contour
							lines and nothing else. Signals get their own blue and amber, so a
							signal never looks like a button or an error.
						</p>
						<div className="mt-4 flex gap-2">
							{[
								"interactive-primary",
								"brand-contour",
								"signal-within",
								"signal-concern",
							].map((t) => (
								<span
									key={t}
									className="h-10 flex-1 rounded-chip"
									style={{ background: `var(--app-${t})` }}
								/>
							))}
						</div>
					</Card>
					<Card>
						<h3 className="text-title-sm">Atlas titles, plain text</h3>
						<p className="mt-2 text-small text-content-secondary">
							Page and section titles use Fraunces, a soft serif like the labels
							on an old atlas. Everything else, and every amount, uses Inter
							with tabular figures.
						</p>
						<p className="mt-4 font-display text-title-md">Peta wang</p>
						<p className="text-amount-row tabular-nums">RM 4,268.20</p>
					</Card>
				</div>
				<Card className="flex flex-col gap-6">
					<h3 className="text-title-sm">The mark</h3>
					<p className="max-w-[65ch] text-small text-content-secondary">
						Contour rings around a dot: "you are here" on your own money map.
						The wordmark is lowercase Fraunces. Both are first sketches, drawn
						in code, for the brand study to refine.
					</p>
					<div className="flex flex-wrap items-end gap-8">
						<Wordmark size="large" />
						<Mark size="xlarge" />
						<Mark size="large" />
						<Mark size="small" />
						<span className="rounded-card bg-content-primary p-3">
							<Mark size="large" />
						</span>
					</div>
				</Card>
				<div className="grid gap-4 md:grid-cols-2">
					<InlineAlert title="What we kept from the reference study">
						Role-named tokens, mostly calm screens with one colour of action,
						one dominant result, labelled rows with right-aligned amounts, dated
						sources, and dark mode designed rather than inverted.
					</InlineAlert>
					<InlineAlert title="What's ours">
						The paper and ink palette, sea-teal and ochre, the serif titles, the
						contour motif, the mark, and the signal treatment. Buttons have 12px
						corners, not pills.
					</InlineAlert>
				</div>
			</Section>

			<Section
				id="foundations"
				title="Foundations"
				intro="Every colour is named by its job and has a light and a dark value. Text pairs meet WCAG AA (4.5:1) in both themes; chart colours are 3:1 or more and pass colour-vision checks."
			>
				<div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
					{colourGroups.map((g) => (
						<Block key={g.name} title={g.name}>
							<ul className="flex flex-col gap-3">
								{g.tokens.map(([token, light, dark, usage]) => (
									<Swatch
										key={token}
										token={token}
										light={light}
										dark={dark}
										usage={usage}
									/>
								))}
							</ul>
						</Block>
					))}
				</div>

				<Block
					title="Type"
					note="Fraunces for titles only; Inter for everything else. Sizes are in rem, so they follow the reader's text size."
				>
					<Card className="flex flex-col divide-y divide-line-neutral p-0 sm:p-0">
						{typeStyles.map((t) => (
							<div
								key={t.name}
								className="grid gap-1 px-5 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-baseline sm:gap-6"
							>
								<span className="font-numeric text-small text-content-secondary">
									{t.name}
								</span>
								<span className="min-w-0">
									<span className={`block break-words ${t.className}`}>
										{t.sample}
									</span>
									<span className="mt-1 block text-caption text-content-secondary">
										{t.spec}
									</span>
								</span>
							</div>
						))}
					</Card>
				</Block>

				<div className="grid gap-8 md:grid-cols-2">
					<Block title="Spacing" note="Steps of 4px below 16, of 8px above.">
						<ul className="flex flex-col gap-2">
							{[
								["space-1", "4px", "w-1"],
								["space-2", "8px", "w-2"],
								["space-3", "12px", "w-3"],
								["space-4", "16px", "w-4"],
								["space-6", "24px", "w-6"],
								["space-8", "32px", "w-8"],
								["space-10", "40px", "w-10"],
								["space-14", "56px", "w-14"],
							].map(([name, px, w]) => (
								<li key={name} className="flex items-center gap-3 text-small">
									<span
										className={`h-4 rounded-[3px] bg-interactive-primary ${w}`}
									/>
									<span className="font-numeric text-content-secondary">
										{name} · {px}
									</span>
								</li>
							))}
						</ul>
					</Block>
					<Block
						title="Radius"
						note="Depth comes from surface colour; only overlays get a shadow, and only in light mode."
					>
						<div className="flex flex-wrap gap-4">
							{[
								["sm · 8", "rounded-chip"],
								["md · 12", "rounded-control"],
								["lg · 16", "rounded-card"],
								["xl · 24", "rounded-sheet"],
								["full", "rounded-full"],
							].map(([label, r]) => (
								<div key={label} className="flex flex-col items-center gap-2">
									<span
										className={`size-16 border border-line-neutral bg-surface-elevated ${r}`}
									/>
									<span className="font-numeric text-caption text-content-secondary">
										{label}
									</span>
								</div>
							))}
							<div className="flex flex-col items-center gap-2">
								<span className="size-16 rounded-card bg-surface-elevated shadow-overlay" />
								<span className="font-numeric text-caption text-content-secondary">
									overlay
								</span>
							</div>
						</div>
					</Block>
				</div>
			</Section>

			<Section
				id="components"
				title="Components"
				intro="Mock components with inline classes, to show behaviour and look. They'll be rebuilt as real design-system components once the features are settled."
			>
				<Block
					title="Buttons"
					note="Verb-led labels. One primary action per screen; on phones it's pinned full-width to the bottom."
				>
					<Card className="flex flex-wrap items-center gap-4">
						<Button>See your breakdown</Button>
						<Button variant="secondary">Compare another salary</Button>
						<Button variant="tertiary">Show as table</Button>
						<Button isDisabled>See your breakdown</Button>
					</Card>
				</Block>

				<Block
					title="Form controls"
					note="Amounts format when you leave the field, never while typing. Try clearing the second field and leaving it."
				>
					<Card className="grid gap-6 md:grid-cols-2">
						<MoneyInput
							label="Monthly salary"
							initial="5,000.00"
							helper="Before deductions, without any allowances, overtime or bonus."
						/>
						<MoneyInput
							label="Monthly salary"
							error="Please enter a monthly salary of RM 1 or more."
						/>
						<NumberField
							label="Age"
							defaultValue={28}
							description="Your age on 1 January of the financial year."
						/>
						<Select label="Marital status" defaultSelectedKey="single">
							<SelectItem id="single">Single</SelectItem>
							<SelectItem id="married-spouse-not-working">
								Married, spouse not working
							</SelectItem>
							<SelectItem id="married-spouse-working">
								Married, spouse working
							</SelectItem>
							<SelectItem id="divorced-or-widowed">
								Divorced or widowed
							</SelectItem>
						</Select>
						<NumberField
							label="Children under 18"
							showStepper
							defaultValue={1}
							minValue={0}
							maxValue={20}
						/>
						<RadioGroup
							label="Financial year"
							variant="segmented"
							value={year}
							onChange={(v) => setYear(v as "2025" | "2026")}
						>
							<Radio value="2025">2025</Radio>
							<Radio value="2026">2026</Radio>
						</RadioGroup>
						<Switch
							defaultSelected
							description="SOCSO's 24-hour cover (SKBBK). It's on unless you've opted out."
						>
							Include LINDUNG 24 Jam
						</Switch>
						<Checkbox description="Information only. It isn't taken from the breakdown.">
							Show zakat on income
						</Checkbox>
					</Card>
				</Block>

				<Block
					title="Term explanation"
					note="A popover from 600px; a bottom sheet with a close button on phones. Escape closes it and focus returns to the link."
				>
					<Card className="flex flex-col gap-2">
						<Row
							title="Employment Insurance (EIS)"
							subtitle="From PERKESO's EIS table"
							amount={9.9}
							hint={eisHint}
						/>
					</Card>
				</Block>

				<Block
					title="Prompts and source notes"
					note="Status always has an icon and words. Red is for input errors, never for someone's figures."
				>
					<div className="grid gap-4 md:grid-cols-2">
						<InlineAlert title="Proposed in Budget 2027, not yet law">
							Budget 2027 proposes changes to income tax. They aren't law yet,
							so this breakdown doesn't use them.
						</InlineAlert>
						<InlineAlert
							tone="warning"
							title="SOCSO and EIS stop rising at RM 6,000"
						>
							Above that wage, both contributions stay the same.
						</InlineAlert>
						<InlineAlert tone="negative" title="Please check your salary">
							Enter your monthly salary before deductions, as a number of RM 1
							or more.
						</InlineAlert>
						<InlineAlert tone="positive" title="Saved on this device">
							Your details are kept in this browser only.
						</InlineAlert>
					</div>
					<SourceNote>
						Using 2026 rules from EPF, PERKESO and LHDN. Checked 6 November
						2026.
					</SourceNote>
				</Block>

				<Block
					title="Signals"
					note="One per measure. The subject is the number, never the person. The shape and words carry the meaning; colour only supports it. Amber means the publisher's concern side, not 'bad'; blue means the other side; grey means there's nothing published to compare with."
				>
					<Card className="flex flex-col items-start gap-3">
						<Signal tone="concern">Below EPF's Basic Savings for age 30</Signal>
						<Signal tone="within">Below BNM's 60% high-leverage marker</Signal>
						<Signal tone="none">No published benchmark to compare with</Signal>
					</Card>
				</Block>

				<Block
					title="Benchmark scale"
					note="Where one value sits against one benchmark. The hatched side is where the publisher says to take care."
				>
					<Card className="grid gap-8 md:grid-cols-2">
						<BenchmarkScale
							min={0}
							max={100}
							value={26.9}
							marker={60}
							concern="above"
							valueLabel="You: 26.9%"
							markerLabel="BNM marker: 60%"
						/>
						<BenchmarkScale
							min={0}
							max={40000}
							value={24500}
							marker={26300}
							concern="below"
							valueLabel="You: RM 24,500.00"
							markerLabel="Basic Savings: RM 26,300.00"
						/>
					</Card>
				</Block>

				<Block
					title="Measure cards"
					note="Value, context, signal, scale and source: the building block of Your map."
				>
					<div className="grid gap-4 md:grid-cols-2">
						<MapMeasures />
					</div>
				</Block>

				<Block
					title="Take-home result"
					note="The loudest thing on the screen, and the only one on surface-accent. Announced politely to screen readers."
				>
					<div className="max-w-md">
						<TakeHomeHero />
					</div>
				</Block>

				<Block
					title="Breakdown bar"
					note="Colour follows the deduction, never its size. 2px gaps, 4px ends, a legend with amounts, hover for detail."
				>
					<Card>
						<BreakdownBar />
					</Card>
				</Block>

				<Block
					title="Breakdown rows"
					note="Title, basis and amount on one line. Amounts never wrap; under 320px they drop below the title."
				>
					<Card>
						<BreakdownList hints={{ eis: eisHint }} />
					</Card>
				</Block>

				<div className="grid gap-8 lg:grid-cols-2">
					<Block
						title="Employer table"
						note="Tables only when comparing across columns."
					>
						<EmployerTable />
					</Block>
					<Block
						title="Information card"
						note="Zakat is information only, never a deduction."
					>
						<ZakatCard />
					</Block>
				</div>

				<Block
					title="Commitments"
					note="Repayments the user owes, with their share of take-home."
				>
					<Card>
						<CommitmentList />
					</Card>
				</Block>

				<Block
					title="Projection"
					note="Scenarios, not one number; today's ringgit; assumptions beside the result; a table view. Hover for values."
				>
					<Card>
						<ProjectionChart />
					</Card>
				</Block>

				<Block
					title="Navigation"
					note="Four sections: a tab bar on phones, a top bar from 840px."
				>
					<div className="flex flex-col gap-4">
						<div className="overflow-hidden rounded-card border border-line-neutral">
							<TopNav active="salary" />
						</div>
						<div className="max-w-[375px] overflow-hidden rounded-card border border-line-neutral">
							<BottomNav active="map" />
						</div>
					</div>
				</Block>
			</Section>

			<Section
				id="practice"
				title="In practice"
				intro="The same components composed into screens: three phone screens at 375px, then the salary and savings screens on a wide screen."
			>
				<div className="flex flex-wrap justify-center gap-6 lg:flex-nowrap lg:justify-between lg:gap-4">
					<SalaryDetailsPhone />
					<SalaryResultPhone />
					<MapPhone />
				</div>
				<SalaryDesktop />
				<SavingsDesktop />
			</Section>

			<div className="flex flex-col gap-6">
				<Footer />
				<p className="flex items-center gap-2 text-small text-content-secondary">
					{icons.info}
					Showcase only: mock components, to be replaced by the real design
					system.
				</p>
			</div>
		</div>
	);
}

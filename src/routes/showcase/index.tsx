import { createFileRoute } from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	BriefcaseBusiness,
	EyeOff,
	Info,
	Lock,
	MapIcon,
	Menu as MenuIcon,
	Newspaper,
	PiggyBank,
	Receipt,
	ShieldCheck,
	Table2,
	Wallet,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Dialog as AriaDialog, DialogTrigger } from "react-aria-components";
import {
	Button,
	Card,
	Checkbox,
	ContourLines,
	Dialog,
	Disclosure,
	Drawer,
	formatRinggit,
	Icon,
	InlineAlert,
	Link,
	MapSketch,
	Mark,
	Menu,
	MenuItem,
	MenuSection,
	MenuSeparator,
	MotionSwitcher,
	NavItem,
	NavMenu,
	type NavMenuEntry,
	NumberField,
	Popover,
	Radio,
	RadioGroup,
	Select,
	SelectItem,
	SiteNav,
	Switch,
	TextField,
	ThemeSwitcher,
	Wordmark,
} from "#/design-system";
import { FinancePatterns } from "#/showcase/FinancePatterns";
import { PageLayouts } from "#/showcase/PageLayouts";
import { TablePatterns } from "#/showcase/TablePatterns";
import { TilePatterns } from "#/showcase/TilePatterns";
import { CONTROLS, DISPLAY } from "#/site/wording";

export const Route = createFileRoute("/showcase/")({ component: Catalogue });

const palette: { name: string; tokens: string[] }[] = [
	{
		name: "Paper and ink",
		tokens: [
			"white",
			"paper-50",
			"paper-100",
			"ink-50",
			"ink-200",
			"ink-400",
			"ink-450",
			"ink-500",
			"ink-600",
			"ink-700",
			"ink-850",
			"ink-900",
			"ink-950",
			"black",
		],
	},
	{
		name: "Sea-teal",
		tokens: [
			"teal-50",
			"teal-100",
			"teal-200",
			"teal-300",
			"teal-400",
			"teal-500",
			"teal-700",
			"teal-800",
			"teal-900",
			"teal-950",
		],
	},
	{ name: "Ochre", tokens: ["ochre-300", "ochre-600"] },
	{
		name: "Amber",
		tokens: ["amber-100", "amber-300", "amber-800", "amber-950"],
	},
	{ name: "Blue", tokens: ["blue-50", "blue-200", "blue-800", "blue-950"] },
	{
		name: "Yellow",
		tokens: [
			"yellow-100",
			"yellow-200",
			"yellow-500",
			"yellow-600",
			"yellow-900",
			"yellow-950",
		],
	},
	{ name: "Red", tokens: ["red-50", "red-300", "red-700", "red-950"] },
	{
		name: "Green",
		tokens: ["green-50", "green-300", "green-800", "green-950"],
	},
	{
		name: "Chart hues",
		tokens: [
			"indigo-500",
			"indigo-600",
			"orange-450",
			"orange-500",
			"plum-400",
			"plum-600",
		],
	},
];

const roles: { name: string; tokens: [string, string][] }[] = [
	{
		name: "Content",
		tokens: [
			["content-primary", "Headings, amounts, body"],
			["content-secondary", "Subtitles, helper text, sources"],
			[
				"content-tertiary",
				'Placeholders, disabled controls, and the quiet "RM" on amounts (4.5:1 or more beside a row amount)',
			],
		],
	},
	{
		name: "Interactive",
		tokens: [
			["interactive-primary", "The one colour of action"],
			["interactive-primary-hover", "Hover"],
			["interactive-primary-active", "Pressed"],
			["on-interactive", "Text on an action fill"],
			["interactive-secondary", "Control edges at rest"],
			["interactive-subtle", "Quiet hover and selected fill"],
		],
	},
	{
		name: "Surface and line",
		tokens: [
			["surface-screen", "The page"],
			["surface-elevated", "Cards, sheets, popovers"],
			["surface-neutral", "Input fills, totals, headers"],
			["surface-accent", "The one result card"],
			["line-neutral", "Dividers and outlines"],
			["scrim", "Behind a sheet or dialog"],
		],
	},
	{
		name: "Signal",
		tokens: [
			["signal-concern", "The publisher's concern side"],
			["signal-concern-surface", "Its background"],
			["signal-clear", "The other side"],
			["signal-clear-surface", "Its background"],
		],
	},
	{
		name: "Status (system states only)",
		tokens: [
			["negative", "Input errors"],
			["negative-surface", "Error background"],
			["warning-content", "Notes that change a result"],
			["warning-surface", "Warning background"],
			["positive", "Saved, done"],
			["positive-surface", "Success background"],
		],
	},
	{
		name: "Brand and chart",
		tokens: [
			["brand-contour", "Contour lines only"],
			["chart-takehome", "Take-home"],
			["chart-epf", "EPF"],
			["chart-socso", "SOCSO"],
			["chart-eis", "EIS"],
			["chart-pcb", "PCB"],
			["chart-projection", "Projection lines (EPF's colour)"],
			["chart-projection-band", "Projection band, 18%"],
		],
	},
];

const typeStyles: { name: string; className: string; sample: string }[] = [
	{
		name: "display",
		className: "font-display text-display",
		sample: "Your money, mapped.",
	},
	{
		name: "title-lg",
		className: "font-display text-title-lg",
		sample: "Your salary",
	},
	{
		name: "title-md",
		className: "font-display text-title-md",
		sample: "What your employer pays",
	},
	{ name: "title-sm", className: "text-title-sm", sample: "Deductions" },
	{
		name: "amount-hero",
		className: "text-amount-hero tabular-nums",
		sample: formatRinggit(426820),
	},
	{
		name: "amount-row",
		className: "font-numeric text-amount-row",
		sample: formatRinggit(55000),
	},
	{
		name: "body",
		className: "text-body",
		sample: "Employees Provident Fund (EPF)",
	},
	{
		name: "small",
		className: "text-small text-content-secondary",
		sample: "11% of RM 5,000.00",
	},
	{
		name: "caption",
		className: "text-caption text-content-secondary",
		sample: "EPF · 11%",
	},
];

/** Sample rows for the numbers demo: RM 5,000, age 28, single, 2026 rules (from src/breakdown). */
const rows: [string, number][] = [
	["Gross salary", 500000],
	["EPF", 55000],
	["SOCSO", 6190],
	["EIS", 990],
	["Income tax (PCB)", 11000],
	["Total deductions", 73180],
	["Take-home", 426820],
	["Employer's EPF", 65000],
	["Employer's total cost", 574655],
];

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
		<section
			id={id}
			className="flex flex-col gap-8 border-t border-line-neutral pt-10"
		>
			<div className="max-w-2xl">
				<h2 className="font-display text-title-lg">{title}</h2>
				{intro ? (
					<p className="mt-2 text-body text-content-secondary">{intro}</p>
				) : null}
			</div>
			{children}
		</section>
	);
}

function Group({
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
					<p className="mt-1 max-w-2xl text-small text-content-secondary">
						{note}
					</p>
				) : null}
			</div>
			{children}
		</div>
	);
}

function Catalogue() {
	return (
		<div className="mx-auto flex max-w-6xl flex-col gap-12 px-(--gutter-page) py-8">
			<header className="relative isolate flex flex-col gap-6 overflow-hidden rounded-sheet bg-surface-accent p-(--padding-card)">
				<ContourLines
					drawIn
					rings={9}
					centerX={340}
					centerY={60}
					className="absolute inset-0 -z-10 size-full opacity-50"
				/>
				<Wordmark size="medium" ping />
				<div className="max-w-2xl">
					<h1 className="font-display text-display">Design system</h1>
					<p className="mt-2 text-body text-content-secondary">
						The real tokens and components, as they're built. Code is the source
						of truth: tokens in src/styles.css, components in src/design-system.
						Development builds only.
					</p>
				</div>
				<div className="flex flex-col gap-3">
					<ThemeSwitcher
						aria-label={DISPLAY.appearance}
						deviceLabel={DISPLAY.themes.device}
						lightLabel={DISPLAY.themes.light}
						darkLabel={DISPLAY.themes.dark}
						className="max-w-md"
					/>
					<MotionSwitcher
						aria-label={DISPLAY.motion}
						deviceLabel={DISPLAY.motions.device}
						reducedLabel={DISPLAY.motions.reduced}
						fullLabel={DISPLAY.motions.full}
						className="max-w-md"
					/>
				</div>
			</header>

			<Section
				id="palette"
				title="Raw palette"
				intro="Named by hue and step, and meaningless on their own. Components never use these; they only feed the role tokens below."
			>
				<div className="grid gap-8 md:grid-cols-2">
					{palette.map((g) => (
						<Group key={g.name} title={g.name}>
							<ul className="flex flex-wrap gap-3">
								{g.tokens.map((t) => (
									<li key={t} className="flex w-20 flex-col gap-1">
										<span
											className="h-12 rounded-chip border border-line-neutral"
											style={{ background: `var(--${t})` }}
										/>
										<span className="font-numeric text-caption text-content-secondary">
											{t}
										</span>
									</li>
								))}
							</ul>
						</Group>
					))}
				</div>
			</Section>

			<Section
				id="roles"
				title="Role tokens"
				intro="Named by job. Each points to a palette value, once for light and once for dark. Switch the appearance above to see both."
			>
				<div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
					{roles.map((g) => (
						<Group key={g.name} title={g.name}>
							<ul className="flex flex-col gap-3">
								{g.tokens.map(([t, usage]) => (
									<li key={t} className="flex items-center gap-3">
										<span
											className="size-11 shrink-0 rounded-control border border-line-neutral"
											style={{ background: `var(--app-${t})` }}
										/>
										<span className="min-w-0">
											<span className="block font-numeric text-small">{t}</span>
											<span className="block text-caption text-content-secondary">
												{usage}
											</span>
										</span>
									</li>
								))}
							</ul>
						</Group>
					))}
				</div>
			</Section>

			<Section
				id="type"
				title="Type"
				intro="Fraunces for titles; Inter for everything else; font-numeric for dense amounts."
			>
				<div className="flex flex-col divide-y divide-line-neutral rounded-card border border-line-neutral bg-surface-elevated">
					{typeStyles.map((t) => (
						<div
							key={t.name}
							className="grid gap-1 p-(--padding-card) sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-baseline"
						>
							<span className="font-numeric text-small text-content-secondary">
								{t.name}
							</span>
							<span className={`min-w-0 break-words ${t.className}`}>
								{t.sample}
							</span>
						</div>
					))}
				</div>
			</Section>

			<Section
				id="numbers"
				title="Numbers"
				intro="Dense amounts use font-numeric (Geist Mono) so columns read easily; the one dominant figure stays in Inter with tabular figures."
			>
				<div className="flex max-w-md flex-col gap-3 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
					<p className="text-amount-hero tabular-nums">
						{formatRinggit(426820)}
					</p>
					<dl className="flex flex-col divide-y divide-line-neutral">
						{rows.map(([label, sen]) => (
							<div
								key={label}
								className="flex items-baseline justify-between gap-3 py-2"
							>
								<dt className="text-small text-content-secondary">{label}</dt>
								<dd className="whitespace-nowrap font-numeric text-amount-row">
									{formatRinggit(sen)}
								</dd>
							</div>
						))}
					</dl>
				</div>
			</Section>

			<Section
				id="shape"
				title="Radius, motion and layout"
				intro="Named by role, so the name says where it belongs."
			>
				<div className="grid gap-8 md:grid-cols-3">
					<Group title="Radius">
						<ul className="flex flex-wrap gap-4">
							{[
								["rounded-chip", "chip · 8", "rounded-chip"],
								["rounded-control", "control · 12", "rounded-control"],
								["rounded-card", "card · 16", "rounded-card"],
								["rounded-sheet", "sheet · 24", "rounded-sheet"],
								["rounded-full", "full", "rounded-full"],
							].map(([key, label, cls]) => (
								<li key={key} className="flex flex-col items-center gap-2">
									<span
										className={`size-16 border border-line-neutral bg-surface-elevated ${cls}`}
									/>
									<span className="font-numeric text-caption text-content-secondary">
										{label}
									</span>
								</li>
							))}
						</ul>
					</Group>
					<Group
						title="Motion"
						note="Used as duration-(--motion-hover). Nothing moves when reduced motion is set."
					>
						<ul className="flex flex-col gap-2 font-numeric text-small">
							<li>--motion-micro · 100ms · checks, dots, chevrons</li>
							<li>--motion-hover · 150ms · colour changes, exits</li>
							<li>--motion-panel · 200ms · popovers, sheets arriving</li>
							<li>
								--motion-dropdown · 300ms in, --motion-dropdown-exit · 220ms out
								· the header's dropdowns
							</li>
							<li>--motion-data · 350ms · figures and charts changing</li>
							<li>
								--motion-spring · 440ms · with ease-spring-gentle: switch thumb,
								benchmark marker
							</li>
							<li>ease-standard · entrances · ease-exit · leaving</li>
							<li>--motion-ambient-* · brand draw-ins, settled within 5s</li>
						</ul>
					</Group>
					<Group
						title="Layout"
						note="Change with screen width. Used as p-(--padding-card)."
					>
						<ul className="flex flex-col gap-2 font-numeric text-small">
							<li>--gutter-page · 16 / 24 / 32</li>
							<li>--padding-card · 16 / 24</li>
							<li>
								--padding-inset · 16, capped at 5% of the screen · alerts,
								stacked table groups
							</li>
							<li>--gap-stack · 16</li>
							<li>
								Breakpoints · sm 37.5rem (600) · md 52.5rem (840) · lg 72.5rem
								(1160) · xl 85rem (1360)
							</li>
							<li>
								page-width · 42rem / 72rem from lg / 80rem from xl
								(--container-page-xl) · header, footer and every page's content,
								edges lined up
							</li>
							<li>
								page-width-wide · page-width, but the screen less its gutters
								(up to 70rem, --container-page-wide-md) from md to lg · Your
								map's content, so its bento has 3 columns from 840px
							</li>
							<li>
								max-w-reading · --container-reading · 68ch · articles, guides
								and long explanations, at every width
							</li>
							<li>
								reading-paragraphs · each paragraph inside at the reading
								measure · a wide column of cards, such as Salary's results from
								xl
							</li>
						</ul>
					</Group>
				</div>
				<p
					data-testid="reading-measure-sample"
					className="max-w-reading border-s-2 border-line-neutral ps-3 text-body"
				>
					A paragraph at max-w-reading. However wide the page grows, a line of
					reading text stays about 68 characters long, so the eye finds the
					start of the next line easily.
				</p>
			</Section>

			<Section
				id="components"
				title="Components"
				intro="Each component appears here once it's built, with a row for every state."
			>
				<ButtonShowcase />
				<InputsShowcase />
				<OverlaysShowcase />
				<MenuShowcase />
				<NavigationShowcase />
				<LayoutFeedbackShowcase />
				<BrandShowcase />
				<AmbientShowcase />
			</Section>

			<Section
				id="patterns"
				title="Finance patterns"
				intro="Data display built on the components: the take-home figure, breakdowns, signals and measures. No screens or flows; those come with the UX."
			>
				<FinancePatterns />
			</Section>

			<Section
				id="tiles"
				title="Overview patterns"
				intro="Your map's overview (#419): Tile, the bento grid, SplitBar, ContourLines in a corner and BenchmarkScale's unlabelled band; the tile pictures (#420): MonthCells, KindBars and OwnOweBar. Display only; arranging comes with #424."
			>
				<TilePatterns />
			</Section>

			<Section
				id="page-layouts"
				title="Page layouts"
				intro="How a page places its parts from lg, the same on every page that uses it."
			>
				<PageLayouts />
			</Section>
			<Section
				id="table"
				title="Table"
				intro="Similar things compared down columns, stacked on phones."
			>
				<TablePatterns />
			</Section>
		</div>
	);
}

const buttonVariants = ["primary", "secondary", "tertiary"] as const;

function ButtonShowcase() {
	return (
		<Group
			title="Button"
			note="Runs an action. One primary per screen. Hover, press and Tab through the first column to see those states; keyboard focus shows a ring, a mouse click doesn't."
		>
			<div className="overflow-x-auto rounded-card border border-line-neutral bg-surface-elevated">
				<table className="w-full min-w-xl border-collapse text-small">
					<thead className="bg-surface-neutral text-content-secondary">
						<tr>
							<th scope="col" className="p-3 text-start font-semibold">
								Variant
							</th>
							<th scope="col" className="p-3 text-start font-semibold">
								Default (try hover, press, Tab)
							</th>
							<th scope="col" className="p-3 text-start font-semibold">
								With icon
							</th>
							<th scope="col" className="p-3 text-start font-semibold">
								Disabled
							</th>
							<th scope="col" className="p-3 text-start font-semibold">
								Pending
							</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-line-neutral">
						{buttonVariants.map((variant) => (
							<tr key={variant}>
								<th
									scope="row"
									className="p-3 text-start font-numeric font-normal"
								>
									{variant}
								</th>
								<td className="p-3">
									<Button variant={variant}>See your breakdown</Button>
								</td>
								<td className="p-3">
									<Button variant={variant}>
										{variant === "tertiary" ? (
											<Table2 aria-hidden="true" />
										) : null}
										{variant === "tertiary" ? "Show as table" : "Continue"}
										{variant === "tertiary" ? null : (
											<ArrowRight aria-hidden="true" />
										)}
									</Button>
								</td>
								<td className="p-3">
									<Button variant={variant} isDisabled>
										See your breakdown
									</Button>
								</td>
								<td className="p-3">
									<Button
										variant={variant}
										isPending
										pendingLabel={CONTROLS.pending}
									>
										See your breakdown
									</Button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<div className="flex max-w-sm flex-col gap-2">
				<p className="text-small text-content-secondary">
					On phones, a must-take action is one full-width primary button, pinned
					to the bottom:
				</p>
				<Button className="w-full">See your breakdown</Button>
			</div>
		</Group>
	);
}

function StateGrid({ states }: { states: [string, ReactNode][] }) {
	return (
		<div className="grid gap-4 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card) sm:grid-cols-2 lg:grid-cols-4">
			{states.map(([name, node]) => (
				<div key={name} className="flex min-w-0 flex-col gap-3">
					<p className="font-numeric text-caption text-content-secondary">
						{name}
					</p>
					{node}
				</div>
			))}
		</div>
	);
}

const statuses: [string, string][] = [
	["single", "Single"],
	["married-spouse-not-working", "Married, spouse not working"],
	["married-spouse-working", "Married, spouse working"],
	["divorced-or-widowed", "Divorced or widowed"],
];

function InputsShowcase() {
	return (
		<>
			<Group
				title="TextField"
				note="Free text. Click or Tab in to see the focus ring; text inputs show it for mouse focus too."
			>
				<StateGrid
					states={[
						[
							"default",
							<TextField
								key="d"
								label="Employer name"
								placeholder="e.g. Syarikat ABC"
							/>,
						],
						[
							"with description",
							<TextField
								key="w"
								label="Employer name"
								description="As it appears on your payslip."
							/>,
						],
						[
							"invalid",
							<TextField
								key="i"
								label="Employer name"
								isInvalid
								errorMessage="Please enter your employer's name."
							/>,
						],
						[
							"disabled",
							<TextField
								key="x"
								label="Employer name"
								isDisabled
								defaultValue="Syarikat ABC"
							/>,
						],
					]}
				/>
			</Group>
			<Group
				title="NumberField"
				note="Numbers, formatted when you leave the field. Free entry is a plain text box: type 5000 in the salary field and Tab away. A value outside the limits stays as typed. The stepper is for small whole numbers and keeps to its limits."
			>
				<StateGrid
					states={[
						[
							"currency (MYR)",
							<NumberField
								key="c"
								label="Monthly salary"
								minValue={1}
								formatOptions={{ style: "currency", currency: "MYR" }}
								description="Before deductions, without allowances."
							/>,
						],
						[
							"with stepper",
							<NumberField
								key="s"
								label="Children under 18"
								showStepper
								incrementAriaLabel={CONTROLS.increase("Children under 18")}
								decrementAriaLabel={CONTROLS.decrease("Children under 18")}
								defaultValue={1}
								minValue={0}
								maxValue={20}
							/>,
						],
						[
							"invalid",
							<NumberField
								key="i"
								label="Age"
								isInvalid
								errorMessage="Please enter an age between 16 and 100."
							/>,
						],
						[
							"whole numbers, outside its limits",
							<NumberField
								key="w"
								label="Age"
								minValue={15}
								maxValue={99}
								defaultValue={12}
								formatOptions={{ maximumFractionDigits: 0 }}
								description="Kept as typed (numeric keypad), so the screen can say what to do."
							/>,
						],
						[
							"disabled",
							<NumberField key="x" label="Age" isDisabled defaultValue={28} />,
						],
					]}
				/>
			</Group>
			<Group
				title="Select"
				note="One choice from 5 or more, or from long options. Opens a list; type a name to jump to it."
			>
				<StateGrid
					states={[
						[
							"placeholder",
							<Select
								key="p"
								label="Marital status"
								placeholder={CONTROLS.choose}
							>
								{statuses.map(([id, name]) => (
									<SelectItem key={id} id={id}>
										{name}
									</SelectItem>
								))}
							</Select>,
						],
						[
							"chosen",
							<Select
								key="c"
								label="Marital status"
								placeholder={CONTROLS.choose}
								defaultSelectedKey="married-spouse-not-working"
							>
								{statuses.map(([id, name]) => (
									<SelectItem key={id} id={id}>
										{name}
									</SelectItem>
								))}
							</Select>,
						],
						[
							"invalid",
							<Select
								key="i"
								label="Marital status"
								placeholder={CONTROLS.choose}
								isInvalid
								errorMessage="Please choose your marital status."
							>
								{statuses.map(([id, name]) => (
									<SelectItem key={id} id={id}>
										{name}
									</SelectItem>
								))}
							</Select>,
						],
						[
							"disabled",
							<Select
								key="x"
								label="Marital status"
								placeholder={CONTROLS.choose}
								isDisabled
								defaultSelectedKey="single"
							>
								{statuses.map(([id, name]) => (
									<SelectItem key={id} id={id}>
										{name}
									</SelectItem>
								))}
							</Select>,
						],
					]}
				/>
			</Group>
			<Group
				title="Checkbox"
				note="An independent yes/no that takes effect on submit."
			>
				<StateGrid
					states={[
						[
							"off, with description",
							<Checkbox
								key="o"
								description="Information only. It isn't taken from the breakdown."
							>
								Show zakat on income
							</Checkbox>,
						],
						[
							"on",
							<Checkbox key="n" defaultSelected>
								Show zakat on income
							</Checkbox>,
						],
						[
							"indeterminate",
							<Checkbox key="m" isIndeterminate>
								All sources
							</Checkbox>,
						],
						[
							"disabled",
							<Checkbox key="x" isDisabled defaultSelected>
								Show zakat on income
							</Checkbox>,
						],
					]}
				/>
			</Group>
			<Group title="Switch" note="Applies straight away, like a light switch.">
				<StateGrid
					states={[
						[
							"on, with description",
							<Switch
								key="n"
								defaultSelected
								description="SOCSO's 24-hour cover (SKBBK). On unless you've opted out."
							>
								Include LINDUNG 24 Jam
							</Switch>,
						],
						["off", <Switch key="o">Include LINDUNG 24 Jam</Switch>],
						[
							"disabled on",
							<Switch key="d" isDisabled defaultSelected>
								Include LINDUNG 24 Jam
							</Switch>,
						],
						[
							"disabled off",
							<Switch key="x" isDisabled>
								Include LINDUNG 24 Jam
							</Switch>,
						],
					]}
				/>
			</Group>
			<Group
				title="RadioGroup"
				note="One choice from a small set, all visible. Arrow keys move between options. Segmented for 2 to 4 short options."
			>
				<StateGrid
					states={[
						[
							"default (list)",
							<RadioGroup
								key="l"
								label="How are you paid?"
								defaultValue="monthly"
							>
								<Radio value="monthly">A monthly salary</Radio>
								<Radio value="daily">A daily or hourly rate</Radio>
							</RadioGroup>,
						],
						[
							"segmented",
							<RadioGroup
								key="s"
								label="Financial year"
								variant="segmented"
								defaultValue="2026"
							>
								<Radio value="2025">2025</Radio>
								<Radio value="2026">2026</Radio>
							</RadioGroup>,
						],
						[
							"invalid",
							<RadioGroup
								key="i"
								label="How are you paid?"
								isInvalid
								errorMessage="Please choose how you're paid."
							>
								<Radio value="monthly">A monthly salary</Radio>
								<Radio value="daily">A daily or hourly rate</Radio>
							</RadioGroup>,
						],
						[
							"disabled",
							<RadioGroup
								key="x"
								label="Financial year"
								variant="segmented"
								defaultValue="2026"
								isDisabled
							>
								<Radio value="2025">2025</Radio>
								<Radio value="2026">2026</Radio>
							</RadioGroup>,
						],
					]}
				/>
			</Group>
		</>
	);
}

function OverlaysShowcase() {
	return (
		<Group
			title="Popover and Dialog"
			note="Open each one. Escape or a tap outside closes them, and focus returns to the button. Resize below 600px to see the dialog become a bottom sheet."
		>
			<div className="flex flex-wrap items-center gap-6 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
				<DialogTrigger>
					<Button variant="tertiary">What is EIS?</Button>
					<Popover className="w-80" placement="bottom start">
						<AriaDialog
							className="flex flex-col gap-2 p-4 outline-none"
							aria-label="What is EIS?"
						>
							<p className="text-title-sm">Employment Insurance (EIS)</p>
							<p className="text-small text-content-secondary">
								Temporary income and help finding work if you lose your job. You
								and your employer each pay about 0.2% of your wages, up to a
								wage of RM 6,000.
							</p>
						</AriaDialog>
					</Popover>
				</DialogTrigger>
				<DialogTrigger>
					<Button variant="secondary">How is PCB worked out?</Button>
					<Dialog title="How PCB is worked out" closeLabel={CONTROLS.close}>
						{({ close }) => (
							<div className="flex flex-col gap-4">
								<p>
									PCB is your yearly income tax, estimated from your salary,
									reliefs and rebates, then spread over 12 months. The estimate
									uses LHDN's 2026 schedule.
								</p>
								<p>
									If your income changes during the year, the monthly amount
									changes too. Any difference is settled when you file your tax
									return.
								</p>
								<Button
									variant="secondary"
									onPress={close}
									className="self-start"
								>
									Got it
								</Button>
							</div>
						)}
					</Dialog>
				</DialogTrigger>
			</div>
		</Group>
	);
}

/** Menu (#424): a ⋯ button with a few actions on one thing, a selectable section with ticks. */
function MenuShowcase() {
	const [size, setSize] = useState<string>("1x1");
	const shape = (classes: string) => (
		<span
			className={`block rounded-[2px] border-2 border-current ${classes}`}
		/>
	);
	return (
		<Group
			title="Menu"
			note="A ⋯ button (44px) for a few actions on one thing: here, a Your map tile's. Open it: Move later, the sizes with a shape and a tick on the current one, and Hide. Arrow keys move in the list; Escape closes it and focus returns to the button."
		>
			<div
				data-testid="menu-sample"
				className="flex items-center gap-4 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)"
			>
				<span className="text-small font-semibold">Net worth</span>
				<Menu label="Options for Net worth">
					<MenuSection>
						<MenuItem id="earlier" icon={<ArrowLeft />} isDisabled>
							Move earlier
						</MenuItem>
						<MenuItem id="later" icon={<ArrowRight />}>
							Move later
						</MenuItem>
					</MenuSection>
					<MenuSeparator />
					<MenuSection
						title="Size"
						selectedKey={size}
						onSelect={(key) => setSize(String(key))}
					>
						<MenuItem id="1x1" icon={shape("h-3 w-3")}>
							Small
						</MenuItem>
						<MenuItem id="2x1" icon={shape("h-3 w-6")}>
							Wide
						</MenuItem>
					</MenuSection>
					<MenuSeparator />
					<MenuSection>
						<MenuItem id="hide" icon={<EyeOff />}>
							Hide
						</MenuItem>
					</MenuSection>
				</Menu>
			</div>
		</Group>
	);
}

/** The explanation pages, as the header's "Deductions" group lists them. */
const deductionPages: NavMenuEntry[] = [
	{
		id: "epf",
		href: "/epf",
		label: "EPF",
		description: "Retirement savings",
		icon: PiggyBank,
	},
	{
		id: "socso",
		href: "/socso",
		label: "SOCSO",
		description: "Cover for injury at work",
		icon: ShieldCheck,
	},
	{
		id: "eis",
		href: "/eis",
		label: "EIS",
		description: "Help if you lose your job",
		icon: BriefcaseBusiness,
	},
	{
		id: "pcb",
		href: "/pcb",
		label: "PCB",
		description: "Monthly income tax",
		icon: Receipt,
	},
];

/** A second group, so the showcase can show the mouse moving from one open list to the next. */
const morePages: NavMenuEntry[] = [
	{
		id: "map",
		href: "/map",
		label: "Your map",
		description: "Your figures from the other pages, on one screen",
		icon: MapIcon,
	},
	{
		id: "about",
		href: "/about",
		label: "About",
		description: "How Petawang works things out",
		icon: Info,
	},
];

/** The header's "More" (#216): the Guides and Petawang's own pages, a section each, side by side. */
const sectionedPages: NavMenuEntry[] = [
	...deductionPages.map((entry) => ({
		...entry,
		section: "Guides: Deductions",
	})),
	{
		id: "ccris",
		href: "/ccris",
		label: "What is CCRIS?",
		description: "Bank Negara Malaysia's record of loans",
		section: "Guides: Loans and credit",
	},
	{
		id: "interest",
		href: "/loan-interest",
		label: "How loan interest works",
		description: "On the balance or flat rate",
		section: "Guides: Loans and credit",
	},
	{
		id: "articles",
		href: "/articles",
		label: "Articles",
		description: "Plain-language pieces on money in Malaysia",
		icon: Newspaper,
		section: "Petawang",
	},
	{
		id: "about",
		href: "/about",
		label: "About",
		description: "How Petawang works things out",
		icon: Info,
		section: "Petawang",
	},
];

/** A header row as the site lays it out, for a wide list to span. */
function WideNav() {
	const row = useRef<HTMLDivElement>(null);
	return (
		<div ref={row} className="px-4">
			<SiteNav aria-label="Pages (wide list with sections)" spanRef={row}>
				<NavItem href="/salary">Salary</NavItem>
				<NavItem href="/map">Your map</NavItem>
				<NavMenu
					label="More"
					wide
					currentLabel="(this page)"
					hasCurrentLabel="This page is in this list"
					currentId="ccris"
					items={sectionedPages}
				/>
			</SiteNav>
		</div>
	);
}

/** The header's "Tools" (#324): cards, three to a row (#586), each a tool. Five here, for the arrow keys. */
const toolPages: NavMenuEntry[] = [
	{
		id: "commitments",
		href: "/commitments",
		label: "Commitments",
		description: "Loans and other monthly payments against your take-home",
		icon: Wallet,
	},
	{
		id: "taxes",
		href: "/taxes",
		label: "Another tool",
		description: "A second card, for the arrow keys",
		icon: Receipt,
	},
	{
		id: "savings",
		href: "/savings",
		label: "A third tool",
		description: "A third card",
		icon: PiggyBank,
	},
	{ id: "fourth", href: "/fourth", label: "A fourth tool" },
	{ id: "fifth", href: "/fifth", label: "A fifth tool" },
];

/** A header row with cards and a wide list, as the site's Tools and More (#324). */
function CardsNav() {
	const row = useRef<HTMLDivElement>(null);
	return (
		<div ref={row} className="px-4">
			<SiteNav aria-label="Pages (cards)" spanRef={row}>
				<NavItem href="/salary">Salary</NavItem>
				<NavMenu
					label="Tools"
					cards
					currentLabel="(this page)"
					hasCurrentLabel="This page is in this list"
					currentId="commitments"
					items={toolPages}
				/>
				<NavItem href="/map">Your map</NavItem>
				<NavMenu
					label="More"
					wide
					currentLabel="(this page)"
					hasCurrentLabel="This page is in this list"
					items={sectionedPages}
				/>
			</SiteNav>
		</div>
	);
}

function ShowcaseNav({
	page,
	subpage,
	plain,
	two,
}: {
	page?: "salary" | "about";
	subpage?: string;
	plain?: boolean;
	/** With a second group, "More", after the first. */
	two?: boolean;
}) {
	return (
		<SiteNav
			aria-label={
				two
					? "Pages (two groups)"
					: `Pages (${page ?? subpage ?? "none"} current)`
			}
		>
			<NavItem href="/salary" isCurrent={page === "salary"}>
				Salary
			</NavItem>
			<NavItem href="/map">Your map</NavItem>
			<NavMenu
				label="Deductions"
				currentLabel="(this page)"
				hasCurrentLabel="This page is in this list"
				currentId={subpage}
				items={
					plain
						? deductionPages.map(({ id, href, label }) => ({
								id,
								href,
								label,
							}))
						: deductionPages
				}
			/>
			{two ? (
				<NavMenu
					label="More"
					currentLabel="(this page)"
					hasCurrentLabel="This page is in this list"
					items={morePages}
				/>
			) : (
				<NavItem href="/about" isCurrent={page === "about"}>
					About
				</NavItem>
			)}
		</SiteNav>
	);
}

function NavigationShowcase() {
	return (
		<>
			<Group
				title="SiteNav, NavItem and NavMenu"
				note="The header's pages, for laptop width and wider: on a narrower window each row scrolls sideways here, and the site uses the Drawer instead. The current page is sea-teal and underlined; when it's a subpage, its group's button is marked and the page is tinted and ticked in the list, with words for screen readers. Open a group with Enter or the arrow keys, move with the arrow keys or by typing a name, and close it with Escape. With a mouse, rest on a group's button to open it and move away to close it; a click keeps it open. With Less motion the list fades without sliding."
			>
				<div className="flex flex-col divide-y divide-line-neutral rounded-card border border-line-neutral bg-surface-elevated">
					{(
						[
							["Current page: Salary", <ShowcaseNav key="a" page="salary" />],
							[
								"Current subpage: EPF (open the group)",
								<ShowcaseNav key="b" subpage="epf" />,
							],
							[
								"No current page, items without icon or line",
								<ShowcaseNav key="c" plain />,
							],
							[
								"Two groups: with one open, the mouse opens the other at once",
								<ShowcaseNav key="d" two />,
							],
							[
								"Sections in a wide list, as the header's More (current: What is CCRIS?)",
								<WideNav key="e" />,
							],
							[
								"Cards, as the header's Tools, then More (current: Commitments)",
								<CardsNav key="f" />,
							],
						] as const
					).map(([name, nav]) => (
						<div key={name} className="flex flex-col gap-3 p-(--padding-card)">
							<p className="font-numeric text-caption text-content-secondary">
								{name}
							</p>
							{/* The nav is for laptop width; narrower, it scrolls here rather than overlap. */}
							<div className="overflow-x-auto">{nav}</div>
						</div>
					))}
				</div>
			</Group>
			<Group
				title="Drawer"
				note="The menu on a phone: from the right, full height. Escape, the close button or a tap on the dimmed page closes it, and focus returns to the button. With Less motion it fades without sliding. The Marital status list is only here to test a popover inside the drawer: Escape closes the list first, then the drawer."
			>
				<div className="flex flex-wrap items-center gap-6 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)">
					<DialogTrigger>
						<Button variant="secondary">
							<MenuIcon aria-hidden="true" strokeWidth={1.5} />
							Open the drawer
						</Button>
						<Drawer title="Menu" closeLabel={CONTROLS.close}>
							{({ close }) => (
								<div className="flex flex-col gap-6">
									<ul className="flex flex-col gap-2">
										{["Salary", "Your map", "About"].map((page) => (
											<li key={page} className="text-body text-content-primary">
												{page}
											</li>
										))}
									</ul>
									<ThemeSwitcher
										size="compact"
										label={DISPLAY.appearance}
										deviceLabel="Device"
										lightLabel={DISPLAY.themes.light}
										darkLabel={DISPLAY.themes.dark}
									/>
									<MotionSwitcher
										size="compact"
										label={DISPLAY.motion}
										deviceLabel="Device"
										reducedLabel="Less"
										fullLabel="Full"
									/>
									{/* Not for the real drawer: a popover inside it, so e2e covers the layering. */}
									<Select label="Marital status" placeholder={CONTROLS.choose}>
										{statuses.map(([id, name]) => (
											<SelectItem key={id} id={id}>
												{name}
											</SelectItem>
										))}
									</Select>
									<Button
										variant="secondary"
										onPress={close}
										className="self-start"
									>
										Done
									</Button>
								</div>
							)}
						</Drawer>
					</DialogTrigger>
				</div>
			</Group>
			<Group
				title="Compact ThemeSwitcher and MotionSwitcher"
				note='size="compact": an icon and a short word per option, for the drawer and a display popover. Still a radio group: Tab to it, then the arrow keys move the choice. These change the whole page, as the switches at the top do.'
			>
				<StateGrid
					states={[
						[
							"Appearance, visible label",
							<ThemeSwitcher
								key="t"
								size="compact"
								label={DISPLAY.appearance}
								deviceLabel="Device"
								lightLabel={DISPLAY.themes.light}
								darkLabel={DISPLAY.themes.dark}
							/>,
						],
						[
							"Motion, visible label",
							<MotionSwitcher
								key="m"
								size="compact"
								label={DISPLAY.motion}
								deviceLabel="Device"
								reducedLabel="Less"
								fullLabel="Full"
							/>,
						],
						[
							"Disabled",
							<ThemeSwitcher
								key="d"
								size="compact"
								aria-label={`${DISPLAY.appearance} (disabled)`}
								isDisabled
								deviceLabel="Device"
								lightLabel={DISPLAY.themes.light}
								darkLabel={DISPLAY.themes.dark}
							/>,
						],
					]}
				/>
			</Group>
		</>
	);
}

function LayoutFeedbackShowcase() {
	return (
		<>
			<Group
				title="Card and Disclosure"
				note="A card groups content; a disclosure hides detail most people can skip, never the result itself."
			>
				<div className="grid gap-4 md:grid-cols-2">
					<Card>
						<h4 className="text-title-sm">Your details</h4>
						<p className="text-small text-content-secondary">
							A card on surface-elevated with a line-neutral outline and no
							shadow. Padding and the gap between children follow the layout
							roles.
						</p>
					</Card>
					<div className="flex flex-col gap-3">
						<Disclosure title="Assumptions used">
							<ul className="list-disc ps-5">
								<li>EPF dividends of 4.5%, 5.5% and 6.3% a year.</li>
								<li>Salary rising 3% a year.</li>
								<li>
									Inflation of 2.5% a year, so amounts are in today's ringgit.
								</li>
							</ul>
						</Disclosure>
						<Disclosure title="Open by default" defaultExpanded>
							Use defaultExpanded when most people will want the detail.
						</Disclosure>
					</div>
				</div>
			</Group>
			<Group
				title="InlineAlert"
				note="System states only, with an icon shape per tone. Never for a measure's signal or for praise."
			>
				<div className="grid gap-4 md:grid-cols-2">
					<InlineAlert title="Proposed in Budget 2027, not yet law">
						Budget 2027 proposes changes to income tax. They aren't law yet, so
						this breakdown doesn't use them.
					</InlineAlert>
					<InlineAlert
						tone="warning"
						title="SOCSO and EIS stop rising at RM 6,000"
					>
						Above that wage, both contributions stay the same.
					</InlineAlert>
					<InlineAlert tone="negative" title="Please check your salary">
						Enter your monthly salary before deductions, as a number of RM 1 or
						more.
					</InlineAlert>
					<InlineAlert tone="positive" title="Saved on this device">
						Your details are kept in this browser only.
					</InlineAlert>
				</div>
			</Group>
			<Group
				title="Link, Icon and VisuallyHidden"
				note="Links navigate; buttons act. Icons support words and take their colour from the text."
			>
				<StateGrid
					states={[
						[
							"internal",
							<p key="i">
								<Link href="/showcase">Back to the top of the showcase</Link>
							</p>,
						],
						[
							"external, new tab",
							<p key="e">
								Source:{" "}
								<Link
									href="https://www.kwsp.gov.my"
									target="_blank"
									newTabLabel={CONTROLS.newTab}
								>
									EPF
								</Link>
							</p>,
						],
						[
							"disabled",
							<p key="d">
								<Link href="/showcase" isDisabled>
									Not available yet
								</Link>
							</p>,
						],
						[
							"icons: small, medium, large",
							<p
								key="c"
								className="flex items-center gap-3 text-content-secondary"
							>
								<Icon icon={Lock} size="small" />
								<Icon icon={Info} />
								<Icon icon={Info} size="large" />
								<span className="text-small">Decorative unless labelled</span>
							</p>,
						],
					]}
				/>
			</Group>
		</>
	);
}

function BrandShowcase() {
	return (
		<Group
			title="Brand, ThemeSwitcher and MotionSwitcher"
			note="The mark, the wordmark and the contour lines. The appearance and motion switches at the top of this page are the ThemeSwitcher and MotionSwitcher. Try Less motion, then open the dialog or a disclosure: they fade but don't move."
		>
			<div className="grid gap-4 md:grid-cols-2">
				<Card>
					<div className="flex flex-wrap items-end gap-6">
						<Wordmark size="large" />
						<Wordmark />
						<Wordmark size="small" />
					</div>
					<div className="flex flex-col gap-2">
						<Wordmark href="/" />
						<p className="text-caption text-content-secondary">
							With href (the page header): a link to the homepage. Tab to it to
							see its focus ring.
						</p>
					</div>
					<div className="flex flex-wrap items-end gap-6">
						<Mark size="xlarge" />
						<Mark size="large" />
						<Mark />
						<Mark size="small" />
					</div>
				</Card>
				<section className="relative isolate flex min-h-48 flex-col justify-end overflow-hidden rounded-card bg-surface-accent p-(--padding-card)">
					<ContourLines className="absolute inset-0 -z-10 size-full opacity-60" />
					<p className="font-display text-title-md">Your money, mapped.</p>
					<p className="text-small text-content-secondary">
						Contour lines fade towards the text.
					</p>
				</section>
			</div>
		</Group>
	);
}

function AmbientShowcase() {
	const [run, setRun] = useState(0);
	return (
		<Group
			title="Ambient motion"
			note="The brand layer only, drawn with GSAP and loaded only where it's used. It plays once, the first time it's on screen, and settles within 5 seconds. With less motion (device or in-app) nothing moves; the drawings simply show. Never behind figures, never celebrating."
		>
			<div className="grid gap-4 md:grid-cols-3">
				<section className="relative isolate flex min-h-48 flex-col justify-end overflow-hidden rounded-card bg-surface-accent p-(--padding-card)">
					<ContourLines
						key={`c${run}`}
						drawIn
						className="absolute inset-0 -z-10 size-full opacity-60"
					/>
					<p className="font-display text-title-md">Your money, mapped.</p>
					<p className="text-small text-content-secondary">
						ContourLines with drawIn: draw, drift, settle.
					</p>
				</section>
				<Card className="items-center text-center">
					<MapSketch key={`m${run}`} />
					<h4 className="text-title-sm">Nothing on your map yet</h4>
					<p className="text-small text-content-secondary">
						Add your salary to see your first measures.
					</p>
				</Card>
				<Card className="items-start justify-between">
					<Wordmark key={`w${run}`} size="large" ping />
					<p className="text-small text-content-secondary">
						Wordmark with ping: one soft ring from the "you are here" dot. CSS
						only.
					</p>
				</Card>
			</div>
			<Button
				variant="secondary"
				className="self-start"
				onPress={() => setRun(run + 1)}
			>
				Play again
			</Button>
		</Group>
	);
}

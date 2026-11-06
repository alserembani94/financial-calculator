import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/geist-mono";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Table2 } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Button, formatRinggit } from "#/design-system";
import { Wordmark } from "#/showcase/_reference/brand";
import { AppearanceControl } from "#/showcase/_reference/controls";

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
			["content-tertiary", "Placeholders only"],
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
			["signal-within", "The other side"],
			["signal-within-surface", "Its background"],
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

/** Sample rows for the numbers comparison: RM 5,000, age 28, single, 2026 rules (from tests/reference). */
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

const numericFaces: {
	name: string;
	note: string;
	family: string;
	tabular?: boolean;
}[] = [
	{
		name: "Inter, tabular figures",
		note: "(a) today's default",
		family: '"Inter Variable", sans-serif',
		tabular: true,
	},
	{
		name: "IBM Plex Mono",
		note: "(c) lead candidate",
		family: '"IBM Plex Mono", monospace',
	},
	{
		name: "JetBrains Mono",
		note: "(c) candidate",
		family: '"JetBrains Mono Variable", monospace',
	},
	{
		name: "Geist Mono",
		note: "(c) candidate",
		family: '"Geist Mono Variable", monospace',
	},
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
			<header className="flex flex-col gap-6 rounded-sheet bg-surface-accent p-(--padding-card)">
				<Wordmark size={32} />
				<div className="max-w-2xl">
					<h1 className="font-display text-display">Design system</h1>
					<p className="mt-2 text-body text-content-secondary">
						The real tokens and components, as they're built. Code is the source
						of truth: tokens in src/styles.css, components in src/design-system.
						Development builds only.
					</p>
				</div>
				<AppearanceControl />
				<Link
					to="/showcase/reference"
					className="w-fit text-small font-semibold text-interactive-primary underline underline-offset-4"
				>
					See the earlier mock screens (reference only)
				</Link>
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
				title="Numbers: choose the face"
				intro="Proposed. Dense amounts use font-numeric; the one dominant figure stays in Inter. The same rows in each candidate, so you can compare how easily the columns read."
			>
				<div className="grid gap-4 md:grid-cols-2">
					{numericFaces.map((f) => (
						<div
							key={f.name}
							className="flex flex-col gap-3 rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card)"
							style={{ "--app-font-numeric": f.family } as CSSProperties}
						>
							<div>
								<h3 className="text-title-sm">{f.name}</h3>
								<p className="text-caption text-content-secondary">{f.note}</p>
							</div>
							<p className="text-amount-hero tabular-nums">
								{formatRinggit(426820)}
							</p>
							<dl className="flex flex-col divide-y divide-line-neutral">
								{rows.map(([label, sen]) => (
									<div
										key={label}
										className="flex items-baseline justify-between gap-3 py-2"
									>
										<dt className="text-small text-content-secondary">
											{label}
										</dt>
										<dd
											className={`whitespace-nowrap font-numeric text-amount-row ${f.tabular ? "tabular-nums" : ""}`}
										>
											{formatRinggit(sen)}
										</dd>
									</div>
								))}
							</dl>
						</div>
					))}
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
							<li>--motion-hover · 150ms · colour changes</li>
							<li>--motion-panel · 200ms · popovers, sheets</li>
							<li>ease-standard · the one curve</li>
						</ul>
					</Group>
					<Group
						title="Layout"
						note="Change with screen width. Used as p-(--padding-card)."
					>
						<ul className="flex flex-col gap-2 font-numeric text-small">
							<li>--gutter-page · 16 / 24 / 32</li>
							<li>--padding-card · 16 / 24</li>
							<li>--gap-stack · 16</li>
						</ul>
					</Group>
				</div>
			</Section>

			<Section
				id="components"
				title="Components"
				intro="Each component appears here once it's built, with a row for every state."
			>
				<ButtonShowcase />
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
									<Button variant={variant} isPending>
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

// PROTOTYPE (issue #27), throwaway: four Open Graph card designs, 1200×630,
// switchable with ?variant=A–D and ?page=salary|commitments. Dev only (under
// /showcase). Each variant shows the card at full size, then as chat apps crop it.
// ?bare=1 renders the card alone at 1200×630, for a screenshot.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { ContourLines, Mark, Wordmark } from "#/design-system";

type Page = { name: string; line: string; path: string };
const PAGES: Record<string, Page> = {
	salary: {
		name: "Salary",
		line: "See where each ringgit goes, from EPF to income tax.",
		path: "/salary",
	},
	commitments: {
		name: "Commitments",
		line: "See what your loans take from each month's pay.",
		path: "/commitments",
	},
};
const VARIANTS = ["A", "B", "C", "D", "E"] as const;
type Variant = (typeof VARIANTS)[number];
const NAMES: Record<Variant, string> = {
	A: "Cover, light",
	B: "Night map, centred",
	C: "Split panel",
	D: "Headline with contour band",
	E: "Split panel, dark",
};

export const Route = createFileRoute("/showcase/og-prototype")({
	validateSearch: (s: Record<string, unknown>) => ({
		variant: (VARIANTS as readonly string[]).includes(String(s.variant))
			? (s.variant as Variant)
			: ("A" as Variant),
		page: String(s.page) in PAGES ? String(s.page) : "salary",
		bare:
			s.bare === true || s.bare === 1 || s.bare === "1" || s.bare === "true",
	}),
	component: OgPrototype,
});

/** Dark tokens for one card, whatever the app's theme. */
const DARK: CSSProperties = {
	"--color-surface-screen": "var(--ink-950)",
	"--app-surface-screen": "var(--ink-950)",
	"--color-content-primary": "var(--ink-50)",
	"--app-content-primary": "var(--ink-50)",
	"--color-content-secondary": "var(--ink-200)",
	"--app-content-secondary": "var(--ink-200)",
	"--color-brand-contour": "var(--ochre-300)",
	"--app-brand-contour": "var(--ochre-300)",
	"--color-surface-accent": "var(--teal-950)",
	"--app-surface-accent": "var(--teal-950)",
} as CSSProperties;
/** Light tokens for one card, whatever the app's theme. */
const LIGHT: CSSProperties = {
	"--color-surface-screen": "var(--paper-50)",
	"--app-surface-screen": "var(--paper-50)",
	"--color-content-primary": "var(--ink-900)",
	"--app-content-primary": "var(--ink-900)",
	"--color-content-secondary": "var(--ink-600)",
	"--app-content-secondary": "var(--ink-600)",
	"--color-brand-contour": "var(--ochre-600)",
	"--app-brand-contour": "var(--ochre-600)",
	"--color-surface-accent": "var(--teal-50)",
	"--app-surface-accent": "var(--teal-50)",
} as CSSProperties;

function Frame({
	style,
	children,
}: {
	style: CSSProperties;
	children: ReactNode;
}) {
	return (
		<div
			style={{ width: 1200, height: 630, ...style }}
			className="relative isolate overflow-hidden bg-surface-screen text-content-primary"
		>
			{children}
		</div>
	);
}

function BigWordmark({ scale }: { scale: number }) {
	return (
		<div
			style={{ transform: `scale(${scale})`, transformOrigin: "left center" }}
		>
			<Wordmark size="large" />
		</div>
	);
}

/** A: light cover. Wordmark top left, the page name large, contour lines to the right. */
function VariantA({ page }: { page: Page }) {
	return (
		<Frame style={LIGHT}>
			<ContourLines
				rings={9}
				centerX={330}
				centerY={110}
				className="absolute inset-0 -z-10 size-full opacity-70"
			/>
			<div className="flex h-full flex-col justify-between p-20">
				<BigWordmark scale={1.6} />
				<div className="flex max-w-[760px] flex-col gap-6">
					<h1 className="font-display text-[88px] font-semibold leading-none tracking-tight">
						{page.name}
					</h1>
					<p className="text-[34px] leading-tight text-content-secondary">
						{page.line}
					</p>
				</div>
				<p className="font-display text-[30px] italic text-content-secondary">
					Your money, mapped.
				</p>
			</div>
		</Frame>
	);
}

/** B: dark, centred. The mark large in the middle of the rings; text stacked below. */
function VariantB({ page }: { page: Page }) {
	return (
		<Frame style={DARK}>
			<ContourLines
				rings={10}
				centerX={200}
				centerY={70}
				className="absolute inset-0 -z-10 size-full opacity-60 [mask-image:none]"
			/>
			<div className="flex h-full flex-col items-center justify-center gap-8 text-center">
				<Mark size="xlarge" className="size-32" />
				<h1 className="font-display text-[80px] font-semibold leading-none tracking-tight">
					{page.name}
				</h1>
				<p className="max-w-[820px] text-[32px] leading-tight text-content-secondary">
					{page.line}
				</p>
				<p className="font-display text-[28px] text-content-secondary">
					petawang · Your money, mapped.
				</p>
			</div>
		</Frame>
	);
}

/** C: split. An accent panel with the brand on the left; the page on paper to the right. */
function VariantC({ page, dark = false }: { page: Page; dark?: boolean }) {
	return (
		<Frame style={dark ? DARK : LIGHT}>
			<div className="grid h-full grid-cols-[440px_1fr]">
				<div className="relative isolate flex flex-col justify-between overflow-hidden bg-surface-accent p-16">
					<ContourLines
						rings={8}
						centerX={120}
						centerY={160}
						className="absolute inset-0 -z-10 size-full opacity-80"
					/>
					<Mark size="xlarge" className="size-28" />
					<div className="flex flex-col gap-3">
						<span className="font-display text-[64px] font-semibold leading-none">
							petawang
						</span>
						<span className="font-display text-[28px] italic text-content-secondary">
							Your money, mapped.
						</span>
					</div>
				</div>
				<div className="flex flex-col justify-center gap-8 p-20">
					<p className="text-[26px] font-semibold uppercase tracking-[0.12em] text-content-secondary">
						{page.name}
					</p>
					<h1 className="font-display text-[60px] font-semibold leading-[1.1] tracking-tight">
						{page.line}
					</h1>
				</div>
			</div>
		</Frame>
	);
}

/** D: headline across the card, a band of contour lines along the bottom, the address shown. */
function VariantD({ page }: { page: Page }) {
	return (
		<Frame style={LIGHT}>
			<div className="flex h-[440px] flex-col justify-center gap-6 px-20">
				<p className="text-[28px] text-content-secondary">{page.name}</p>
				<h1 className="font-display text-[68px] font-semibold leading-[1.08] tracking-tight">
					{page.line}
				</h1>
			</div>
			<div className="absolute inset-x-0 bottom-0 h-[190px] border-t-2 border-[var(--ochre-600)]/30">
				<ContourLines
					rings={12}
					centerX={200}
					centerY={260}
					className="absolute inset-0 -z-10 size-full opacity-80 [mask-image:none]"
				/>
				<div className="flex h-full items-center justify-between px-20">
					<BigWordmark scale={1.3} />
					<span className="text-[26px] text-content-secondary">
						finance.alserembani.com{page.path}
					</span>
				</div>
			</div>
		</Frame>
	);
}

function Card({ variant, page }: { variant: Variant; page: Page }) {
	if (variant === "B") return <VariantB page={page} />;
	if (variant === "C") return <VariantC page={page} />;
	if (variant === "D") return <VariantD page={page} />;
	if (variant === "E") return <VariantC page={page} dark />;
	return <VariantA page={page} />;
}

/** The card scaled to a width, optionally cropped to an aspect ratio from the centre. */
function Preview({
	label,
	width,
	aspect,
	children,
}: {
	label: string;
	width: number;
	aspect?: number;
	children: ReactNode;
}) {
	const scale = aspect ? (width * (1 / aspect)) / 630 : width / 1200;
	const height = aspect ? width / aspect : 630 * scale;
	const shift = aspect ? (1200 * scale - width) / 2 : 0;
	return (
		<figure className="flex flex-col gap-2">
			<div
				className="relative overflow-hidden rounded-lg border border-line-neutral"
				style={{ width, height }}
			>
				<div
					style={{
						transform: `translateX(${-shift}px) scale(${scale})`,
						transformOrigin: "top left",
					}}
				>
					{children}
				</div>
			</div>
			<figcaption className="text-small text-content-secondary">
				{label}
			</figcaption>
		</figure>
	);
}

function OgPrototype() {
	const { variant, page: pageKey, bare } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const page = PAGES[pageKey];
	const go = (step: number) => {
		const i =
			(VARIANTS.indexOf(variant) + step + VARIANTS.length) % VARIANTS.length;
		navigate({
			search: (s) => ({ ...s, variant: VARIANTS[i] }),
			replace: true,
		});
	};
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement;
			if (t.closest("input, textarea, [contenteditable]")) return;
			if (e.key === "ArrowLeft") go(-1);
			if (e.key === "ArrowRight") go(1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

	const card = <Card variant={variant} page={page} />;
	if (bare) return card;
	return (
		<div className="flex min-h-screen flex-col gap-10 p-8 pb-32">
			<header className="flex flex-col gap-2">
				<p className="text-small text-content-secondary">
					PROTOTYPE · Open Graph card (#27) · variant {variant}:{" "}
					{NAMES[variant]} · page: {page.name} · ?bare=1 for the card alone
				</p>
				<div className="flex gap-3">
					{Object.entries(PAGES).map(([key, p]) => (
						<button
							key={key}
							type="button"
							className={`rounded-md border px-3 py-1 ${key === pageKey ? "border-interactive-primary" : "border-line-neutral"}`}
							onClick={() =>
								navigate({
									search: (s) => ({ ...s, page: key }),
									replace: true,
								})
							}
						>
							{p.name}
						</button>
					))}
				</div>
			</header>
			<Preview label="Full size, 1200×630, shown at 75%" width={900}>
				{card}
			</Preview>
			<div className="flex flex-wrap items-end gap-8">
				<Preview
					label="X / LinkedIn / Facebook feed, 1.91:1 at about 500px"
					width={500}
				>
					{card}
				</Preview>
				<Preview
					label="WhatsApp / Telegram large preview, about 320px"
					width={320}
				>
					{card}
				</Preview>
				<Preview
					label="WhatsApp / iMessage small thumbnail, square crop, 96px"
					width={96}
					aspect={1}
				>
					{card}
				</Preview>
				<Preview label="Slack / Discord unfurl, about 360px" width={360}>
					{card}
				</Preview>
			</div>
			<nav
				aria-label="Prototype variants"
				className="fixed bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full bg-[var(--ink-900)] px-5 py-2 text-[var(--ink-50)] shadow-lg"
			>
				<button
					type="button"
					aria-label="Previous variant"
					onClick={() => go(-1)}
				>
					←
				</button>
				<span>
					{variant} ({NAMES[variant]})
				</span>
				<button type="button" aria-label="Next variant" onClick={() => go(1)}>
					→
				</button>
			</nav>
		</div>
	);
}

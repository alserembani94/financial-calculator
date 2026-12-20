// PROTOTYPE artifact shell (#408), throwaway: hosts the Your map bento and the wider-page
// layouts without the router. The frame's own width drives the columns, so phone, tablet and
// desktop can be tried in one window. Text size, theme and motion apply to the whole page.
import "../src/fonts";
import "../src/styles.css";
import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import { BentoPrototype, type DataCase, type Layout } from "#/map/prototype/BentoPrototype";
import { DEFAULTS } from "#/map/prototype/engine";
import { type PageId, type WideVariant, WidePage } from "#/map/prototype/WidePages";
import type { Lang } from "#/map/prototype/words";

type Opt = readonly (readonly [string, string])[];
const PAGE_OPTS: Opt = [
	["map", "Your map"],
	["salary", "Salary"],
	["commitments", "Commitments"],
	["tax", "Tax relief"],
	["own", "What you own"],
	["sim", "Simulator"],
];
const MAP_VARIANTS: Opt = [
	["A", "A · Big lead tile"],
	["B", "B · Compact"],
	["C", "C · Strip + chart"],
];
const WIDE_VARIANTS: Opt = [
	["A", "A · Centred column"],
	["B", "B · Two columns"],
	["C", "C · Three columns"],
];
const CASES: Opt = [
	["full", "Everything added"],
	["partial", "Salary only"],
	["empty", "Nothing saved"],
	["prefill", "From a link"],
];
const WIDTHS: Opt = [
	["fit", "Fit window"],
	["1440", "1440"],
	["1200", "1200"],
	["900", "900"],
	["390", "Phone 390"],
	["320", "320"],
];

function Group({ label, items, value, onPick }: { label: string; items: Opt; value: string; onPick: (v: string) => void }) {
	return (
		<fieldset className="flex flex-wrap items-center gap-1">
			<legend className="sr-only">{label}</legend>
			<span className="me-1 text-small text-content-secondary" aria-hidden>
				{label}
			</span>
			{items.map(([k, name]) => (
				<button
					key={k}
					type="button"
					aria-pressed={value === k}
					onClick={() => onPick(k)}
					className={`min-h-9 rounded-full border px-3 text-small ${value === k ? "border-transparent bg-interactive-primary text-on-interactive" : "border-line-neutral bg-surface-elevated"}`}
				>
					{name}
				</button>
			))}
		</fieldset>
	);
}

function fresh(v: "A" | "B" | "C") {
	return {
		desktop: { items: DEFAULTS[v].desktop, hidden: [] } as Layout,
		phone: { items: DEFAULTS[v].phone, hidden: [] } as Layout,
	};
}

function App() {
	const q = new URLSearchParams(location.search);
	const [page, setPage] = useState(q.get("page") ?? "map");
	const [mapV, setMapV] = useState<"A" | "B" | "C">((q.get("variant") as "A") ?? "A");
	const [wideV, setWideV] = useState<WideVariant>((q.get("wide") as WideVariant) ?? "B");
	const [dataCase, setCase] = useState<DataCase>("full");
	const [width, setWidth] = useState("fit");
	const [lang, setLang] = useState<Lang>("en");
	const [theme, setTheme] = useState("light");
	const [text, setText] = useState("100");
	const [motion, setMotion] = useState("on");
	const [open, setOpen] = useState(true);
	const [showState, setShowState] = useState(false);
	const [layouts, setLayouts] = useState(() => fresh("A"));
	const frame = useRef<HTMLDivElement>(null);
	const [frameRem, setFrameRem] = useState(90);

	useEffect(() => {
		document.documentElement.dataset.theme = theme;
		document.documentElement.lang = lang === "en" ? "en-MY" : "ms-MY";
		document.documentElement.style.fontSize = text === "200" ? "200%" : "";
	}, [theme, lang, text]);

	useEffect(() => {
		const el = frame.current;
		if (!el) return;
		const ro = new ResizeObserver(() => {
			const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
			setFrameRem(el.clientWidth / rem);
		});
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	// Columns as the build would set them with rem media queries: 2 below 52.5rem, 3 below 72.5rem, else 4.
	// One column below 18rem: phones at 200% text (WCAG 1.4.10 reflow).
	const cols = frameRem < 18 ? 1 : frameRem < 52.5 ? 2 : frameRem < 72.5 ? 3 : 4;
	const which = cols <= 2 ? "phone" : "desktop";
	// Page width from #411: 42rem column (today), 72rem from 72.5rem, 80rem from 85rem.
	const maxW = frameRem >= 85 ? "80rem" : frameRem >= 72.5 ? "72rem" : cols === 3 ? "60rem" : "42rem";
	const gutter = frameRem < 37.5 ? "1rem" : frameRem < 52.5 ? "1.5rem" : "2rem";

	const pickMapV = (v: string) => {
		setMapV(v as "A");
		setLayouts(fresh(v as "A"));
	};

	return (
		<div className={motion === "off" ? "[&_*]:transition-none" : ""} data-motion={motion === "off" ? "reduce" : undefined}>
			<div className="flex justify-center overflow-x-auto bg-surface-neutral pb-[40vh]">
				<div
					ref={frame}
					className="min-h-screen bg-surface-screen"
					style={{ width: width === "fit" ? "100%" : `${width}px`, flex: "none", maxWidth: width === "fit" ? "100%" : undefined }}
				>
					<header className="border-b border-line-neutral">
						<div className="mx-auto flex min-h-16 flex-wrap items-center justify-between gap-3" style={{ maxWidth: maxW, paddingInline: gutter }}>
							<span className="font-display text-title-sm">Petawang</span>
							<nav className="flex flex-wrap gap-4 text-small">
								{(lang === "en" ? ["Salary", "Tools", "Your map", "More"] : ["Gaji", "Alatan", "Peta anda", "Lagi"]).map((n, i) => (
									<span key={n} className={(page === "map" ? i === 2 : page === "salary" ? i === 0 : i === 1) ? "font-semibold text-interactive-primary" : ""}>
										{n}
									</span>
								))}
							</nav>
						</div>
					</header>
					<main className="mx-auto py-8" style={{ maxWidth: maxW, paddingInline: gutter }}>
						{page === "map" ? (
							<BentoPrototype
								key={`${mapV}-${which}`}
								lang={lang}
								cols={cols}
								dataCase={dataCase}
								layout={layouts[which]}
								onLayout={(l) => setLayouts({ ...layouts, [which]: l })}
								onReset={() => setLayouts({ ...layouts, [which]: fresh(mapV)[which] })}
								reducedMotion={motion === "off"}
							/>
						) : (
							<WidePage page={page as PageId} variant={wideV} lang={lang} wide={frameRem >= 72.5} />
						)}
					</main>
					<footer className="border-t border-line-neutral">
						<div className="mx-auto py-6 text-small text-content-secondary" style={{ maxWidth: maxW, paddingInline: gutter }}>
							{lang === "en" ? "Petawang educates; it never advises. Your details stay on this device." : "Petawang mendidik, bukan menasihati. Butiran anda kekal pada peranti ini."}
						</div>
					</footer>
				</div>
			</div>

			<div className="fixed inset-x-0 bottom-0 z-10 border-t border-line-neutral bg-surface-elevated shadow-overlay">
				<div className="mx-auto flex max-w-6xl flex-col gap-2 p-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<p className="text-small">
							<strong>Prototype for #408.</strong> Made-up figures. Frame {Math.round(frameRem * 16)}px at 100% text · {cols} columns · {page === "map" ? `${which} layout` : `page width ${maxW}`}
						</p>
						<div className="flex gap-2">
							{page === "map" && (
								<button type="button" className="min-h-9 rounded-full border border-line-neutral px-3 text-small" onClick={() => setShowState(!showState)}>
									{showState ? "Hide saved layout" : "Show saved layout"}
								</button>
							)}
							<button type="button" className="min-h-9 rounded-full border border-line-neutral px-3 text-small" aria-expanded={open} onClick={() => setOpen(!open)}>
								{open ? "Hide controls" : "Controls"}
							</button>
						</div>
					</div>
					{open && (
						<div className="flex max-h-[35vh] flex-col gap-2 overflow-y-auto">
							<Group label="Page" items={PAGE_OPTS} value={page} onPick={setPage} />
							{page === "map" ? (
								<>
									<Group label="Your map layout" items={MAP_VARIANTS} value={mapV} onPick={pickMapV} />
									<Group label="Case" items={CASES} value={dataCase} onPick={(v) => setCase(v as DataCase)} />
								</>
							) : (
								<Group label="Page layout" items={WIDE_VARIANTS} value={wideV} onPick={(v) => setWideV(v as WideVariant)} />
							)}
							<Group label="Width" items={WIDTHS} value={width} onPick={setWidth} />
							<div className="flex flex-wrap gap-x-4 gap-y-2">
								<Group
									label="Language"
									items={[
										["en", "English"],
										["ms", "Bahasa Melayu"],
									]}
									value={lang}
									onPick={(v) => setLang(v as Lang)}
								/>
								<Group
									label="Theme"
									items={[
										["light", "Light"],
										["dark", "Dark"],
									]}
									value={theme}
									onPick={setTheme}
								/>
								<Group
									label="Text"
									items={[
										["100", "100%"],
										["200", "200%"],
									]}
									value={text}
									onPick={setText}
								/>
								<Group
									label="Motion"
									items={[
										["on", "On"],
										["off", "Less"],
									]}
									value={motion}
									onPick={setMotion}
								/>
							</div>
						</div>
					)}
					{showState && page === "map" && (
						<pre className="max-h-48 overflow-auto rounded-control bg-surface-neutral p-2 font-numeric text-small">
							{`localStorage "petawang-map-layout" (device only, never sent):\n${JSON.stringify(
								{
									version: 1,
									desktop: { tiles: layouts.desktop.items.map((t) => `${t.id}:${t.w}x${t.h}`), hidden: layouts.desktop.hidden },
									phone: { tiles: layouts.phone.items.map((t) => `${t.id}:${t.w}x${t.h}`), hidden: layouts.phone.hidden },
								},
								null,
								1,
							)}`}
						</pre>
					)}
				</div>
			</div>
		</div>
	);
}

const root = document.getElementById("app");
if (root) ReactDOM.createRoot(root).render(<App />);

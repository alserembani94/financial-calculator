// PROTOTYPE artifact shell (#284), throwaway: one page that hosts the What you own and Simulator
// prototypes without the router, with a bar to switch page, layout, case and language.
import "../src/fonts";
import "../src/styles.css";
import { useState } from "react";
import ReactDOM from "react-dom/client";
import { PageLanguage } from "#/site/page-language";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { SITE_WORDS } from "#/site/words";
import { SimulatorPrototype } from "#/what-you-own/prototype/SimulatorPrototype";
import { WhatYouOwnPrototype } from "#/what-you-own/prototype/WhatYouOwnPrototype";

type Lang = "en" | "ms";
const PAGES = {
	own: {
		name: "What you own",
		variants: [
			["A", "Summary and list"],
			["B", "Balance sheet"],
			["C", "Access buckets"],
		],
		cases: [
			["example", "Example"],
			["negative", "Owes more"],
			["nosalary", "No salary"],
			["empty", "Nothing yet"],
		],
	},
	sim: {
		name: "Simulator",
		variants: [
			["A", "Chart first"],
			["B", "Settings beside"],
		],
		cases: [
			["example", "Retire at 60"],
			["early", "Retire at 50"],
			["line", "Amount to compare"],
			["nosalary", "No salary"],
		],
	},
} as const;
type Page = keyof typeof PAGES;

function Group({ label, items, value, onPick }: { label: string; items: readonly (readonly [string, string])[]; value: string; onPick: (v: string) => void }) {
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
					className={`min-h-9 rounded-full border px-3 text-small ${value === k ? "border-transparent bg-[var(--app-chart-takehome)] text-white" : "border-line-neutral"}`}
				>
					{name}
				</button>
			))}
		</fieldset>
	);
}

function Shell() {
	const [page, setPage] = useState<Page>("own");
	const [variant, setVariant] = useState("A");
	const [kase, setKase] = useState("example");
	const [lang, setLang] = useState<Lang>("en");
	supplyReactAriaStrings(lang, SITE_WORDS[lang].REACT_ARIA);
	const P = PAGES[page];
	const Proto = page === "own" ? WhatYouOwnPrototype : SimulatorPrototype;
	return (
		<div className="flex min-h-full flex-col">
			<div className="border-b border-line-neutral bg-surface-sunken">
				<div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-(--gutter-page) py-3">
					<p className="text-small">
						<strong>Prototype, not the real app.</strong> Rates and figures are placeholders. Click an item to edit it, or "Add what you own" for the picker.
					</p>
					<div className="flex flex-wrap gap-x-5 gap-y-2">
						<Group
							label="Page"
							items={[
								["own", PAGES.own.name],
								["sim", PAGES.sim.name],
							]}
							value={page}
							onPick={(v) => {
								setPage(v as Page);
								setVariant(v === "sim" ? "B" : "A");
								setKase("example");
							}}
						/>
						<Group label="Layout" items={P.variants} value={variant} onPick={setVariant} />
						<Group label="Case" items={P.cases} value={kase} onPick={setKase} />
						<Group
							label="Language"
							items={[
								["en", "English"],
								["ms", "Bahasa Melayu"],
							]}
							value={lang}
							onPick={(v) => setLang(v as Lang)}
						/>
					</div>
				</div>
			</div>
			<PageLanguage lang={lang}>
				<Proto key={`${page}-${variant}-${kase}-${lang}`} embed={{ variant, kase }} />
			</PageLanguage>
		</div>
	);
}

const root = document.getElementById("app");
if (root) ReactDOM.createRoot(root).render(<Shell />);

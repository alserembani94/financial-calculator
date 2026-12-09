// PROTOTYPE (#134), throwaway. Three placements of the unsaved details banner, on Salary and
// Your map, switched with ?prefill=A|B|C and the floating bar; ?pstate=save|replace|note|year
// picks what the banner says. Dev builds only. Nothing here is wired: the buttons do nothing,
// and the page underneath shows whatever is saved on this device.
import { useEffect, useState } from "react";
import { Button } from "#/design-system";
import { useLang } from "#/site/page-language";

export type Placement = "A" | "B" | "C";
type State = "save" | "replace" | "note" | "year";

const NAMES: Record<Placement, string> = {
	A: "Band under the header",
	B: "Card beside the details",
	C: "Bar fixed to the bottom",
};

const WORDS = {
	en: {
		title: "These details came from a link",
		line: "Nothing is saved yet. Saving keeps them on this device in place of your details. The year isn't saved.",
		lineNew:
			"Nothing is saved yet. Saving keeps them on this device as your details. The year isn't saved.",
		short: "Details from a link, not saved",
		save: "Save as my details",
		replace: "Replace my details",
		discard: "Discard",
		note: "Some values in the link couldn't be used.",
		year: "Petawang doesn't have 2023 rules, so this uses 2026 rules.",
	},
	ms: {
		title: "Butiran ini diisi daripada pautan",
		line: "Belum ada yang disimpan. Jika disimpan, butiran ini menggantikan butiran anda pada peranti ini. Tahun tidak disimpan.",
		lineNew:
			"Belum ada yang disimpan. Jika disimpan, butiran ini menjadi butiran anda pada peranti ini. Tahun tidak disimpan.",
		short: "Butiran daripada pautan, belum disimpan",
		save: "Simpan sebagai butiran saya",
		replace: "Ganti butiran saya",
		discard: "Abaikan",
		note: "Sebahagian nilai dalam pautan tidak dapat digunakan.",
		year: "Petawang tiada peraturan 2023, jadi peraturan 2026 digunakan.",
	},
};

function read(): { placement: Placement | null; state: State } {
	if (!import.meta.env.DEV || typeof window === "undefined")
		return { placement: null, state: "save" };
	const q = new URLSearchParams(window.location.search);
	const p = q.get("prefill");
	const s = q.get("pstate");
	return {
		placement: p === "A" || p === "B" || p === "C" ? p : null,
		state: s === "replace" || s === "note" || s === "year" ? s : "save",
	};
}

/** Which placement the address asks for, read once. */
export function usePrefillPrototype() {
	const [v] = useState(read);
	return v;
}

function Extra({ state }: { state: State }) {
	const w = WORDS[useLang()];
	if (state === "note")
		return <p className="text-small font-semibold">{w.note}</p>;
	if (state === "year")
		return <p className="text-small font-semibold">{w.year}</p>;
	return null;
}

function Buttons({ state, compact }: { state: State; compact?: boolean }) {
	const w = WORDS[useLang()];
	return (
		<div className="flex flex-wrap gap-2">
			<Button variant="primary" className={compact ? "h-11 px-3" : undefined}>
				{state === "replace" ? w.replace : w.save}
			</Button>
			<Button variant="secondary" className={compact ? "h-11 px-3" : undefined}>
				{w.discard}
			</Button>
		</div>
	);
}

/** A: a full-width band between the header and the page. */
export function BannerBand({ state }: { state: State }) {
	const w = WORDS[useLang()];
	return (
		<section
			aria-labelledby="prefill-title"
			className="border-b border-line-neutral bg-surface-neutral"
		>
			<div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-(--gutter-page) py-4 lg:max-w-6xl lg:flex-row lg:items-center lg:justify-between lg:gap-8">
				<div className="flex flex-col gap-1">
					<h2 id="prefill-title" className="text-body font-semibold">
						{w.title}
					</h2>
					<p className="text-small text-content-secondary">
						{state === "replace" ? w.line : w.lineNew}
					</p>
					<Extra state={state} />
				</div>
				<div className="lg:shrink-0">
					<Buttons state={state} />
				</div>
			</div>
		</section>
	);
}

/** B: a card at the top of the details column (Salary) or under the intro (Your map). */
export function BannerCard({ state }: { state: State }) {
	const w = WORDS[useLang()];
	return (
		<section
			aria-labelledby="prefill-title"
			className="flex flex-col gap-3 rounded-card border-2 border-dashed border-line-neutral p-(--padding-inset)"
		>
			<h2 id="prefill-title" className="text-body font-semibold">
				{w.title}
			</h2>
			<p className="text-small text-content-secondary">
				{state === "replace" ? w.line : w.lineNew}
			</p>
			<Extra state={state} />
			<Buttons state={state} />
		</section>
	);
}

/** C: a compact bar fixed to the bottom of the window. */
export function BannerBar({ state }: { state: State }) {
	const w = WORDS[useLang()];
	return (
		<>
			{/* Room at the end of the page so the bar never covers the footer. */}
			<div aria-hidden="true" className="h-40" />
			<section
				aria-labelledby="prefill-title"
				className="fixed inset-x-0 bottom-0 z-30 border-t border-line-neutral bg-surface-elevated shadow-overlay"
			>
				<div className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-(--gutter-page) py-3 lg:max-w-6xl lg:flex-row lg:items-center lg:justify-between lg:gap-6">
					<div className="flex flex-col">
						<h2 id="prefill-title" className="text-small font-semibold">
							{w.short}
						</h2>
						<Extra state={state} />
					</div>
					<Buttons state={state} compact />
				</div>
			</section>
		</>
	);
}

/** The floating switcher, top-right so it doesn't hide variant C. */
export function PrefillSwitcher({ current }: { current: Placement }) {
	const keys: Placement[] = ["A", "B", "C"];
	useEffect(() => {
		const go = (d: number) => {
			const q = new URLSearchParams(window.location.search);
			q.set("prefill", keys[(keys.indexOf(current) + d + 3) % 3]);
			window.location.search = q.toString();
		};
		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement;
			if (t.closest("input, textarea, [contenteditable]")) return;
			if (e.key === "ArrowLeft") go(-1);
			if (e.key === "ArrowRight") go(1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});
	return (
		<div
			data-prototype-switcher
			className="fixed top-20 right-2 z-50 rounded-full px-3 py-1 font-mono text-xs shadow-overlay"
			style={{ background: "black", color: "white" }}
		>
			PROTOTYPE {current}: {NAMES[current]} (← →)
		</div>
	);
}

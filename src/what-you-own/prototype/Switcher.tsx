// PROTOTYPE (What you own and Simulator, #284), throwaway. Floating bar: ←/→ cycles the variant; the case
// button cycles the person's situation. Development builds only.
import { useEffect } from "react";

export function Switcher({
	variants,
	variant,
	onVariant,
	cases,
	current,
	onCase,
}: {
	variants: { key: string; name: string }[];
	variant: string;
	onVariant: (key: string) => void;
	cases: { key: string; name: string }[];
	current: string;
	onCase: (key: string) => void;
}) {
	const i = Math.max(
		0,
		variants.findIndex((v) => v.key === variant),
	);
	const step = (by: number) =>
		onVariant(variants[(i + by + variants.length) % variants.length].key);
	const ci = Math.max(
		0,
		cases.findIndex((c) => c.key === current),
	);
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement;
			if (t.closest("input, textarea, [contenteditable]")) return;
			if (e.key === "ArrowLeft") step(-1);
			if (e.key === "ArrowRight") step(1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});
	if (!import.meta.env.DEV) return null;
	return (
		<div
			className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 font-mono text-xs shadow-lg"
			style={{ background: "#111", color: "#fff" }}
		>
			<button
				type="button"
				onClick={() => step(-1)}
				aria-label="Previous variant"
			>
				←
			</button>
			<span>
				{variants[i].key} ({variants[i].name})
			</span>
			<button type="button" onClick={() => step(1)} aria-label="Next variant">
				→
			</button>
			<span aria-hidden>|</span>
			<button
				type="button"
				onClick={() => onCase(cases[(ci + 1) % cases.length].key)}
			>
				case: {cases[ci].name} ↻
			</button>
		</div>
	);
}

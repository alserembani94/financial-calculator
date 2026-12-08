// PROTOTYPE (#119), throwaway: the floating bar that switches header variants. Development only.
import { useEffect } from "react";
import { setVariant, useVariant, VARIANT_NAMES, VARIANTS } from "./variant";

export function PrototypeSwitcher() {
	const variant = useVariant();
	const i = VARIANTS.indexOf(variant);
	const step = (d: number) =>
		setVariant(VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length]);
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement | null;
			if (t?.closest("input, textarea, [contenteditable], [role=radiogroup]"))
				return;
			const at = VARIANTS.indexOf(variant);
			if (e.key === "ArrowLeft")
				setVariant(VARIANTS[(at + VARIANTS.length - 1) % VARIANTS.length]);
			if (e.key === "ArrowRight")
				setVariant(VARIANTS[(at + 1) % VARIANTS.length]);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [variant]);
	return (
		<div
			data-prototype-bar
			className="fixed bottom-3 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-1 rounded-full bg-black px-2 py-1 font-mono text-xs text-white shadow-lg ring-2 ring-fuchsia-500"
		>
			<button
				type="button"
				className="px-2 py-1"
				onClick={() => step(-1)}
				aria-label="Previous variant"
			>
				←
			</button>
			<span className="whitespace-nowrap">
				PROTOTYPE #119 · {variant}
				<span className="max-sm:hidden"> ({VARIANT_NAMES[variant]})</span>
			</span>
			<button
				type="button"
				className="px-2 py-1"
				onClick={() => step(1)}
				aria-label="Next variant"
			>
				→
			</button>
		</div>
	);
}

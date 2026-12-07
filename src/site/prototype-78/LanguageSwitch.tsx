// PROTOTYPE (#78), throwaway. Four places for the language switch. Each option names its language
// in that language ("Bahasa Melayu", "English"), with lang set, so someone who can't read the
// page's current language can still find theirs.
import { Languages } from "lucide-react";
import { useEffect } from "react";
import { Icon, Radio, RadioGroup } from "#/design-system";
import { set, useProto, VARIANTS } from "./state";

const other = (lang: "en" | "ms") => (lang === "en" ? "ms" : "en");
const NAME = { en: "English", ms: "Bahasa Melayu" } as const;
const SHORT = { en: "EN", ms: "BM" } as const;

function flip(lang: "en" | "ms") {
	return (e: React.MouseEvent) => {
		e.preventDefault();
		set("lang", other(lang));
	};
}

/** A and C: in the header, before Change display. */
export function HeaderLanguage() {
	const { variant, lang } = useProto();
	if (variant === "A")
		return (
			<nav
				aria-label={lang === "ms" ? "Bahasa" : "Language"}
				className="flex items-center rounded-full border border-line-neutral p-0.5 text-small"
			>
				{(["ms", "en"] as const).map((l) => (
					<a
						key={l}
						href={`?variant=A&lang=${l}`}
						lang={l}
						hrefLang={l}
						aria-current={l === lang ? "page" : undefined}
						title={NAME[l]}
						onClick={(e) => {
							e.preventDefault();
							set("lang", l);
						}}
						className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-full px-2.5 font-semibold no-underline ${
							l === lang
								? "bg-surface-accent text-content-primary"
								: "text-content-secondary hover:text-content-primary"
						}`}
					>
						<span aria-hidden="true">{SHORT[l]}</span>
						<span className="sr-only">{NAME[l]}</span>
					</a>
				))}
			</nav>
		);
	if (variant === "C") {
		const to = other(lang);
		return (
			<a
				href={`?variant=C&lang=${to}`}
				lang={to}
				hrefLang={to}
				onClick={flip(lang)}
				className="inline-flex min-h-11 items-center gap-1.5 px-2 text-small font-semibold text-interactive-primary underline underline-offset-4"
			>
				<Icon icon={Languages} />
				<span className="max-sm:hidden">{NAME[to]}</span>
				<span className="sm:hidden" aria-hidden="true">
					{SHORT[to]}
				</span>
				<span className="sm:hidden sr-only">{NAME[to]}</span>
			</a>
		);
	}
	return null;
}

/** B: a third choice inside the Change display panel. */
export function PanelLanguage() {
	const { variant, lang } = useProto();
	if (variant !== "B") return null;
	return (
		<RadioGroup
			label={lang === "ms" ? "Bahasa · Language" : "Language · Bahasa"}
			variant="segmented"
			value={lang}
			onChange={(v) => set("lang", v)}
			className="w-full"
		>
			<Radio value="en">
				<span lang="en">English</span>
			</Radio>
			<Radio value="ms">
				<span lang="ms">Bahasa Melayu</span>
			</Radio>
		</RadioGroup>
	);
}

/** D: a slim strip above every page's header, in the other language. */
export function LanguageStrip() {
	const { variant, lang } = useProto();
	if (variant !== "D") return null;
	const to = other(lang);
	return (
		<div className="border-b border-line-neutral bg-surface-accent" lang={to}>
			<div className="mx-auto flex max-w-2xl items-center justify-end gap-2 px-(--gutter-page) py-1.5 text-small lg:max-w-6xl">
				<a
					href={`?variant=D&lang=${to}`}
					hrefLang={to}
					onClick={flip(lang)}
					className="inline-flex min-h-8 items-center gap-1.5 font-semibold text-interactive-primary underline underline-offset-4"
				>
					<Icon icon={Languages} />
					{to === "ms" ? "Baca dalam Bahasa Melayu" : "Read in English"}
				</a>
			</div>
		</div>
	);
}

/** The floating bar: ←/→ cycles the variant, the second button flips the pretend language. */
export function PrototypeBar() {
	const { variant, lang } = useProto();
	const i = Math.max(
		0,
		VARIANTS.findIndex((v) => v.key === variant),
	);
	const step = (by: number) =>
		set("variant", VARIANTS[(i + by + VARIANTS.length) % VARIANTS.length].key);
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (
				(e.target as HTMLElement).closest("input, textarea, [contenteditable]")
			)
				return;
			if (e.key === "ArrowLeft") step(-1);
			if (e.key === "ArrowRight") step(1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});
	if (!import.meta.env.DEV) return null;
	return (
		<div
			className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-3 py-2 font-mono text-xs shadow-lg"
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
				{VARIANTS[i].key} ({VARIANTS[i].name})
			</span>
			<button type="button" onClick={() => step(1)} aria-label="Next variant">
				→
			</button>
			<span aria-hidden>|</span>
			<button type="button" onClick={() => set("lang", other(lang))}>
				page: {lang} ↻
			</button>
		</div>
	);
}

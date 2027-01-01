// How a relief, an entry and a limit are named in the page's language, for the list, the sheet's
// tiles and its forms.

import { YEARS, type Year } from "#/breakdown";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import { useLang, useWords } from "#/site/page-language";
import type { OnceKind, ReliefId } from "./ids";
import { type Relief, reliefFor } from "./reliefs";
import { isZakatEntry, type PaidEntry, type YearEntry } from "./storage";
import { TAX_WORDS } from "./words";

/** A relief's name in the page's language: from the year's list, or another year's if it's gone. */
export function useReliefName() {
	const lang = useLang();
	return (year: Year, id: ReliefId) =>
		(
			reliefFor(year, id) ??
			YEARS.map((y) => reliefFor(y, id)).find((r) => r !== undefined)
		)?.name[lang] ?? id;
}

/** A donation's choice in the page's language (#329), or null for any other entry. */
export function useChoiceName() {
	const lang = useLang();
	return (year: Year, entry: PaidEntry) => {
		if (entry.relief !== "donations" || !entry.donation) return null;
		const choices =
			reliefFor(year, "donations")?.choices ??
			YEARS.flatMap((y) => reliefFor(y, "donations")?.choices ?? []);
		return choices.find((c) => c.id === entry.donation)?.name[lang] ?? null;
	};
}

/** A relief's kind's short name in the page's language (#328), or null for an entry without one. */
export function useKindName() {
	const lang = useLang();
	return (year: Year, entry: PaidEntry) => {
		if (!entry.kind) return null;
		const kinds = [year, ...YEARS].flatMap(
			(y) => reliefFor(y, entry.relief)?.kinds ?? [],
		);
		return kinds.find((k) => k.id === entry.kind)?.short[lang] ?? null;
	};
}

/** A kind of zakat paid once (#656): Commitments' name for the kinds both have. */
export function useOnceKindName() {
	const { ZAKAT_ONCE } = useWords(TAX_WORDS);
	const { ZAKAT } = useWords(COMMITMENTS_WORDS);
	const names = { ...ZAKAT.kinds, ...ZAKAT_ONCE.kinds };
	return (kind: OnceKind) => names[kind];
}

/** An entry as the list shows it: its own name, or with none given, its relief's or zakat's kind. */
export function useEntryName() {
	const reliefName = useReliefName();
	const onceKindName = useOnceKindName();
	return (year: Year, entry: YearEntry) =>
		entry.name ||
		(isZakatEntry(entry)
			? onceKindName(entry.zakatKind)
			: reliefName(year, entry.relief));
}

/**
 * An entry as Limits used names it under its relief's row (PM328-2): its own name, or its kind's
 * short name, as the row already names the relief; or the relief's, with neither.
 */
export function useSourceName() {
	const entryName = useEntryName();
	const kindName = useKindName();
	return (year: Year, entry: PaidEntry) =>
		entry.name || kindName(year, entry) || entryName(year, entry);
}

/**
 * A relief's limit as a fact (copy §8): voluntary EPF's says what it shares; a yes or no relief's
 * is a fixed amount, not a limit to fill (CR328-6).
 */
export function useLimitLine() {
	const { SHEET } = useWords(TAX_WORDS);
	return (relief: Relief) =>
		relief.overflow && relief.cap !== null
			? SHEET.epfLimit(relief.cap, relief.overflow.cap)
			: relief.cap === null
				? null
				: relief.input === "yesNo"
					? SHEET.fixed(relief.cap)
					: SHEET.limit(relief.cap);
}

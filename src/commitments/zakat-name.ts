import { useWords } from "#/site/page-language";
import type { Zakat } from "./index";
import { COMMITMENTS_WORDS } from "./words";

/**
 * A zakat's name: the person's own, else its kind's. Salary's is zakat pendapatan. In the row's due
 * line the kind's name is short, as the row above it has the whole one (#657).
 */
export function useZakatName() {
	const { ZAKAT, FORM } = useWords(COMMITMENTS_WORDS);
	return (
		{ line }: Pick<Zakat, "line">,
		names: "kinds" | "short" = "kinds",
	) => {
		if (line === null) return ZAKAT[names].pendapatan;
		return (
			line.name ||
			// Saved before kinds (#651): called what it was then.
			(line.zakatKind ? ZAKAT[names][line.zakatKind] : FORM.purpose.names.zakat)
		);
	};
}

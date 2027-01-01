import { useWords } from "#/site/page-language";
import type { Zakat } from "./index";
import { COMMITMENTS_WORDS } from "./words";

/** A zakat's name: the person's own, else its kind's. Salary's is zakat pendapatan. */
export function useZakatName() {
	const { ZAKAT, FORM } = useWords(COMMITMENTS_WORDS);
	return ({ line }: Pick<Zakat, "line">) => {
		if (line === null) return ZAKAT.kinds.pendapatan;
		return (
			line.name ||
			// Saved before kinds (#651): called what it was then.
			(line.zakatKind ? ZAKAT.kinds[line.zakatKind] : FORM.purpose.names.zakat)
		);
	};
}

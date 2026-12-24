// How a commitment and its "Counts as" choices are named on Tax relief.

import type { Year } from "#/breakdown";
import type { Line } from "#/commitments";
import { COMMITMENTS_WORDS } from "#/commitments/words";
import { formatDate } from "#/site/language";
import { useLang, useWords } from "#/site/page-language";
import type { AskedLine, Choice } from "./lines";
import { FIRST_HOME_SIGNED_FROM, reliefFor } from "./reliefs";
import { TAX_WORDS } from "./words";

/** A line's name as the page shows it: its own, else its purpose's or its kind's. */
export function useLineName() {
	const { KIND_NAMES, FORM } = useWords(COMMITMENTS_WORDS);
	return (line: Line) => ({
		name:
			line.name ||
			(line.kind === "otherPayment" && line.purpose
				? FORM.purpose.names[line.purpose]
				: KIND_NAMES[line.kind]),
		own: line.name !== "",
	});
}

/** A choice's words: its fixed answer, the relief's own name, or "Doesn't count" for the line. */
export function useChoiceLabel() {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const lang = useLang();
	return (choice: Choice, year: Year, asked: AskedLine["asked"]) => {
		const label = choice.label;
		if (label.from === "none")
			return asked === "insurance" ||
				asked === "childcare" ||
				asked === "family"
				? W.none[asked]
				: W.none.plain;
		if (label.from === "answer") {
			if (label.asked === "house")
				return W.house.yes(formatDate(FIRST_HOME_SIGNED_FROM[year], lang));
			const words: Record<string, string> = W.answers[label.asked];
			return words[label.id] ?? label.id;
		}
		const relief = reliefFor(year, label.id);
		const name = relief?.name[lang] ?? label.id;
		const donation = relief?.choices.find((c) => c.id === label.donation);
		return donation ? W.donation(name, donation.name[lang]) : name;
	};
}

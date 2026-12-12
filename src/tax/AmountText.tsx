import { formatRinggit, type Sen } from "#/design-system";

/**
 * An amount as text, "RM" and the number, each kept whole, with a break allowed only between the
 * two (QA329-1, QA330-5): at large text on a narrow phone, "RM 1,000,000.00" never breaks inside
 * the number. Its words around it, "in 2026", wrap as words do.
 */
export function AmountText({ sen }: { sen: Sen }) {
	const text = formatRinggit(sen);
	// "RM 1,200.00", or "-RM 1,200.00" below zero: the space after "RM" is the only break.
	const at = text.indexOf("RM") + 2;
	return (
		<>
			<span className="whitespace-nowrap">{text.slice(0, at)}</span>{" "}
			<span className="whitespace-nowrap" data-number="">
				{text.slice(at).trim()}
			</span>
		</>
	);
}

/**
 * A sentence with an amount in it, the amount kept whole (`AmountText`): `text` is the sentence
 * as worded, and the amount is found in it by its formatted text.
 */
export function WithAmount({ text, sen }: { text: string; sen: Sen }) {
	const amount = formatRinggit(sen);
	const at = text.indexOf(amount);
	if (at < 0) return text;
	return (
		<>
			{text.slice(0, at)}
			<AmountText sen={sen} />
			{text.slice(at + amount.length)}
		</>
	);
}

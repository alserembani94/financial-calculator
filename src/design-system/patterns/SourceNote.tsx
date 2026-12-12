import { FileText } from "lucide-react";
import { useLocale } from "react-aria-components";
import { Link } from "../components/Link";
import { tv } from "../lib/tv";

const note = tv({
	base: "flex items-start gap-2 text-small text-content-secondary",
});

export interface SourceNoteProps {
	/** Who published the figure or rule: "EPF", "Bank Negara Malaysia". */
	publisher: string;
	/** What it is: "Basic Savings by age, 2026". */
	title?: string;
	/** When Petawang last checked it against the source, as an ISO date: "2026-11-06". */
	checkedOn?: string;
	/** The source itself. Opens in a new tab. */
	href?: string;
	/** The word before the publisher, from the site's wording: "Source". */
	sourceLabel: string;
	/** The word before the date, from the site's wording: "Checked". */
	checkedLabel: string;
	/** Read after the source's link, which opens in a new tab: "(opens in a new tab)". See `Link`. */
	newTabLabel: string;
	/** Adds to the note's styles. */
	className?: string;
}

/**
 * Where a figure, rule or benchmark comes from, and when it was last checked.
 * Every result and every benchmark has one, so people can check it themselves
 * and an old screenshot can't mislead.
 *
 * **Use it** under any result or measure. **Don't use it** for general
 * disclaimers (they go in the footer) or hide it in a disclosure; sources are
 * part of trusting the figure.
 *
 * **Default variant:** there's one: a small document icon, then "{sourceLabel}:
 * {publisher}, {title}. {checkedLabel} {date}." The date is written out in the app's
 * locale ("6 November 2026").
 *
 * **Good:**
 * ```tsx
 * <SourceNote publisher="EPF" title="Basic Savings by age, 2026" checkedOn="2026-11-06"
 *   href="https://www.kwsp.gov.my" sourceLabel={CONTROLS.source} checkedLabel={CONTROLS.checked}
 *   newTabLabel={CONTROLS.newTab} />
 * ```
 *
 * **Bad:** `<SourceNote publisher="Various" />` (name the publisher).
 *
 * **States:** none.
 */
export function SourceNote({
	publisher,
	title,
	checkedOn,
	href,
	sourceLabel,
	checkedLabel,
	newTabLabel,
	className,
}: SourceNoteProps) {
	const { locale } = useLocale();
	const what = title ? `${publisher}, ${title}` : publisher;
	const checked = checkedOn
		? new Intl.DateTimeFormat(locale, {
				day: "numeric",
				month: "long",
				year: "numeric",
				timeZone: "UTC",
			}).format(new Date(`${checkedOn}T00:00:00Z`))
		: undefined;
	return (
		<p className={note({ class: className })}>
			<FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
			{/* It may shrink, and breaks a word only when the word is longer than the line: a long title
			    (#308's "…cryptocurrencies") stays on the page at 320px with 200% text. Pinned by
			    e2e/language.spec.ts, "one header row at 320px", on /savings-and-investments. */}
			<span className="min-w-0 wrap-anywhere">
				{sourceLabel}:{" "}
				{href ? (
					<Link href={href} target="_blank" newTabLabel={newTabLabel}>
						{what}
					</Link>
				) : (
					what
				)}
				.{checked ? ` ${checkedLabel} ${checked}.` : null}
			</span>
		</p>
	);
}

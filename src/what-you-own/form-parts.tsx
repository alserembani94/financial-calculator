// The parts What you own's forms and list share (#307, #310, #311): figures kept whole on a line,
// a list row's layout, and the "as at" month and year.

import type { ReactNode } from "react";
import { Select, SelectItem } from "#/design-system";
import { useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { breakAfterCommas } from "./break-after-commas";
import { WHAT_YOU_OWN_WORDS } from "./words";

export const MONTH_ID = "own-as-at-month";
export const YEAR_ID = "own-as-at-year";
/** How many years back the "as at" year goes, this one included. */
export const YEARS_BACK = 10;

/**
 * A line or message with figures among its words ("9,999,999.9999 units at RM 10.00", "RM
 * 100,001,000.00 is more than this page can keep (RM 100,000,000.00 an item)."): each figure with
 * a thousands comma, with what's joined to it ("RM", a bracket), is kept whole on a line wherever
 * it fits, and only where it can't fit the width does it break, after a comma (PM310-1, QA310-1).
 * An inline block does both: the line breaks round it as round one word, and it's never wider than
 * the line, so inside it the breaks after its commas take over.
 */
export function withFigures(text: string): ReactNode {
	return text.split(/( )/).map((part, i) =>
		/\d,\d/.test(part) ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed text, never reordered.
			<span key={i} className="inline-block max-w-full">
				{breakAfterCommas(part)}
			</span>
		) : (
			part
		),
	);
}

/** A list's row, as Commitments' rows. */
export const ROW =
	"flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";

/** The "as at" years offered: this year and the ones before it, and a saved one older than those. */
export function yearsFor(now: string, saved?: string): number[] {
	const year = Number(now.slice(0, 4));
	const years = Array.from({ length: YEARS_BACK }, (_, i) => year - i);
	const savedYear = saved ? Number(saved.slice(0, 4)) : null;
	return savedYear !== null && !years.includes(savedYear)
		? [...years, savedYear]
		: years;
}

/**
 * An "as at" month (copy §10.1): a month and a year, from this year back `YEARS_BACK`, with a
 * saved older year kept. A month after this one is an error, shown once Save is pressed.
 */
export function AsAtFields({
	legend,
	help,
	monthId,
	yearId,
	month,
	year,
	years,
	onMonth,
	onYear,
	invalid,
}: {
	legend: string;
	help?: string;
	monthId: string;
	yearId: string;
	month: string;
	year: string;
	years: readonly number[];
	onMonth: (month: string) => void;
	onYear: (year: string) => void;
	invalid: boolean;
}) {
	const { FORM } = useWords(WHAT_YOU_OWN_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
			<legend className="mb-1 p-0 text-body font-semibold">{legend}</legend>
			{help ? (
				<p className="text-small text-content-secondary">{help}</p>
			) : null}
			<div className="flex flex-wrap gap-3">
				<Select
					id={monthId}
					label={FORM.month}
					placeholder={CONTROLS.choose}
					selectedKey={month}
					onSelectionChange={(key) => {
						if (typeof key === "string") onMonth(key);
					}}
					isInvalid={invalid}
					errorMessage={FORM.errors.future}
					className="min-w-0 flex-1 basis-40"
				>
					{Array.from({ length: 12 }, (_, i) => {
						const id = String(i + 1).padStart(2, "0");
						return (
							<SelectItem key={id} id={id}>
								{FORM.monthName(i + 1)}
							</SelectItem>
						);
					})}
				</Select>
				<Select
					id={yearId}
					label={FORM.year}
					placeholder={CONTROLS.choose}
					selectedKey={year}
					onSelectionChange={(key) => {
						if (typeof key === "string") onYear(key);
					}}
					className="min-w-0 flex-1 basis-28"
				>
					{years.map((each) => (
						<SelectItem key={each} id={String(each)}>
							{String(each)}
						</SelectItem>
					))}
				</Select>
			</div>
		</fieldset>
	);
}

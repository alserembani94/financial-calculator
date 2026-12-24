// A house loan's row in From Commitments (copy §6.3, #292, #331): what it counts as, then the price in
// the sale and purchase agreement and the year's interest, which decide what counts.

import { useState } from "react";
import type { Sen, Year } from "#/breakdown";
import { AMOUNT_MAX } from "#/commitments";
import {
	Link,
	MoneyField,
	Select,
	SelectItem,
	VisuallyHidden,
} from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { WithAmount, WithAmounts } from "./AmountText";
import { figuresShort } from "./first-home";
import { HOUSE_PRICES, type HousePrice } from "./ids";
import type { AskedLine } from "./lines";
import { firstHomeCap } from "./reliefs";
import { TAX_WORDS } from "./words";

/** A choice wraps at words; a word breaks only when it can't fit on a line by itself (QA331-1). */
export const WRAP = "wrap-break-word";

/** Whether a line is answered as a first home's loan, in a year that has the relief. */
export const isFirstHome = ({ answer, notThisYear }: AskedLine) =>
	answer?.countsAs === "firstHomeLoanInterest" && !notThisYear;

/** Whether the loan's price band has the relief: chosen, and not above RM750,000. */
const hasRelief = (each: AskedLine) =>
	isFirstHome(each) && each.house?.price != null && each.house.price !== "high";

/** Whether interest counts for the loan in the year, so its row has a figure. */
export const interestCounts = (each: AskedLine) =>
	hasRelief(each) && each.house?.from != null && each.figure > 0;

/**
 * What a first home's loan is asked, across the table under its row (#529), as two fields need more
 * room than the name's column has: the price in the sale and purchase agreement, then "Interest paid
 * in {year}" from the bank's yearly statement. Blank, the year's interest is estimated from
 * Commitments' details (./first-home.ts) and said to be an estimate; with neither, it says what's
 * needed and nothing counts. The figure counts up to the band's limit (Limits used); above RM750,000
 * nothing does.
 */
export function HouseQuestions({
	year,
	earlier,
	thisYear,
	each,
	name,
	onPrice,
	onStatement,
}: {
	year: Year;
	/** The year is before this one: no estimate, only the statement's figure (CR331-1). */
	earlier: boolean;
	thisYear: number;
	each: AskedLine;
	/** The loan's name, as the row shows it. */
	name: string;
	onPrice: (price: HousePrice) => void;
	onStatement: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const href = usePageHref();
	const { line, house } = each;
	const price = house?.price ?? null;
	const withRelief = hasRelief(each);
	// Commitments has the amount owed and months left, but they give no estimate (#437).
	const short = figuresShort(line);
	return (
		<div className="flex flex-col gap-3">
			<div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
				<Select
					label={
						<>
							<VisuallyHidden>{`${name}: `}</VisuallyHidden>
							{W.house.priceQuestion}
						</>
					}
					placeholder={CONTROLS.choose}
					selectedKey={price}
					onSelectionChange={(key) => {
						const band = HOUSE_PRICES.find((p) => p === key);
						if (band && band !== price) onPrice(band);
					}}
					className={`max-w-md ${WRAP}`}
				>
					{HOUSE_PRICES.map((band) => {
						const cap = firstHomeCap(year, band);
						const text =
							band === "high" || cap === null
								? W.house.price.high
								: W.house.price[band](cap);
						return (
							<SelectItem
								key={band}
								id={band}
								textValue={text}
								className={WRAP}
							>
								<WithAmounts text={text} />
							</SelectItem>
						);
					})}
				</Select>
				{withRelief ? (
					<StatementField
						// A year's own field: the figure is that year's.
						key={year}
						year={year}
						name={name}
						statement={house?.statement ?? null}
						onStatement={onStatement}
					/>
				) : null}
			</div>
			{withRelief && house?.from === "estimate" && house.estimate !== null ? (
				<p
					className="text-small text-content-primary"
					data-note="house-estimate"
				>
					<WithAmount
						text={W.house.estimate(house.estimate, year)}
						sen={house.estimate}
					/>
				</p>
			) : null}
			{withRelief && house?.from === null && earlier ? (
				<p className="text-small text-content-primary" data-note="house-needed">
					{W.house.neededEarlier(year, thisYear)}
				</p>
			) : null}
			{withRelief && house?.from === null && !earlier && short ? (
				<div
					className="flex flex-col gap-1 text-small"
					data-note="house-no-estimate"
				>
					<p className="text-content-primary">
						<WithAmounts
							text={W.house.noEstimate(short.monthly, short.months, short.owed)}
						/>
					</p>
					<p>
						<Link href={href("/commitments")}>{W.house.checkLink}</Link>
					</p>
				</div>
			) : null}
			{withRelief && house?.from === null && !earlier && !short ? (
				<div
					className="flex flex-col gap-1 text-small"
					data-note="house-needed"
				>
					<p className="text-content-primary">{W.house.needed}</p>
					<p>
						<Link href={href("/commitments")}>{W.house.link}</Link>
					</p>
				</div>
			) : null}
			{/* Only beside a relief that applies: not above RM750,000 (QA331-3). */}
			{withRelief ? (
				<div className="flex flex-col gap-1 text-small text-content-secondary">
					<p data-note="house-islamic">{W.house.islamic}</p>
					<p data-note="house-shared">{W.house.shared}</p>
				</div>
			) : null}
		</div>
	);
}

/**
 * "Interest paid in {year}" (#292.2): typed from the bank's yearly statement, kept for that year
 * once the field is left. Blank (or nothing) clears it, and the estimate shows again. A figure
 * below 0.00 says so and keeps what was saved (#436, CR436-1): the field keeps the minus as typed.
 */
function StatementField({
	year,
	name,
	statement,
	onStatement,
}: {
	year: Year;
	/** The loan's name, read first, as the row's selects are (QA331-2). */
	name: string;
	statement: Sen | null;
	onStatement: (amount: Sen | null) => void;
}) {
	const { FROM_COMMITMENTS: W } = useWords(TAX_WORDS);
	const [negative, setNegative] = useState(false);
	return (
		<MoneyField
			label={
				<>
					<VisuallyHidden>{`${name}: `}</VisuallyHidden>
					{W.house.interestField(year)}
				</>
			}
			description={W.house.interestHint}
			defaultValue={statement ?? undefined}
			maxValue={AMOUNT_MAX}
			onChange={(amount) => {
				const negative = amount !== null && amount < 0;
				setNegative(negative);
				// A minus is shown as wrong and leaves the saved figure alone (CR436-1).
				if (negative) return;
				const next = amount === null || amount < 1 ? null : amount;
				if (next !== statement) onStatement(next);
			}}
			isInvalid={negative}
			errorMessage={negative ? W.house.interestNegative : undefined}
			className="max-w-sm"
		/>
	);
}

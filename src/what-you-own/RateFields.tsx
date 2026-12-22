import { useState } from "react";
import { Button, NumberField, Radio, RadioGroup } from "#/design-system";
import { DIVIDEND_YEARS, type Savings } from "#/projection";
import { INFLATION_BP } from "#/projection/data";
import { SCHEME_RECORDS } from "#/projection/schemes";
import { useWords } from "#/site/page-language";
import {
	isMarketKind,
	isRecordKind,
	type MarketKind,
	ownRateProblem,
	type RecordKind,
} from "./index";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** The own rate's field, for the form's focus order. */
export const OWN_RATE_ID = "own-own-rate";
export const CLASS_B_ID = "own-class-b";

/** EPF Konvensional's legal minimum dividend, basis points (decision #278, 10). */
const EPF_MINIMUM = 250;

/** A rate typed as a percent, in hundredths of a percent; null when empty. */
export const toBasisPoints = (n: number | null) =>
	n === null || Number.isNaN(n) ? null : Math.round(n * 10_000);

/**
 * The person's own rate a year (copy §10.1, §10.3; decision #278, 6, 7, 9, 10, 13; #316). A market
 * item's help says Petawang doesn't suggest one; an entry with a published record says what's used
 * while it's empty, and "Use the published record" empties it. Its bounds are typing guards: -50.00%
 * to 50.00% for market items, 0.00% to 15.00% for deposits and schemes (#444). A minus sign can be typed on
 * every kind, so a scheme's below zero shows its error on Save, not a silent revert (QA316-1). Under it,
 * facts only: a positive rate below inflation falls in today's money, and EPF Konvensional's legal
 * minimum below 2.50%. No rate is ever filled in or suggested.
 */
export function OwnRateField({
	kind,
	rate,
	onRate,
	invalid,
	classB = false,
	savings = "conventional",
}: {
	kind: MarketKind | RecordKind;
	rate: number | null;
	onRate: (rate: number | null) => void;
	/** After a Save that found it wrong. */
	invalid: boolean;
	/** ASNB's Class B answer, for the record named. */
	classB?: boolean;
	/** EPF's dividend record, from Salary's saved option. */
	savings?: Savings;
}) {
	const { PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	const { form } = PROJECTION;
	// "Use the published record" empties the field: a new field, focused, in its place.
	const [resets, setResets] = useState(0);
	const market = isMarketKind(kind);
	const record = isRecordKind(kind) ? kind : null;
	const basis =
		record === null
			? null
			: PROJECTION.basis(
					record,
					classB,
					record === "epf"
						? DIVIDEND_YEARS[savings]
						: SCHEME_RECORDS[record].years,
				);
	const wrong = ownRateProblem(kind, rate) !== null;
	return (
		<div className="flex flex-col gap-2">
			<NumberField
				key={resets}
				id={OWN_RATE_ID}
				label={form.ownRate}
				description={
					basis === null ? form.ownRateHelp : form.ownRateHelpRecord(basis)
				}
				formatOptions={{
					style: "percent",
					minimumFractionDigits: 2,
					maximumFractionDigits: 2,
				}}
				defaultValue={rate === null ? undefined : rate / 10_000}
				autoFocus={resets > 0}
				onLiveChange={(n) => onRate(toBasisPoints(n))}
				onChange={(n) => onRate(toBasisPoints(n))}
				isInvalid={invalid && wrong}
				errorMessage={
					wrong ? (market ? form.rateMarket : form.rateScheme) : undefined
				}
				className="max-w-sm"
			/>
			{record !== null && rate !== null ? (
				<Button
					variant="tertiary"
					className="self-start px-0"
					onPress={() => {
						onRate(null);
						setResets((n) => n + 1);
					}}
				>
					{form.backToRecord}
				</Button>
			) : null}
			{rate !== null && !wrong && rate > 0 && rate < INFLATION_BP ? (
				<p className="text-small text-content-secondary" data-note="below">
					{PROJECTION.below(rate, INFLATION_BP)}
				</p>
			) : null}
			{kind === "epf" &&
			rate !== null &&
			!wrong &&
			rate < EPF_MINIMUM &&
			savings === "conventional" ? (
				<p
					className="text-small text-content-secondary"
					data-note="epf-minimum"
				>
					{PROJECTION.epfMinimum}
				</p>
			) : null}
		</div>
	);
}

/** ASNB's one yes/no (copy §10.2; decision #278, 3): "Class B, paid after zakat?". */
export function ClassBField({
	classB,
	onClassB,
}: {
	classB: boolean;
	onClassB: (classB: boolean) => void;
}) {
	const { PROJECTION } = useWords(WHAT_YOU_OWN_WORDS);
	const { form } = PROJECTION;
	return (
		<RadioGroup
			id={CLASS_B_ID}
			label={form.classB}
			description={form.classBHelp}
			value={classB ? "yes" : "no"}
			onChange={(value) => onClassB(value === "yes")}
		>
			<Radio value="yes">{form.yes}</Radio>
			<Radio value="no">{form.no}</Radio>
		</RadioGroup>
	);
}

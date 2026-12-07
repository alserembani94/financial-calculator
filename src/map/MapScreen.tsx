import { ArrowLeft } from "lucide-react";
import { useId, useState } from "react";
import { type Details, isComplete } from "#/breakdown";
import {
	Card,
	Disclosure,
	Link,
	MapSketch,
	MeasureCard,
	MoneyField,
	type Sen,
	SourceNote,
	Wordmark,
} from "#/design-system";
import {
	ALL_COUNTED_FROM_AGE,
	type Projected,
	projection,
	RETIREMENT_AGE,
} from "#/projection";
import { DATA_SOURCES, LAST_PUBLISHED_BASIC_SAVINGS } from "#/projection/data";
import { load } from "#/salary/storage";
import { useErrorTiming, useSettled } from "#/salary/timing";
import { PRIVACY_LINE } from "#/seo/brand";
import { DisplaySettings } from "#/site/DisplaySettings";
import { SiteFooter } from "#/site/SiteFooter";
import {
	basicSavingsLine,
	condition,
	ESTIMATE,
	FIELD,
	figure,
	MEASURE_TITLE,
	PAGE,
	SIGNAL,
	STATES,
	WORKING,
} from "./wording";

/** The most EPF retirement savings now the field takes: RM5,000,000.00 (#61). */
export const SAVINGS_MAX: Sen = 500_000_000;

/** Conventional only until the Syariah option (#90). */
const SAVINGS = "conventional" as const;

const ROUND_TO: Sen = 100_000;

/**
 * A projected amount as shown (W1): to the nearest RM1,000, halves up, but never across Basic
 * Savings at 60, since the signal is worked out on the exact amount (CR87-4). An amount below
 * Basic Savings that would round up to it or past it is shown rounded down instead, and one at or
 * above it that would round below it, rounded up, so the figure and the signal always agree.
 */
export function shownAmount(amount: Sen, basic: Sen): Sen {
	const nearest = Math.floor((amount + ROUND_TO / 2) / ROUND_TO) * ROUND_TO;
	if (amount < basic && nearest >= basic)
		return Math.floor(amount / ROUND_TO) * ROUND_TO;
	if (amount >= basic && nearest < basic)
		return Math.ceil(amount / ROUND_TO) * ROUND_TO;
	return nearest;
}

/** The saved Details, if they're whole and valid: storage can hold anything. */
function savedDetails(): Details | null {
	const loaded = load();
	if (loaded.kind !== "saved") return null;
	const { salary, age, status, children } = loaded.saved;
	const input = { salary, age, status, children };
	return isComplete(input) ? input : null;
}

const okSavings = (value: Sen | null) =>
	value === null || (value >= 0 && value <= SAVINGS_MAX);

/**
 * Your map (spec #85, #88): EPF retirement savings at 60 from the saved Details and EPF retirement
 * savings now, next to EPF's Basic Savings, with one signal. The savings figure lives in this
 * screen only until it's remembered (#89).
 */
export function MapScreen() {
	const [details] = useState(savedDetails);
	// The calendar year picks Basic Savings at 60 and names the year of turning 60.
	const year = new Date().getFullYear();
	return (
		<div className="flex min-h-full flex-col">
			<header className="border-b border-line-neutral bg-surface-screen">
				<div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-(--gutter-page) py-3 lg:max-w-6xl">
					<Wordmark href="/" />
					<DisplaySettings />
				</div>
			</header>
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6">
				<div className="flex flex-col items-start gap-2">
					<Link href="/salary" className="min-h-11 items-center text-small">
						<ArrowLeft aria-hidden="true" className="size-4 self-center" />
						{PAGE.back}
					</Link>
					<h1 className="font-display text-title-lg">{PAGE.heading}</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
				</div>
				{details === null ? (
					<EmptyState />
				) : details.age >= RETIREMENT_AGE ? (
					<SixtyOrOver />
				) : (
					<Projection details={details} year={year} />
				)}
				<p className="text-small text-content-secondary">{PRIVACY_LINE}</p>
			</main>
			<SiteFooter />
		</div>
	);
}

function EmptyState() {
	return (
		<Card>
			<MapSketch drawIn={false} className="w-40 max-w-full" />
			<h2 className="text-title-sm">{STATES.empty.title}</h2>
			<p className="text-body text-content-secondary">{STATES.empty.body}</p>
			<div>
				<Link href="/salary" className="min-h-11 items-center">
					{STATES.empty.link}
				</Link>
			</div>
		</Card>
	);
}

function SixtyOrOver() {
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{MEASURE_TITLE}
				</h2>
				<p className="text-body text-content-secondary">{STATES.sixtyOrOver}</p>
			</Card>
		</section>
	);
}

/** The field card, then the measure or the prompt for savings, then the working. */
function Projection({ details, year }: { details: Details; year: number }) {
	const [savings, setSavings] = useState<Sen | null>(null);
	const timing = useErrorTiming();
	const settled = useSettled(savings);
	// The projection follows the settled figure, and stays on the last one that was allowed.
	const [shown, setShown] = useState<Sen | null>(null);
	if (okSavings(settled) && okSavings(savings) && shown !== settled)
		setShown(settled);
	const overLimit = !okSavings(savings) && timing.timing !== "hidden";
	const result = projection(details, shown, { savings: SAVINGS, year });
	const from55 = details.age >= ALL_COUNTED_FROM_AGE;

	const leave = () => timing.onLeave();
	return (
		<>
			<section aria-labelledby="savings-heading">
				<Card>
					<h2 id="savings-heading" className="text-title-sm">
						{FIELD.heading}
					</h2>
					<MoneyField
						label={FIELD.label(from55)}
						description={FIELD.help(from55)}
						value={savings}
						maxValue={SAVINGS_MAX}
						onLiveChange={(value) => {
							setSavings(value);
							timing.onEdit();
						}}
						onBlur={leave}
						onKeyDown={(event) => {
							if (event.key === "Enter") leave();
						}}
						isInvalid={overLimit}
						errorMessage={overLimit ? FIELD.overLimit : undefined}
						className="max-w-sm"
					/>
				</Card>
			</section>
			{result.reason === null ? (
				<>
					<Measure result={result} year={year} age={details.age} />
					<Working result={result} salary={details.salary} />
				</>
			) : (
				<Card>
					<p className="text-body text-content-secondary">
						{STATES.noSavings(from55)}
					</p>
				</Card>
			)}
		</>
	);
}

function Measure({
	result,
	year,
	age,
}: {
	result: Projected;
	year: number;
	age: number;
}) {
	const { scenarios, tiers, side } = result;
	const basic = tiers.basic.amount;
	const signal = SIGNAL[side];
	const adequacy = DATA_SOURCES.basicSavings;
	return (
		<section aria-label={MEASURE_TITLE}>
			<MeasureCard
				title={MEASURE_TITLE}
				headingLevel={2}
				value={figure(
					shownAmount(scenarios.low.todaysMoney, basic),
					shownAmount(scenarios.high.todaysMoney, basic),
				)}
				context={condition(year + (RETIREMENT_AGE - age))}
				signal={signal}
				source={
					<SourceNote
						publisher={adequacy.publisher}
						title={WORKING.sources.adequacy(tiers.basic.year)}
						checkedOn={adequacy.checkedOn}
						href={adequacy.href}
					/>
				}
			>
				<p className="text-small text-content-secondary">
					{basicSavingsLine(tiers.basic, LAST_PUBLISHED_BASIC_SAVINGS)}
				</p>
				<p className="text-small text-content-secondary">{ESTIMATE}</p>
			</MeasureCard>
		</section>
	);
}

function Working({ result, salary }: { result: Projected; salary: Sen }) {
	const { dividends, basicSavings, prices } = DATA_SOURCES;
	const { scenarios } = result;
	return (
		<Disclosure title={WORKING.heading} level={2}>
			<div className="flex flex-col gap-4">
				<ul className="flex list-disc flex-col gap-1 ps-5 wrap-break-word">
					<li>{WORKING.salary(salary)}</li>
					<li>{WORKING.rules(result.rulesYear)}</li>
					<li>{WORKING.accounts}</li>
					<li>
						{WORKING.dividends(
							{
								low: scenarios.low.dividend,
								median: scenarios.median.dividend,
								high: scenarios.high.dividend,
							},
							SAVINGS,
							dividends.coversYears,
						)}
					</li>
					<li>{WORKING.halfYear}</li>
					<li>{WORKING.prices(result.inflation, prices.coversYears)}</li>
				</ul>
				<div className="flex flex-col gap-2">
					<SourceNote
						publisher={dividends.publisher}
						title={WORKING.sources.dividends(dividends.coversYears)}
						checkedOn={dividends.checkedOn}
						href={dividends.href}
					/>
					<SourceNote
						publisher={basicSavings.publisher}
						title={WORKING.sources.adequacy(result.tiers.basic.year)}
						checkedOn={basicSavings.checkedOn}
						href={basicSavings.href}
					/>
					<SourceNote
						publisher={prices.publisher}
						title={WORKING.sources.prices(prices.coversYears)}
						checkedOn={prices.checkedOn}
						href={prices.href}
					/>
				</div>
			</div>
		</Disclosure>
	);
}

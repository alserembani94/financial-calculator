// What's in it (#318; copy §13; spec #306 stories 73 to 75; #284, 7 and 9): the Simulator's list of
// every entry on What you own, each with its include box and what-if figures. Split from
// ./SimulatorScreen.tsx (CR318-12).

import { type Ref, useId, useState } from "react";
import {
	Button,
	Card,
	Checkbox,
	Disclosure,
	Link,
	MoneyField,
	NumberField,
} from "#/design-system";
import { DIVIDEND_YEARS, type Savings } from "#/projection";
import { PROJECTION_MAX } from "#/projection/item";
import { SCHEME_RECORDS } from "#/projection/schemes";
import { usePageHref, useWords } from "#/site/page-language";
import { EPF_HASH, editHash, pastYearLimit } from "#/what-you-own/epf";
import { withFigures } from "#/what-you-own/form-parts";
import { isEpfItem, ownRateMax, ownRateMin } from "#/what-you-own/index";
import { WHAT_YOU_OWN_WORDS } from "#/what-you-own/words";
import { NOTE, PERCENT, shown, toBasisPoints, without } from "./fields";
import { extraMax } from "./limits";
import type { Part, WhatIf, WhatIfs } from "./project";
import type { PartKey } from "./storage";
import { SIMULATOR_WORDS } from "./words";

/** EPF Konvensional's legal minimum dividend, 2.50% a year: a rate below it gets the line (#306). */
const EPF_MINIMUM = 250;

/** An entry's own-rate limits, for its what-if rate: market items -50% to 50% (#316), others 0% to 15% (#444). */
function rateLimits(part: Part): readonly [min: number, max: number] {
	const kind = part.item?.kind ?? "epf";
	return [ownRateMin(kind), ownRateMax(kind)];
}

/**
 * What's in it (copy §13; spec #306 stories 73 to 75; #284, 7 and 9): every entry on What you own,
 * and EPF from the salary alone, in What you own's order. A projected entry has its include box;
 * each shows its value now, its amount a month, its basis and its figure at the retirement age,
 * with a link to change it on What you own. Each entry that can be projected has "Try other numbers
 * here": an extra amount a month and a rate, for this page only, never saved (ADR-0011). Things are
 * listed, never projected. While any what-if is set, "Go back to What you own's figures" heads the
 * list, where the what-ifs are typed (QA318-1; owner question 1).
 */
export function Parts({
	parts,
	retire,
	savings,
	headingRef,
	whatIfs,
	onInclude,
	onTry,
	onBack,
}: {
	parts: Part[];
	retire: number;
	savings: Savings;
	headingRef: Ref<HTMLHeadingElement>;
	whatIfs: WhatIfs;
	onInclude: (key: PartKey, on: boolean) => void;
	onTry: (key: PartKey, next: WhatIf) => void;
	/** Puts every what-if figure back; focus then goes to the heading, as the button goes. */
	onBack: () => void;
}) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} data-parts="">
			<Card className="flex flex-col gap-2">
				<h2
					id={headingId}
					ref={headingRef}
					tabIndex={-1}
					className="hyphens-auto font-display text-title-sm wrap-break-word outline-none"
				>
					{PARTS.heading}
				</h2>
				{Object.keys(whatIfs).length > 0 ? (
					<Button
						variant="secondary"
						className="self-start"
						onPress={onBack}
						data-reset=""
					>
						{PARTS.reset}
					</Button>
				) : null}
				<ul className="flex flex-col">
					{parts.map((part) => (
						<PartRow
							key={String(part.key)}
							part={part}
							retire={retire}
							savings={savings}
							whatIf={whatIfs[String(part.key)] ?? {}}
							onInclude={onInclude}
							onTry={onTry}
						/>
					))}
				</ul>
			</Card>
		</section>
	);
}

/** One entry on the list (see `Parts`). */
function PartRow({
	part,
	retire,
	savings,
	whatIf,
	onInclude,
	onTry,
}: {
	part: Part;
	retire: number;
	savings: Savings;
	whatIf: WhatIf;
	onInclude: (key: PartKey, on: boolean) => void;
	onTry: (key: PartKey, next: WhatIf) => void;
}) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	const { itemName, PROJECTION, EPF } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const { key, item, state, basis } = part;
	const name = itemName(item?.kind ?? "epf", item?.name ?? "");
	const hash = item === null || key === "epf" ? EPF_HASH : editHash(item.id);
	const basisLine =
		state === "thing"
			? PARTS.thing
			: state === "needs-rate"
				? item?.kind === "fd"
					? PARTS.noDepositRate
					: PARTS.noRecord
				: basis === null
					? null
					: basis.basis === "record"
						? PARTS.record(
								PROJECTION.basis(
									basis.record,
									basis.classB,
									basis.record === "epf"
										? DIVIDEND_YEARS[savings]
										: SCHEME_RECORDS[basis.record].years,
								),
							)
						: basis.basis === "what-if"
							? PARTS.whatIf(basis.rate)
							: basis.basis === "deposit"
								? PARTS.deposit(basis.rate)
								: PARTS.own(basis.rate);
	// EPF Konvensional at a rate below its legal minimum, a what-if's or the person's own: the
	// line What you own shows (spec #306, Limits; QA318-5).
	const belowMinimum =
		key === "epf" &&
		savings === "conventional" &&
		basis !== null &&
		(basis.basis === "what-if" || basis.basis === "own") &&
		basis.rate < EPF_MINIMUM;
	// EPF's voluntary amount and the what-if extra past EPF's yearly limit: What you own's fact line,
	// never a block (story 32; QA318-7). Not for i-Topup, which doesn't count towards it. Where the
	// projection counts only up to the limit, its own line says so instead: one line per limit
	// (#445).
	const route = item !== null && isEpfItem(item) ? item.route : undefined;
	const yearly = (part.monthly + part.extra) * 12;
	const yearLimit =
		key === "epf" &&
		part.extra > 0 &&
		!part.yearCapped &&
		pastYearLimit(part.monthly + part.extra, route);
	const nowLine = `${PARTS.now(part.now)}${part.monthly > 0 ? PARTS.monthly(part.monthly) : ""}${part.extra > 0 ? PARTS.extra(part.extra) : ""}`;
	return (
		<li
			className="flex flex-col gap-1 border-b border-line-neutral py-3 last:border-b-0"
			data-part={String(key)}
			data-state={state}
			data-included={part.included ? "" : undefined}
		>
			{state === "projected" ? (
				<Checkbox
					isSelected={part.included}
					onChange={(on) => onInclude(key, on)}
					aria-label={PARTS.include(name)}
				>
					<span className="wrap-anywhere">{name}</span>
				</Checkbox>
			) : (
				<p className="text-body wrap-anywhere">{name}</p>
			)}
			<p className={NOTE} data-line="now">
				{withFigures(nowLine)}
			</p>
			{basisLine ? (
				<p className={NOTE} data-line="basis">
					{withFigures(basisLine)}
				</p>
			) : null}
			{item?.kind === "sspn" ? (
				<p className={NOTE} data-line="sspn">
					{PARTS.sspn}
				</p>
			) : null}
			{belowMinimum ? (
				<p className={NOTE} data-line="epf-minimum">
					{PROJECTION.epfMinimum}
				</p>
			) : null}
			{part.yearCapped ? (
				<p className={NOTE} data-line="epf-year-cap">
					{withFigures(PROJECTION.epfYearCap)}
				</p>
			) : null}
			{yearLimit ? (
				<p className={NOTE} data-line="year-limit">
					{withFigures(EPF.yearLimit(yearly))}
				</p>
			) : null}
			{/* As on What you own: i-Invest units aren't projected, said only when entered (#438). */}
			{item !== null && isEpfItem(item) && item.invest !== undefined ? (
				<p className={NOTE} data-line="epf-invest">
					{PROJECTION.epfInvest}
				</p>
			) : null}
			{part.at ? (
				// In the total, in the primary text colour; left out, muted, as the prototype has it
				// (PM318): a neutral text colour, never a signal.
				<p
					className={part.included ? "text-small text-content-primary" : NOTE}
					data-line="at"
					data-sen={shown(part.at.median)}
				>
					{withFigures(
						// Past the cap, "more than" rather than the cap as an estimate (#438).
						part.at.median >= PROJECTION_MAX
							? PARTS.atBeyond(retire)
							: PARTS.at(retire, shown(part.at.median)),
					)}
					{part.included ? null : ` ${PARTS.out}`}
				</p>
			) : null}
			<Link
				href={`${href("/what-you-own")}${hash}`}
				aria-label={PARTS.editLabel(name)}
				className="min-h-11 items-center self-start"
			>
				{PARTS.edit}
			</Link>
			{state === "thing" ? null : (
				<WhatIfFields
					part={part}
					name={name}
					whatIf={whatIf}
					onTry={(next) => onTry(key, next)}
				/>
			)}
		</li>
	);
}

/**
 * "Try other numbers here" for one entry (copy §13; #284, 9): an extra amount a month and a rate,
 * each used once it passes its check, for this page only. Nothing here is saved, and What you own
 * keeps its own figures (ADR-0011). The button and the fields' group are named with the entry, so
 * a screen reader's list of buttons tells them apart (CR318-5). The two fields sit side by side
 * where they fit, as the prototype has them, and stack on a phone (QA318-8).
 */
function WhatIfFields({
	part,
	name,
	whatIf,
	onTry,
}: {
	part: Part;
	/** The entry's name, as the row shows it. */
	name: string;
	whatIf: WhatIf;
	onTry: (next: WhatIf) => void;
}) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	const [min, max] = rateLimits(part);
	// EPF's extra and its voluntary amount together stay within the voluntary limit (CR318-7).
	const most = extraMax(part.key, part.monthly);
	const [wrong, setWrong] = useState<Partial<Record<"extra" | "rate", true>>>(
		{},
	);
	const [open, setOpen] = useState(
		() => whatIf.extra !== undefined || whatIf.rate !== undefined,
	);
	const extra = (sen: number | null, live = false) => {
		if (sen === null) {
			if (!live) {
				setWrong(without("extra"));
				onTry({ extra: undefined });
			}
			return;
		}
		if (Number.isSafeInteger(sen) && sen >= 0 && sen <= most) {
			setWrong(without("extra"));
			onTry({ extra: sen === 0 ? undefined : sen });
		} else if (!live || sen > most)
			setWrong((was) => ({ ...was, extra: true }));
	};
	const rate = (bp: number | null, live = false) => {
		if (bp === null) {
			if (!live) {
				setWrong(without("rate"));
				onTry({ rate: undefined });
			}
			return;
		}
		if (Number.isSafeInteger(bp) && bp >= min && bp <= max) {
			setWrong(without("rate"));
			onTry({ rate: bp });
		} else if (!live || bp > max || bp < min)
			setWrong((was) => ({ ...was, rate: true }));
	};
	const label = PARTS.tryOtherLabel(name);
	return (
		<Disclosure
			title={PARTS.tryOther}
			triggerLabel={label}
			className="mt-1"
			isExpanded={open}
			onExpandedChange={setOpen}
		>
			{/* Only while open, as Commitments' fields in a panel: a closed panel's fields would be
			    hidden but focusable to some browsers (axe's aria-hidden-focus). The figures are the
			    page's, so closing and opening again loses none. */}
			{open ? (
				<fieldset
					aria-label={label}
					className="flex min-w-0 flex-col gap-3 pt-1"
				>
					<div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
						{/* No room left under EPF's voluntary limit (RE318-6): no extra to try. */}
						{most > 0 ? (
							<MoneyField
								label={PARTS.extraLabel}
								defaultValue={whatIf.extra}
								maxValue={most}
								onLiveChange={(sen) => extra(sen, true)}
								onChange={(sen) => extra(sen)}
								isInvalid={wrong.extra === true}
								errorMessage={PARTS.extraError(most)}
								data-what-if="extra"
							/>
						) : null}
						<NumberField
							label={PARTS.rateLabel}
							defaultValue={
								whatIf.rate === undefined ? undefined : whatIf.rate / 10_000
							}
							formatOptions={PERCENT}
							minValue={min / 10_000}
							onLiveChange={(n) => rate(toBasisPoints(n), true)}
							onChange={(n) => rate(toBasisPoints(n))}
							isInvalid={wrong.rate === true}
							errorMessage={PARTS.rateError(min, max)}
							data-what-if="rate"
						/>
					</div>
					<p className={NOTE}>{PARTS.note}</p>
				</fieldset>
			) : null}
		</Disclosure>
	);
}

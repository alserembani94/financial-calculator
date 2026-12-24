// What's in it (#318; copy §13; spec #306 stories 73 to 75; #284, 7 and 9): the Simulator's list of
// every entry on What you own, each with its include box and what-if figures. Split from
// ./SimulatorScreen.tsx (CR318-12).

import { type Ref, useId, useState } from "react";
import {
	Button,
	Card,
	Checkbox,
	DataTable,
	formatRinggit,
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
 * What's in it (copy §13; spec #306 stories 73 to 75; #284, 7 and 9), as a table (#527): every entry
 * on What you own that can be projected, and EPF from the salary alone, in What you own's order,
 * each with its include box, its value now, its middle estimate at the retirement age and, under its
 * name, what that rests on. "Try other numbers here" opens under its row: an extra amount a month and
 * a rate, for this page only, never saved (ADR-0011). An entry with no rate yet has its box off and
 * its own link to What you own; one link under the table serves the rest. Things are never projected,
 * so a line under the table names them. While any what-if is set, "Go back to What you own's figures"
 * heads the card, where the what-ifs are typed (QA318-1; owner question 1).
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
	const { itemName } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const panelId = useId();
	const nameOf = ({ item }: Part) =>
		itemName(item?.kind ?? "epf", item?.name ?? "");
	// Whose "Try other numbers here" is open: at first, those with a what-if.
	const [open, setOpen] = useState<readonly PartKey[]>(() =>
		parts
			.map((part) => part.key)
			.filter((key) => whatIfs[String(key)] !== undefined),
	);
	const toggle = (key: PartKey) =>
		setOpen((was) =>
			was.includes(key) ? was.filter((each) => each !== key) : [...was, key],
		);
	const counted = parts.filter((part) => part.state !== "thing");
	const things = parts.filter((part) => part.state === "thing");
	const { columns } = PARTS;
	return (
		<section aria-labelledby={headingId} data-parts="">
			<Card className="flex flex-col gap-3">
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
				{counted.length > 0 ? (
					<DataTable
						caption={PARTS.heading}
						rowHeader="item"
						detailsAcross
						columns={[
							{
								id: "include",
								label: columns.include,
								wraps: true,
								besideName: true,
							},
							{ id: "item", label: columns.item },
							{ id: "now", label: columns.now, align: "end" },
							{
								id: "at",
								label: columns.at(retire),
								align: "end",
								wraps: true,
							},
							{ id: "try", label: columns.tryOther, hideLabel: true },
						]}
						groups={[
							{
								id: "parts",
								rows: counted.map((part) => {
									const { key } = part;
									const name = nameOf(part);
									const isOpen = open.includes(key);
									const id = `${panelId}-${key}`;
									const projected = part.state === "projected";
									return {
										id: String(key),
										kind: part.state,
										cells: {
											include: (
												<Checkbox
													id={`${panelId}-box-${key}`}
													isSelected={projected && part.included}
													// Nothing to count until it has a rate, which its row asks for.
													isDisabled={!projected}
													onChange={(on) => onInclude(key, on)}
													aria-label={PARTS.include(name)}
													className="min-w-11 gap-0"
												>
													{null}
												</Checkbox>
											),
											item: projected ? (
												// Ticks its box too, as a bigger place to press than the box alone.
												<label htmlFor={`${panelId}-box-${key}`}>{name}</label>
											) : (
												name
											),
											now: withFigures(formatRinggit(part.now)),
											at: <AtRetirement part={part} />,
											try: (
												<Button
													variant="tertiary"
													className="px-0 text-start lg:whitespace-nowrap"
													aria-label={PARTS.tryOtherLabel(name)}
													aria-expanded={isOpen}
													aria-controls={isOpen ? id : undefined}
													onPress={() => toggle(key)}
												>
													{PARTS.tryOther}
												</Button>
											),
										},
										details: (
											<Notes part={part} name={name} savings={savings} />
										),
										open: isOpen ? (
											<WhatIfFields
												id={id}
												part={part}
												name={name}
												whatIf={whatIfs[String(key)] ?? {}}
												onTry={(next) => onTry(key, next)}
											/>
										) : undefined,
									};
								}),
							},
						]}
					/>
				) : null}
				{things.length > 0 ? (
					<p className={NOTE} data-line="things">
						<span className="wrap-anywhere">
							{PARTS.notProjected(things.map(nameOf).join(", "))}
						</span>
					</p>
				) : null}
				<Link
					href={href("/what-you-own")}
					className="min-h-11 items-center self-start"
				>
					{PARTS.edit}
				</Link>
			</Card>
		</section>
	);
}

/**
 * An entry's middle estimate at the retirement age, under the column that says so: in the total, in
 * the primary text colour; left out, muted, with the words for it (never a signal). Without a rate
 * there's none, and the cell says what it needs.
 */
function AtRetirement({ part }: { part: Part }) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	if (!part.at)
		return (
			<span className="lg:whitespace-normal" data-line="needs-rate">
				{PARTS.noRate}
			</span>
		);
	const sen = shown(part.at.median);
	return (
		<>
			<span
				className={part.included ? undefined : "text-content-secondary"}
				data-line="at"
				data-sen={sen}
			>
				{withFigures(
					PARTS.at(part.at.median >= PROJECTION_MAX ? part.at.median : sen),
				)}
			</span>
			{part.included ? null : (
				<span
					className="block text-small text-content-secondary lg:whitespace-normal"
					data-line="out"
				>
					{PARTS.out}
				</span>
			)}
		</>
	);
}

/** What an entry's figure rests on, and what else holds for it, one line each under its name. */
function Notes({
	part,
	name,
	savings,
}: {
	part: Part;
	/** The entry's name, as the row shows it. */
	name: string;
	savings: Savings;
}) {
	const { PARTS } = useWords(SIMULATOR_WORDS);
	const { PROJECTION, EPF } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	const { key, item, state, basis } = part;
	const hash = item === null || key === "epf" ? EPF_HASH : editHash(item.id);
	const basisLine =
		state === "needs-rate"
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
	return (
		<div className="flex flex-col gap-1">
			{part.monthly > 0 ? (
				<p className={NOTE} data-line="monthly">
					{withFigures(PARTS.monthly(part.monthly))}
				</p>
			) : null}
			{part.extra > 0 ? (
				<p className={NOTE} data-line="extra">
					{withFigures(PARTS.extra(part.extra))}
				</p>
			) : null}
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
			{/* The way to give it a rate for good; the table's one link serves the others (#527). */}
			{state === "needs-rate" ? (
				<Link
					href={`${href("/what-you-own")}${hash}`}
					aria-label={PARTS.editLabel(name)}
					className="min-h-11 items-center self-start"
				>
					{PARTS.edit}
				</Link>
			) : null}
		</div>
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
	id,
	part,
	name,
	whatIf,
	onTry,
}: {
	/** What the button that opens it controls. */
	id: string;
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
	return (
		<fieldset
			id={id}
			aria-label={PARTS.tryOtherLabel(name)}
			className="flex min-w-0 flex-col gap-3 rounded-card bg-surface-neutral p-4"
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
	);
}

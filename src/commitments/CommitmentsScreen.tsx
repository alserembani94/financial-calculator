import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { Button as RACButton, Link as RACLink } from "react-aria-components";
import {
	Button,
	buttonStyles,
	Card,
	Dialog,
	formatRinggit,
	MoneyField,
	ResultFigure,
	type Sen,
	TextField,
	tv,
	Wordmark,
} from "#/design-system";
import { focusRing } from "#/design-system/lib/styles";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { EDIT_HASH, SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import {
	AMOUNT_MAX,
	amountProblem,
	type Counted,
	commitments,
	GROUPS,
	type Group,
	type Kind,
	kindsIn,
	type LeftAfter,
	LINES_MAX,
	LINK_KEY,
	type Line,
	PARTS,
	type Part,
} from "./index";
import { DsrCard, NdiCard } from "./MeasureCards";
import {
	cleanName,
	loadCommitments,
	NAME_MAX,
	nextId,
	saveCommitments,
	thisMonth,
} from "./storage";
import { savedTakeHome, type TakeHome } from "./take-home";
import { COMMITMENTS_WORDS } from "./words";

/** What the sheet shows: nothing, the picker (back from `from`'s form), or a kind's form. */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Kind }
	| { at: "form"; kind: Kind; line?: Line };

/** What the form hands back on Save. */
interface Entry {
	amount: Sen;
	name: string;
}

/** The form's fields' fixed ids (#206): one form shows at a time, so they're never repeated. */
const AMOUNT_ID = "commitment-amount";
const NAME_ID = "commitment-name";
/**
 * Add a commitment, or the message in its place once the list is full: whichever shows takes
 * focus when the sheet closes and the button that opened it is gone.
 */
const ADD_ID = "commitment-add";
const FULL_ID = "commitment-full";
/** A line's row, by its id: unique in the list (#206). */
const rowId = (line: Line) => `commitment-${line.id}`;

/**
 * Commitments (spec #205, #218): the person's loans and other monthly payments, added through a
 * sheet (prototype variant A, #197), listed in their two groups with a total each, and saved in
 * their own record on this device. It needs no salary: the lists and totals work without one.
 *
 * With a saved salary, the results lead with what's left of this year's take-home after them
 * (#219), then the DSR and NDI cards (#220); without one, a card asks for the salary, and there's
 * no DSR or NDI. On phones it's one column, in the page's own order, so it reads as it shows: the
 * page's top, the hero, the lists, then DSR and NDI (spec #205, layout A; PM220-3). From laptop
 * width (`lg`), the lists are on the left and the results on the right, the cards under the hero
 * (layout variant A).
 *
 * Seams for later tickets: the CCRIS tags (#226) go in each row.
 */
export function CommitmentsScreen() {
	const { PAGE, DEVICE } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const [stored] = useState(loadCommitments);
	const [lines, setLines] = useState(stored.lines);
	const [blocked, setBlocked] = useState(stored.blocked);
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	// Read as the page arrives, as Your map reads the saved Details.
	const [takeHome] = useState(savedTakeHome);
	// When the sheet's trigger is gone as it closes (a removed line's row, or Add once the 20th
	// line fills the list), focus goes to Add or, in its place, the message.
	const [focusAdd, setFocusAdd] = useState(false);
	useEffect(() => {
		if (!focusAdd || sheet.at !== "closed") return;
		// After the sheet has given focus back, which it does as it closes.
		const frame = requestAnimationFrame(() => {
			(
				document.getElementById(ADD_ID) ?? document.getElementById(FULL_ID)
			)?.focus();
			setFocusAdd(false);
		});
		return () => cancelAnimationFrame(frame);
	}, [focusAdd, sheet]);

	const keep = (next: Line[]) => {
		setLines(next);
		setBlocked(!saveCommitments(next));
	};
	const onSave = (kind: Kind, line: Line | undefined, entry: Entry) => {
		const edited = { ...entry, enteredIn: thisMonth() };
		const next = line
			? lines.map((each) =>
					each.id === line.id ? { ...each, ...edited } : each,
				)
			: [...lines, { id: nextId(lines), kind, ...edited }];
		keep(next);
		setSheet({ at: "closed" });
		// The line that fills the list: Add, which opened the sheet, gives way to the message.
		if (!line && next.length >= LINES_MAX) setFocusAdd(true);
	};
	const onRemove = (line: Line) => {
		keep(lines.filter(({ id }) => id !== line.id));
		setSheet({ at: "closed" });
		setFocusAdd(true);
	};
	const result = commitments(lines, takeHome?.amount ?? null);
	const full = lines.length >= LINES_MAX;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				current="commitments"
				wordmark={<Wordmark href={href("/")} />}
			/>
			{/* From `lg`, three rows: the top's, the hero's rest, and the cards'. The hero spans the first
			    two and the lists the last two, so the top's row is as tall as the top alone and the lists
			    stay right under it, however tall the hero (CR219-1); the cards start right under the
			    hero, and the lists' row grows, not the top's, when the results are the taller (`1fr`
			    takes what the lists need past the hero). */}
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 lg:grid lg:max-w-6xl lg:grid-cols-5 lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-8">
				<div className="flex flex-col gap-2 lg:col-span-3 lg:row-start-1">
					<h1 className="hyphens-auto font-display text-title-lg wrap-break-word">
						{PAGE.heading}
					</h1>
					<p className="text-body text-content-secondary">{PAGE.intro}</p>
					<p className="text-small text-content-secondary">{PAGE.privacy}</p>
				</div>
				<div className="lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1">
					{result.leftAfter && takeHome ? (
						<Hero leftAfter={result.leftAfter} year={takeHome.year} />
					) : (
						<NoSalary />
					)}
				</div>
				<div className="flex flex-col gap-6 lg:col-span-3 lg:col-start-1 lg:row-span-2 lg:row-start-2">
					{lines.length === 0 ? (
						<Card>
							<p className="text-body">{PAGE.empty}</p>
							<p className="text-small text-content-secondary">
								{PAGE.emptyCcris}
							</p>
						</Card>
					) : (
						GROUPS.map((group) => (
							<GroupList
								key={group}
								group={group}
								counted={result.groups[group]}
								total={result.totals[group]}
								onEdit={(line) =>
									setSheet({ at: "form", kind: line.kind, line })
								}
							/>
						))
					)}
					{full ? (
						<p
							id={FULL_ID}
							tabIndex={-1}
							className="text-body text-content-secondary outline-none"
						>
							{PAGE.full}
						</p>
					) : (
						<Button
							id={ADD_ID}
							className="self-start"
							onPress={() => setSheet({ at: "pick" })}
						>
							{PAGE.add}
						</Button>
					)}
					{blocked || lines.length > 0 ? (
						<p className="border-t border-line-neutral pt-(--gap-stack) text-small text-content-secondary">
							{blocked ? DEVICE.blocked : DEVICE.saved}
						</p>
					) : null}
				</div>
				{result.measures ? (
					<div className="flex flex-col gap-6 lg:col-span-2 lg:col-start-4 lg:row-start-3">
						<DsrCard measures={result.measures} />
						<NdiCard measures={result.measures} />
					</div>
				) : null}
			</main>
			<SiteFooter />
			<CommitmentSheet
				sheet={sheet}
				onSheet={setSheet}
				onSave={onSave}
				onRemove={onRemove}
			/>
		</div>
	);
}

/**
 * What's left after commitments a month (#219, copy §3): the figure, the line under it, by how much
 * the commitments are above take-home when they are, a stacked bar of the three parts, and a legend
 * of three lines with each amount and its share of take-home. The bar is one image whose name gives
 * every figure; the legend repeats them as text. Then the rules line, naming the year (copy §2).
 */
function Hero({
	leftAfter,
	year,
}: {
	leftAfter: LeftAfter;
	year: TakeHome["year"];
}) {
	const { HERO } = useWords(COMMITMENTS_WORDS);
	const { takeHome, amounts, shares, over } = leftAfter;
	const total = amounts.loans + amounts.payments;
	return (
		<ResultFigure
			label={HERO.label}
			amount={amounts.left}
			headingLevel={2}
			figure="left-after"
			context={
				// A figure wider than the card (millions, at 200% text on a phone) breaks inside itself,
				// as the lists' totals do, rather than run past the card.
				<div className="flex flex-col gap-3 wrap-anywhere">
					<div className="flex flex-col gap-1">
						<p data-figure="take-home" data-sen={takeHome}>
							{HERO.from(takeHome, total)}
						</p>
						{over > 0 ? (
							<p
								className="text-body text-content-primary"
								data-figure="over"
								data-sen={over}
							>
								{HERO.over(over)}
							</p>
						) : null}
					</div>
					<div
						role="img"
						aria-label={HERO.bar(leftAfter)}
						className="flex h-4 gap-0.5"
					>
						{PARTS.filter((part) => amounts[part] > 0).map((part) => (
							<div
								key={part}
								data-part={part}
								className={`min-w-1 rounded-bar transition-[flex-grow] duration-(--motion-data) ease-standard motion-reduce:transition-none ${FILL[part]}`}
								style={{ flexGrow: amounts[part], flexBasis: 0 }}
							/>
						))}
					</div>
					<ul className="flex flex-col gap-1.5">
						{PARTS.map((part) => (
							<li
								key={part}
								data-part={part}
								// When the name and the figures don't fit on one line, the figures drop under it.
								className="flex flex-wrap items-center gap-x-2"
							>
								{/* The dot stays beside its name, even when the name wraps (QA219-1). */}
								<span className="flex min-w-0 flex-auto items-center gap-x-2">
									<span
										aria-hidden="true"
										className={`size-2.5 shrink-0 rounded-full ${FILL[part]}`}
									/>
									<span
										className={`text-content-primary ${part === "left" ? "font-semibold" : ""}`}
									>
										{HERO.parts[part]}
									</span>
								</span>
								{/* The share is kept whole; the amount too, unless it's wider than the card. The "·"
								    is a box beside the amount's last line, so when the share drops under the amount,
								    no line starts with it (QA219-1). */}
								<span className="ms-auto flex max-w-full min-w-0 flex-wrap justify-end gap-x-1 tabular-nums">
									<span className="flex min-w-0 items-end">
										<span
											className="min-w-0 text-end text-content-primary"
											data-figure={`hero-${part}`}
											data-sen={amounts[part]}
										>
											{formatRinggit(amounts[part])}
										</span>
										<span aria-hidden="true" className="shrink-0">
											{"\u00a0·"}
										</span>
									</span>{" "}
									<span
										className="whitespace-nowrap"
										data-figure={`hero-${part}-share`}
										data-basis-points={shares[part]}
									>
										<span aria-hidden="true">{HERO.percent(shares[part])}</span>
										<span className="sr-only">{HERO.share(shares[part])}</span>
									</span>
								</span>
							</li>
						))}
					</ul>
					<p>{HERO.rules(year)}</p>
				</div>
			}
		/>
	);
}

/**
 * Each part's colour, in the bar and on its legend line. The chart colours Salary's breakdown bar
 * uses, as prototype variant A (#197) has them: take-home's teal is what's left of it.
 */
const FILL: Record<Part, string> = {
	loans: "bg-chart-epf",
	payments: "bg-chart-socso",
	left: "bg-chart-takehome",
};

/** No salary saved (copy §2): the lists still work, and this card links to Salary's details form. */
function NoSalary() {
	const { HERO } = useWords(COMMITMENTS_WORDS);
	const href = usePageHref();
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				{/* "membandingkan" is wider than a 314px phone's card at 200% text. */}
				<h2
					id={headingId}
					className="hyphens-auto text-title-sm wrap-break-word"
				>
					{HERO.noSalary.title}
				</h2>
				<p className="text-body text-content-secondary">{HERO.noSalary.line}</p>
				<div>
					<RACLink
						href={href(`/salary${EDIT_HASH}`)}
						className={buttonStyles({
							variant: "secondary",
							class: "cursor-pointer",
						})}
					>
						{HERO.noSalary.link}
					</RACLink>
				</div>
			</Card>
		</section>
	);
}

/** One group's card: its lines, each opening its form, and its total a month. */
function GroupList({
	group,
	counted,
	total,
	onEdit,
}: {
	group: Group;
	counted: readonly Counted[];
	total: Sen;
	onEdit: (line: Line) => void;
}) {
	const { LISTS, KIND_NAMES, lineName } = useWords(COMMITMENTS_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{LISTS.titles[group]}
				</h2>
				{counted.length > 0 ? (
					<ul className="flex flex-col">
						{counted.map(({ line, monthly }) => (
							<li
								key={line.id}
								id={rowId(line)}
								data-kind={line.kind}
								className="flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0"
							>
								<span className="flex min-w-0 flex-col items-start">
									<Button
										variant="tertiary"
										aria-label={LISTS.edit(line.kind, line.name)}
										className="min-w-0 px-0 text-start wrap-break-word"
										onPress={() => onEdit(line)}
									>
										{lineName(line.kind, line.name)}
									</Button>
									{line.name ? (
										<span className="text-small text-content-secondary">
											{KIND_NAMES[line.kind]}
										</span>
									) : null}
								</span>
								<span
									className="ms-auto min-w-0 py-2.5 tabular-nums wrap-anywhere"
									data-figure="monthly"
									data-sen={monthly}
								>
									{formatRinggit(monthly)}
								</span>
							</li>
						))}
					</ul>
				) : null}
				<p className="flex flex-wrap justify-between gap-x-3 border-t border-line-neutral pt-(--gap-stack) font-semibold">
					<span>{LISTS.total}</span>
					<span
						className="ms-auto min-w-0 tabular-nums wrap-anywhere"
						data-figure={`${group}-total`}
						data-sen={total}
					>
						{formatRinggit(total)}
					</span>
				</p>
			</Card>
		</section>
	);
}

const tile = /* @__PURE__ */ tv({
	extend: focusRing,
	base: [
		"flex w-full cursor-pointer flex-col items-start rounded-card border border-line-neutral p-3 text-start",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-pressed:bg-surface-neutral",
	],
});

/** The sheet: the picker, then the kind's form; or, from a line, its form to edit. */
function CommitmentSheet({
	sheet,
	onSheet,
	onSave,
	onRemove,
}: {
	sheet: Sheet;
	onSheet: (sheet: Sheet) => void;
	onSave: (kind: Kind, line: Line | undefined, entry: Entry) => void;
	onRemove: (line: Line) => void;
}) {
	const { PICKER, FORM } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const title =
		sheet.at === "form"
			? FORM.title[sheet.line ? "edit" : "add"](sheet.kind)
			: PICKER.title;
	return (
		<Dialog
			isOpen={sheet.at !== "closed"}
			onOpenChange={(open) => {
				if (!open) onSheet({ at: "closed" });
			}}
			title={title}
			closeLabel={CONTROLS.close}
		>
			{sheet.at === "pick" ? (
				<Picker
					from={sheet.from}
					onPick={(kind) => onSheet({ at: "form", kind })}
					onCancel={() => onSheet({ at: "closed" })}
				/>
			) : sheet.at === "form" ? (
				<CommitmentForm
					// A new form for each kind and line: its fields start from what's saved.
					key={`${sheet.kind}-${sheet.line?.id ?? "new"}`}
					kind={sheet.kind}
					line={sheet.line}
					onBack={() => onSheet({ at: "pick", from: sheet.kind })}
					onCancel={() => onSheet({ at: "closed" })}
					onSave={(entry) => onSave(sheet.kind, sheet.line, entry)}
					onRemove={onRemove}
				/>
			) : null}
		</Dialog>
	);
}

/** "What kind of commitment?": the ten kinds in their two groups, each with its line. */
function Picker({
	from,
	onPick,
	onCancel,
}: {
	/** The kind whose form "Back" came from: it takes focus again. */
	from?: Kind;
	onPick: (kind: Kind) => void;
	onCancel: () => void;
}) {
	const { PICKER } = useWords(COMMITMENTS_WORDS);
	const baseId = useId();
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<p className="text-body">{PICKER.question}</p>
			{GROUPS.map((group) => {
				const headingId = `${baseId}-${group}`;
				return (
					<section
						key={group}
						aria-labelledby={headingId}
						className="flex flex-col gap-2"
					>
						<div>
							<h3 id={headingId} className="text-body font-semibold">
								{PICKER.groups[group].heading}
							</h3>
							<p className="text-small text-content-secondary">
								{PICKER.groups[group].note}
							</p>
						</div>
						<ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
							{kindsIn(group).map((kind) => (
								<li key={kind}>
									<KindTile
										kind={kind}
										autoFocus={kind === from}
										onPick={onPick}
									/>
								</li>
							))}
						</ul>
					</section>
				);
			})}
			<Button variant="secondary" className="self-start" onPress={onCancel}>
				{PICKER.cancel}
			</Button>
		</div>
	);
}

function KindTile({
	kind,
	autoFocus,
	onPick,
}: {
	kind: Kind;
	autoFocus: boolean;
	onPick: (kind: Kind) => void;
}) {
	const { PICKER, KIND_NAMES } = useWords(COMMITMENTS_WORDS);
	const nameId = useId();
	const exampleId = useId();
	return (
		<RACButton
			className={tile()}
			autoFocus={autoFocus}
			aria-labelledby={nameId}
			aria-describedby={exampleId}
			data-kind={kind}
			onPress={() => onPick(kind)}
		>
			<span id={nameId} className="text-body font-semibold">
				{KIND_NAMES[kind]}
			</span>
			<span id={exampleId} className="text-small text-content-secondary">
				{PICKER.examples[kind]}
			</span>
		</RACButton>
	);
}

/**
 * A kind's form: its one required number first, then an optional name. Editing, the kind is
 * fixed, Save reads "Save changes", and Remove asks inline before it removes (spec #205, story
 * 45: no pop-up, no timed undo).
 */
function CommitmentForm({
	kind,
	line,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: Kind;
	/** The line being edited; none when adding. */
	line?: Line;
	onBack: () => void;
	onCancel: () => void;
	onSave: (entry: Entry) => void;
	onRemove: (line: Line) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const [amount, setAmount] = useState<Sen | null>(line?.amount ?? null);
	const [name, setName] = useState(line?.name ?? "");
	// Errors show once Save is pressed, then follow the field as it's typed in.
	const [tried, setTried] = useState(false);
	const problem = amountProblem(amount);
	const hint = (FORM.hint as Partial<Record<Kind, string>>)[kind];
	// Both ways into the form, from the picker and from a line, start at the number: after the
	// sheet has placed its own focus, which it does as it opens.
	useEffect(() => {
		const frame = requestAnimationFrame(() =>
			document.getElementById(AMOUNT_ID)?.focus(),
		);
		return () => cancelAnimationFrame(frame);
	}, []);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (problem === null && amount !== null)
			onSave({ amount, name: cleanName(name) });
		else {
			setTried(true);
			document.getElementById(AMOUNT_ID)?.focus();
		}
	};
	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{line ? (
				<p className="text-small text-content-secondary">{FORM.kindFixed}</p>
			) : (
				<Button
					variant="tertiary"
					aria-label={FORM.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			)}
			<div className="flex flex-col gap-2">
				<MoneyField
					id={AMOUNT_ID}
					name={LINK_KEY[kind]}
					label={FORM.amount[kind]}
					description={hint}
					defaultValue={line?.amount}
					maxValue={AMOUNT_MAX}
					onLiveChange={setAmount}
					onChange={setAmount}
					isInvalid={tried && problem !== null}
					errorMessage={problem === null ? undefined : FORM.errors[problem]}
					className="max-w-sm"
				/>
				{kind === "card" ? (
					<p className="text-small text-content-secondary">{FORM.cardSource}</p>
				) : null}
			</div>
			<TextField
				id={NAME_ID}
				label={FORM.name}
				description={FORM.nameHint}
				value={name}
				// Leading spaces don't count towards the limit, typed or pasted (QA218-2).
				onChange={(typed) => setName(typed.trimStart().slice(0, NAME_MAX))}
				className="max-w-sm"
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{line ? FORM.saveEdit : FORM.saveAdd}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{FORM.cancel}
				</Button>
			</div>
			{line ? <RemoveLine line={line} onRemove={onRemove} /> : null}
		</form>
	);
}

/** "Remove this commitment", then the inline question with Remove and Keep. */
function RemoveLine({
	line,
	onRemove,
}: {
	line: Line;
	onRemove: (line: Line) => void;
}) {
	const { FORM } = useWords(COMMITMENTS_WORDS);
	const [asking, setAsking] = useState(false);
	// Focus goes to Keep as the question opens, and back to Remove this commitment after Keep.
	const [kept, setKept] = useState(false);
	return (
		<div className="border-t border-line-neutral pt-4">
			{asking ? (
				<fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
					<legend className="mb-2 p-0 text-body font-semibold">
						{FORM.removeConfirm(line.kind, line.name)}
					</legend>
					<div className="flex flex-wrap gap-2">
						<Button variant="secondary" onPress={() => onRemove(line)}>
							{FORM.removeYes}
						</Button>
						<Button
							autoFocus
							variant="secondary"
							onPress={() => {
								setAsking(false);
								setKept(true);
							}}
						>
							{FORM.removeKeep}
						</Button>
					</div>
				</fieldset>
			) : (
				<Button
					autoFocus={kept}
					variant="tertiary"
					className="px-0"
					onPress={() => setAsking(true)}
				>
					{FORM.remove}
				</Button>
			)}
		</div>
	);
}

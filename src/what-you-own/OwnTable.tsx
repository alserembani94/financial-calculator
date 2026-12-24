import { type ReactNode, useId } from "react";
import type { Line } from "#/commitments";
import {
	Button,
	Card,
	DataTable,
	type DataTableRow,
	formatRinggit,
	type Sen,
} from "#/design-system";
import { useWords } from "#/site/page-language";
import { breakAfterCommas } from "./break-after-commas";
import { afterLoan, countedValue, linkedLoan } from "./calculate";
import { EPF_EDIT_ID } from "./EpfForm";
import { accountsAt, type EpfAccounts, epfTotal, isFrom55 } from "./epf";
import {
	currentNotes,
	type Note,
	type OwnWords,
	withFigures,
} from "./form-parts";
import {
	type EpfItem,
	type Item,
	isEpfItem,
	PICKER_ORDER,
	pickerGroupOf,
} from "./index";
import { ProjectionCell, projectionNotes, REASON } from "./Projection";
import type { ProjectionPlan } from "./projections";
import { epfItemIn } from "./storage";
import { WHAT_YOU_OWN_WORDS } from "./words";

/** An item's Edit button. */
export const editId = (item: Item) => `own-${item.id}-edit`;

/** A line of a row's notes. */
const NOTE = "text-small text-content-secondary";

/**
 * Each row's Edit, at the row's end: a 44px target however short its word (WCAG 2.5.8; "Edit" is
 * 30px wide on its own), its text kept against the row's end so every row's Edit still lines up (#322).
 */
const EDIT_CLASS = "min-w-11 justify-end px-0";

/**
 * "What you own" (copy §5) as a table (#525, spec #521): the items under the picker's groups, in the
 * order added, each with its month, its value now, its projection and Edit, and its other facts as
 * notes under it. Things aren't projected: what's left after the loan takes that column. EPF is
 * always first under Money and schemes, "Not entered yet" until it is (#311). With nothing added,
 * the line that says to start there (copy §2), and EPF's row stacked: no column headings over a
 * table with nothing in it.
 */
export function OwnList({
	items,
	plan,
	age,
	loans,
	loansRead,
	month,
	action,
	onEdit,
	onEditEpf,
}: {
	items: readonly Item[];
	/** Each entry's projection to the retirement age (#316). */
	plan: ProjectionPlan;
	/** Commitments' saved lines: a property's or vehicle's linked loan is among them (#314). */
	loans: readonly Line[];
	/** Whether Commitments' saved lines all read: if not, a loan may be missing from them (#314). */
	loansRead: boolean;
	/** This month, "2026-12": a linked loan past its last month owes nothing more. */
	month: string;
	/**
	 * The age EPF's accounts are shown for: Salary's saved one, else none (they show as saved). The
	 * age EPF's form was given only fills that form again (#311).
	 */
	age: number | null;
	/** Beside the heading: Add, from `lg` (#524). */
	action: ReactNode;
	onEdit: (item: Exclude<Item, EpfItem>) => void;
	onEditEpf: () => void;
}) {
	const words = useWords(WHAT_YOU_OWN_WORDS);
	const { PAGE, LIST, GROUPS } = words;
	const headingId = useId();
	const epf = epfItemIn(items);
	const context = { words, plan, loans, loansRead, month };
	const groups = PICKER_ORDER.map((group) => ({
		id: group,
		label: GROUPS[group],
		...(group === "things" && { columnLabels: { at: LIST.columns.afterLoan } }),
		rows: [
			...(group === "money" ? [epfRow(epf, age, onEditEpf, context)] : []),
			...items
				.filter(
					(item): item is Exclude<Item, EpfItem> =>
						!isEpfItem(item) && pickerGroupOf(item.kind) === group,
				)
				.map((item) => itemRow(item, () => onEdit(item), context)),
		],
	})).filter(({ rows }) => rows.length > 0);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
					<h2 id={headingId} className="text-title-sm">
						{LIST.heading}
					</h2>
					{action}
				</div>
				{items.length === 0 ? <p className="text-body">{PAGE.empty}</p> : null}
				<DataTable
					caption={LIST.heading}
					layout={items.length === 0 ? "stacked" : "auto"}
					rowHeader="item"
					columns={[
						{ id: "item", label: LIST.columns.item },
						{ id: "asAt", label: LIST.columns.asAt },
						{ id: "now", label: LIST.columns.now, align: "end" },
						{
							id: "at",
							label: LIST.columns.at(plan.settings.retirementAge),
							align: "end",
						},
						{ id: "edit", label: LIST.edit, align: "end", hideLabel: true },
					]}
					groups={groups}
				/>
			</Card>
		</section>
	);
}

/** What every row is worked out with. */
interface RowContext {
	words: OwnWords;
	plan: ProjectionPlan;
	loans: readonly Line[];
	loansRead: boolean;
	month: string;
}

/** An item's row: its name, with its kind's under it when it has its own. */
function itemRow(
	item: Exclude<Item, EpfItem>,
	onEdit: () => void,
	{ words, plan, loans, loansRead, month }: RowContext,
): DataTableRow {
	const { LIST, KINDS, itemName } = words;
	const name = itemName(item.kind, item.name);
	// A shared property's or vehicle's share of it (#314).
	const value = countedValue(item);
	const loan = linkedLoan(item, loans);
	const after = loan ? afterLoan(item, loan, month) : null;
	const projection = {
		item,
		entry: plan.entries.get(item.id) ?? null,
		settings: plan.settings,
		years: plan.years,
	};
	return {
		id: String(item.id),
		kind: item.kind,
		cells: {
			item: (
				<>
					{name}{" "}
					{item.name ? (
						<span className={`block ${NOTE}`}>{KINDS[item.kind].name}</span>
					) : null}
				</>
			),
			asAt: <Month asAt={item.asAt} label={LIST.month(item.asAt)} />,
			now: <Value sen={value} />,
			at:
				pickerGroupOf(item.kind) === "things" ? (
					<AfterLoan
						after={after}
						unread={!loansRead && item.kind !== "other"}
					/>
				) : (
					<ProjectionCell {...projection} />
				),
			edit: (
				<EditButton
					id={editId(item)}
					label={LIST.editLabel(name, value)}
					onPress={onEdit}
				/>
			),
		},
		details: notesUnder([
			...itemNotes(item, after, LIST),
			...currentNotes(item, month, LIST),
			...projectionNotes(projection, words.PROJECTION),
		]),
	};
}

/**
 * EPF's row (#311): its month, its total, its projection and Edit; and as notes, its accounts as the
 * age shows them, any note on them, the voluntary amount, and the i-Invest units on their own line
 * outside the EPF total. Before anything is entered, "Not entered yet". It has no Remove (story 34).
 */
function epfRow(
	item: EpfItem | undefined,
	age: number | null,
	onEdit: () => void,
	{ words, plan, month }: RowContext,
): DataTableRow {
	const { LIST, KINDS } = words;
	const name = KINDS.epf.name;
	if (!item)
		return {
			id: "epf",
			kind: "epf",
			cells: {
				item: name,
				edit: (
					<EditButton
						id={EPF_EDIT_ID}
						label={LIST.editNotEntered(name)}
						onPress={onEdit}
					/>
				),
			},
			across: {
				from: "asAt",
				to: "at",
				content: <span data-figure="value">{LIST.notEntered}</span>,
			},
		};
	const shown = accountsAt(item.epf, age, item.combined);
	const total = epfTotal(shown.accounts);
	const projection = {
		item,
		entry: plan.entries.get(item.id) ?? null,
		settings: plan.settings,
		years: plan.years,
	};
	return {
		id: "epf",
		kind: "epf",
		cells: {
			item: name,
			asAt: <Month asAt={item.asAt} label={LIST.month(item.asAt)} />,
			now: <Value sen={total} />,
			at: <ProjectionCell {...projection} />,
			edit: (
				<EditButton
					id={EPF_EDIT_ID}
					label={LIST.editLabel(name, total)}
					onPress={onEdit}
				/>
			),
		},
		details: notesUnder([
			...epfNotes(item, shown, words),
			...currentNotes(item, month, LIST),
			...projectionNotes(projection, words.PROJECTION),
		]),
	};
}

/** EPF's accounts as the list's line says them: three under 55, two from 55. */
function accountsLine(
	LIST: {
		epfAccounts: (p: Sen, s: Sen, f: Sen) => string;
		epfAccounts55: (a: Sen, e: Sen) => string;
	},
	accounts: EpfAccounts,
) {
	return isFrom55(accounts)
		? LIST.epfAccounts55(accounts.akaun55, accounts.emas)
		: LIST.epfAccounts(
				accounts.persaraan,
				accounts.sejahtera,
				accounts.fleksibel,
			);
}

/** An item's own facts: its units and price, its share, and a linked loan with no amount owed. */
function itemNotes(
	item: Exclude<Item, EpfItem>,
	after: ReturnType<typeof afterLoan> | null,
	LIST: OwnWords["LIST"],
): Note[] {
	const notes: Note[] = [];
	if ("units" in item)
		notes.push({
			line: "units",
			text:
				item.kind === "gold"
					? LIST.grams(item.units, item.price)
					: LIST.units(item.units, item.price),
			data: { "data-units": item.units, "data-price": item.price },
		});
	if ("share" in item && item.share !== undefined)
		notes.push({
			line: "share",
			text: LIST.share(item.share, item.value),
			data: { "data-share": item.share },
		});
	if (after !== null && after.after === null)
		notes.push({ line: "after-loan", text: LIST.afterLoanNotGiven });
	return notes;
}

/** EPF's own facts: its accounts, what the age changes, the voluntary amount and i-Invest units. */
function epfNotes(
	item: EpfItem,
	shown: ReturnType<typeof accountsAt>,
	{ LIST, EPF }: OwnWords,
): Note[] {
	const notes: Note[] = [
		{ line: "accounts", text: accountsLine(LIST, shown.accounts) },
	];
	if (shown.note)
		notes.push({
			line: shown.note,
			text: shown.note === "moved" ? EPF.moved : EPF.combined,
			data: { "data-note": shown.note },
		});
	if (item.monthly !== undefined && item.route !== undefined)
		notes.push({
			line: "voluntary",
			text: LIST.voluntary(item.monthly, item.route),
		});
	if (item.invest)
		notes.push({
			line: "invest",
			text: LIST.invest(item.invest.value, item.invest.asAt),
			data: { "data-sen": item.invest.value },
		});
	return notes;
}

/**
 * A row's notes, one a line, or nothing when it has none. Held to the reading measure: stacked, a row
 * is as wide as the page's one column. A long figure stays in its row at 320px with 200% text,
 * breaking only after a comma (#310).
 */
function notesUnder(notes: readonly Note[]): ReactNode {
	return notes.length === 0 ? undefined : (
		<div className="flex max-w-reading flex-col items-start">
			{notes.map(({ line, text, data }) => (
				<span key={line} className={NOTE} data-line={line} {...data}>
					{withFigures(text)}
				</span>
			))}
		</div>
	);
}

function Month({ asAt, label }: { asAt: string; label: string }) {
	return <span data-as-at={asAt}>{label}</span>;
}

function Value({ sen }: { sen: Sen }) {
	return (
		<span className="wrap-anywhere" data-figure="value" data-sen={sen}>
			{breakAfterCommas(formatRinggit(sen))}
		</span>
	);
}

/** What's the person's after the loan, with what's owed under it; or why there's no figure (#525). */
function AfterLoan({
	after,
	unread,
}: {
	after: ReturnType<typeof afterLoan> | null;
	/** Commitments holds a line this build can't read, so whether there's a loan isn't known. */
	unread: boolean;
}) {
	const { LIST } = useWords(WHAT_YOU_OWN_WORDS);
	if (after === null)
		return (
			<span className={REASON} data-line="no-loan">
				{unread ? LIST.loanUnread : LIST.noLoan}
			</span>
		);
	if (after.after === null || after.owed === null)
		return (
			<span className={REASON} data-after-loan="">
				{LIST.owedNotGiven}
			</span>
		);
	return (
		<span data-after-loan={after.after}>
			{withFigures(formatRinggit(after.after))}{" "}
			<span className={`block ${NOTE}`}>
				{withFigures(LIST.owed(after.owed))}
			</span>
		</span>
	);
}

function EditButton({
	id,
	label,
	onPress,
}: {
	id: string;
	/** Its name for screen readers: the item, and its value, so two alike are told apart (#307). */
	label: string;
	onPress: () => void;
}) {
	const { LIST } = useWords(WHAT_YOU_OWN_WORDS);
	return (
		<Button
			id={id}
			variant="tertiary"
			aria-label={label}
			className={EDIT_CLASS}
			onPress={onPress}
		>
			{LIST.edit}
		</Button>
	);
}

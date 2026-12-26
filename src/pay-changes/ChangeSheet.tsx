// The sheet that adds, edits or removes a change (#578 to #582): first what changed, then its form.
// The salaries' form is SalaryForm.tsx; the other changes' are OtherForms.tsx.

import {
	ArrowLeft,
	CalendarClock,
	CalendarOff,
	CalendarPlus,
	Gift,
	History,
	type LucideIcon,
} from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button as RACButton } from "react-aria-components";
import type { AllowanceKind, Details, Sen, Year } from "#/breakdown";
import { Button } from "#/design-system";
import { asksQuestions, KINDS as PAY_KINDS } from "#/salary/other-pay-form";
import { OTHER_PAY_ICONS } from "#/salary/other-pay-icons";
import { SALARY_WORDS } from "#/salary/words";
import { useWords } from "#/site/page-language";
import { AddSheet, PickList, PickTileBody, pickTile } from "#/site/sheet/sheet";
import { OnceForm, PartForm, StartForm, UnpaidForm } from "./OtherForms";
import { type Kind, kindOf, kindsLeft, salariesFull } from "./other-form";
import { SalaryForm } from "./SalaryForm";
import { type OldSalary, without } from "./salary-changed";
import { type Entry, SALARY_CHANGES_MAX } from "./storage";
import { PAY_CHANGES_WORDS } from "./words";

/** What the sheet shows: nothing, a picker (back from `from`'s form), or a form. */
export type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: Kind }
	/** The kinds of allowance, for one in part of the year. */
	| { at: "allowances"; from?: AllowanceKind }
	| { at: "form"; kind: Exclude<Kind, "part"> }
	| { at: "form"; kind: "part"; allowance: AllowanceKind }
	| { at: "edit"; entry: Entry }
	/** Salary's old salary, kept as an earlier one (#585). */
	| { at: "old-salary"; old: OldSalary };

/** An entry from what's typed, checked against the others as they're kept when it's saved. */
export type Build = (others: readonly Entry[], id: number) => Entry | null;

const ICONS: Record<Kind, LucideIcon> = {
	earlier: History,
	later: CalendarClock,
	unpaid: CalendarOff,
	bonus: Gift,
	part: OTHER_PAY_ICONS.allowance,
	start: CalendarPlus,
	overtime: OTHER_PAY_ICONS.overtime,
	commission: OTHER_PAY_ICONS.commission,
};

const ALLOWANCE_KINDS = PAY_KINDS.filter(asksQuestions);

export function ChangeSheet({
	sheet,
	details,
	salaryNow,
	entries,
	unread,
	year,
	onSheet,
	onSave,
	onRemove,
}: {
	sheet: Sheet;
	details: Details;
	salaryNow: Sen | null;
	entries: readonly Entry[];
	unread: number;
	year: Year;
	onSheet: (sheet: Sheet) => void;
	onSave: (build: Build, edited?: Entry) => void;
	onRemove: (entry: Entry) => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const { OTHER_PAY } = useWords(SALARY_WORDS);
	const close = () => onSheet({ at: "closed" });
	const title = {
		closed: "",
		pick: SHEET.pickTitle(year),
		allowances: SHEET.allowanceTitle,
		form: sheet.at === "form" ? SHEET.title.add[sheet.kind] : "",
		edit: sheet.at === "edit" ? SHEET.title.edit[kindOf(sheet.entry)] : "",
		"old-salary": SHEET.title.oldSalary,
	}[sheet.at];
	return (
		<AddSheet isOpen={sheet.at !== "closed"} title={title} onClose={close}>
			{sheet.at === "pick" ? (
				<Picker
					kinds={kindsLeft(entries, unread, details)}
					from={sheet.from}
					icons={ICONS}
					name={(kind) => SHEET.pick[kind].name}
					help={(kind) => SHEET.pick[kind].help}
					onPick={(kind) =>
						onSheet(
							kind === "part" ? { at: "allowances" } : { at: "form", kind },
						)
					}
					onCancel={close}
				>
					{salariesFull(entries) ? (
						<p className="text-small text-content-secondary">
							{SHEET.salariesFull(SALARY_CHANGES_MAX)}
						</p>
					) : null}
				</Picker>
			) : sheet.at === "allowances" ? (
				<Picker
					kinds={ALLOWANCE_KINDS}
					from={sheet.from}
					icons={OTHER_PAY_ICONS}
					name={(kind) => OTHER_PAY.pickName[kind]}
					help={(kind) => OTHER_PAY.pickHelp[kind]}
					onPick={(allowance) =>
						onSheet({ at: "form", kind: "part", allowance })
					}
					onCancel={close}
				>
					<Back
						label={SHEET.back}
						onPress={() => onSheet({ at: "pick", from: "part" })}
					/>
				</Picker>
			) : sheet.at !== "closed" ? (
				<Form
					key={
						sheet.at === "edit"
							? sheet.entry.id
							: sheet.at === "form"
								? sheet.kind
								: sheet.at
					}
					sheet={sheet}
					details={details}
					salaryNow={salaryNow}
					entries={entries}
					year={year}
					onSheet={onSheet}
					onCancel={close}
					onSave={onSave}
					onRemove={onRemove}
				/>
			) : null}
		</AddSheet>
	);
}

/** What each form is given: the other entries, and the way back, out, and to save. */
export interface FormProps {
	details: Details;
	/** Salary's own salary; null when the page keeps an old year's in its place (#585). */
	salaryNow: Sen | null;
	others: readonly Entry[];
	year: Year;
	/** The way back to the picker, or what comes above the form; none when editing. */
	back: ReactNode;
	onCancel: () => void;
	onSave: (build: Build) => void;
	/** Asks before the entry goes; none when adding. */
	onRemove?: () => void;
}

function Form({
	sheet,
	details,
	salaryNow,
	entries,
	year,
	onSheet,
	onCancel,
	onSave,
	onRemove,
}: {
	sheet: Extract<Sheet, { at: "form" | "edit" | "old-salary" }>;
	details: Details;
	salaryNow: Sen | null;
	entries: readonly Entry[];
	year: Year;
	onSheet: (sheet: Sheet) => void;
	onCancel: () => void;
	onSave: (build: Build, edited?: Entry) => void;
	onRemove: (entry: Entry) => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const entry = sheet.at === "edit" ? sheet.entry : undefined;
	const back =
		sheet.at === "edit" ? null : sheet.at === "old-salary" ? (
			sheet.old.plan ? (
				<p className="text-body">{SHEET.fromPlan(sheet.old.plan.from)}</p>
			) : null
		) : sheet.kind === "part" ? (
			<Back
				label={SHEET.backToAllowances}
				onPress={() => onSheet({ at: "allowances", from: sheet.allowance })}
			/>
		) : (
			<Back
				label={SHEET.back}
				onPress={() => onSheet({ at: "pick", from: sheet.kind })}
			/>
		);
	const props: FormProps = {
		details,
		salaryNow,
		others: without(
			entries,
			sheet.at === "old-salary" ? sheet.old.plan : entry,
		),
		year,
		back,
		onCancel,
		onSave: (build) => onSave(build, entry),
		...(entry && { onRemove: () => onRemove(entry) }),
	};
	switch (entry?.type) {
		case "earlier":
		case "later":
			return <SalaryForm type={entry.type} entry={entry} {...props} />;
		case "part":
			return <PartForm kind={entry.item.kind} entry={entry} {...props} />;
		case "start":
			return <StartForm entry={entry} {...props} />;
		case "unpaid":
			return <UnpaidForm entry={entry} {...props} />;
		case "once":
			return <OnceForm kind={entry.kind} entry={entry} {...props} />;
	}
	if (sheet.at === "edit") return null;
	if (sheet.at === "old-salary")
		return <SalaryForm type="earlier" opening={sheet.old.typed} {...props} />;
	switch (sheet.kind) {
		case "earlier":
		case "later":
			return <SalaryForm type={sheet.kind} {...props} />;
		case "part":
			return <PartForm kind={sheet.allowance} {...props} />;
		case "start":
			return <StartForm {...props} />;
		case "unpaid":
			return <UnpaidForm {...props} />;
		default:
			return <OnceForm kind={sheet.kind} {...props} />;
	}
}

function Back({ label, onPress }: { label: string; onPress: () => void }) {
	return (
		<Button
			variant="tertiary"
			aria-label={label}
			className="-ms-2 min-w-11 self-start px-0 no-underline"
			onPress={onPress}
		>
			<ArrowLeft aria-hidden="true" />
		</Button>
	);
}

function Picker<K extends string>({
	kinds,
	from,
	icons,
	name,
	help,
	children,
	onPick,
	onCancel,
}: {
	kinds: readonly K[];
	/** The kind whose form "Back" came from: it takes focus again. */
	from?: K;
	icons: Record<K, LucideIcon>;
	name: (kind: K) => string;
	help: (kind: K) => string;
	/** Above the kinds. */
	children?: ReactNode;
	onPick: (kind: K) => void;
	onCancel: () => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const baseId = useId();
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			{children}
			<PickList>
				{kinds.map((kind) => (
					<li key={kind}>
						<RACButton
							className={pickTile()}
							autoFocus={kind === from}
							aria-labelledby={`${baseId}-${kind}`}
							aria-describedby={`${baseId}-${kind}-help`}
							data-kind={kind}
							onPress={() => onPick(kind)}
						>
							<PickTileBody icon={icons[kind]}>
								<span
									id={`${baseId}-${kind}`}
									className="text-body font-semibold"
								>
									{name(kind)}
								</span>
								<span
									id={`${baseId}-${kind}-help`}
									className="text-small text-content-secondary"
								>
									{help(kind)}
								</span>
							</PickTileBody>
						</RACButton>
					</li>
				))}
			</PickList>
			<Button variant="secondary" className="self-start" onPress={onCancel}>
				{SHEET.cancel}
			</Button>
		</div>
	);
}

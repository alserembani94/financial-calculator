// A kind's form on What you own (#307): its layout, focus and Save. What it holds, checks and saves
// is in ./own-form.ts, and each group of kinds' fields in ./OwnFormFields.tsx (#498).

import { ArrowLeft } from "lucide-react";
import { type FormEvent, useState } from "react";
import type { Line } from "#/commitments";
import { Button, TextField } from "#/design-system";
import { NAME_MAX, thisMonth } from "#/site/device-list";
import { useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import { useFocusOnOpen } from "#/site/sheet/sheet";
import { countedValue } from "./calculate";
import { AsAtFields, MONTH_ID, YEAR_ID, YearAmountField } from "./form-parts";
import {
	type Entry,
	type FormKind,
	type Item,
	isOwnRateKind,
	isPaidInKind,
	isShareKind,
	isTakenOutKind,
} from "./index";
import {
	DepositFields,
	FIELD_IDS,
	LoanField,
	ShareField,
	UnitsFields,
	ValueField,
	yearsOffered,
} from "./OwnFormFields";
import {
	firstWrong,
	type OwnTyped,
	openingTyped,
	ownEntry,
	ownFormFor,
	ownProblems,
	yearOf,
} from "./own-form";
import { ClassBField, OwnRateField } from "./RateFields";
import { WHAT_YOU_OWN_WORDS } from "./words";

const NAME_ID = "own-name";

/**
 * A kind's form (copy §10.1): an optional name, the value (a thing's is what it would sell for
 * today, at the person's estimate), and the month the value was true, this month unless changed.
 * A unit trust, shares or gold take units (grams) and a price a unit in place of the value, with
 * their total as it's typed (copy §10.2, #310). Errors show once Save is pressed, then follow the
 * field (copy §10.3). Editing, Remove asks inline before it removes, as Commitments' does.
 */
export function OwnForm({
	kind,
	item,
	loans,
	linked,
	linkable,
	fromLink = false,
	month,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: FormKind;
	/** The item being edited; none when adding. */
	item?: Item;
	/** A property's or vehicle's loans on Commitments it can be linked to (#314); none for others. */
	loans: readonly Line[];
	/** The loan it's linked to as the form opens, if any. */
	linked: number | undefined;
	/**
	 * Whether a loan can be linked: not while Commitments' record holds a line this build can't
	 * read, as no link is written then (#314). The choice gives way to a line saying so.
	 */
	linkable: boolean;
	/** The list is a prefilled link's, unsaved (#320): the choice gives way to a line saying so. */
	fromLink?: boolean;
	/** The page's month: a loan past its last month owes nothing more. */
	month: string;
	onBack: () => void;
	onCancel: () => void;
	/** The item, and for a property or vehicle the loan chosen (null for "No loan", #314). */
	onSave: (entry: Entry, loan: number | null | undefined) => void;
	onRemove: (item: Item) => void;
}) {
	const { FORM, LIST, itemName } = useWords(WHAT_YOU_OWN_WORDS);
	const [form] = useState(() => ownFormFor(kind, item, thisMonth()));
	const [typed, setTyped] = useState(() => openingTyped(form, item));
	const change = (part: Partial<OwnTyped>) =>
		setTyped((before) => ({ ...before, ...part }));
	const [tried, setTried] = useState(false);
	// The loan chosen, by its id; null for "No loan". One no longer offered reads as none.
	const [loanId, setLoanId] = useState(() =>
		loans.some(({ id }) => id === linked) ? (linked ?? null) : null,
	);
	const loan = linkable ? loans.find(({ id }) => id === loanId) : undefined;

	const problems = ownProblems(form, typed, thisMonth());
	const fields = { form, typed, change, problems, tried, adding: !item };
	const takingOut = isTakenOutKind(kind);
	const thisYear = yearOf(form.now);
	useFocusOnOpen(NAME_ID);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		const wrong = firstWrong(problems);
		const entry = ownEntry(form, typed);
		if (wrong === undefined && entry) {
			// No choice shown, nothing to link: the item's link, if any, stays as it is.
			onSave(
				entry,
				isShareKind(kind) && linkable ? (loan?.id ?? null) : undefined,
			);
		} else {
			setTried(true);
			document.getElementById(FIELD_IDS[wrong ?? "asAt"])?.focus();
		}
	};

	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{item ? null : (
				<Button
					variant="tertiary"
					aria-label={FORM.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			)}
			<TextField
				id={NAME_ID}
				label={FORM.name}
				description={FORM.nameHelp}
				value={typed.name}
				// Leading spaces don't count towards the limit, typed or pasted, as on Commitments.
				onChange={(name) =>
					change({ name: name.trimStart().slice(0, NAME_MAX) })
				}
				className="max-w-sm"
			/>
			{form.byUnits ? <UnitsFields {...fields} /> : <ValueField {...fields} />}
			{isShareKind(kind) ? (
				<>
					<ShareField {...fields} />
					<LoanField
						{...fields}
						kind={kind}
						loans={loans}
						loan={loan}
						onLoan={setLoanId}
						linkable={linkable}
						fromLink={fromLink}
						month={month}
					/>
				</>
			) : null}
			<AsAtFields
				legend={FORM.asAt}
				help={FORM.asAtHelp}
				monthId={MONTH_ID}
				yearId={YEAR_ID}
				{...typed.asAt}
				years={yearsOffered(form, item).asAt}
				onMonth={(month) => change({ asAt: { ...typed.asAt, month } })}
				onYear={(year) => change({ asAt: { ...typed.asAt, year } })}
				invalid={tried && problems.asAt !== null}
			/>
			{kind === "fd" ? <DepositFields {...fields} /> : null}
			{kind === "asnb" ? (
				<ClassBField
					classB={typed.classB}
					onClassB={(classB) => change({ classB })}
				/>
			) : null}
			{isOwnRateKind(kind) ? (
				<OwnRateField
					kind={kind}
					rate={typed.ownRate}
					onRate={(ownRate) => change({ ownRate })}
					invalid={tried}
					classB={typed.classB}
				/>
			) : null}
			{isPaidInKind(kind) ? (
				<YearAmountField
					id={FIELD_IDS.paid}
					label={FORM.paidIn(thisYear)}
					amount={typed.paid}
					before={
						form.paidBefore &&
						LIST.paidIn(form.paidBefore.year, form.paidBefore.amount)
					}
					helpId={takingOut ? `${FIELD_IDS.taken}-help` : undefined}
					onChange={(paid) => change({ paid })}
					invalid={tried && problems.paid !== null}
				/>
			) : null}
			{takingOut ? (
				<YearAmountField
					id={FIELD_IDS.taken}
					label={FORM.takenOut(thisYear)}
					amount={typed.taken}
					before={
						form.takenBefore &&
						LIST.takenOut(form.takenBefore.year, form.takenBefore.amount)
					}
					onChange={(taken) => change({ taken })}
					invalid={tried && problems.taken !== null}
				/>
			) : null}
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{FORM.save}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{FORM.cancel}
				</Button>
			</div>
			{item ? (
				<div className="border-t border-line-neutral pt-4">
					<InlineConfirm
						question={FORM.removeConfirm(itemName(item.kind, item.name))}
						yes={FORM.remove}
						keep={FORM.removeKeep}
						onYes={() => onRemove(item)}
						trigger={(ask) => (
							<Button
								variant="tertiary"
								className="px-0"
								aria-label={FORM.removeLabel(
									itemName(item.kind, item.name),
									countedValue(item),
								)}
								{...ask}
							>
								{FORM.remove}
							</Button>
						)}
					/>
				</div>
			) : null}
		</form>
	);
}

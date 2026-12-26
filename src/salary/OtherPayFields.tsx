// Other pay under the salary (#567, #569): the list, "Add other pay", and the sheet to add, edit or
// remove one. What the form holds, checks and saves is in ./other-pay-form.ts.

import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { Button as RACButton } from "react-aria-components";
import type { OtherPay, OtherPayKind, Year } from "#/breakdown";
import {
	Button,
	formatRinggit,
	MoneyField,
	Radio,
	RadioGroup,
	TextField,
} from "#/design-system";
import { salaryIdsNamed } from "#/pay-changes/shown";
import { NAME_MAX } from "#/site/device-list";
import { useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import {
	AddSheet,
	PickList,
	PickTileBody,
	pickTile,
	useFocusAfterClose,
	useFocusOnOpen,
} from "#/site/sheet/sheet";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import {
	asksQuestions,
	kindsLeft,
	type OtherPayTyped,
	openingTyped,
	otherPayProblem,
	withPay,
} from "./other-pay-form";
import { OTHER_PAY_ICONS } from "./other-pay-icons";
import { SALARY_WORDS } from "./words";

const ADD_ID = "other-pay-add";
const FULL_ID = "other-pay-full";
export const AMOUNT_ID = "other-pay-amount";
const NAME_ID = "other-pay-name";
/** Where focus goes after the sheet when its element is gone: Add, or the message in its place. */
const FOCUS_FALLBACKS = [ADD_ID, FULL_ID] as const;
const editId = ({ id }: OtherPay) => `other-pay-${id}-edit`;

/** What the sheet shows: nothing, the picker (back from `from`'s form), or a kind's form. */
type Sheet =
	| { at: "closed" }
	| { at: "pick"; from?: OtherPayKind }
	| { at: "form"; kind: OtherPayKind; item?: OtherPay };

export function OtherPayFields({
	items,
	year,
	onChange,
}: {
	items: readonly OtherPay[];
	/** The year shown: its tax-free limits are in the questions' help. */
	year: Year;
	onChange: (items: readonly OtherPay[]) => void;
}) {
	const { OTHER_PAY, otherPayBasis, otherPayName } = useWords(SALARY_WORDS);
	const [sheet, setSheet] = useState<Sheet>({ at: "closed" });
	const setFocusTo = useFocusAfterClose(sheet.at === "closed", FOCUS_FALLBACKS);
	const headingId = useId();
	const left = kindsLeft(items);

	// Another tab removed the pay being edited, or used up the kind being added, or every kind: the
	// sheet closes, so saving never brings one back or adds one too many. An id is used again once
	// it's free, so the kind is compared too.
	const gone =
		sheet.at === "form"
			? sheet.item
				? items.every(
						({ id, kind }) => id !== sheet.item?.id || kind !== sheet.kind,
					)
				: !left.includes(sheet.kind)
			: sheet.at === "pick" && left.length === 0;
	useEffect(() => {
		if (!gone) return;
		setSheet({ at: "closed" });
		setFocusTo(ADD_ID);
	}, [gone, setFocusTo]);

	const close = () => setSheet({ at: "closed" });
	const onRemove = (item: OtherPay) => {
		const at = items.findIndex(({ id }) => id === item.id);
		const near = items[at + 1] ?? items[at - 1];
		onChange(items.filter(({ id }) => id !== item.id));
		close();
		setFocusTo(near ? editId(near) : ADD_ID);
	};
	const title =
		sheet.at === "form"
			? OTHER_PAY.formTitle[sheet.item ? "edit" : "add"](sheet.kind)
			: OTHER_PAY.pickTitle;

	return (
		<div className="flex flex-col gap-3">
			{items.length > 0 ? (
				<section aria-labelledby={headingId} className="flex flex-col gap-2">
					<h3 id={headingId} className="text-body font-semibold">
						{OTHER_PAY.heading}
					</h3>
					<ul className="flex flex-col">
						{items.map((item) => {
							const basis = otherPayBasis(item, year);
							return (
								<li
									key={item.id}
									data-kind={item.kind}
									className="flex flex-wrap items-start justify-between gap-x-3 border-t border-line-neutral py-1 first:border-t-0"
								>
									<div className="flex min-w-0 flex-[1_1_10rem] flex-col items-start">
										<Button
											id={editId(item)}
											variant="tertiary"
											aria-label={OTHER_PAY.edit(item)}
											className="max-w-full min-w-11 justify-start px-0 text-start wrap-anywhere"
											onPress={() =>
												setSheet({ at: "form", kind: item.kind, item })
											}
										>
											{otherPayName(item)}
										</Button>
										{basis ? (
											<span className="text-small text-content-secondary">
												{basis}
											</span>
										) : null}
									</div>
									<span
										className="ms-auto min-w-0 py-2.5 tabular-nums wrap-anywhere"
										data-figure="other-pay-line"
										data-sen={item.amount}
									>
										{formatRinggit(item.amount)}
									</span>
								</li>
							);
						})}
					</ul>
				</section>
			) : null}
			{left.length > 0 ? (
				<Button
					id={ADD_ID}
					variant="secondary"
					className="self-start"
					onPress={() => setSheet({ at: "pick" })}
				>
					{OTHER_PAY.add}
				</Button>
			) : (
				<p
					id={FULL_ID}
					tabIndex={-1}
					className="text-small text-content-secondary outline-none"
				>
					{OTHER_PAY.full}
				</p>
			)}
			<AddSheet
				isOpen={sheet.at !== "closed" && !gone}
				title={title}
				onClose={close}
			>
				{sheet.at === "pick" ? (
					<Picker
						kinds={left}
						from={sheet.from}
						onPick={(kind) => setSheet({ at: "form", kind })}
						onCancel={close}
					/>
				) : sheet.at === "form" ? (
					<OtherPayForm
						key={`${sheet.kind}-${sheet.item?.id ?? "new"}`}
						kind={sheet.kind}
						item={sheet.item}
						year={year}
						onBack={() => setSheet({ at: "pick", from: sheet.kind })}
						onCancel={close}
						onSave={(typed) => {
							const next = withPay(
								items,
								sheet.kind,
								typed,
								sheet.item?.id,
								salaryIdsNamed(),
							);
							onChange(next);
							close();
							setFocusTo(sheet.item ? editId(sheet.item) : ADD_ID);
						}}
						onRemove={onRemove}
					/>
				) : null}
			</AddSheet>
		</div>
	);
}

/** "What do you get every month?": the kinds that can still be added. */
function Picker({
	kinds,
	from,
	onPick,
	onCancel,
}: {
	kinds: readonly OtherPayKind[];
	/** The kind whose form "Back" came from: it takes focus again. */
	from?: OtherPayKind;
	onPick: (kind: OtherPayKind) => void;
	onCancel: () => void;
}) {
	const { OTHER_PAY } = useWords(SALARY_WORDS);
	const baseId = useId();
	return (
		<div className="flex flex-col gap-4 text-content-primary">
			<div className="flex flex-col gap-1">
				<p className="text-body">{OTHER_PAY.pickNote}</p>
				<ToolLinkLine page="pay-changes" sentence={OTHER_PAY.pickBonus} />
			</div>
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
							<PickTileBody icon={OTHER_PAY_ICONS[kind]}>
								<span
									id={`${baseId}-${kind}`}
									className="text-body font-semibold"
								>
									{OTHER_PAY.pickName[kind]}
								</span>
								<span
									id={`${baseId}-${kind}-help`}
									className="text-small text-content-secondary"
								>
									{OTHER_PAY.pickHelp[kind]}
								</span>
							</PickTileBody>
						</RACButton>
					</li>
				))}
			</PickList>
			<Button variant="secondary" className="self-start" onPress={onCancel}>
				{OTHER_PAY.cancel}
			</Button>
		</div>
	);
}

/** A kind's form: the amount, then for an allowance the two questions its payslip answers. */
function OtherPayForm({
	kind,
	item,
	year,
	onBack,
	onCancel,
	onSave,
	onRemove,
}: {
	kind: OtherPayKind;
	/** The pay being edited; none when adding. */
	item?: OtherPay;
	year: Year;
	onBack: () => void;
	onCancel: () => void;
	onSave: (typed: ReturnType<typeof openingTyped>) => void;
	onRemove: (item: OtherPay) => void;
}) {
	const { OTHER_PAY } = useWords(SALARY_WORDS);
	const [typed, setTyped] = useState(() => openingTyped(kind, item));
	const change = (part: Partial<typeof typed>) =>
		setTyped((before) => ({ ...before, ...part }));
	// The error shows once Save is pressed, then follows the field as it's typed in.
	const [tried, setTried] = useState(false);
	const problem = otherPayProblem(typed.amount);
	useFocusOnOpen(AMOUNT_ID);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (problem === null) {
			onSave(typed);
			return;
		}
		setTried(true);
		document.getElementById(AMOUNT_ID)?.focus();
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
					aria-label={OTHER_PAY.back}
					className="-ms-2 min-w-11 self-start px-0 no-underline"
					onPress={onBack}
				>
					<ArrowLeft aria-hidden="true" />
				</Button>
			)}
			<PayFields
				kind={kind}
				typed={typed}
				year={year}
				tried={tried}
				onChange={change}
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="submit">
					{item ? OTHER_PAY.saveEdit : OTHER_PAY.saveAdd}
				</Button>
				<Button variant="secondary" onPress={onCancel}>
					{OTHER_PAY.cancel}
				</Button>
			</div>
			{item ? (
				<div className="border-t border-line-neutral pt-4">
					<InlineConfirm
						question={OTHER_PAY.removeConfirm(item)}
						yes={OTHER_PAY.removeYes}
						keep={OTHER_PAY.removeKeep}
						onYes={() => onRemove(item)}
						trigger={(ask) => (
							<Button
								variant="tertiary"
								className="max-w-full px-0 text-start wrap-anywhere"
								{...ask}
							>
								{OTHER_PAY.remove(item)}
							</Button>
						)}
					/>
				</div>
			) : null}
		</form>
	);
}

/** What's asked about a kind: the amount, an allowance's two questions, and its name if it has one. */
export function PayFields({
	kind,
	typed,
	year,
	tried,
	help = {},
	onChange,
}: {
	kind: OtherPayKind;
	typed: OtherPayTyped;
	year: Year;
	/** Save was pressed, so what's wrong with the amount shows. */
	tried: boolean;
	/** Words for a page where Salary's own don't hold: Pay changes counts a limit by the year. */
	help?: { taxed?: string; name?: string };
	onChange: (part: Partial<OtherPayTyped>) => void;
}) {
	const { OTHER_PAY } = useWords(SALARY_WORDS);
	const problem = otherPayProblem(typed.amount);
	return (
		<>
			<MoneyField
				id={AMOUNT_ID}
				label={OTHER_PAY.amount[kind]}
				description={OTHER_PAY.amountHelp(kind)}
				defaultValue={typed.amount ?? undefined}
				onLiveChange={(amount) => onChange({ amount })}
				onChange={(amount) => onChange({ amount })}
				isInvalid={tried && problem !== null}
				errorMessage={problem === null ? undefined : OTHER_PAY.errors[problem]}
				className="max-w-sm"
			/>
			{asksQuestions(kind) ? (
				<>
					<YesNo
						label={OTHER_PAY.epf}
						help={OTHER_PAY.epfHelp(kind)}
						value={typed.epf}
						onChange={(epf) => onChange({ epf })}
					/>
					<YesNo
						label={OTHER_PAY.taxed}
						help={help.taxed ?? OTHER_PAY.taxedHelp(kind, year)}
						value={typed.taxed}
						onChange={(taxed) => onChange({ taxed })}
					/>
				</>
			) : null}
			{kind === "allowance" ? (
				<TextField
					id={NAME_ID}
					label={OTHER_PAY.name}
					description={help.name ?? OTHER_PAY.nameHelp}
					value={typed.name}
					onChange={(name) =>
						onChange({ name: name.trimStart().slice(0, NAME_MAX) })
					}
					className="max-w-sm"
				/>
			) : null}
		</>
	);
}

function YesNo({
	label,
	help,
	value,
	onChange,
}: {
	label: string;
	help: string;
	value: boolean;
	onChange: (value: boolean) => void;
}) {
	const { OTHER_PAY } = useWords(SALARY_WORDS);
	return (
		<RadioGroup
			label={label}
			description={help}
			variant="compact"
			value={value ? "yes" : "no"}
			onChange={(answer) => onChange(answer === "yes")}
		>
			<Radio value="yes">{OTHER_PAY.yes}</Radio>
			<Radio value="no">{OTHER_PAY.no}</Radio>
		</RadioGroup>
	);
}

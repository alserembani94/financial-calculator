import { type RefObject, useEffect, useId, useRef } from "react";
import type {
	DetailsError,
	MaritalStatus,
	OtherPay,
	Sen,
	Year,
} from "#/breakdown";
import { CHILDREN_MAX } from "#/breakdown";
import {
	AmountRow,
	Button,
	Card,
	InlineAlert,
	MoneyField,
	NumberField,
	Radio,
	RadioGroup,
} from "#/design-system";
import { PREFILL_WORDS } from "#/prefill/words";
import { useWords } from "#/site/page-language";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import { SITE_WORDS } from "#/site/words";
import { isRequiredError, STATUSES } from "./facts";
import { OtherPayFields } from "./OtherPayFields";
import { ClearSavedDetails } from "./shared/ClearSavedDetails";
import type { ErrorTiming } from "./timing";
import type { StatusInput } from "./useSalary";
import { SALARY_WORDS } from "./words";

/**
 * Fixed ids: the screen moves focus to some (§8), and agents and scripts find every field by them.
 * Names are the prefilled-link keys (#209), in English on the Malay pages too.
 */
export const FIELD_ID = {
	salary: "salary",
	age: "age",
	kids: "kids",
	skbbk: "skbbk",
	zakat: "zakat",
	wife: "wife",
	cleared: "cleared",
} as const;

/** Enter in a field counts as leaving it, so its error shows (§4.1). */
function leaveOnEnter(onLeave: () => void) {
	return (event: { key: string }) => {
		if (event.key === "Enter") onLeave();
	};
}

/** Which of a field's errors the moment allows (§4.1). */
function visibleError(
	message: string | undefined,
	errors: DetailsError[],
	timing: ErrorTiming,
	onlyOnLeaving: DetailsError[],
) {
	if (!message || timing === "hidden") return undefined;
	if (timing === "left") return message;
	const waits =
		isRequiredError(errors) || errors.some((e) => onlyOnLeaving.includes(e));
	return waits ? undefined : message;
}

interface Field<T> {
	value: T;
	onChange: (value: T) => void;
}

export interface DetailsCardProps {
	/** Wide screens: always open, with no summary or button (§3). */
	wide: boolean;
	open: boolean;
	/** A field of the form took focus. */
	onUse: () => void;
	/** The card's button: Done when open, Edit details when collapsed. */
	onToggle: () => void;
	/** The collapsed card's line, once there's a breakdown. */
	summary: string | null;
	errors: DetailsError[];
	salary: Field<Sen | null> & { timing: ErrorTiming; onLeave: () => void };
	/** Allowances, overtime and commission, under the salary (#567), and the year shown. */
	otherPay: Field<readonly OtherPay[]> & { year: Year };
	age: Field<number | null> & { timing: ErrorTiming; onLeave: () => void };
	/** "" until chosen: a link said married without saying whether the spouse works (#185). */
	status: Field<StatusInput>;
	childrenCount: Field<number>;
	/** The take-home line under the age field while the form is open on a phone (§3). */
	takeHome: { amount: Sen; usual: boolean; onSee: () => void } | null;
	returnVisit: boolean;
	/** The Details are unsaved ones from a prefilled link: the summary says so (#185). */
	fromLink: boolean;
	/** The 6-month note, with the saved date (§6). */
	ageNote: { savedOn: string; onEditAge: () => void } | null;
	privacy: { blocked: boolean; canClear: boolean; onClear: () => void };
	cleared: boolean;
	/** Focus has left the card, for something outside it (#454). */
	onLeave: () => void;
	cardRef: RefObject<HTMLDivElement | null>;
	/** Changes when the form is cleared, so the fields start afresh. */
	formKey: number;
}

/** The "Your details" card: the form, its summary when collapsed, and the device note. */
export function DetailsCard({
	wide,
	onUse,
	open,
	onToggle,
	summary,
	errors,
	salary,
	otherPay,
	age,
	status,
	childrenCount,
	takeHome,
	returnVisit,
	fromLink,
	ageNote,
	privacy,
	cleared,
	onLeave,
	cardRef,
	formKey,
}: DetailsCardProps) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const { CARD } = useWords(PREFILL_WORDS);
	const {
		ageError,
		DETAILS,
		DEVICE,
		FIELDS,
		PRIVACY,
		STATUS_LABEL,
		salaryError,
		TO_PAY_CHANGES,
	} = useWords(SALARY_WORDS);
	// A line under the options whose name alone can mislead (#447).
	const statusHint = (s: MaritalStatus) =>
		s === "married-spouse-not-working"
			? FIELDS.status.notWorkingHelp
			: s === "divorced-or-widowed"
				? FIELDS.status.divorcedHelp
				: null;
	const headingId = useId();
	const formId = useId();
	// A pointer is pressed somewhere on the page: a blur then comes from the press (QA454-1).
	const pressed = useRef(false);
	useEffect(() => {
		const down = () => {
			pressed.current = true;
		};
		const up = () => {
			pressed.current = false;
		};
		document.addEventListener("pointerdown", down, true);
		document.addEventListener("pointerup", up, true);
		document.addEventListener("pointercancel", up, true);
		return () => {
			document.removeEventListener("pointerdown", down, true);
			document.removeEventListener("pointerup", up, true);
			document.removeEventListener("pointercancel", up, true);
		};
	}, []);
	const showForm = wide || open;
	// Each field's own errors: an empty salary mustn't hold back the age's error.
	const salaryErrors = errors.filter((e) => e.startsWith("salary-"));
	const ageErrors = errors.filter((e) => e.startsWith("age-"));
	const salaryMessage = visibleError(
		salaryError(salaryErrors),
		salaryErrors,
		salary.timing,
		["salary-below-minimum"],
	);
	const ageMessage = visibleError(
		ageError(ageErrors),
		ageErrors,
		age.timing,
		[],
	);
	return (
		<section
			ref={cardRef}
			aria-labelledby={headingId}
			onFocus={(e) => {
				if (document.getElementById(formId)?.contains(e.target)) onUse();
			}}
			onBlur={(e) => {
				if (e.currentTarget.contains(e.relatedTarget)) return;
				if (!pressed.current) {
					onLeave();
					return;
				}
				// Left by a press outside the card: wait until its click has gone through, so what the
				// card's change moves (the footer, on a short page) isn't moved under the pointer
				// between press and release (QA454-1).
				const stop = new AbortController();
				const after = () => {
					stop.abort();
					setTimeout(onLeave, 0);
				};
				for (const type of ["pointerup", "pointercancel"])
					document.addEventListener(type, after, {
						capture: true,
						signal: stop.signal,
					});
			}}
		>
			<Card>
				{cleared ? (
					<div id={FIELD_ID.cleared} tabIndex={-1} className="outline-none">
						<InlineAlert tone="positive" title={DEVICE.cleared} />
					</div>
				) : null}
				{/* At the button's height on phones, so Done appearing doesn't move the form (QA454-2). */}
				<div
					className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${wide ? "" : "min-h-12"}`}
				>
					<h2 id={headingId} className="text-title-sm">
						{DETAILS.heading}
					</h2>
					{!wide && summary !== null ? (
						<Button
							variant="secondary"
							aria-expanded={open}
							aria-controls={open ? formId : undefined}
							onPress={onToggle}
						>
							{open ? DETAILS.done : DETAILS.edit}
						</Button>
					) : null}
				</div>
				{!showForm && summary !== null ? (
					<div className="flex flex-col gap-1">
						<p className="text-body">{summary}</p>
						{fromLink || returnVisit ? (
							<p className="text-small text-content-secondary">
								{fromLink ? CARD.fromLink : DEVICE.returnVisit}
							</p>
						) : null}
						{/* Here too: on a phone the fields it sits under are closed on every later visit (#586). */}
						<ToolLinkLine
							page="pay-changes"
							sentence={TO_PAY_CHANGES}
							className="mt-1"
						/>
					</div>
				) : null}
				{ageNote ? (
					<InlineAlert tone="neutral" title={DETAILS.savedOn(ageNote.savedOn)}>
						<p>{DETAILS.checkAge}</p>
						<Button variant="tertiary" onPress={ageNote.onEditAge}>
							{DETAILS.editAge}
						</Button>
					</InlineAlert>
				) : null}
				{showForm ? (
					<div
						key={formKey}
						id={formId}
						className="flex flex-col gap-(--gap-stack)"
					>
						<MoneyField
							id={FIELD_ID.salary}
							name="gross"
							label={FIELDS.salary.label}
							description={FIELDS.salary.help}
							value={salary.value}
							onLiveChange={salary.onChange}
							onBlur={salary.onLeave}
							onKeyDown={leaveOnEnter(salary.onLeave)}
							isInvalid={salaryMessage !== undefined}
							errorMessage={salaryMessage}
						/>
						<OtherPayFields
							items={otherPay.value}
							year={otherPay.year}
							onChange={otherPay.onChange}
						/>
						<ToolLinkLine page="pay-changes" sentence={TO_PAY_CHANGES} />
						<NumberField
							id={FIELD_ID.age}
							name="age"
							label={FIELDS.age.label}
							description={FIELDS.age.help}
							formatOptions={{ maximumFractionDigits: 0 }}
							minValue={0}
							value={age.value ?? Number.NaN}
							onLiveChange={age.onChange}
							onBlur={age.onLeave}
							onKeyDown={leaveOnEnter(age.onLeave)}
							isInvalid={ageMessage !== undefined}
							errorMessage={ageMessage}
						/>
						{takeHome ? (
							<div className="flex flex-col gap-3">
								<AmountRow
									title={
										takeHome.usual ? DETAILS.takeHomeUsual : DETAILS.takeHome
									}
									amount={takeHome.amount}
								/>
								<Button
									variant="secondary"
									onPress={takeHome.onSee}
									// It moves focus itself (to the breakdown, or to a field to fix). On touch,
									// React Aria would otherwise focus the button after that move (QA-S3-6).
									preventFocusOnPress
									className="self-start"
								>
									{DETAILS.seeBreakdown}
								</Button>
							</div>
						) : null}
						<RadioGroup
							name="status"
							label={FIELDS.status.label}
							value={status.value || null}
							onChange={(v) => status.onChange(v as MaritalStatus)}
						>
							{STATUSES.map((s) => {
								const hint = statusHint(s);
								return (
									<Radio key={s} value={s}>
										{hint ? (
											<span className="flex flex-col">
												<span>{STATUS_LABEL[s]}</span>
												<span className="text-small text-content-secondary">
													{hint}
												</span>
											</span>
										) : (
											STATUS_LABEL[s]
										)}
									</Radio>
								);
							})}
						</RadioGroup>
						{status.value !== "single" ? (
							<NumberField
								id={FIELD_ID.kids}
								name="kids"
								label={FIELDS.children.label}
								description={FIELDS.children.help}
								showStepper
								incrementAriaLabel={CONTROLS.increase(FIELDS.children.label)}
								decrementAriaLabel={CONTROLS.decrease(FIELDS.children.label)}
								minValue={0}
								maxValue={CHILDREN_MAX}
								value={childrenCount.value}
								// The clamped count, on leaving or a press: never the live 21 (§2). Cleared, it
								// keeps the count it had, and the field shows it again.
								onChange={(n) => {
									if (!Number.isNaN(n)) childrenCount.onChange(n);
								}}
							/>
						) : null}
					</div>
				) : null}
				<div className="flex flex-col items-start gap-1 border-t border-line-neutral pt-(--gap-stack)">
					<p className="text-small text-content-secondary">
						{privacy.blocked ? PRIVACY.blocked : PRIVACY.saved}
					</p>
					{privacy.canClear ? (
						<ClearSavedDetails onClear={privacy.onClear} />
					) : null}
				</div>
			</Card>
		</section>
	);
}

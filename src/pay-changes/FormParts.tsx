// What the change sheet's forms share: a month's list, and the buttons and the question at the foot.

import { type FormEvent, type ReactNode, useEffect } from "react";
import { Button, Select, SelectItem } from "#/design-system";
import { useWords } from "#/site/page-language";
import { InlineConfirm } from "#/site/sheet/InlineConfirm";
import type { Month } from "./changes";
import { PAY_CHANGES_WORDS } from "./words";

/** An id no entry has, for a form's own change before it's saved. */
export const NEW_ID = -1;

/** Moves focus to a month's list, by the id of what it's in. */
export const focusMonth = (id: string) =>
	document.querySelector<HTMLElement>(`#${id} button`)?.focus();

/** Focuses a month's list as its form opens, after the sheet has placed its own focus. */
export function useFocusMonthOnOpen(id: string) {
	useEffect(() => {
		const frame = requestAnimationFrame(() => focusMonth(id));
		return () => cancelAnimationFrame(frame);
	}, [id]);
}

export function MonthSelect({
	id,
	label,
	value,
	from = 1,
	description,
	error,
	option,
	children,
	onChange,
}: {
	id: string;
	label: string;
	value: number | null;
	/** The first month offered. */
	from?: Month;
	description?: string;
	/** What's wrong with it, once it should show. */
	error?: string;
	/** A month's words in the list; its name without this. */
	option?: (month: Month) => string;
	/** More options after December. */
	children?: ReactNode;
	onChange: (month: number) => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	return (
		<div id={id} className="max-w-sm">
			<Select
				label={label}
				placeholder={SHEET.choose}
				selectedKey={value === null ? null : String(value)}
				onSelectionChange={(key) => onChange(Number(key))}
				description={description}
				isInvalid={error !== undefined}
				errorMessage={error}
			>
				{Array.from({ length: 13 - from }, (_, i) => i + from).map((month) => (
					<SelectItem key={SHEET.monthName(month)} id={String(month)}>
						{(option ?? SHEET.monthName)(month)}
					</SelectItem>
				))}
				{children}
			</Select>
		</div>
	);
}

/** A form with its Add or Save, Cancel, and for a change already in the list, Remove. */
export function ChangeForm({
	back,
	remove,
	children,
	onSubmit,
	onCancel,
}: {
	back: ReactNode;
	/** For a change being edited: the button, and what it asks first. */
	remove?: { label: string; question: string; onYes: () => void };
	children: ReactNode;
	onSubmit: () => void;
	onCancel: () => void;
}) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const submit = (event: FormEvent) => {
		event.preventDefault();
		onSubmit();
	};
	return (
		<form
			noValidate
			onSubmit={submit}
			className="flex flex-col gap-4 text-content-primary"
		>
			{back}
			{children}
			<div className="flex flex-wrap gap-2">
				<Button type="submit">{remove ? SHEET.saveEdit : SHEET.saveAdd}</Button>
				<Button variant="secondary" onPress={onCancel}>
					{SHEET.cancel}
				</Button>
			</div>
			{remove ? (
				<div className="border-t border-line-neutral pt-4">
					<InlineConfirm
						question={remove.question}
						yes={SHEET.removeYes}
						keep={SHEET.removeKeep}
						onYes={remove.onYes}
						trigger={(ask) => (
							<Button
								variant="tertiary"
								className="max-w-full px-0 text-start"
								{...ask}
							>
								{remove.label}
							</Button>
						)}
					/>
				</div>
			) : null}
		</form>
	);
}

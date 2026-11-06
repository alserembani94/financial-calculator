// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// Mock controls for the showcase. Inline Tailwind classes on purpose: these get
// replaced by real design-system components once the features are settled.

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Radio, RadioGroup } from "#/design-system";
import { icons } from "./brand";

function Field({
	id,
	label,
	helper,
	error,
	children,
}: {
	id: string;
	label: string;
	helper?: string;
	error?: string;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-2">
			<label
				htmlFor={id}
				className="text-body font-medium text-content-primary"
			>
				{label}
			</label>
			{children}
			{error ? (
				<p
					id={`${id}-msg`}
					role="alert"
					className="flex items-start gap-1.5 text-small text-negative"
				>
					{icons.error}
					<span>{error}</span>
				</p>
			) : helper ? (
				<p id={`${id}-msg`} className="text-small text-content-secondary">
					{helper}
				</p>
			) : null}
		</div>
	);
}

const fieldBox =
	"flex h-12 items-center rounded-control border bg-surface-elevated focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring";

/** Formats when you leave the field, never while typing. */
export function MoneyInput({
	label,
	initial = "",
	helper,
	error: forcedError,
}: {
	label: string;
	initial?: string;
	helper?: string;
	error?: string;
}) {
	const id = useId();
	const [value, setValue] = useState(initial);
	const [error, setError] = useState<string | undefined>(forcedError);

	const onBlur = () => {
		const n = Number(value.replace(/,/g, ""));
		if (value.trim() === "" || Number.isNaN(n) || n < 1) {
			setError("Please enter a monthly salary of RM 1 or more.");
			return;
		}
		setError(undefined);
		setValue(
			n.toLocaleString("en-MY", {
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			}),
		);
	};

	return (
		<Field id={id} label={label} helper={helper} error={error}>
			<div
				className={`${fieldBox} ${error ? "border-negative" : "border-interactive-secondary"}`}
			>
				<span
					className="ps-4 pe-2 text-body text-content-secondary"
					aria-hidden="true"
				>
					RM
				</span>
				<input
					id={id}
					inputMode="decimal"
					autoComplete="off"
					value={value}
					placeholder="0.00"
					aria-invalid={error ? true : undefined}
					aria-describedby={error || helper ? `${id}-msg` : undefined}
					onFocus={() => setValue((v) => v.replace(/,/g, ""))}
					onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ""))}
					onBlur={onBlur}
					className="h-full w-full min-w-0 rounded-control bg-transparent pe-4 text-body font-semibold tabular-nums text-content-primary placeholder:font-normal placeholder:text-content-tertiary focus-visible:outline-none"
				/>
			</div>
		</Field>
	);
}

type Theme = "device" | "light" | "dark";

/** "Same as device" follows prefers-color-scheme; the others set data-theme on <html>. */
export function AppearanceControl() {
	const [theme, setTheme] = useState<Theme>(() => {
		try {
			const saved = localStorage.getItem("petawang-theme");
			return saved === "light" || saved === "dark" ? saved : "device";
		} catch {
			return "device";
		}
	});
	useEffect(() => {
		const root = document.documentElement;
		if (theme === "device") root.removeAttribute("data-theme");
		else root.setAttribute("data-theme", theme);
		try {
			localStorage.setItem("petawang-theme", theme);
		} catch {
			// Storage can be blocked; the choice still applies for this visit.
		}
	}, [theme]);
	return (
		<RadioGroup
			aria-label="Appearance"
			variant="segmented"
			value={theme}
			onChange={(v) => setTheme(v as Theme)}
			className="w-full max-w-md"
		>
			<Radio value="device">Same as device</Radio>
			<Radio value="light">Light</Radio>
			<Radio value="dark">Dark</Radio>
		</RadioGroup>
	);
}

/**
 * A term explanation: a popover from 600px, a bottom sheet below it.
 * Supporting detail only; never needed to understand the result.
 */
export function TermHint({
	term,
	children,
}: {
	term: string;
	children: ReactNode;
}) {
	const [open, setOpen] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);
	const close = useRef<HTMLButtonElement>(null);
	const titleId = useId();

	useEffect(() => {
		if (!open) return;
		close.current?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				setOpen(false);
				trigger.current?.focus();
			}
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [open]);

	const dismiss = () => {
		setOpen(false);
		trigger.current?.focus();
	};

	return (
		<span className="relative inline-flex">
			<button
				ref={trigger}
				type="button"
				onClick={() => setOpen(!open)}
				aria-expanded={open}
				className="-m-2 inline-flex min-h-11 items-center gap-1 p-2 text-small font-medium text-interactive-primary underline decoration-dotted underline-offset-4"
			>
				What is {term}?
			</button>
			{open ? (
				<>
					<button
						type="button"
						aria-label="Close"
						tabIndex={-1}
						onClick={dismiss}
						className="fixed inset-0 z-40 bg-scrim sm:bg-transparent"
					/>
					<div
						role="dialog"
						aria-modal="false"
						aria-labelledby={titleId}
						className="fixed inset-x-0 bottom-0 z-50 rounded-t-sheet border border-line-neutral bg-surface-elevated p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-overlay sm:absolute sm:inset-x-auto sm:bottom-auto sm:start-0 sm:top-full sm:mt-2 sm:w-80 sm:rounded-chip sm:p-4"
					>
						<div className="flex items-start justify-between gap-4">
							<h4 id={titleId} className="text-title-sm">
								{term}
							</h4>
							<button
								ref={close}
								type="button"
								onClick={dismiss}
								aria-label="Close"
								className="-m-2 grid size-11 place-items-center rounded-control text-content-secondary hover:bg-surface-neutral"
							>
								{icons.close}
							</button>
						</div>
						<div className="mt-2 text-body text-content-secondary sm:text-small">
							{children}
						</div>
					</div>
				</>
			) : null}
		</span>
	);
}

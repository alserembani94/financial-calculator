// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// Mock controls for the showcase. Inline Tailwind classes on purpose: these get
// replaced by real design-system components once the features are settled.

import {
	type ButtonHTMLAttributes,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { icons } from "./brand";

type ButtonVariant = "primary" | "secondary" | "tertiary";

const buttonBase =
	"inline-flex min-h-11 items-center justify-center gap-2 rounded-control font-semibold transition-colors duration-150 ease-standard disabled:cursor-not-allowed";
const buttonVariants: Record<ButtonVariant, string> = {
	primary:
		"h-12 px-5 bg-interactive-primary text-on-interactive hover:bg-interactive-primary-hover active:bg-interactive-primary-active disabled:bg-surface-neutral disabled:text-content-tertiary",
	secondary:
		"h-12 px-5 border border-interactive-secondary text-interactive-primary hover:bg-interactive-subtle active:bg-interactive-subtle disabled:text-content-tertiary disabled:hover:bg-transparent",
	tertiary:
		"px-1 text-interactive-primary underline underline-offset-4 decoration-1 hover:decoration-2 disabled:text-content-tertiary",
};

export function Button({
	variant = "primary",
	full = false,
	children,
	...rest
}: {
	variant?: ButtonVariant;
	full?: boolean;
	children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
	return (
		<button
			type="button"
			className={`${buttonBase} ${buttonVariants[variant]} ${full ? "w-full" : ""}`}
			{...rest}
		>
			{children}
		</button>
	);
}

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

export function NumberField({
	label,
	initial,
	helper,
}: {
	label: string;
	initial: number;
	helper?: string;
}) {
	const id = useId();
	const [value, setValue] = useState(String(initial));
	return (
		<Field id={id} label={label} helper={helper}>
			<div className={`${fieldBox} border-interactive-secondary`}>
				<input
					id={id}
					inputMode="numeric"
					value={value}
					aria-describedby={helper ? `${id}-msg` : undefined}
					onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
					className="h-full w-full rounded-control bg-transparent px-4 text-body tabular-nums text-content-primary focus-visible:outline-none"
				/>
			</div>
		</Field>
	);
}

export function Select({
	label,
	options,
	helper,
}: {
	label: string;
	options: string[];
	helper?: string;
}) {
	const id = useId();
	return (
		<Field id={id} label={label} helper={helper}>
			<div className={`${fieldBox} relative border-interactive-secondary`}>
				<select
					id={id}
					aria-describedby={helper ? `${id}-msg` : undefined}
					className="h-full w-full appearance-none rounded-control bg-transparent ps-4 pe-11 text-body text-content-primary focus-visible:outline-none"
				>
					{options.map((o) => (
						<option key={o}>{o}</option>
					))}
				</select>
				<span className="pointer-events-none absolute end-3 text-content-secondary">
					{icons.chevron}
				</span>
			</div>
		</Field>
	);
}

export function Stepper({
	label,
	initial = 0,
	max = 20,
}: {
	label: string;
	initial?: number;
	max?: number;
}) {
	const id = useId();
	const [n, setN] = useState(initial);
	const stepButton =
		"grid size-11 place-items-center rounded-control border border-interactive-secondary text-interactive-primary hover:bg-interactive-subtle disabled:text-content-tertiary disabled:hover:bg-transparent";
	return (
		<fieldset className="flex min-w-0 flex-col gap-2">
			<legend id={id} className="mb-2 text-body font-medium">
				{label}
			</legend>
			<div className="flex items-center gap-3">
				<button
					type="button"
					className={stepButton}
					onClick={() => setN(Math.max(0, n - 1))}
					disabled={n === 0}
					aria-label="One fewer"
				>
					{icons.minus}
				</button>
				<output
					className="min-w-8 text-center text-title-sm tabular-nums"
					aria-live="polite"
				>
					{n}
				</output>
				<button
					type="button"
					className={stepButton}
					onClick={() => setN(Math.min(max, n + 1))}
					disabled={n === max}
					aria-label="One more"
				>
					{icons.plus}
				</button>
			</div>
		</fieldset>
	);
}

export function Checkbox({
	label,
	description,
	initial = false,
}: {
	label: string;
	description?: string;
	initial?: boolean;
}) {
	const id = useId();
	const [checked, setChecked] = useState(initial);
	return (
		<div className="flex items-start gap-3">
			<span className="grid size-11 shrink-0 place-items-center -m-2.5">
				<input
					id={id}
					type="checkbox"
					checked={checked}
					onChange={(e) => setChecked(e.target.checked)}
					aria-describedby={description ? `${id}-d` : undefined}
					className="size-5 accent-interactive-primary"
				/>
			</span>
			<span className="flex flex-col gap-0.5">
				<label htmlFor={id} className="text-body text-content-primary">
					{label}
				</label>
				{description ? (
					<span id={`${id}-d`} className="text-small text-content-secondary">
						{description}
					</span>
				) : null}
			</span>
		</div>
	);
}

export function SegmentedControl<T extends string>({
	label,
	options,
	value,
	onChange,
	hideLabel = false,
}: {
	label: string;
	options: { value: T; label: string }[];
	value: T;
	onChange: (v: T) => void;
	hideLabel?: boolean;
}) {
	const name = useId();
	return (
		<fieldset className="flex min-w-0 flex-col gap-2">
			<legend className={hideLabel ? "sr-only" : "mb-2 text-body font-medium"}>
				{label}
			</legend>
			<div className="flex rounded-control bg-surface-neutral p-1">
				{options.map((o) => (
					<label key={o.value} className="relative flex-1">
						<input
							type="radio"
							name={name}
							value={o.value}
							checked={value === o.value}
							onChange={() => onChange(o.value)}
							className="peer sr-only"
						/>
						<span className="flex min-h-11 cursor-pointer items-center justify-center rounded-[9px] px-3 text-center text-small font-semibold text-content-secondary transition-colors duration-150 peer-checked:bg-interactive-primary peer-checked:text-on-interactive peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus-ring">
							{o.label}
						</span>
					</label>
				))}
			</div>
		</fieldset>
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
		<div className="w-full max-w-md">
			<SegmentedControl<Theme>
				label="Appearance"
				hideLabel
				value={theme}
				onChange={setTheme}
				options={[
					{ value: "device", label: "Same as device" },
					{ value: "light", label: "Light" },
					{ value: "dark", label: "Dark" },
				]}
			/>
		</div>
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

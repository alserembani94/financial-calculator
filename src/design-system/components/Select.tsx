import { Check, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import {
	composeRenderProps,
	ListBox,
	ListBoxItem,
	type ListBoxItemProps,
	Button as RACButton,
	Select as RACSelect,
	type SelectProps as RACSelectProps,
	SelectValue,
	type ValidationResult,
} from "react-aria-components";
import { composeTailwindRenderProps, focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { Description, FieldError, Label } from "./Field";
import { Popover } from "./Popover";

const trigger = tv({
	extend: focusRing,
	base: [
		"flex min-h-12 w-full items-center gap-2 rounded-control border border-interactive-secondary bg-surface-elevated py-2.5 ps-4 pe-3 text-start text-body text-content-primary",
		"cursor-default transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:border-content-tertiary",
		"group-data-invalid:border-negative",
		"data-disabled:border-line-neutral data-disabled:bg-surface-neutral data-disabled:text-content-tertiary",
	],
});

const item = tv({
	base: [
		"flex min-h-11 cursor-default items-center gap-2 rounded-chip px-3 py-2 text-body text-content-primary outline-none",
		"data-focused:bg-interactive-subtle data-hovered:bg-interactive-subtle",
		"data-selected:font-semibold",
		"data-disabled:text-content-tertiary",
	],
});

export interface SelectProps<T extends object>
	extends Omit<RACSelectProps<T>, "children"> {
	/**
	 * The visible label. Name the choice: "Marital status". In a list of rows that each have one,
	 * a `VisuallyHidden` part can name the row first, so it reads "Taska: Counts as".
	 */
	label: ReactNode;
	/** One sentence of guidance under the field, read with it by screen readers. */
	description?: string;
	/** Shown while the field is invalid. Say what to do: "Please choose your marital status." */
	errorMessage?: string | ((validation: ValidationResult) => string);
	/** Shown until something is picked, from the site's wording ("Choose one"). */
	placeholder: string;
	/** Options for a dynamic list; pass a render function as `children`. */
	items?: Iterable<T>;
	/** `SelectItem`s, or a function that renders one for each of `items`. */
	children: ReactNode | ((item: T) => ReactNode);
}

/**
 * One choice from a list too long to show at once, opened as a list in a
 * popover. Keyboard: arrows, type-ahead, Enter and Escape.
 *
 * **Use it** for 5 or more options, or where the options are long. **Don't use
 * it** for 2 to 4 short options; use `RadioGroup`, which shows every option
 * without a tap. Don't use it for a yes/no; use `Checkbox` or `Switch`.
 *
 * **Default variant:** there's one. The placeholder (`CONTROLS.choose`, "Choose one") shows
 * until something is picked; long option text wraps rather than truncating.
 *
 * **Good:**
 * ```tsx
 * <Select label="Marital status" placeholder={CONTROLS.choose} defaultSelectedKey="single">
 *   <SelectItem id="single">Single</SelectItem>
 *   <SelectItem id="married-spouse-not-working">Married, spouse not working</SelectItem>
 * </Select>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Select label="Financial year">…two items…</Select>  // two options: RadioGroup
 * ```
 *
 * **States:**
 * - **Hovered** (`data-hovered`): the edge darkens.
 * - **Keyboard focus** (`data-focus-visible`): a 2px sea-teal ring around the trigger.
 * - **Open** (`data-open`): the list shows in a `Popover` at least as wide as the trigger, below it or,
 *   with more room there, above it, never over it; a long list scrolls inside. The chevron flips.
 * - **Option focused or hovered**: a quiet sea-teal fill. **Selected**: bold with a check.
 * - **Invalid** (`isInvalid`, `data-invalid`): the edge turns `negative` and `errorMessage` shows below, with an icon.
 * - **Disabled** (`isDisabled`, `data-disabled`): filled, muted and not focusable.
 *
 * Takes every React Aria `Select` prop (`selectedKey`, `defaultSelectedKey`,
 * `onSelectionChange`, `isRequired`, …). `className` adds to the
 * outer wrapper's styles.
 */
export function Select<T extends object>({
	label,
	description,
	errorMessage,
	items,
	children,
	className,
	placeholder,
	...props
}: SelectProps<T>) {
	return (
		<RACSelect
			{...props}
			placeholder={placeholder}
			className={composeTailwindRenderProps(
				className,
				"group flex flex-col gap-2",
			)}
		>
			<Label>{label}</Label>
			<RACButton className={trigger()}>
				<SelectValue className="min-w-0 flex-1 data-placeholder:text-content-tertiary" />
				<ChevronDown
					aria-hidden="true"
					className="size-5 shrink-0 text-content-secondary transition-transform duration-(--motion-micro) group-data-open:rotate-180 motion-reduce:transition-none"
				/>
			</RACButton>
			{description ? <Description>{description}</Description> : null}
			<FieldError>{errorMessage}</FieldError>
			{/* The list scrolls inside the popover, which React Aria holds to the room above or below
			    the button (it flips to the side with more), so at large text the list never runs past
			    the popover over the page, or over its own button, where a mouse's release would pick an
			    option (QA221-1). */}
			<Popover className="flex min-w-(--trigger-width) flex-col">
				<ListBox
					items={items}
					className="max-h-80 min-h-0 overflow-auto p-1 outline-none"
				>
					{children}
				</ListBox>
			</Popover>
		</RACSelect>
	);
}

export interface SelectItemProps extends ListBoxItemProps {
	/** The option's text. Also used for type-ahead, unless `textValue` is set. */
	children: ReactNode;
}

/**
 * One option in a `Select`. Give it an `id`; that's the value
 * `onSelectionChange` reports.
 *
 * **States:** focused or hovered (quiet sea-teal fill), selected (bold, with a
 * check), disabled (`isDisabled`, muted).
 */
export function SelectItem({ className, children, ...props }: SelectItemProps) {
	return (
		<ListBoxItem
			{...props}
			textValue={
				props.textValue ?? (typeof children === "string" ? children : undefined)
			}
			className={composeTailwindRenderProps(className, item())}
		>
			{composeRenderProps(children, (children, { isSelected }) => (
				<>
					<span className="min-w-0 flex-1">{children}</span>
					{isSelected ? (
						<Check
							aria-hidden="true"
							className="size-5 shrink-0 text-interactive-primary"
						/>
					) : null}
				</>
			))}
		</ListBoxItem>
	);
}

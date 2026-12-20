import { Check, Ellipsis, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
	Header,
	type Key,
	Button as RACButton,
	Menu as RACMenu,
	MenuItem as RACMenuItem,
	type MenuItemProps as RACMenuItemProps,
	MenuSection as RACMenuSection,
	MenuTrigger as RACMenuTrigger,
	type Selection,
	Separator,
} from "react-aria-components";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { Popover } from "./Popover";

const menu = tv({
	slots: {
		// 44px square at least (WCAG 2.2 SC 2.5.8), on its own surface so it reads over any tile.
		trigger: [
			"grid size-11 shrink-0 cursor-default place-items-center rounded-control border border-line-neutral bg-surface-elevated text-content-primary",
			"transition-colors duration-(--motion-hover) ease-standard",
			"data-hovered:bg-interactive-subtle data-pressed:bg-interactive-subtle",
		],
		// 14rem wide at least, but never wider than the screen less 1rem each side: at 320px with
		// 200% text, 14rem is 448px (QA424-2, WCAG 1.4.10). Labels wrap in what's left.
		list: "max-h-[inherit] max-w-[calc(100vw-2rem)] min-w-[min(14rem,calc(100vw-2rem))] overflow-auto p-1 outline-none",
		header: "px-3 pt-2 pb-1 text-small font-semibold text-content-secondary",
		separator: "mx-1 my-1 border-t border-line-neutral",
		item: [
			"flex min-h-11 cursor-default items-center gap-3 rounded-chip px-3 py-2 text-body text-content-primary outline-none",
			"data-focused:bg-interactive-subtle data-hovered:bg-interactive-subtle",
			"data-focus-visible:outline-2 data-focus-visible:outline-solid data-focus-visible:-outline-offset-2 data-focus-visible:outline-focus-ring",
			"data-disabled:text-content-tertiary",
		],
		icon: "grid w-7 shrink-0 place-items-center text-content-secondary [&_svg]:size-[18px]",
		label: "min-w-0 flex-1 wrap-break-word",
		tick: "size-[18px] shrink-0 text-interactive-primary",
	},
});

export interface MenuProps {
	/** The button's accessible name, since it shows only an icon: "Options for Net worth". */
	label: string;
	/** The button's icon. @default Ellipsis (⋯) */
	icon?: LucideIcon;
	/** Where the list opens, from the button. @default "bottom end" */
	placement?: "bottom end" | "top end" | "bottom start" | "top start";
	/** `MenuSection`s (or `MenuItem`s), with `MenuSeparator`s between sections. */
	children: ReactNode;
	/** Adds to the button's styles. */
	className?: string;
	/** Data attributes for the button, for tests: `{ "data-tile-menu": "networth" }`. */
	data?: Record<`data-${string}`, string>;
}

/**
 * A button that opens a short list of actions on one thing: an icon-only button (⋯ by default), at
 * least 44px square, and a React Aria `Menu` in a `Popover`, with sections, a heading per section,
 * and single-selection items that show a tick.
 *
 * **Use it** for a few actions on one object (a tile's Move earlier, sizes and Hide). **Don't use
 * it** for going to pages (use `NavMenu`), for choosing a value in a form (use `Select` or
 * `RadioGroup`), or for the only way to reach an action that's needed to use the page.
 *
 * **Default variant:** there's one.
 *
 * **Good:**
 * ```tsx
 * <Menu label="Options for Net worth">
 *   <MenuSection>
 *     <MenuItem id="earlier" icon={<ArrowLeft />} onAction={earlier}>Move earlier</MenuItem>
 *   </MenuSection>
 *   <MenuSeparator />
 *   <MenuSection title="Size" selectedKey="1x1" onSelect={resize}>
 *     <MenuItem id="1x1">Small</MenuItem>
 *     <MenuItem id="2x1">Wide</MenuItem>
 *   </MenuSection>
 * </Menu>
 * ```
 *
 * **Bad:** a menu of one item, or one that hides the page's main action.
 *
 * **Accessibility:** a `menu` button with `aria-haspopup`; the arrow keys move in the list, Enter
 * or Space chooses, Escape closes and puts focus back on the button. A selectable section is a
 * group with its heading as its name, and the chosen item is checked (`menuitemradio`), with a tick
 * that never stands for it alone. The button's name is `label`.
 *
 * **States:** hovered and focused items get the subtle fill; keyboard focus also draws the ring;
 * disabled items are tertiary ink and can't be chosen.
 */
export function Menu({
	label,
	icon: Icon = Ellipsis,
	placement = "bottom end",
	children,
	className,
	data,
}: MenuProps) {
	const s = menu();
	return (
		<RACMenuTrigger>
			<RACButton
				{...data}
				aria-label={label}
				className={focusRing({ class: s.trigger({ class: className }) })}
			>
				<Icon aria-hidden="true" size={20} />
			</RACButton>
			<Popover placement={placement}>
				<RACMenu className={s.list()}>{children}</RACMenu>
			</Popover>
		</RACMenuTrigger>
	);
}

export interface MenuSectionProps {
	/** A heading shown over the section, and its name for screen readers. */
	title?: string;
	/**
	 * For a section where one item is chosen (a size): the chosen item's `id`. Its item is checked,
	 * with a tick. Choosing the chosen one again changes nothing.
	 */
	selectedKey?: Key;
	/** Called with an item's `id` when a different one is chosen in a selectable section. */
	onSelect?: (key: Key) => void;
	children: ReactNode;
}

/** A group of items in a `Menu`, with an optional heading; one chosen at a time when selectable. */
export function MenuSection({
	title,
	selectedKey,
	onSelect,
	children,
}: MenuSectionProps) {
	const s = menu();
	const selectable = selectedKey !== undefined;
	return (
		<RACMenuSection
			aria-label={title}
			selectionMode={selectable ? "single" : undefined}
			disallowEmptySelection={selectable}
			selectedKeys={selectable ? [selectedKey] : undefined}
			onSelectionChange={
				selectable
					? (keys: Selection) => {
							if (keys === "all") return;
							const [key] = [...keys];
							if (key !== undefined && key !== selectedKey) onSelect?.(key);
						}
					: undefined
			}
		>
			{title ? <Header className={s.header()}>{title}</Header> : null}
			{children}
		</RACMenuSection>
	);
}

/** A line between a `Menu`'s sections. */
export function MenuSeparator() {
	return <Separator className={menu().separator()} />;
}

export interface MenuItemProps
	extends Pick<RACMenuItemProps, "id" | "isDisabled" | "onAction"> {
	/** The item's words. */
	children: string;
	/** A Lucide icon element, or a small picture (a size's shape), before the words. Decorative. */
	icon?: ReactNode;
	/** Data attributes, for tests. */
	data?: Record<`data-${string}`, string>;
}

/** One action in a `Menu`. In a selectable `MenuSection` it shows a tick when it's the chosen one. */
export function MenuItem({ children, icon, data, ...props }: MenuItemProps) {
	const s = menu();
	return (
		<RACMenuItem {...props} {...data} textValue={children} className={s.item()}>
			{({ isSelected }) => (
				<>
					{icon ? (
						<span aria-hidden="true" className={s.icon()}>
							{icon}
						</span>
					) : null}
					<span className={s.label()}>{children}</span>
					{isSelected ? (
						<Check aria-hidden="true" className={s.tick()} />
					) : null}
				</>
			)}
		</RACMenuItem>
	);
}

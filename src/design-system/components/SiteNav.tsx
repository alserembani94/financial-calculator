// PROTOTYPE (#119), throwaway quality but shaped like a real component: the site's main navigation,
// where an item can have subpages. Not exported from the design system's index yet.
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
	Menu,
	MenuItem,
	MenuTrigger,
	Button as RACButton,
	Link as RACLink,
} from "react-aria-components";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { Icon } from "./Icon";
import { Popover } from "./Popover";

const item = tv({
	extend: focusRing,
	base: [
		"inline-flex min-h-11 items-center gap-1 rounded-control px-2.5 text-small font-semibold whitespace-nowrap",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-hovered:text-content-primary",
		"[&_svg]:size-4",
	],
	variants: {
		isCurrent: {
			true: "text-interactive-primary underline decoration-2 underline-offset-8",
			false: "text-content-secondary",
		},
	},
});

const menuItem = tv({
	extend: focusRing,
	base: [
		"flex cursor-default items-start gap-3 rounded-control px-3 py-2.5 outline-none",
		"data-focused:bg-surface-neutral data-hovered:bg-surface-neutral",
	],
	variants: {
		isCurrent: { true: "bg-interactive-subtle", false: "" },
	},
});

export interface SiteNavProps {
	/** The navigation's name for screen readers, from the site's wording ("Pages"). */
	"aria-label": string;
	/** `NavItem`s and `NavMenu`s, in order. */
	children: ReactNode;
	className?: string;
}

/**
 * The site's main navigation, shown in the header from laptop width (on phones the same pages sit
 * in the header's menu). A row of `NavItem`s (a page) and `NavMenu`s (a group of subpages that
 * opens a dropdown listing them). The current page is marked: underlined in the row, and, when it
 * is a subpage, its group's trigger is underlined too and the page is ticked in the dropdown.
 *
 * **Use it** once, in the page header. **Don't** nest a `NavMenu` in a `NavMenu`: one level of
 * subpages only. A group's trigger only opens its list; it isn't a page of its own.
 *
 * ```tsx
 * <SiteNav aria-label="Pages">
 *   <NavItem href="/salary" isCurrent>Salary</NavItem>
 *   <NavMenu label="How deductions work" currentLabel="(this page)" currentId="epf"
 *     items={[{ id: "epf", href: "/epf", label: "EPF", description: "Retirement savings" }, …]} />
 *   <NavItem href="/about">About</NavItem>
 * </SiteNav>
 * ```
 */
export function SiteNav({
	"aria-label": ariaLabel,
	children,
	className,
}: SiteNavProps) {
	return (
		<nav aria-label={ariaLabel} className={className}>
			<ul className="flex items-center gap-1">{children}</ul>
		</nav>
	);
}

export interface NavItemProps {
	href: string;
	/** Marks this as the page now shown (`aria-current="page"`). */
	isCurrent?: boolean;
	children: ReactNode;
}

/** A page in `SiteNav`: a link. */
export function NavItem({ href, isCurrent = false, children }: NavItemProps) {
	return (
		<li>
			<RACLink
				href={href}
				aria-current={isCurrent ? "page" : undefined}
				className={item({ isCurrent })}
			>
				{children}
			</RACLink>
		</li>
	);
}

export interface NavMenuItem {
	/** Unique within the menu; compared with `currentId`. */
	id: string;
	href: string;
	/** The page's name: "EPF". */
	label: string;
	/** One line on what the page explains. */
	description?: string;
	icon?: LucideIcon;
}

export interface NavMenuProps {
	/** The group's name, on its trigger: "How deductions work". */
	label: string;
	/** The subpages, in order. */
	items: readonly NavMenuItem[];
	/** The id of the subpage now shown, if it's one of these. */
	currentId?: string;
	/**
	 * Read after the current subpage's name, from the site's wording ("(this page)"). A menu item
	 * can't carry `aria-current`, so the mark is words for screen readers and a tick for the eye.
	 */
	currentLabel: string;
}

/**
 * A group of subpages in `SiteNav`: a button that opens a dropdown listing them, each with its
 * line. A React Aria `Menu` of links: arrow keys move between them, Enter follows one, Escape
 * closes it and returns focus to the trigger, and typing a name's first letters jumps to it.
 */
export function NavMenu({
	label,
	items,
	currentId,
	currentLabel,
}: NavMenuProps) {
	const isCurrent = items.some((i) => i.id === currentId);
	return (
		<li>
			<MenuTrigger>
				<RACButton className={item({ isCurrent, class: "group" })}>
					{label}
					<ChevronDown
						aria-hidden="true"
						className="transition-transform duration-(--motion-hover) group-aria-expanded:rotate-180"
					/>
				</RACButton>
				<Popover placement="bottom start" className="w-88">
					<Menu aria-label={label} className="flex flex-col p-2 outline-none">
						{items.map((i) => {
							const current = i.id === currentId;
							return (
								<MenuItem
									key={i.id}
									id={i.id}
									href={i.href}
									textValue={i.label}
									className={menuItem({ isCurrent: current })}
								>
									{i.icon ? (
										<Icon
											icon={i.icon}
											className="mt-0.5 text-content-secondary"
										/>
									) : null}
									<span className="flex min-w-0 flex-1 flex-col">
										<span className="text-body font-semibold text-content-primary">
											{i.label}
											{current ? (
												<span className="sr-only"> {currentLabel}</span>
											) : null}
										</span>
										{i.description ? (
											<span className="text-small text-content-secondary">
												{i.description}
											</span>
										) : null}
									</span>
									{current ? (
										<Icon
											icon={Check}
											className="mt-0.5 text-interactive-primary"
										/>
									) : null}
								</MenuItem>
							);
						})}
					</Menu>
				</Popover>
			</MenuTrigger>
		</li>
	);
}

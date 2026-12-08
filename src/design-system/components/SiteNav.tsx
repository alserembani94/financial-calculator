import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import {
	type KeyboardEvent,
	type ReactNode,
	useId,
	useRef,
	useState,
} from "react";
import {
	Menu,
	MenuItem,
	MenuTrigger,
	Button as RACButton,
	Link as RACLink,
	Text,
} from "react-aria-components";
import { flushSync } from "react-dom";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { Icon } from "./Icon";
import { Popover } from "./Popover";

const navLink = /* @__PURE__ */ tv({
	extend: focusRing,
	base: [
		"inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-control px-2.5 text-small font-semibold whitespace-nowrap",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-hovered:text-content-primary data-pressed:bg-surface-neutral",
	],
	variants: {
		isCurrent: {
			true: "text-interactive-primary underline decoration-2 underline-offset-8",
			false: "text-content-secondary",
		},
	},
});

const navList = /* @__PURE__ */ tv({ base: "flex items-center gap-1" });

const menuEntry = /* @__PURE__ */ tv({
	base: [
		"flex cursor-pointer items-start gap-3 rounded-control px-3 py-2.5 outline-none",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-focused:bg-surface-neutral",
		"data-focus-visible:outline-2 data-focus-visible:outline-solid data-focus-visible:-outline-offset-2 data-focus-visible:outline-focus-ring",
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
	/**
	 * Adds to the `<nav>` landmark's styles, such as `hidden lg:block` to drop the whole landmark
	 * (not just its links) where the `Drawer` takes over. The row's own layout stays on the list.
	 */
	className?: string;
}

/**
 * The site's main navigation: a row of `NavItem`s (a page) and `NavMenu`s (a group of subpages
 * that opens a dropdown listing them), in a `<nav>` landmark named by `aria-label`. The page now
 * shown is marked, in colour, with an underline and for screen readers; when it's a subpage, its
 * group's trigger is underlined too and the page is ticked in the dropdown.
 *
 * **Use it** once, in the page header, where there's room for every item in one row. **Don't**
 * put actions in it (a `Button` sits beside it, not in it), and don't nest a `NavMenu` in a
 * `NavMenu`: one level of subpages only. On a narrow screen the same pages go in a `Drawer`.
 *
 * **Default variant:** there's one: a row of small semibold links.
 *
 * **Good:**
 * ```tsx
 * <SiteNav aria-label={NAV.name}>
 *   <NavItem href="/salary" isCurrent>{NAV.salary}</NavItem>
 *   <NavMenu label={NAV.deductions} currentLabel={NAV.thisPage} currentId="epf"
 *     hasCurrentLabel={NAV.hasThisPage}
 *     items={[{ id: "epf", href: "/epf", label: "EPF", description: NAV.epfLine }]} />
 * </SiteNav>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <SiteNav aria-label="Pages"><Button onPress={save}>Save</Button></SiteNav>  // an action isn't a page
 * ```
 *
 * **States:** see `NavItem` and `NavMenu`.
 */
export function SiteNav({
	"aria-label": ariaLabel,
	children,
	className,
}: SiteNavProps) {
	return (
		<nav aria-label={ariaLabel} className={className}>
			<ul className={navList()}>{children}</ul>
		</nav>
	);
}

/** A page in Petawang: a path from the site's root, such as "/salary". Never another site. */
export type SitePath = `/${string}`;

export interface NavItemProps {
	/** Where it goes: a page in Petawang, such as "/salary". Typed so an off-site address won't compile. */
	href: SitePath;
	/**
	 * Marks this as the page now shown: underlined, in sea-teal, and `aria-current="page"` for
	 * screen readers.
	 * @default false
	 */
	isCurrent?: boolean;
	/** The page's name: "Salary". */
	children: ReactNode;
}

/**
 * A page in `SiteNav`: a link, one list item.
 *
 * **Use it** for a page of its own. **Don't use it** for a group of subpages (use `NavMenu`) or
 * for a page on another site.
 *
 * **Good:** `<NavItem href="/map" isCurrent={page === "map"}>{NAV.map}</NavItem>`
 *
 * **Bad:** `<NavItem href="/salary#edit">Edit details</NavItem>`: an action, not a page.
 *
 * **States:**
 * - **Current** (`isCurrent`): sea-teal, underlined, `aria-current="page"`.
 * - **Hovered** and **pressed** (`data-hovered`, `data-pressed`): a neutral fill.
 * - **Keyboard focus** (`data-focus-visible`): a 2px ring with a 2px gap.
 */
export function NavItem({ href, isCurrent = false, children }: NavItemProps) {
	return (
		<li>
			<RACLink
				href={href}
				aria-current={isCurrent ? "page" : undefined}
				className={navLink({ isCurrent })}
			>
				{children}
			</RACLink>
		</li>
	);
}

/** One subpage in a `NavMenu`. */
export interface NavMenuEntry {
	/** Unique within the menu; `currentId` names the current one by it. */
	id: string;
	/** Where it goes: a page in Petawang, such as "/epf". */
	href: SitePath;
	/** The page's name: "EPF". Typing its first letters in the open menu moves to it. */
	label: string;
	/** One line on what the page explains, under its name. */
	description?: string;
	/** A Lucide icon before the name. Decoration only: the name says what it is. */
	icon?: LucideIcon;
}

export interface NavMenuProps {
	/** The group's name, on its trigger, which also names the menu: "How deductions work". */
	label: string;
	/** The subpages, in order. */
	items: readonly NavMenuEntry[];
	/** The `id` of the subpage now shown, when it's one of these. */
	currentId?: string;
	/**
	 * Read after the current subpage's name, from the site's wording ("(this page)"). Screen
	 * readers read it as part of the item's name, so the mark doesn't rest on the tick's look.
	 */
	currentLabel: string;
	/**
	 * Read after the trigger's name while the current page is one of these, from the site's
	 * wording ("This page is in this list"), as its description: the closed trigger's underline
	 * says so only by its look.
	 */
	hasCurrentLabel: string;
}

/**
 * A group of subpages in `SiteNav`: a button that opens a dropdown (a React Aria `Menu` of links)
 * listing them, each with an optional icon and one line (the item's name is the page's name; the
 * line is its description). Arrow keys move between them, Enter
 * follows one, typing a name's first letters jumps to it, and Escape or a click outside closes
 * the list and returns focus to the button. Tab and Shift+Tab close it and move on from the
 * button. While it's open the rest of the page is inert, as with any modal popover.
 *
 * **Use it** for pages that belong together and are secondary to the main ones, such as the
 * explanations of each deduction. **Don't use it** for one page (use `NavItem`), for actions, or
 * for more than about six subpages.
 *
 * **Good:**
 * ```tsx
 * <NavMenu label={NAV.deductions} currentLabel={NAV.thisPage} currentId={page}
 *   hasCurrentLabel={NAV.hasThisPage}
 *   items={[{ id: "epf", href: "/epf", label: "EPF", description: NAV.epfLine, icon: PiggyBank }]} />
 * ```
 *
 * **Bad:** `<NavMenu label="More" items={[...everyPage]} />`: a list of everything hides the pages.
 *
 * **States:**
 * - **Current** (a subpage's `id` is `currentId`): the trigger is sea-teal and underlined, and has
 *   `hasCurrentLabel` as its description; in the list the subpage has a sea-teal tint and a tick,
 *   and `currentLabel` after its name.
 * - **Open** (`aria-expanded`): the chevron turns over (it only swaps, with less motion).
 * - **Hovered**, **focused** (`data-hovered`, `data-focused`): a neutral fill; keyboard focus also
 *   draws a 2px ring, on the trigger outside it and on an item inside it.
 */
export function NavMenu({
	label,
	items,
	currentId,
	currentLabel,
	hasCurrentLabel,
}: NavMenuProps) {
	const hasCurrent = items.some((entry) => entry.id === currentId);
	const noteId = useId();
	const triggerRef = useRef<HTMLButtonElement>(null);
	const [isOpen, setOpen] = useState(false);
	/**
	 * Tab and Shift+Tab in the open list close it and move on from its trigger, to the next stop or
	 * the one before, as the menu button pattern has it (WAI-ARIA APG; QA121-1, RE121-1). Caught on
	 * the way down, before React Aria's handlers, which would keep focus in the list. The list
	 * closes at once (`flushSync`), so the page is no longer inert, and focus goes to the trigger;
	 * the key's default isn't prevented, so the browser's Tab then moves on from there.
	 */
	const leaveOnTab = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.key !== "Tab" || e.altKey || e.ctrlKey || e.metaKey) return;
		e.stopPropagation();
		flushSync(() => setOpen(false));
		triggerRef.current?.focus();
	};
	return (
		<li>
			{/* Hidden, yet still the trigger's description: `aria-describedby` reads hidden text. */}
			{hasCurrent ? (
				<span id={noteId} hidden>
					{hasCurrentLabel}
				</span>
			) : null}
			<MenuTrigger isOpen={isOpen} onOpenChange={setOpen}>
				<RACButton
					ref={triggerRef}
					data-current={hasCurrent || undefined}
					aria-describedby={hasCurrent ? noteId : undefined}
					className={navLink({ isCurrent: hasCurrent, class: "group" })}
				>
					{label}
					<ChevronDown
						aria-hidden="true"
						strokeWidth={1.5}
						className="size-4 shrink-0 group-aria-expanded:rotate-180 motion-safe:transition-transform motion-safe:duration-(--motion-hover) motion-safe:ease-standard"
					/>
				</RACButton>
				<Popover placement="bottom start" className="w-88 max-w-full">
					{/* Only listens for Tab, which the list's own handlers would otherwise keep. */}
					<div onKeyDownCapture={leaveOnTab}>
						<Menu className="flex flex-col p-2 outline-none">
							{items.map((entry) => {
								const isCurrent = entry.id === currentId;
								return (
									<MenuItem
										key={entry.id}
										id={entry.id}
										href={entry.href}
										textValue={entry.label}
										data-current={isCurrent || undefined}
										className={menuEntry({ isCurrent })}
									>
										{entry.icon ? (
											<Icon
												icon={entry.icon}
												className="mt-0.5 text-content-secondary"
											/>
										) : null}
										<span className="flex min-w-0 flex-1 flex-col">
											<Text
												slot="label"
												className="text-body font-semibold text-content-primary"
											>
												{entry.label}
												{isCurrent ? (
													<span className="sr-only">{` ${currentLabel}`}</span>
												) : null}
											</Text>
											{entry.description ? (
												<Text
													slot="description"
													className="text-small text-content-secondary"
												>
													{entry.description}
												</Text>
											) : null}
										</span>
										{isCurrent ? (
											<Icon
												icon={Check}
												className="mt-0.5 text-interactive-primary"
											/>
										) : null}
									</MenuItem>
								);
							})}
						</Menu>
					</div>
				</Popover>
			</MenuTrigger>
		</li>
	);
}

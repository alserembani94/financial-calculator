import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import {
	type ContextType,
	createContext,
	type Dispatch,
	type KeyboardEvent,
	type PointerEvent,
	type ReactNode,
	type RefObject,
	type SetStateAction,
	useCallback,
	useContext,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	Menu,
	MenuItem,
	MenuSection,
	MenuStateContext,
	MenuTrigger,
	type PressEvent,
	Button as RACButton,
	Header as RACHeader,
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

/**
 * A `NavMenu`'s list (#164): its width; a fade and an 8px slide down in over `--motion-dropdown`,
 * and a fade and a lift out over `--motion-dropdown-exit`, the movement only with full motion; and
 * a hoverable area, an invisible `::before` under the panel's content, over the 8px gap above it
 * and 16px round its other sides, so a mouse on its way to a page doesn't close it. A list on its
 * way out takes no pointer: a mouse passing over a closing panel mustn't count as being on it
 * (the taller More panel of #321 still covered the spot a mouse left Tools for, and closed Tools
 * early).
 */
const dropdown = /* @__PURE__ */ tv({
	base: [
		"max-w-full",
		"transition duration-(--motion-dropdown) ease-standard",
		"data-exiting:duration-(--motion-dropdown-exit) data-exiting:ease-exit",
		"data-exiting:pointer-events-none",
		"motion-safe:data-entering:-translate-y-2 motion-safe:data-exiting:-translate-y-2",
		"before:absolute before:-inset-x-4 before:-top-2 before:-bottom-4 before:-z-10",
	],
	variants: {
		// A wide list takes its width from the row it spans, set as a style when it opens (#216).
		wide: { true: "", false: "w-88" },
	},
});

/** A wide list's columns, one per section (#216); four at most. */
const sectionColumns = [
	"grid-cols-1",
	"grid-cols-2",
	"grid-cols-3",
	"grid-cols-4",
] as const;

/** How many cards a row holds (#586). Down and Up step by it, so it matches `cardRow`'s columns. */
const CARDS_A_ROW = 3;

/** A list of cards (#324), in rows of three (#586), so a card keeps its width as more join it. */
const cardRow = "grid grid-cols-3 gap-3 p-3 outline-none";

const menuEntry = /* @__PURE__ */ tv({
	base: [
		"flex cursor-pointer items-start gap-3 px-3 py-2.5 outline-none",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-focused:bg-surface-neutral",
		"data-focus-visible:outline-2 data-focus-visible:outline-solid data-focus-visible:-outline-offset-2 data-focus-visible:outline-focus-ring",
	],
	variants: {
		isCurrent: { true: "bg-interactive-subtle", false: "" },
		// A card (#324): bordered, as the drawer's tiles, its border sea-teal when it's current.
		isCard: { true: "rounded-card border p-3", false: "rounded-control" },
	},
	compoundVariants: [
		{
			isCard: true,
			isCurrent: true,
			class: "border-interactive-primary",
		},
		{ isCard: true, isCurrent: false, class: "border-line-neutral" },
	],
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
	/**
	 * The element a `wide` `NavMenu`'s list spans: the header's row. The list takes the width of
	 * its content box (inside its padding) and lines up with its left edge (#216). Without it, the
	 * landmark itself.
	 */
	spanRef?: RefObject<HTMLElement | null>;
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
 * Its `NavMenu`s share one open list: opening one closes another, and with one open the mouse
 * opens the next at once (#164). Their lists are rendered at the landmark's end.
 *
 * **Default variant:** there's one: a row of small semibold links.
 *
 * **Good:**
 * ```tsx
 * <SiteNav aria-label={NAV.name}>
 *   <NavItem href="/salary" isCurrent>{NAV.salary}</NavItem>
 *   <NavMenu label={NAV.more} currentLabel={NAV.thisPage} currentId="epf"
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
	spanRef,
}: SiteNavProps) {
	const openGroup = useState<OpenGroup>(null);
	const [lists, setLists] = useState<HTMLDivElement | null>(null);
	const navRef = useRef<HTMLElement>(null);
	return (
		<nav ref={navRef} aria-label={ariaLabel} className={className}>
			<OpenGroupContext value={openGroup}>
				<ListsContext value={lists}>
					<SpanContext value={spanRef ?? navRef}>
						<ul className={navList()}>{children}</ul>
					</SpanContext>
				</ListsContext>
			</OpenGroupContext>
			{/* Where the open group's list is rendered: in the landmark, after every item, so Tab
			    from a button moves on to the next item, not into a list the mouse opened. */}
			<div ref={setLists} />
		</nav>
	);
}

/** What a `wide` `NavMenu`'s list spans (`SiteNav`'s `spanRef`, or the landmark); outside one, nothing. */
const SpanContext = createContext<RefObject<HTMLElement | null> | null>(null);

/** The element a `SiteNav`'s `NavMenu`s render their lists into; outside one, the page's end. */
const ListsContext = createContext<HTMLDivElement | null>(null);

/** The `NavMenu` now open in a `SiteNav`, by its id, and whether only the mouse holds it open. */
type OpenGroup = { id: string; byHover: boolean } | null;

/**
 * The open group, shared by a `SiteNav`'s `NavMenu`s: one opening closes another, and with one
 * open the mouse opens the next at once (#164). A `NavMenu` outside a `SiteNav` keeps its own.
 */
const OpenGroupContext = createContext<
	[OpenGroup, Dispatch<SetStateAction<OpenGroup>>] | null
>(null);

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
	/**
	 * The heading of the section this page is listed under: "Guides: Deductions" (#216). Entries
	 * with the same heading are listed together, in the order the first of them comes.
	 */
	section?: string;
}

export interface NavMenuProps {
	/** The group's name, on its trigger, which also names the menu: "Deductions". Keep it short: the header is one row. */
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
	/**
	 * Lists the sections side by side, one column each, in a list as wide as the `SiteNav`'s
	 * `spanRef` (the header's row) and lined up with it, rather than under the button (#216). Give
	 * every entry a `section`; four sections at most. Without sections it stays an ordinary list.
	 * @default false
	 */
	wide?: boolean;
	/**
	 * Lists the pages as cards (icon, name and line, bordered), three to a row (#586), in a list as
	 * wide as the `SiteNav`'s `spanRef`, as `wide` spans it (#324): for a few pages of equal weight,
	 * such as the header's Tools. No sections. Right and Left move to the next card and the one
	 * before; Down and Up to the card below and above, then on to the next column or the one before.
	 * @default false
	 */
	cards?: boolean;
}

/** The entries grouped by their `section`, in the order each section first comes (#216). */
function bySection(items: readonly NavMenuEntry[]) {
	const sections = new Map<string | undefined, NavMenuEntry[]>();
	for (const entry of items) {
		const list = sections.get(entry.section);
		if (list) list.push(entry);
		else sections.set(entry.section, [entry]);
	}
	return [...sections];
}

/** The width of an element's content box and where it starts, in the viewport. */
function contentBox(element: HTMLElement) {
	const box = element.getBoundingClientRect();
	const style = getComputedStyle(element);
	const left = Number.parseFloat(style.paddingLeft) || 0;
	const right = Number.parseFloat(style.paddingRight) || 0;
	return { left: box.left + left, width: box.width - left - right };
}

/** How long a mouse rests on a closed group's button before its list opens (#164). */
const HOVER_OPEN_MS = 100;
/** How long after the mouse leaves the button and the list's hoverable area the list closes. */
const HOVER_CLOSE_MS = 300;

/**
 * Hover opens a group only for a mouse, on a device whose main pointer is fine and can hover: a
 * touch laptop's finger or a tablet's pen taps, as a phone does (#164).
 */
function canHoverOpen(pointerType: string): boolean {
	return (
		pointerType === "mouse" &&
		typeof window.matchMedia === "function" &&
		window.matchMedia("(hover: hover) and (pointer: fine)").matches
	);
}

/** React Aria's state for an open menu: its selection manager says which item has focus. */
type MenuState = NonNullable<ContextType<typeof MenuStateContext>>;

/**
 * Hands the open menu's state to its `NavMenu`, which keeps the pointer from pulling focus into a
 * list the mouse opened. Rendered inside the first item, where React Aria provides the state.
 */
function ShareMenuState({ onState }: { onState: (state: MenuState) => void }) {
	const state = useContext(MenuStateContext);
	useEffect(() => {
		if (state) onState(state);
	}, [state, onState]);
	return null;
}

/**
 * A group of subpages in `SiteNav`: a button that opens a dropdown (a React Aria `Menu` of links)
 * listing them, each with an optional icon and one line (the item's name is the page's name; the
 * line is its description).
 *
 * - **Keyboard and screen readers** (the menu button pattern): focus on the button doesn't open
 *   it; Enter, Space or Down opens it on the first page and Up on the last. Arrow keys move, Enter
 *   follows one, typing a name's first letters jumps to it, Escape closes it and returns focus to
 *   the button, and Tab and Shift+Tab close it and move on from the button.
 * - **Mouse** (#164), only on a device whose pointer is fine and can hover: resting on the button
 *   opens the list after 100ms, or at once when another group in the same `SiteNav` is open. It
 *   closes 300ms after the mouse leaves the button and the list's hoverable area (the 8px gap and
 *   16px round the panel), so a diagonal path to a page keeps it open. A click on the button keeps
 *   a hovered list open; a second click, a click outside or Escape closes it. Hover never moves
 *   focus: not on opening, and not when the mouse rests on a page in the list.
 * - **Touch**: a tap on the button opens and closes it; hover does nothing.
 *
 * The list is non-modal: while it's open the rest of the page stays usable, so the next group can
 * be hovered. It fades in and slides down 8px over `--motion-dropdown`, and fades out and lifts
 * away over `--motion-dropdown-exit` with `ease-exit`; with less motion (device or in-app) it only
 * fades.
 *
 * **Use it** for pages that belong together and are secondary to the main ones, such as the
 * explanations of each deduction, or the header's More (#166, #217), each with its line. **Don't
 * use it** for one page (use `NavItem`), for actions, or for more than about six subpages without
 * sections.
 *
 * **Good:**
 * ```tsx
 * <NavMenu label={NAV.more} currentLabel={NAV.thisPage} currentId={page}
 *   hasCurrentLabel={NAV.hasThisPage}
 *   items={[articles, about]} />  // a short group of secondary pages, each with its line
 * ```
 *
 * **Sections and a wide list** (#216): give entries a `section` and the list shows each section
 * under its heading, which screen readers announce as the group's name. With `wide`, the sections
 * sit side by side, one column each, in a list as wide as the header's row (`SiteNav`'s
 * `spanRef`) and lined up with it: the site's "More" holds the Guides and Petawang's own pages
 * this way, so every secondary page shows at once. Arrow keys still move page by page in reading
 * order, section after section.
 *
 * ```tsx
 * <SiteNav aria-label={NAV.name} spanRef={row}>
 *   <NavMenu label={NAV.more} wide currentLabel={NAV.thisPage} hasCurrentLabel={NAV.hasThisPage}
 *     items={[{ ...epf, section: NAV.guidesDeductions }, { ...about, section: "Petawang" }]} />
 * </SiteNav>
 * ```
 *
 * **Bad:** `<NavMenu label="More" items={[...everyPage]} />`: a long list of everything, main
 * pages included, hides the pages. "More" is fine for a short group of secondary pages; it is not
 * a place for whatever didn't fit.
 *
 * **States:**
 * - **Current** (a subpage's `id` is `currentId`): the trigger is sea-teal and underlined, and has
 *   `hasCurrentLabel` as its description; in the list the subpage has a sea-teal tint and a tick,
 *   and `currentLabel` after its name.
 * - **Open** (`aria-expanded`): the chevron turns over (it only swaps, with less motion), however
 *   it was opened.
 * - **Entering and exiting** (`data-entering`, `data-exiting`): the fade and slide above.
 * - **Hovered**, **focused** (`data-hovered`, `data-focused`): a neutral fill; keyboard focus also
 *   draws a 2px ring, on the trigger outside it and on an item inside it.
 */
export function NavMenu({
	label,
	items,
	currentId,
	currentLabel,
	hasCurrentLabel,
	wide = false,
	cards = false,
}: NavMenuProps) {
	const sections = bySection(items);
	const hasSections =
		!cards && items.some((entry) => entry.section !== undefined);
	// Wide only lays out sections: without any, the list stays under its button. Cards
	// span the row as a wide list does.
	const isWide = (wide && hasSections) || cards;
	// The pages in the order the list shows them: section by section, or as given for cards, which
	// have no sections.
	const ordered = cards ? items : sections.flatMap(([, entries]) => entries);
	const hasCurrent = items.some((entry) => entry.id === currentId);
	const id = useId();
	const noteId = `${id}-note`;
	const triggerRef = useRef<HTMLButtonElement>(null);
	// The list is rendered at the navigation's end: in its landmark, as a non-modal popover's
	// content must be, and after every item in the tab order.
	const lists = useContext(ListsContext);
	const popoverRef = useRef<HTMLElement>(null);
	const openTimer = useRef<number | undefined>(undefined);
	const closeTimer = useRef<number | undefined>(undefined);
	const menuState = useRef<MenuState | null>(null);
	// The open group is shared by the groups of one `SiteNav`, so one opening closes the other.
	const group = useContext(OpenGroupContext);
	const ownGroup = useState<OpenGroup>(null);
	const [open, setOpen] = group ?? ownGroup;
	const isOpen = open?.id === id;
	const isHoverOpen = isOpen && open.byHover;
	const isOtherOpen = open !== null && !isOpen;

	// A wide list spans the row the `SiteNav` names: its width, and the gap between the row's left
	// edge and the button's, measured as it opens and again when the window resizes (#216).
	const span = useContext(SpanContext);
	const [spanBox, setSpanBox] = useState<{
		width: number;
		offset: number;
	} | null>(null);
	useLayoutEffect(() => {
		if (!isWide || !isOpen) return;
		const measure = () => {
			const row = span?.current;
			const button = triggerRef.current;
			if (!row || !button) return;
			const box = contentBox(row);
			setSpanBox({
				width: box.width,
				offset: box.left - button.getBoundingClientRect().left,
			});
		};
		measure();
		window.addEventListener("resize", measure);
		return () => window.removeEventListener("resize", measure);
	}, [isWide, isOpen, span]);

	const stopTimers = () => {
		window.clearTimeout(openTimer.current);
		window.clearTimeout(closeTimer.current);
	};
	useEffect(
		() => () => {
			window.clearTimeout(openTimer.current);
			window.clearTimeout(closeTimer.current);
		},
		[],
	);
	const close = useCallback(
		() => setOpen((now) => (now?.id === id ? null : now)),
		[setOpen, id],
	);
	const onState = useCallback((state: MenuState) => {
		menuState.current = state;
	}, []);
	/** Whether focus is in the open list (opened from the keyboard or with a click). */
	const hasFocusInList = () =>
		popoverRef.current?.contains(document.activeElement) ?? false;

	const onPointerEnter = (e: PointerEvent) => {
		if (!canHoverOpen(e.pointerType)) return;
		window.clearTimeout(closeTimer.current);
		if (isOpen) return;
		window.clearTimeout(openTimer.current);
		const show = () => setOpen({ id, byHover: true });
		if (isOtherOpen) show();
		else openTimer.current = window.setTimeout(show, HOVER_OPEN_MS);
	};
	const onPointerLeave = (e: PointerEvent) => {
		if (!canHoverOpen(e.pointerType)) return;
		window.clearTimeout(openTimer.current);
		if (!isHoverOpen) return;
		closeTimer.current = window.setTimeout(
			() => setOpen((now) => (now?.id === id && now.byHover ? null : now)),
			HOVER_CLOSE_MS,
		);
	};
	/**
	 * A mouse click on the button: React Aria opens a closed list (on the press's start, as a native
	 * menu does). A hovered list is kept open; a list kept open or opened by a click closes.
	 */
	const onPressStart = (e: PressEvent) => {
		if (e.pointerType === "touch" || e.pointerType === "keyboard") return;
		stopTimers();
		if (isHoverOpen && e.pointerType === "mouse")
			setOpen({ id, byHover: false });
		else if (isOpen) close();
	};
	const onOpenChange = (next: boolean) => {
		stopTimers();
		if (next) setOpen({ id, byHover: false });
		else close();
	};
	/**
	 * Enter, Space, Down or Up on the button while the mouse holds the list open (or a click kept it): as if it were
	 * closed, focus goes to the first page (the last, for Up) and the list stays open. React Aria
	 * would close it (its keys toggle the list); its default is prevented, which tells React Aria
	 * the key is handled, and React Aria's own selection manager moves the focus.
	 */
	const enterFromButton = (e: KeyboardEvent<HTMLLIElement>) => {
		if (!isOpen || e.target !== triggerRef.current) return;
		// Tab and Shift+Tab on the button close a list the mouse opened and move on, as they do from
		// a list the keyboard opened.
		if (e.key === "Tab") {
			stopTimers();
			close();
			return;
		}
		const first = e.key === "Enter" || e.key === " " || e.key === "ArrowDown";
		if (!first && e.key !== "ArrowUp") return;
		e.preventDefault();
		stopTimers();
		setOpen({ id, byHover: false });
		const key = first ? ordered[0]?.id : ordered.at(-1)?.id;
		const manager = menuState.current?.selectionManager;
		if (manager && key !== undefined) {
			manager.setFocused(true);
			manager.setFocusedKey(key);
		}
	};
	/**
	 * The mouse resting on a page in a list it opened: React Aria's menu moves focus to the page
	 * under the pointer; while focus is outside the list, that's undone before focus moves, so
	 * hover never moves focus (#164). With focus in the list, it follows the pointer as before.
	 */
	const keepFocusOnHover = () => {
		if (!hasFocusInList())
			menuState.current?.selectionManager.setFocused(false);
	};

	// The list is non-modal, so React Aria doesn't close it on a click outside or on Escape while
	// focus is elsewhere: these do, while it's open. A click on its button is the button's own.
	useEffect(() => {
		if (!isOpen) return;
		const onPointerDown = (e: globalThis.PointerEvent) => {
			const target = e.target;
			if (!(target instanceof Node)) return;
			if (triggerRef.current?.contains(target)) return;
			if (popoverRef.current?.contains(target)) return;
			close();
		};
		const onKeyDown = (e: globalThis.KeyboardEvent) => {
			// In the list, React Aria's own Escape closes it and returns focus to the button.
			if (e.key !== "Escape") return;
			if (popoverRef.current?.contains(document.activeElement)) return;
			close();
		};
		document.addEventListener("pointerdown", onPointerDown, true);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown, true);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [isOpen, close]);

	/**
	 * The arrow keys in a wide list move page by page in reading order, section after section, and
	 * wrap round, as in a list under its button (QA216-1). React Aria's own keys judge the order by
	 * where each page sits on screen, and the second column's first page sits above the first
	 * column's last, so they'd stay in the first column.
	 */
	const stepInReadingOrder = (e: KeyboardEvent<HTMLDivElement>) => {
		const manager = menuState.current?.selectionManager;
		if (!manager || e.altKey || e.ctrlKey || e.metaKey) return;
		e.preventDefault();
		e.stopPropagation();
		const isVertical = e.key === "ArrowDown" || e.key === "ArrowUp";
		// Down one column of cards and on to the top of the next, so Down alone still reaches every
		// card (#586): a screen reader calls this a menu, where Down is the key for the next item.
		const order =
			cards && isVertical
				? ordered
						.slice(0, CARDS_A_ROW)
						.flatMap((_, column) =>
							ordered.filter((_, at) => at % CARDS_A_ROW === column),
						)
				: ordered;
		const at = order.findIndex((entry) => entry.id === manager.focusedKey);
		const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
		const next =
			at === -1
				? step === 1
					? 0
					: order.length - 1
				: (at + step + order.length) % order.length;
		const key = order[next]?.id;
		if (key === undefined) return;
		manager.setFocused(true);
		manager.setFocusedKey(key);
	};

	/**
	 * Tab and Shift+Tab in the open list close it and move on from its trigger, to the next stop or
	 * the one before, as the menu button pattern has it (WAI-ARIA APG; QA121-1, RE121-1). Caught on
	 * the way down, before React Aria's handlers, which would keep focus in the list. The list
	 * closes at once (`flushSync`) and focus goes to the trigger; the key's default isn't
	 * prevented, so the browser's Tab then moves on from there.
	 */
	const leaveOnTab = (e: KeyboardEvent<HTMLDivElement>) => {
		if (isWide && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
			stepInReadingOrder(e);
			return;
		}
		// Among cards, Right and Left move along the rows too.
		if (cards && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
			stepInReadingOrder(e);
			return;
		}
		if (e.key !== "Tab" || e.altKey || e.ctrlKey || e.metaKey) return;
		e.stopPropagation();
		stopTimers();
		flushSync(() => close());
		triggerRef.current?.focus();
	};
	/** One page in the list; the first shown also hands the menu's state over. */
	const renderEntry = (entry: NavMenuEntry) => {
		const isFirst = entry === ordered[0];
		const isCurrent = entry.id === currentId;
		return (
			<MenuItem
				key={entry.id}
				id={entry.id}
				href={entry.href}
				textValue={entry.label}
				data-current={isCurrent || undefined}
				onHoverStart={keepFocusOnHover}
				className={menuEntry({ isCurrent, isCard: cards })}
			>
				{isFirst ? <ShareMenuState onState={onState} /> : null}
				{entry.icon ? (
					<Icon icon={entry.icon} className="mt-0.5 text-content-secondary" />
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
					<Icon icon={Check} className="mt-0.5 text-interactive-primary" />
				) : null}
			</MenuItem>
		);
	};

	return (
		<li onKeyDownCapture={enterFromButton}>
			{/* Hidden, yet still the trigger's description: `aria-describedby` reads hidden text. */}
			{hasCurrent ? (
				<span id={noteId} hidden>
					{hasCurrentLabel}
				</span>
			) : null}
			<MenuTrigger isOpen={isOpen} onOpenChange={onOpenChange}>
				<RACButton
					ref={triggerRef}
					data-current={hasCurrent || undefined}
					aria-describedby={hasCurrent ? noteId : undefined}
					onPointerEnter={onPointerEnter}
					onPointerLeave={onPointerLeave}
					onPressStart={onPressStart}
					className={navLink({ isCurrent: hasCurrent, class: "group" })}
				>
					{label}
					<ChevronDown
						aria-hidden="true"
						strokeWidth={1.5}
						className="size-4 shrink-0 group-aria-expanded:rotate-180 motion-safe:transition-transform motion-safe:duration-(--motion-hover) motion-safe:ease-standard"
					/>
				</RACButton>
				<Popover
					ref={popoverRef}
					placement="bottom start"
					crossOffset={isWide ? (spanBox?.offset ?? 0) : 0}
					style={isWide && spanBox ? { width: spanBox.width } : undefined}
					isNonModal
					UNSTABLE_portalContainer={lists ?? undefined}
					onPointerEnter={onPointerEnter}
					onPointerLeave={onPointerLeave}
					className={dropdown({ wide: isWide })}
				>
					{/* Listens for Tab, for Down and Up in a wide list, and for Right and Left among cards, which the list's own handlers would otherwise keep. */}
					<div onKeyDownCapture={leaveOnTab}>
						<Menu
							// Opened by the mouse, focus stays where it was.
							autoFocus={isHoverOpen ? false : undefined}
							className={
								cards
									? cardRow
									: isWide
										? `grid gap-x-4 p-3 outline-none ${sectionColumns[Math.min(sections.length, sectionColumns.length) - 1]}`
										: "flex flex-col p-2 outline-none"
							}
						>
							{hasSections
								? sections.map(([title, entries]) => (
										<MenuSection key={title ?? ""} className="flex flex-col">
											{title ? (
												<RACHeader className="grid px-3 pt-1 pb-2 text-small font-semibold text-content-secondary">
													{/* In a wide list every heading takes the tallest one's height, so each column's first page starts on the same line when a heading wraps (PM308-5). The other titles sit hidden in the same cell; the columns are equal, so the cell grows to the tallest at any width and text size. A subgrid row would need a wrapper round a section's pages, which React Aria's sections can't hold. */}
													<span className="col-start-1 row-start-1">
														{title}
													</span>
													{isWide
														? sections.map(([other]) =>
																other && other !== title ? (
																	<span
																		key={other}
																		aria-hidden="true"
																		className="invisible col-start-1 row-start-1"
																	>
																		{other}
																	</span>
																) : null,
															)
														: null}
												</RACHeader>
											) : null}
											{entries.map(renderEntry)}
										</MenuSection>
									))
								: ordered.map(renderEntry)}
						</Menu>
					</div>
				</Popover>
			</MenuTrigger>
		</li>
	);
}

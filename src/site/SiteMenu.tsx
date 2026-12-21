import {
	Calculator,
	type LucideIcon,
	Map as MapIcon,
	Menu,
} from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { DialogTrigger, Link as RACLink } from "react-aria-components";
import {
	Button,
	Drawer,
	Icon,
	MotionSwitcher,
	ThemeSwitcher,
	tv,
} from "#/design-system";
import { focusRing } from "#/design-system/lib/styles";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { DEDUCTION_GUIDES, SCHEMES } from "#/seo/page-ids";
import { MenuLanguage } from "./LanguageSwitch";
import { usePageHref, useWords } from "./page-language";
import {
	DEDUCTION_SECTIONS,
	GUIDE_GROUPS,
	GUIDE_ICONS,
	GUIDE_SECTIONS,
	type GuideSection,
	SCHEME_ICONS,
	SECONDARY_PAGES,
	type SitePage,
	sectionPath,
	sitePath,
	TOOL_PAGES,
} from "./site-pages";
import { SITE_WORDS } from "./words";

/** A page shown as a tile in the drawer: its name and line come from `NAV`. */
type TilePage = {
	page:
		| "salary"
		| "map"
		| "articles"
		| "about"
		| (typeof TOOL_PAGES)[number]["page"];
	icon: LucideIcon;
};

/** The main pages as tiles at the top of the drawer, each with its icon (#119 E, #289). */
const MAIN_PAGES: readonly TilePage[] = [
	{ page: "salary", icon: Calculator },
	{ page: "map", icon: MapIcon },
];

const tile = /* @__PURE__ */ tv({
	extend: focusRing,
	base: [
		"flex cursor-pointer items-start gap-3 rounded-card border p-3 text-content-primary",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-pressed:bg-surface-neutral",
	],
	variants: {
		isCurrent: {
			true: "border-interactive-primary bg-interactive-subtle",
			false: "border-line-neutral",
		},
	},
});

const subpage = /* @__PURE__ */ tv({
	extend: focusRing,
	base: [
		"flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-small",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:bg-surface-neutral data-pressed:bg-surface-neutral",
	],
	variants: {
		isCurrent: {
			true: "bg-interactive-subtle font-semibold text-interactive-primary",
			false: "text-content-primary",
		},
	},
});

/**
 * How a page's link in the drawer is marked: "page" when it's the page shown, "true" when the
 * page shown is in its section (an article, under Articles, #167), otherwise not at all.
 */
function marked(
	page: SitePage,
	current: SitePage | undefined,
	section: SitePage | undefined,
): "page" | "true" | undefined {
	if (page === current) return "page";
	return page === section ? "true" : undefined;
}

/**
 * A page as a tile: its icon, its name and its line, marked when it's the page shown (or its
 * section). Following it closes the drawer.
 */
function PageTile({
	page,
	icon,
	current,
	section,
	close,
}: TilePage & {
	current: SitePage | undefined;
	section: SitePage | undefined;
	close: () => void;
}) {
	const { NAV } = useWords(SITE_WORDS);
	const href = usePageHref();
	const mark = marked(page, current, section);
	return (
		<li>
			<RACLink
				href={href(sitePath(page))}
				aria-current={mark}
				onPress={close}
				className={tile({ isCurrent: mark !== undefined })}
			>
				<Icon icon={icon} className="mt-0.5" />
				{/* "Commitments" alone is wider than the tile at 320px with 200% text: it
				    hyphenates there rather than run past the drawer (#218). */}
				<span className="flex min-w-0 flex-col hyphens-auto wrap-break-word">
					<span className="text-body font-semibold">{NAV[page]}</span>
					<span className="text-small text-content-secondary">
						{NAV.lines[page]}
					</span>
				</span>
			</RACLink>
		</li>
	);
}

/** The tiles of some pages, in order: the items of a drawer list. */
function Tiles({
	pages,
	current,
	section,
	close,
}: {
	pages: readonly TilePage[];
	current: SitePage | undefined;
	section: SitePage | undefined;
	close: () => void;
}) {
	return pages.map((tilePage) => (
		<PageTile
			key={tilePage.page}
			{...tilePage}
			current={current}
			section={section}
			close={close}
		/>
	));
}

/**
 * A group in the drawer: its heading (sentence case, as brand.md has every heading), then its items
 * as a list named by that heading. The gap under the heading differs on purpose: tiles have a
 * border, so their list sits `gap-2` below it; the smaller link rows have room inside their 44px
 * height, so `gap-1` (`tight`) leaves about the same space to their text.
 */
function DrawerGroup({
	heading,
	listClass,
	tight = false,
	children,
}: {
	heading: string;
	listClass: string;
	tight?: boolean;
	children: ReactNode;
}) {
	const id = useId();
	return (
		<div className={`flex flex-col ${tight ? "gap-1" : "gap-2"}`}>
			<h3 id={id} className="text-small font-semibold text-content-secondary">
				{heading}
			</h3>
			<ul aria-labelledby={id} className={listClass}>
				{children}
			</ul>
		</div>
	);
}

/**
 * One of the drawer's smaller Guides groups: a `DrawerGroup` of its pages, each link with its
 * small icon. The groups differ only in their pages and how the list lays them out.
 */
function GuideGroup({
	heading,
	items,
	listClass,
	itemClass,
	current,
	section,
	close,
}: {
	heading: string;
	items: readonly {
		page: SitePage;
		/** A section of the page (#321): its link goes to it, and it's never marked. */
		section?: GuideSection;
		label: string;
		icon: LucideIcon;
	}[];
	listClass: string;
	itemClass?: string;
	current: SitePage | undefined;
	section: SitePage | undefined;
	close: () => void;
}) {
	const href = usePageHref();
	return (
		<DrawerGroup heading={heading} listClass={listClass} tight>
			{items.map(({ page, section: part, label, icon }) => {
				const mark = part ? undefined : marked(page, current, section);
				return (
					<li key={part ?? page} className={itemClass}>
						<RACLink
							href={href(part ? sectionPath(part) : sitePath(page))}
							aria-current={mark}
							onPress={close}
							className={subpage({ isCurrent: mark !== undefined })}
						>
							<Icon
								icon={icon}
								size="small"
								className="text-content-secondary"
							/>
							{label}
						</RACLink>
					</li>
				);
			})}
		</DrawerGroup>
	);
}

/**
 * The header's Menu below laptop width (#122, #119 E): an icon-only button, named "Menu", that
 * opens the `Drawer` from the right. In it:
 * - Salary and Your map as tiles, each with one line, the page shown marked;
 * - a "Tools" group (#289, #324): the tools (`TOOL_PAGES`, Commitments first) as tiles under their
 *   heading, the laptop header's Tools menu's name;
 * - the Guides in smaller groups, headed as the laptop More panel's sections, with its icons:
 *   "Guides: Deductions" (EPF, SOCSO, EIS and PCB, then How tax relief works, #334), then one per
 *   `GUIDE_GROUPS` entry: "Guides: Loans and credit" (What is CCRIS?, #224, and How loan interest
 *   works, #225) and "Guides: Savings and investments" (Kinds of savings and investments, #308);
 * - Articles and About as tiles, under "Petawang" as in More (#166, PM324-1), after the Guides;
 * - the language link (#109), only in a build with the Malay pages (`MenuLanguage`);
 * - the compact appearance and motion choices, which apply at once and persist as Change display's
 *   do (`public/preferences.js`, ADR-0006).
 *
 * Following a page closes the drawer (Drawer's `close`: React Aria's links have no menu to close
 * them, #120 QC); the new page then takes focus to its h1 (#44). The current page's link closes it
 * too, and focus goes back to Menu. It's controlled only so that it closes when the window widens
 * to `lg`, where the Menu button is hidden and couldn't take focus back (QA122-2).
 */
export function SiteMenu({
	current,
	section,
	className,
}: {
	/** The page shown, marked in the drawer; none on the not-found page. */
	current?: SitePage;
	/**
	 * The section the page shown is in, when the page itself isn't in the drawer: an article is in
	 * Articles (#167). Marked as the current page is, but as `aria-current="true"`, not "page",
	 * since its link leads to another page.
	 */
	section?: SitePage;
	/** Adds to the button's styles: `lg:hidden` in the header. */
	className?: string;
}) {
	const { NAV, CONTROLS, DISPLAY, FOOTER } = useWords(SITE_WORDS);
	const [isOpen, setOpen] = useState(false);
	// A section of a page, listed in a Guides group as a guide is (#321).
	const sectionItem = (part: GuideSection) => ({
		page: GUIDE_SECTIONS[part].page,
		section: part,
		label: NAV[part],
		icon: GUIDE_SECTIONS[part].icon,
	});
	const isLaptop = useMediaQuery(LG_QUERY);
	// Closed for good on reaching `lg`, so it doesn't open again on narrowing.
	if (isOpen && isLaptop) setOpen(false);
	return (
		<DialogTrigger isOpen={isOpen && !isLaptop} onOpenChange={setOpen}>
			{/* The icon's ink lines up with the column's end; its 44px target reaches into the gutter.
			    Only from 20rem wide, where the gutter is a whole 1rem (min(1rem, 5vw)): narrower, as
			    at 320px with 200% text, the gutter is less and the focus ring would be cut (PM122-5). */}
			<Button
				variant="tertiary"
				aria-label={NAV.menu}
				className={`min-w-11 px-0 no-underline min-[20rem]:-me-2 ${className ?? ""}`}
			>
				<Icon icon={Menu} size="large" />
			</Button>
			<Drawer
				title={NAV.menu}
				closeLabel={CONTROLS.close}
				className="flex flex-col gap-6"
			>
				{({ close }) => (
					<>
						<nav aria-label={NAV.name} className="flex flex-col gap-6">
							<ul className="flex flex-col gap-2">
								<Tiles
									pages={MAIN_PAGES}
									current={current}
									section={section}
									close={close}
								/>
							</ul>
							<DrawerGroup heading={NAV.tools} listClass="flex flex-col gap-2">
								<Tiles
									pages={TOOL_PAGES}
									current={current}
									section={section}
									close={close}
								/>
							</DrawerGroup>
							{/* Two columns, as in the prototype; one when 8rem each doesn't fit, as with 200%
							    text, where "SOCSO" alone is wider than half the drawer. */}
							<GuideGroup
								heading={NAV.guidesDeductions}
								items={[
									...SCHEMES.flatMap((scheme) => [
										{
											page: scheme,
											label: FOOTER.links[scheme],
											icon: SCHEME_ICONS[scheme],
										},
										// "Your EPF accounts" right after EPF (#321).
										...DEDUCTION_SECTIONS.filter(
											(s) => GUIDE_SECTIONS[s].page === scheme,
										).map(sectionItem),
									]),
									...DEDUCTION_GUIDES.map((guide) => ({
										page: guide,
										label: NAV[guide],
										icon: GUIDE_ICONS[guide],
									})),
								]}
								listClass="flex flex-wrap gap-x-2"
								itemClass="grow basis-32"
								current={current}
								section={section}
								close={close}
							/>
							{GUIDE_GROUPS.map(({ guides, sections, heading }) => (
								<GuideGroup
									key={heading}
									heading={NAV[heading]}
									items={[
										...guides.map((guide) => ({
											page: guide,
											label: NAV[guide],
											icon: GUIDE_ICONS[guide],
										})),
										...sections.map(sectionItem),
									]}
									listClass="flex flex-col"
									current={current}
									section={section}
									close={close}
								/>
							))}
							<DrawerGroup
								heading={NAV.petawang}
								listClass="flex flex-col gap-2"
							>
								<Tiles
									pages={SECONDARY_PAGES}
									current={current}
									section={section}
									close={close}
								/>
							</DrawerGroup>
						</nav>
						<div className="flex flex-col gap-4 border-t border-line-neutral pt-4">
							<MenuLanguage />
							<ThemeSwitcher
								label={DISPLAY.appearance}
								size="compact"
								deviceLabel={DISPLAY.short.themes.device}
								lightLabel={DISPLAY.short.themes.light}
								darkLabel={DISPLAY.short.themes.dark}
							/>
							<MotionSwitcher
								label={DISPLAY.motion}
								size="compact"
								deviceLabel={DISPLAY.short.motions.device}
								reducedLabel={DISPLAY.short.motions.reduced}
								fullLabel={DISPLAY.short.motions.full}
							/>
						</div>
					</>
				)}
			</Drawer>
		</DialogTrigger>
	);
}

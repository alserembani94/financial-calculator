import type { LucideIcon } from "lucide-react";
import {
	type ReactNode,
	type Ref,
	type RefObject,
	useRef,
	useState,
} from "react";
import { Link as RACLink, RouterProvider } from "react-aria-components";
import { isComplete } from "#/breakdown";
import { buttonStyles, NavItem, NavMenu, SiteNav } from "#/design-system";
import { shownDetails, shownInput } from "#/salary/shown";
import { DEDUCTION_GUIDES, type GuideId, SCHEMES } from "#/seo/pages";
import { DisplaySettings } from "./DisplaySettings";
import { HeaderSettings, LanguageSwitch } from "./LanguageSwitch";
import { usePageHref, useWords } from "./page-language";
import { SiteMenu } from "./SiteMenu";
import {
	DEDUCTION_SECTIONS,
	GUIDE_GROUPS,
	GUIDE_ICONS,
	GUIDE_SECTIONS,
	type GuideSection,
	sitePath as path,
	SCHEME_ICONS,
	SECONDARY_PAGES,
	type SitePage,
	sectionPath,
	TOOL_PAGES,
	type ToolPage,
} from "./site-pages";
import { SITE_WORDS } from "./words";

/**
 * The hash that asks the Salary page to open its details form and focus its first field: the
 * header's Edit details on every other page goes to `/salary#edit` (`/ms/salary#edit`), #121.
 */
export const EDIT_HASH = "#edit";

/**
 * Salary, Tools, Your map and More (#289, #324). Tools opens a panel as wide as the header row
 * with the tools as one row of cards (`TOOL_PAGES`: Commitments, and the tools to come). More
 * (#217, map #189) opens a panel as wide, a column per section, "Guides: Deductions" (EPF, SOCSO,
 * EIS, PCB, then How tax relief works, #334), a column per group of `GUIDE_GROUPS` ("Guides: Loans
 * and credit": What is CCRIS?, #224, How loan interest works, #225; "Guides: Savings and
 * investments": Kinds of savings and investments, #308) and "Petawang" (Articles, About), laptop
 * and wider (#119 E). Below `lg` the landmark itself is hidden, not only its links, so a phone has
 * no empty navigation: it has the same pages in the Menu drawer (`SiteMenu`, #122).
 */
function HeaderNav({
	current,
	section,
	row,
}: {
	current?: SitePage;
	section?: SitePage;
	/** The header row, whose content box the Tools and More panels span. */
	row: RefObject<HTMLElement | null>;
}) {
	const { NAV, FOOTER } = useWords(SITE_WORDS);
	const href = usePageHref();
	// A dropdown marks the page shown as "(this page)", or the section it's in, on a page that
	// isn't itself in the dropdown (an article, in Articles), as "(this section)" (#167, PM166-1).
	const marks =
		current === undefined && section !== undefined
			? {
					currentId: section,
					currentLabel: NAV.thisSection,
					hasCurrentLabel: NAV.hasThisSection,
				}
			: {
					currentId: current,
					currentLabel: NAV.thisPage,
					hasCurrentLabel: NAV.hasThisPage,
				};
	// A page as an entry in a menu: its name, its line and its icon.
	const pageEntry = (
		page: ToolPage | GuideId | (typeof SECONDARY_PAGES)[number]["page"],
		icon: LucideIcon,
	) => ({
		id: page,
		href: href(path(page)),
		label: NAV[page],
		description: NAV.lines[page],
		icon,
	});
	// A section of a page, listed as a guide is (#321): never marked as the page shown. It's under
	// two groups, so its id names the group too, as a menu's ids are unique.
	const sectionEntry = (section: GuideSection, group: string) => ({
		id: `${section} ${group}`,
		href: href(sectionPath(section)),
		label: NAV[section],
		description: NAV.lines[section],
		icon: GUIDE_SECTIONS[section].icon,
	});
	const item = (page: "salary" | "map") => (
		<NavItem href={href(path(page))} isCurrent={current === page}>
			{NAV[page]}
		</NavItem>
	);
	return (
		<SiteNav
			aria-label={NAV.name}
			className="hidden lg:ms-6 lg:me-auto lg:block"
			spanRef={row}
		>
			{item("salary")}
			<NavMenu
				label={NAV.tools}
				cards
				{...marks}
				items={TOOL_PAGES.map(({ page, icon }) => pageEntry(page, icon))}
			/>
			{item("map")}
			<NavMenu
				label={NAV.more}
				wide
				{...marks}
				items={[
					...SCHEMES.flatMap((scheme) => [
						{
							id: scheme,
							href: href(path(scheme)),
							label: FOOTER.links[scheme],
							description: NAV.lines[scheme],
							icon: SCHEME_ICONS[scheme],
							section: NAV.guidesDeductions,
						},
						// "Your EPF accounts" right after EPF (#321).
						...DEDUCTION_SECTIONS.filter(
							(s) => GUIDE_SECTIONS[s].page === scheme,
						).map((s) => ({
							...sectionEntry(s, "guidesDeductions"),
							section: NAV.guidesDeductions,
						})),
					]),
					...DEDUCTION_GUIDES.map((guide) => ({
						...pageEntry(guide, GUIDE_ICONS[guide]),
						section: NAV.guidesDeductions,
					})),
					...GUIDE_GROUPS.flatMap(({ guides, sections, heading }) => [
						...guides.map((guide) => ({
							...pageEntry(guide, GUIDE_ICONS[guide]),
							section: NAV[heading],
						})),
						...sections.map((s) => ({
							...sectionEntry(s, heading),
							section: NAV[heading],
						})),
					]),
					...SECONDARY_PAGES.map(({ page, icon }) => ({
						...pageEntry(page, icon),
						section: NAV.petawang,
					})),
				]}
			/>
		</SiteNav>
	);
}

/**
 * Edit details on a page other than Salary, at every width (#121, #122): a link to Salary with the
 * details form open and its first field focused (`EDIT_HASH`). It goes to another page, so it's a
 * link, in the look of Salary's own Edit details button. It's always shown (Atif, #121): it reads
 * "Add details" until complete details are saved on this device, then "Edit details".
 */
function EditDetailsLink() {
	const { NAV } = useWords(SITE_WORDS);
	const href = usePageHref();
	// Read as the page arrives: each page has its own header.
	const [hasDetails] = useState(detailsShown);
	return (
		<RACLink
			href={href(`${path("salary")}${EDIT_HASH}`)}
			className={buttonStyles({
				variant: "secondary",
				// 44px tall, as the language link, Change display and Menu are, so the header is as tall
				// on every page, and px-3 as Salary's own below `lg`, for the phone header's room. From
				// `lg`, px-4 and me-1, as in #121. "Add details" and "Edit details" are about as wide, so
				// the link takes the same room in both.
				class: "h-11 cursor-pointer px-3 lg:me-1 lg:px-4",
			})}
		>
			{hasDetails ? NAV.edit : NAV.add}
		</RACLink>
	);
}

/**
 * Whether the Details shown are whole and valid (unsaved details from a link, else saved on this
 * device or, with storage blocked, in this tab), as Salary checks them for a return visit: then
 * the header's link edits them, and until then it asks for them (#121).
 */
function detailsShown(): boolean {
	const input = shownInput(shownDetails());
	return input !== null && isComplete(input);
}

/** Every link under it loads a whole page, as the not-found page's own links do (#25). */
function WholePageLoads({ children }: { children: ReactNode }) {
	return (
		<RouterProvider navigate={(to) => window.location.assign(to)}>
			{children}
		</RouterProvider>
	);
}

/**
 * Every page's header (#121, #122): the wordmark, then
 * - on laptop and wider, the site's navigation with the page shown marked, and at the end Edit
 *   details, the language link (#109, only in a build with the Malay pages) and Change display;
 * - below `lg`, Edit details and an icon-only Menu button opening a drawer from the right with the
 *   pages, the language link and the display choices (`SiteMenu`).
 *
 * Edit details is Salary's own button there (none when it has no breakdown, or from `lg`, where its
 * form is always open), and elsewhere a link to Salary's form, "Add details" until details are
 * saved.
 *
 * Each page passes its own wordmark, as its link's options differ (Salary replaces, not-found
 * loads a whole page). With 200% text, `lg` (72.5rem) is 2320px wide, so the laptop row has room
 * at any width it shows at; narrower, it's the phone header, whose items wrap under the wordmark
 * when even they don't fit beside it.
 */
export function SiteHeader({
	current,
	section,
	wordmark,
	salary,
	wholePageLoads = false,
}: {
	/** The page shown, marked in the navigation; none on the not-found page. */
	current?: SitePage;
	/**
	 * The section the page shown is in, when the page itself isn't in the navigation: an article
	 * is in Articles (#167). Marked as a section, not as this page, as its link leads elsewhere.
	 */
	section?: SitePage;
	wordmark: ReactNode;
	/**
	 * On the Salary page: its own Edit details button (or nothing, when it has no breakdown or its
	 * form is always open), and a ref to the header, which sticks on a phone (spec #13 §3).
	 */
	salary?: { ref: Ref<HTMLElement>; edit: ReactNode };
	/** The not-found page: its links load a whole page, so the next page has its own shell. */
	wholePageLoads?: boolean;
}) {
	// The navigation is the same on every page; at the row's end, Edit details, then on laptop the
	// language link and Change display, or below it the Menu, which holds them. Each is hidden with
	// `display: none`, so it's gone for screen readers and the tab order too.
	const rowRef = useRef<HTMLDivElement>(null);
	const row = (
		<>
			<HeaderNav current={current} section={section} row={rowRef} />
			{/* From `lg` the spacing is #121's: 20px after Edit details (gap-4 and its me-1), and on
			    Salary the language link 8px before Change display, as its own row had them. */}
			<div className="flex items-center gap-2 lg:gap-4">
				{salary ? salary.edit : <EditDetailsLink />}
				{salary ? (
					<div className="hidden items-center gap-2 lg:flex">
						<LanguageSwitch />
						<DisplaySettings />
					</div>
				) : (
					<div className="hidden lg:block">
						<HeaderSettings />
					</div>
				)}
				<SiteMenu current={current} section={section} className="lg:hidden" />
			</div>
		</>
	);
	return (
		<header
			ref={salary?.ref}
			className={
				salary
					? "top-0 z-10 border-b border-line-neutral bg-surface-screen tall:max-lg:sticky"
					: "border-b border-line-neutral bg-surface-screen"
			}
		>
			{/* gap-x-2, Edit details' px-3 and Menu's -me-2 keep the wordmark, Edit details (or Add
			    details) and Menu on one row from 360px, with 13px or more to spare (English,
			    measured); narrower, the link and Menu may wrap under the wordmark (site-menu.spec
			    "the phone header"). */}
			<div
				ref={rowRef}
				className={`mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-2 gap-y-2 px-(--gutter-page) py-3 lg:max-w-6xl ${salary ? "lg:gap-x-3" : "lg:gap-x-4"}`}
			>
				{wordmark}
				{wholePageLoads ? <WholePageLoads>{row}</WholePageLoads> : row}
			</div>
		</header>
	);
}

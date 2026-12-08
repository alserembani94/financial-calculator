import {
	Briefcase,
	HeartPulse,
	type LucideIcon,
	Receipt,
	ShieldCheck,
} from "lucide-react";
import { type ReactNode, type Ref, useState } from "react";
import { Link as RACLink, RouterProvider } from "react-aria-components";
import { isComplete } from "#/breakdown";
import { buttonStyles, NavItem, NavMenu, SiteNav } from "#/design-system";
import type { FileRoutesByTo } from "#/routeTree.gen";
import { load } from "#/salary/storage";
import { SCHEMES, type SchemeId } from "#/seo/pages";
import { DisplaySettings } from "./DisplaySettings";
import { HeaderSettings, LanguageSwitch } from "./LanguageSwitch";
import { usePageHref, useWords } from "./page-language";
import { SITE_WORDS } from "./words";

/** A page the header's navigation lists. Not-found isn't one: it marks nothing. */
export type SitePage = "salary" | "map" | "about" | SchemeId;

/** An English page's address in the route tree (RE120-1): a page that doesn't exist won't compile. */
type PagePath = Exclude<keyof FileRoutesByTo, `/ms${string}` | "/showcase">;

/** Each page's English address; `usePageHref` gives it in the page's language. */
const path = (page: SitePage): PagePath => `/${page}`;

/**
 * The hash that asks the Salary page to open its details form and focus its first field: the
 * header's Edit details on every other page goes to `/salary#edit` (`/ms/salary#edit`), #121.
 */
export const EDIT_HASH = "#edit";

/** Each deduction page's icon in the dropdown, as in the #119 prototype (variant E). */
const SCHEME_ICONS: Record<SchemeId, LucideIcon> = {
	epf: ShieldCheck,
	socso: HeartPulse,
	eis: Briefcase,
	pcb: Receipt,
};

/**
 * The main pages and the deduction pages, laptop and wider (#119 E). Below `lg` the landmark itself
 * is hidden, not only its links, so a phone has no empty navigation; the next ticket (#122) gives
 * phones the same pages in a drawer.
 */
function HeaderNav({ current }: { current?: SitePage }) {
	const { NAV, FOOTER } = useWords(SITE_WORDS);
	const href = usePageHref();
	const item = (page: "salary" | "map" | "about") => (
		<NavItem href={href(path(page))} isCurrent={current === page}>
			{NAV[page]}
		</NavItem>
	);
	return (
		<SiteNav
			aria-label={NAV.name}
			className="hidden lg:ms-6 lg:me-auto lg:block"
		>
			{item("salary")}
			{item("map")}
			<NavMenu
				label={NAV.deductions}
				currentLabel={NAV.thisPage}
				hasCurrentLabel={NAV.hasThisPage}
				currentId={current}
				items={SCHEMES.map((scheme) => ({
					id: scheme,
					href: href(path(scheme)),
					label: FOOTER.links[scheme],
					description: NAV.lines[scheme],
					icon: SCHEME_ICONS[scheme],
				}))}
			/>
			{item("about")}
		</SiteNav>
	);
}

/**
 * Edit details on a page other than Salary, laptop and wider: a link to Salary with the details
 * form open and its first field focused (`EDIT_HASH`). It goes to another page, so it's a link,
 * in the look of Salary's own Edit details button. It's always shown (Atif, #121): it reads "Add
 * your details" until complete details are saved on this device, then "Edit details". Below `lg`
 * the header stays as before #121.
 */
function EditDetailsLink() {
	const { NAV } = useWords(SITE_WORDS);
	const href = usePageHref();
	// Read as the page arrives: each page has its own header.
	const [hasDetails] = useState(detailsSaved);
	return (
		<RACLink
			href={href(`${path("salary")}${EDIT_HASH}`)}
			className={buttonStyles({
				variant: "secondary",
				// 44px tall, as the language link and Change display are, so the header is as tall on
				// every page; Salary at this width shows no Edit details (its form is always open).
				// "Add your details" is 35px wider than "Edit details" and the row stops at 72rem, so it
				// takes 12px less room around it to stay on one row (it was 9px over): the header with
				// saved details is as it was.
				class: `h-11 cursor-pointer max-lg:hidden ${hasDetails ? "me-1 px-4" : "px-3"}`,
			})}
		>
			{hasDetails ? NAV.edit : NAV.add}
		</RACLink>
	);
}

/**
 * Whether Salary's details are saved on this device (or, with storage blocked, in this tab), whole
 * and valid, as Salary checks them for a return visit: then the header's link edits them, and
 * until then it asks for them (#121).
 */
function detailsSaved(): boolean {
	const loaded = load();
	const saved = loaded.kind === "empty" ? null : loaded.saved;
	return (
		saved !== null &&
		isComplete({
			salary: saved.salary,
			age: saved.age,
			status: saved.status,
			children: saved.children,
		})
	);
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
 * Every page's header (#121): the wordmark, then on laptop and wider the site's navigation with
 * the page shown marked, and at the end Edit details, the language link (#109, only in a build
 * with the Malay pages) and Change display. Below `lg` it's the header from before #121: the
 * wordmark, then (on Salary) Edit details, the language link and Change display.
 *
 * Each page passes its own wordmark, as its link's options differ (Salary replaces, not-found
 * loads a whole page). With 200% text, `lg` (72.5rem) is 2320px wide, so the row has room at any
 * width it shows at; narrower, it's the phone header.
 */
export function SiteHeader({
	current,
	wordmark,
	salary,
	wholePageLoads = false,
}: {
	/** The page shown, marked in the navigation; none on the not-found page. */
	current?: SitePage;
	wordmark: ReactNode;
	/**
	 * On the Salary page: its own Edit details button (or nothing, when it has no breakdown or its
	 * form is always open), and a ref to the header, which sticks on a phone (spec #13 §3).
	 */
	salary?: { ref: Ref<HTMLElement>; edit: ReactNode };
	/** The not-found page: its links load a whole page, so the next page has its own shell. */
	wholePageLoads?: boolean;
}) {
	// The navigation is the same on every page; only the row's end differs: Salary's own Edit
	// details (or none) beside the language link and Change display, or elsewhere a link to Salary's
	// form before them.
	const row = (
		<>
			<HeaderNav current={current} />
			{salary ? (
				<div className="flex flex-wrap items-center justify-end gap-2">
					{salary.edit}
					<LanguageSwitch />
					<DisplaySettings />
				</div>
			) : (
				<>
					<EditDetailsLink />
					<HeaderSettings />
				</>
			)}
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
			{/* On Salary, gap-x-3 and Edit details' px-4 keep the wordmark and the buttons on one row
			    from 360px (PM22-1); at 320px they wrap, as Edit details alone did before #22. */}
			<div
				className={`mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-y-2 px-(--gutter-page) py-3 lg:max-w-6xl ${salary ? "gap-x-3" : "gap-x-4"}`}
			>
				{wordmark}
				{wholePageLoads ? <WholePageLoads>{row}</WholePageLoads> : row}
			</div>
		</header>
	);
}

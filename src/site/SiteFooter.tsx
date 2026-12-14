import { useId } from "react";
import { Link } from "#/design-system";
import {
	DEDUCTION_GUIDES,
	type GuideId,
	SCHEMES,
	type SchemeId,
} from "#/seo/pages";
import { usePageHref, useWords } from "./page-language";
import { GUIDE_GROUPS, sectionPath } from "./site-pages";
import { SITE_WORDS } from "./words";

/**
 * The footer on the Salary screen, the education pages, the guides and /about (spec #13 §3, #38,
 * #39): the Guides line, a link to /about, and the brand's disclaimer word for word. The Guides
 * line lists every group (#224, #308, brand.md), each on its own line under "Guides": the deduction
 * pages with How tax relief works last (#334), then each of `GUIDE_GROUPS` (Loans and credit, then
 * Savings and investments).
 * Appearance and motion are in the header, behind `DisplaySettings` (#22).
 * The Guides aren't sections: the header lists them too, as secondary pages in its More panel on
 * laptop and wider (#217) and in the Menu drawer below that (#122). The line stays: it's where a
 * page ends, and the drawer's links aren't on the page until it's opened, so this is the one list
 * of them always there.
 */
export function SiteFooter({
	current,
}: {
	/** The page this footer is on, if it links it: its link is marked as the current page. */
	current?: SchemeId | GuideId | "about";
}) {
	const { FOOTER, NAV } = useWords(SITE_WORDS);
	const href = usePageHref();
	const guidesId = useId();
	return (
		<footer className="mx-auto mt-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) pt-6 pb-10 lg:max-w-6xl">
			<nav
				aria-labelledby={guidesId}
				className="flex flex-col gap-1 text-small text-content-secondary"
			>
				<p id={guidesId} className="font-semibold">
					{FOOTER.nav}
				</p>
				<p>
					{FOOTER.deductions(
						[...SCHEMES, ...DEDUCTION_GUIDES].map((page) => (
							<Link
								key={page}
								href={href(`/${page}`)}
								aria-current={page === current ? "page" : undefined}
							>
								{FOOTER.links[page]}
							</Link>
						)),
					)}
				</p>
				{GUIDE_GROUPS.map(({ guides, sections, footer }) => (
					<p key={footer}>
						{FOOTER[footer]([
							...guides.map((guide) => (
								<Link
									key={guide}
									href={href(`/${guide}`)}
									aria-current={guide === current ? "page" : undefined}
								>
									{NAV[guide]}
								</Link>
							)),
							// A section of a page (#321), after the group's guides: never marked.
							...sections.map((section) => (
								<Link key={section} href={href(sectionPath(section))}>
									{NAV[section]}
								</Link>
							)),
						])}
					</p>
				))}
			</nav>
			<p className="text-small">
				<Link
					href={href("/about")}
					aria-current={current === "about" ? "page" : undefined}
					className="min-h-11 items-center"
				>
					{FOOTER.about}
				</Link>
			</p>
			<p className="text-small text-content-secondary">{FOOTER.disclaimer}</p>
		</footer>
	);
}

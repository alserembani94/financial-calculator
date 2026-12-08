import { Link } from "#/design-system";
import { SCHEMES, type SchemeId } from "#/seo/pages";
import { usePageHref, useWords } from "./page-language";
import { SITE_WORDS } from "./words";

/**
 * The footer on the Salary screen, the education pages and /about (spec #13 §3, #38, #39): a line
 * linking each education page, a link to /about, and the brand's disclaimer word for word.
 * Appearance and motion are in the header, behind `DisplaySettings` (#22).
 * The education pages aren't sections: the header lists them too, as secondary pages in its "How
 * deductions work" group, a dropdown on laptop and wider (#121) and a list in the Menu drawer below
 * that (#122). The line stays, in the same words: it's where a page ends, and the drawer's links
 * aren't on the page until it's opened, so this is the one list of them always there.
 */
export function SiteFooter({
	current,
}: {
	/** The page this footer is on, if it links it: its link is marked as the current page. */
	current?: SchemeId | "about";
}) {
	const { FOOTER } = useWords(SITE_WORDS);
	const href = usePageHref();
	return (
		<footer className="mx-auto mt-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) pt-6 pb-10 lg:max-w-6xl">
			<nav aria-label={FOOTER.nav}>
				<p className="text-small text-content-secondary">
					{FOOTER.line(
						SCHEMES.map((scheme) => (
							<Link
								key={scheme}
								href={href(`/${scheme}`)}
								aria-current={scheme === current ? "page" : undefined}
							>
								{FOOTER.links[scheme]}
							</Link>
						)),
					)}
				</p>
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

import { Fragment } from "react";
import { Link, MotionSwitcher, ThemeSwitcher } from "#/design-system";
import { DISCLAIMER } from "#/seo/brand";
import { SCHEMES, type SchemeId } from "#/seo/pages";

/** The footer's words. Each link names its scheme as the Salary screen's rows do. */
export const FOOTER = {
	nav: "How each deduction works",
	lead: "How each deduction works: ",
	links: { epf: "EPF", socso: "SOCSO", eis: "EIS", pcb: "PCB" },
	/** What goes between the links, and after the last: "EPF, SOCSO, EIS and PCB." */
	between: ", ",
	beforeLast: " and ",
	end: ".",
	/** The link to /about (#39), on every page with this footer. */
	about: "About Petawang and how it works things out",
} as const;

/**
 * The footer on the Salary screen, the education pages and /about (spec #13 §3, #38, #39): a line
 * linking each education page, a link to /about, the brand's disclaimer word for word, then
 * appearance and motion.
 * The education pages aren't sections, so they're reached from here, not a navigation bar.
 */
export function SiteFooter({
	current,
}: {
	/** The page this footer is on, if it links it: its link is marked as the current page. */
	current?: SchemeId | "about";
}) {
	return (
		<footer className="mx-auto mt-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) pt-6 pb-10 lg:max-w-6xl">
			<nav aria-label={FOOTER.nav}>
				<p className="text-small text-content-secondary">
					{FOOTER.lead}
					{SCHEMES.map((scheme, i) => (
						<Fragment key={scheme}>
							{i === 0
								? ""
								: i === SCHEMES.length - 1
									? FOOTER.beforeLast
									: FOOTER.between}
							<Link
								href={`/${scheme}`}
								aria-current={scheme === current ? "page" : undefined}
							>
								{FOOTER.links[scheme]}
							</Link>
						</Fragment>
					))}
					{FOOTER.end}
				</p>
			</nav>
			<p className="text-small">
				<Link
					href="/about"
					aria-current={current === "about" ? "page" : undefined}
					className="min-h-11 items-center"
				>
					{FOOTER.about}
				</Link>
			</p>
			<p className="text-small text-content-secondary">{DISCLAIMER}</p>
			<div className="flex flex-col gap-6">
				<ThemeSwitcher label="Appearance" />
				<MotionSwitcher label="Motion" />
			</div>
		</footer>
	);
}

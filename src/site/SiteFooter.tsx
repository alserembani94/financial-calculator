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
} as const;

/**
 * The footer on the Salary screen and the education pages (spec #13 §3, #38): a line linking
 * each education page, the brand's disclaimer word for word, then appearance and motion.
 * The education pages aren't sections, so they're reached from here, not a navigation bar.
 */
export function SiteFooter({
	current,
}: {
	/** The education page this footer is on, if any: its link is marked as the current page. */
	current?: SchemeId;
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
			<p className="text-small text-content-secondary">{DISCLAIMER}</p>
			<div className="flex flex-col gap-6">
				<ThemeSwitcher label="Appearance" />
				<MotionSwitcher label="Motion" />
			</div>
		</footer>
	);
}

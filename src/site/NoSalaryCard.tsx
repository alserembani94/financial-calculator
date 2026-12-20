import { useId } from "react";
import { Link as RACLink } from "react-aria-components";
import { buttonStyles, Card } from "#/design-system";
import { usePageHref } from "./page-language";
import { EDIT_HASH } from "./SiteHeader";

/**
 * A page's card for when no salary is saved (#295): what the page needs it for, and a button to
 * Salary's details form. Commitments and Tax relief share it, each with its own words.
 */
export function NoSalaryCard({
	title,
	line,
	button,
}: {
	title: string;
	line: string;
	button: string;
}) {
	const href = usePageHref();
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				{/* "membandingkan" is wider than a 314px phone's card at 200% text. */}
				<h2
					id={headingId}
					className="hyphens-auto text-title-sm wrap-break-word"
				>
					{title}
				</h2>
				<p className="text-body text-content-secondary">{line}</p>
				<div>
					<RACLink
						href={href(`/salary${EDIT_HASH}`)}
						className={buttonStyles({
							variant: "secondary",
							class: "cursor-pointer",
						})}
					>
						{button}
					</RACLink>
				</div>
			</Card>
		</section>
	);
}

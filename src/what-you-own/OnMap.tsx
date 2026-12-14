// What you own on Your map (#319; spec #306, story 5; copy §14): one net worth card, with the way to
// What you own. Its figures are the hero's on What you own (`whatYouOwn`), from the same list, the
// same age, the same commitments shown (a prefilled link's while they show, #229) and the same
// month, so the two pages never give two figures for one net worth.

import { useId, useState } from "react";
import type { Line } from "#/commitments";
import { thisMonth } from "#/commitments/storage";
import { Card, formatRinggit, Link } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { breakAfterCommas } from "./break-after-commas";
import { whatYouOwn } from "./calculate";
import type { Item } from "./index";
import { WHAT_YOU_OWN_WORDS } from "./words";

/**
 * Whether Your map shows the net worth card: once anything is entered on What you own (EPF, even
 * at 0.00 in every account, counts). Your map's intro says so only then (`PAGE.netWorth`, #319).
 */
export const showsNetWorth = (items: readonly Item[]) => items.length > 0;

/**
 * Your map's net worth card: net worth, "Without EPF: {amount}" and "See What you own". Nothing
 * while What you own's list is empty, EPF not entered and nothing else added: What you own shows
 * its empty state then, and the card would show what's owed on Commitments alone as a net worth.
 * EPF entered, even at 0.00 in every account, is something entered: EPF is listed then.
 *
 * Like the hero, it has no signal: net worth has no published benchmark (CLAUDE.md, "A benchmark
 * must come from a named public body").
 */
export function NetWorthOnMap({
	items,
	age,
	lines,
}: {
	/** What you own's list as kept. */
	items: readonly Item[];
	/** The age saved with Salary's details, as What you own reads it: EPF's accounts by it. */
	age: number | null;
	/** The commitments the page shows: the saved ones, or a link's while they show (#229). */
	lines: readonly Line[];
}) {
	const { HERO, ON_MAP } = useWords(WHAT_YOU_OWN_WORDS);
	const href = usePageHref();
	// This month, read once as the page arrives, as What you own reads it.
	const [month] = useState(thisMonth);
	const headingId = useId();
	if (!showsNetWorth(items)) return null;
	const { net, withoutEpf } = whatYouOwn(items, { age, lines, month });
	return (
		<section aria-labelledby={headingId}>
			{/* A figure wider than the card (millions, at 200% text on a phone) breaks only after a
			    comma, as on What you own (QA310-1). */}
			<Card>
				<div className="@container flex flex-col gap-1">
					<h2
						id={headingId}
						className="text-small font-semibold text-content-secondary"
					>
						{HERO.label}
					</h2>
					<p
						className="text-measure-fit tabular-nums text-content-primary"
						data-figure="net-worth"
						data-sen={net}
					>
						{breakAfterCommas(formatRinggit(net))}
					</p>
					<p className="text-small text-content-secondary">
						{ON_MAP.withoutEpf(
							<span
								key="without-epf"
								className="tabular-nums"
								data-figure="without-epf"
								data-sen={withoutEpf}
							>
								{breakAfterCommas(formatRinggit(withoutEpf))}
							</span>,
						)}
					</p>
				</div>
				<div>
					<Link href={href("/what-you-own")} className="min-h-11 items-center">
						{ON_MAP.link}
					</Link>
				</div>
			</Card>
		</section>
	);
}

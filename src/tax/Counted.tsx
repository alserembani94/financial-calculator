import { useId, useState } from "react";
import { Card, Disclosure, formatRinggit, Link } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { EDIT_HASH } from "#/site/SiteHeader";
import type { AlreadyCounted } from "./calculate";
import { TAX_WORDS } from "./words";

/** A row of "See what's included": its name and, for a plain relief, its amount. */
const ROW =
	"flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line-neutral py-2 first:border-t-0 first:pt-0";

/**
 * "Already counted from Salary" (copy §5, #288): one line with the total, and "See what's included"
 * opening the rows: yourself, your spouse, your children, EPF, SOCSO and EIS, and LINDUNG 24 Jam
 * from 2027, each with its
 * amount on the right. Shown only with a saved salary (#295).
 */
export function Counted({ counted }: { counted: AlreadyCounted }) {
	const { COUNTED } = useWords(TAX_WORDS);
	const href = usePageHref();
	const headingId = useId();
	const [open, setOpen] = useState(false);
	const { self, spouse, children, epf, socsoEis, lindung, total } = counted;
	const amount = (text: string) => (
		<span className="ms-auto text-end tabular-nums text-content-primary">
			{text}
		</span>
	);
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h3
					id={headingId}
					className="text-title-sm wrap-anywhere"
					data-figure="already-counted"
					data-sen={total}
				>
					{COUNTED.line(total)}
				</h3>
				<Disclosure
					title={COUNTED.open}
					level={4}
					isExpanded={open}
					onExpandedChange={setOpen}
				>
					<ul className="flex flex-col text-body text-content-primary">
						<li className={ROW} data-figure="counted-self" data-sen={self}>
							<span>{COUNTED.self}</span>
							{amount(formatRinggit(self))}
						</li>
						{spouse !== null ? (
							<li
								className={ROW}
								data-figure="counted-spouse"
								data-sen={spouse}
							>
								<span>{COUNTED.spouse}</span>
								{amount(formatRinggit(spouse))}
							</li>
						) : null}
						{children ? (
							<li
								className={ROW}
								data-figure="counted-children"
								data-sen={children.total}
							>
								<span>{COUNTED.children(children.count, children.each)}</span>
								{amount(formatRinggit(children.total))}
							</li>
						) : null}
						<li className={ROW} data-figure="counted-epf" data-sen={epf.used}>
							<span>{COUNTED.epf}</span>
							{amount(COUNTED.usedOf(epf.used, epf.cap))}
						</li>
						<li
							className={ROW}
							data-figure="counted-socso-eis"
							data-sen={socsoEis.used}
						>
							<span>{COUNTED.socsoEis}</span>
							{amount(COUNTED.usedOf(socsoEis.used, socsoEis.cap))}
							<span className="basis-full text-small text-content-secondary">
								{COUNTED.socsoEisNote}
							</span>
						</li>
						{lindung ? (
							<li
								className={ROW}
								data-figure="counted-lindung"
								data-sen={lindung.used}
							>
								<span>{COUNTED.lindung}</span>
								{amount(COUNTED.usedOf(lindung.used, lindung.cap))}
								<span className="basis-full text-small text-content-secondary">
									{COUNTED.lindungNote}
								</span>
							</li>
						) : null}
					</ul>
					<p className="mt-3">{COUNTED.inPcb}</p>
					{/* Only while open, as Commitments' links in a panel: a closed panel's link would be
					    hidden but focusable to some browsers (axe's aria-hidden-focus). */}
					{open ? (
						<p className="mt-2">
							<Link
								href={href(`/salary${EDIT_HASH}`)}
								className="min-h-11 items-center"
							>
								{COUNTED.edit}
							</Link>
						</p>
					) : null}
				</Disclosure>
			</Card>
		</section>
	);
}

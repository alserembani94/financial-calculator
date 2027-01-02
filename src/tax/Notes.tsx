// What ends Tax relief: Good to know and the sources. Split from ./TaxReliefScreen.tsx (#528).

import { useId } from "react";
import { Card, Link } from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import {
	ASNB_ZAKAT_SOURCE,
	FORM_BE_SOURCE,
	TAX_2027_SOURCE_IDS,
	TAX_2027_SOURCE_LINKS,
	TAX_2027_SOURCES_CHECKED,
	TAX_SOURCE_IDS,
	TAX_SOURCE_LINKS,
	TAX_SOURCES_CHECKED,
	ZAKAT_SOURCE,
} from "./sources";
import { TAX_WORDS } from "./words";

/**
 * "Good to know" (copy §11): facts, never a plan. With a result, first the two notes on why a payslip
 * can differ from it, moved off the refund card so the card stays short enough to keep in view (#528).
 */
export function GoodToKnow({ hasResult }: { hasResult: boolean }) {
	const { KNOW, RESULT } = useWords(TAX_WORDS);
	const headingId = useId();
	return (
		<section aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{KNOW.title}
				</h2>
				<ul className="flex list-disc flex-col gap-2 ps-5 text-body">
					{[
						...(hasResult ? [RESULT.payslipGap, RESULT.takeHome] : []),
						...KNOW.lines,
					].map((line) => (
						<li key={line}>{line}</li>
					))}
				</ul>
			</Card>
		</section>
	);
}

/**
 * The sources (copy §12): each linked in the page's language, then the day they were checked. With
 * zakat, PPZ's (PM329-3), LHDN's Form BE notes and ASNB's page too, apart, each with the day it was checked.
 */
export function Sources({ zakat }: { zakat: boolean }) {
	const { SOURCES } = useWords(TAX_WORDS);
	const { READING, CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	const headingId = useId();
	// Each on its own line, so each is the 44px target the other links are (#335).
	const link = (href: string, title: string) => (
		<Link
			href={href}
			target="_blank"
			newTabLabel={CONTROLS.newTab}
			className="min-h-11 items-center"
		>
			{title}
		</Link>
	);
	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-3">
			<h2 id={headingId} className="text-title-sm">
				{READING.sources}
			</h2>
			<ul className="flex flex-col gap-2 text-small">
				{TAX_SOURCE_IDS.map((id) => (
					<li key={id}>
						{link(TAX_SOURCE_LINKS[id][lang], SOURCES.titles[id])}
					</li>
				))}
			</ul>
			<p className="text-small text-content-secondary">
				{SOURCES.checked(TAX_SOURCES_CHECKED)}
			</p>
			<ul className="flex flex-col gap-2 text-small">
				{TAX_2027_SOURCE_IDS.map((id) => (
					<li key={id}>
						{link(TAX_2027_SOURCE_LINKS[id], SOURCES.titles[id])}
					</li>
				))}
			</ul>
			<p className="text-small text-content-secondary">
				{SOURCES.checked(TAX_2027_SOURCES_CHECKED)}
			</p>
			{zakat ? (
				<>
					<ul className="flex flex-col gap-2 text-small">
						<li data-source="ppz">{link(ZAKAT_SOURCE.href, SOURCES.ppz)}</li>
					</ul>
					<p className="text-small text-content-secondary">
						{SOURCES.checked(ZAKAT_SOURCE.checkedOn)}
					</p>
					<ul className="flex flex-col gap-2 text-small">
						<li data-source="form-be">
							{link(FORM_BE_SOURCE.href, SOURCES.formBe)}
						</li>
						{/* Checked the same day, so under the same line. */}
						<li data-source="asnb">
							{link(ASNB_ZAKAT_SOURCE.href, SOURCES.asnb)}
						</li>
					</ul>
					<p className="text-small text-content-secondary">
						{SOURCES.checked(FORM_BE_SOURCE.checkedOn)}
					</p>
				</>
			) : null}
		</section>
	);
}

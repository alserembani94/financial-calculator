import type { ReactNode } from "react";
import {
	CCRIS_PARTICIPANTS,
	CCRIS_REPORT,
	type CommitmentsSource,
	ECCRIS_FAQ,
} from "#/commitments/sources";
import { Link, SourceNote, Wordmark } from "#/design-system";
import { LICENSE, PAGES } from "#/seo/pages";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { GUIDE_WORDS } from "./words";

const sentence = "text-body";
const quiet = "text-small text-content-secondary";

/** A headed section, as the education pages have theirs: its h2 names it for screen readers. */
function Section({
	id,
	title,
	children,
}: {
	id: string;
	title: string;
	children: ReactNode;
}) {
	return (
		<section aria-labelledby={id} className="flex flex-col gap-3">
			<h2 id={id} className="text-title-sm">
				{title}
			</h2>
			{children}
		</section>
	);
}

/** A source, linked in the page's language, opening in a new tab, with the day it was checked. */
function Source({
	source,
	title,
}: {
	source: CommitmentsSource;
	title: string;
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	return (
		<SourceNote
			publisher={source.publisher}
			title={title}
			checkedOn={source.checkedOn}
			href={source.href[lang]}
			sourceLabel={CONTROLS.source}
			checkedLabel={CONTROLS.checked}
			newTabLabel={CONTROLS.newTab}
		/>
	);
}

/**
 * "What is CCRIS?" (#224, copy §14), the first of the Guides' "Loans and credit" pages: shaped like
 * the education pages (headed sections, sources with their dates, the licence and updated lines,
 * the site's header and footer), with no calculator. It explains the record; it never names a
 * credit bureau or a lender, never asks for a report, and says nothing about anyone's own record.
 * Its one link into the app goes to Commitments.
 */
export function CcrisPage() {
	const { CCRIS, GUIDE_TEXT } = useWords(GUIDE_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const href = usePageHref();
	const updated = PAGES.find((p) => p.id === "ccris")?.dateModified;
	const [before, licence, after] = GUIDE_TEXT.licence;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader current="ccris" wordmark={<Wordmark href={href("/")} />} />
			<main className="mx-auto w-full max-w-2xl px-(--gutter-page) py-6 lg:max-w-6xl">
				<article
					aria-labelledby="page-heading"
					className="flex max-w-2xl flex-col gap-8"
				>
					<h1
						id="page-heading"
						// A long word at 200% text breaks rather than push the page sideways.
						className="hyphens-auto font-display text-title-lg wrap-break-word"
					>
						{CCRIS.title}
					</h1>

					<Section id="what-it-is" title={CCRIS.whatItIs.heading}>
						{CCRIS.whatItIs.text.map((text) => (
							<p key={text} className={sentence}>
								{text}
							</p>
						))}
					</Section>

					<Section id="what-it-holds" title={CCRIS.holds.heading}>
						<p className={sentence}>{CCRIS.holds.text}</p>
					</Section>

					<Section id="what-it-does-not-hold" title={CCRIS.doesNotHold.heading}>
						<p className={sentence}>{CCRIS.doesNotHold.text}</p>
					</Section>

					<Section id="who-can-see-it" title={CCRIS.whoCanSee.heading}>
						<ul className="flex list-disc flex-col gap-1 ps-5 text-body">
							{CCRIS.whoCanSee.items.map((item) => (
								<li key={item}>{item}</li>
							))}
						</ul>
					</Section>

					<Section id="if-an-entry-is-wrong" title={CCRIS.wrong.heading}>
						<p className={sentence}>{CCRIS.wrong.text}</p>
					</Section>

					<p>
						<Link
							id="ccris-to-commitments"
							href={href("/commitments")}
							className="min-h-11 items-center"
						>
							{CCRIS.toCommitments}
						</Link>
					</p>

					<Section id="sources" title={GUIDE_TEXT.sources}>
						<Source source={CCRIS_REPORT} title={CCRIS.sources.report} />
						<Source source={ECCRIS_FAQ} title={CCRIS.sources.faq} />
						<Source
							source={CCRIS_PARTICIPANTS}
							title={CCRIS.sources.participants}
						/>
					</Section>

					<div className="flex flex-col gap-1">
						<p className={quiet}>
							{before}
							<Link
								href={LICENSE}
								target="_blank"
								newTabLabel={CONTROLS.newTab}
							>
								{licence}
							</Link>
							{after}
						</p>
						{updated ? (
							<p className={quiet}>{GUIDE_TEXT.updated(updated)}</p>
						) : null}
					</div>
				</article>
			</main>
			<SiteFooter current="ccris" />
		</div>
	);
}

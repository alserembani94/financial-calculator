import { Fragment, type ReactNode } from "react";
import { LATEST_YEAR, sources } from "#/breakdown";
import { InlineAlert, Link, SourceNote, Wordmark } from "#/design-system";
import { EDUCATION_WORDS } from "#/education/words";
import { SHARED_SALARY_WORDS } from "#/salary/shared/words";
import { CALCULATOR_TOOL, LICENSE, PAGES, SCHEMES } from "#/seo/pages";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";
import { isWritten, WHO, type Who } from "./who";
import { ABOUT_WORDS } from "./words";

// A long word (the site's host in the credit line) breaks rather than push the page sideways at
// 200% text.
const sentence = "text-body wrap-break-word";
const quiet = "text-small text-content-secondary";
const subheading = "text-body font-semibold";
// An address is one long word. In a link (inline-flex), the paragraph's wrap-break-word doesn't
// shrink the link's minimum width; wrap-anywhere does, so it breaks rather than push the page
// sideways (320px, 200% text).
const breakable = "wrap-anywhere";

/** "admin@example.com" with a preferred break after the "@", so a narrow screen breaks it there first. */
function address(text: string): ReactNode {
	const at = text.indexOf("@");
	if (at < 0) return text;
	return (
		<>
			{text.slice(0, at + 1)}
			<wbr />
			{text.slice(at + 1)}
		</>
	);
}

/**
 * A web address with preferred breaks after "//" and before each ".", so a narrow screen breaks it
 * at those points before it breaks inside a word (320px, 200% text). `<wbr>` adds no text, so the
 * text, and a copy of it, is still exactly the address.
 */
function webAddress(url: string): ReactNode {
	const parts = url.split(/(?<=\/\/)|(?=\.)/);
	return parts.map((part, i) => {
		// Where the part starts in the address: unique, and the same on every render.
		const at = parts.slice(0, i).join("").length;
		return (
			<Fragment key={at}>
				{i > 0 ? <wbr /> : null}
				{part}
			</Fragment>
		);
	});
}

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

/**
 * "Who's behind it": the owner's words and contact route (./who.ts), in the page's language. Until
 * the owner has written them in that language, a clearly marked placeholder, and nothing drafted
 * or translated in their place.
 */
export function WhoSection({ who = WHO }: { who?: Who | null }) {
	const { ABOUT_TEXT: T } = useWords(ABOUT_WORDS);
	const lang = useLang();
	const paragraphs = who?.paragraphs[lang] ?? [];
	const profile = who?.profile;
	// The merge gate's test (./who.ts): a blank paragraph or link isn't written.
	const written =
		paragraphs.length > 0 &&
		paragraphs.every(isWritten) &&
		(!profile || isWritten(profile.text[lang]));
	return (
		<Section id="who" title={T.sections.who}>
			{who && written ? (
				<>
					{paragraphs.map((p) => (
						<p key={p} className={sentence}>
							{p}
						</p>
					))}
					<p className={sentence}>
						{T.contact}
						<Link className={breakable} href={who.contact.href}>
							{address(who.contact.text)}
						</Link>
					</p>
					{profile && (
						<p className={sentence}>
							{T.profile}
							<Link className={breakable} href={profile.href}>
								{profile.text[lang]}
							</Link>
						</p>
					)}
				</>
			) : (
				<InlineAlert tone="warning" title={T.placeholder.title}>
					{T.placeholder.body}
				</InlineAlert>
			)}
		</Section>
	);
}

/** A link to one of Petawang's pages, in the list at the end. */
function PageLink({ href, children }: { href: string; children: ReactNode }) {
	return (
		<li>
			<Link href={href} className="min-h-11 items-center">
				{children}
			</Link>
		</li>
	);
}

/**
 * About and methodology (#39): what Petawang is, who's behind it, what it isn't, how its figures
 * are worked out and checked, what happens to what you enter, the calculator tool (#242), how to
 * reuse its rules and text, and its pages, in that order.
 */
export function AboutPage() {
	const { CONTROLS, FOOTER, sourcePublisher, sourceTitle } =
		useWords(SITE_WORDS);
	const {
		ABOUT_TEXT: T,
		IS_NOT,
		LONG_ABOUT,
		OG_TITLES,
		PRIVACY_LINE,
	} = useWords(ABOUT_WORDS);
	// Each string has one home: the disclaimer is the footer's, the headings the education
	// pages', the assumptions the Salary screen's.
	const { headline } = useWords(EDUCATION_WORDS);
	const { ASSUMPTIONS } = useWords(SHARED_SALARY_WORDS);
	const href = usePageHref();
	const updated = PAGES.find((p) => p.id === "about")?.dateModified;
	const [rfBefore, rfLink, rfAfter] = T.how.rulesFile;
	const [lBefore, lFile, lSummary, lLlms, lMiddle, lLicence, lAfter] =
		T.reuse.licence;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader current="about" wordmark={<Wordmark href={href("/")} />} />
			<main className="mx-auto w-full max-w-2xl px-(--gutter-page) py-6 lg:max-w-6xl">
				<article
					aria-labelledby="page-heading"
					className="flex max-w-2xl flex-col gap-8"
				>
					<h1
						id="page-heading"
						className="hyphens-auto font-display text-title-lg wrap-break-word"
					>
						{OG_TITLES.about}
					</h1>

					<Section id="what" title={T.sections.what}>
						<p className={sentence}>{LONG_ABOUT}</p>
					</Section>

					<WhoSection />

					<Section id="is-not" title={T.sections.isNot}>
						<ul className="flex list-disc flex-col gap-1 ps-5 text-body wrap-break-word">
							{IS_NOT.map(([lead, rest]) => (
								<li key={lead}>
									<strong className="font-semibold">{lead}</strong> {rest}
								</li>
							))}
						</ul>
						<p className={sentence}>{FOOTER.disclaimer}</p>
					</Section>

					<Section id="how" title={T.sections.how}>
						<h3 className={subheading}>{T.how.sourcesHeading}</h3>
						<p className={sentence}>{T.how.sources}</p>
						<div className="flex flex-col gap-2">
							{sources(LATEST_YEAR).map((source) => (
								<SourceNote
									key={source.publisher}
									publisher={sourcePublisher(source.id)}
									title={sourceTitle(source.id, LATEST_YEAR)}
									checkedOn={source.checkedOn}
									href={source.href}
									sourceLabel={CONTROLS.source}
									checkedLabel={CONTROLS.checked}
									newTabLabel={CONTROLS.newTab}
								/>
							))}
						</div>
						<h3 className={subheading}>{T.how.lawHeading}</h3>
						<p className={sentence}>{T.how.law}</p>
						<h3 className={subheading}>{T.how.roundingHeading}</h3>
						{T.how.rounding.map((line) => (
							<p key={line} className={sentence}>
								{line}
							</p>
						))}
						<p className={sentence}>
							{rfBefore}
							{/* A whole page load: the rules file is a file, not a route. */}
							<Link href="/rules.json" routerOptions={{ reloadDocument: true }}>
								{rfLink}
							</Link>
							{rfAfter}
						</p>
						<h3 className={subheading}>{T.how.checkedHeading}</h3>
						<p className={sentence}>{T.how.checked}</p>
						<h3 className={subheading}>{T.how.assumptionsHeading}</h3>
						<ul className="flex list-disc flex-col gap-1 ps-5 text-body wrap-break-word">
							<li>{ASSUMPTIONS.sameSalary}</li>
							<li>{ASSUMPTIONS.noExtras}</li>
							<li>{ASSUMPTIONS.oneEmployer}</li>
						</ul>
					</Section>

					<Section id="data" title={T.sections.data}>
						<p className={sentence}>{PRIVACY_LINE}</p>
						{T.data.map((line) => (
							<p key={line} className={sentence}>
								{line}
							</p>
						))}
					</Section>

					{/* After "Your data": the tool's promise sits beside the pages' own (ADR-0010). */}
					<Section id="tool" title={T.sections.tool}>
						<p className={sentence}>{T.tool.what}</p>
						<p className={sentence}>{T.tool.sends}</p>
						<p className={sentence}>{T.tool.host}</p>
						<p className={sentence}>{T.tool.provider}</p>
						<p className={sentence}>{T.tool.pages}</p>
						<h3 className={subheading}>{T.tool.addHeading}</h3>
						<p className={sentence}>{T.tool.addIntro}</p>
						<ol className="flex list-decimal flex-col gap-1 ps-5 text-body wrap-break-word">
							{T.tool.steps.map((step, i) => (
								<li key={step}>
									{step}
									{/* The address after the last step. Not a link: it answers only an assistant. */}
									{i === T.tool.steps.length - 1 ? (
										<code className={`font-numeric ${breakable}`}>
											{webAddress(CALCULATOR_TOOL)}
										</code>
									) : null}
								</li>
							))}
						</ol>
						<p className={sentence}>{T.tool.plans}</p>
					</Section>

					<Section id="reuse" title={T.sections.reuse}>
						<p className={sentence}>
							{lBefore}
							<Link href="/rules.json" routerOptions={{ reloadDocument: true }}>
								{lFile}
							</Link>
							{lSummary}
							<Link href="/llms.txt" routerOptions={{ reloadDocument: true }}>
								{lLlms}
							</Link>
							{lMiddle}
							<Link
								href={LICENSE}
								target="_blank"
								newTabLabel={CONTROLS.newTab}
							>
								{lLicence}
							</Link>
							{lAfter}
						</p>
						<p className={sentence}>{T.reuse.law}</p>
						<p className={sentence}>{T.reuse.credit}</p>
					</Section>

					<Section id="pages" title={T.sections.pages}>
						<ul className="flex flex-col">
							<PageLink href={href("/salary")}>{OG_TITLES.salary}</PageLink>
							{SCHEMES.map((scheme) => (
								<PageLink key={scheme} href={href(`/${scheme}`)}>
									{headline(scheme)}
								</PageLink>
							))}
						</ul>
					</Section>

					{updated ? <p className={quiet}>{T.updated(updated)}</p> : null}
				</article>
			</main>
			<SiteFooter current="about" />
		</div>
	);
}

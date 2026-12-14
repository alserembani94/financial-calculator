import { RouterProvider } from "react-aria-components";
import { Link, ownLineLink } from "#/design-system";
import { usePageHref, useWords } from "#/site/page-language";
import { Section } from "#/site/ReadingPage";
import { sectionPath } from "#/site/site-pages";
import { SITE_WORDS } from "#/site/words";
import { GuidePage, sentence } from "./GuidePage";
import { SourceLink } from "./SourceLink";
import {
	ACCESS_GROUPS,
	type AccessGroup,
	GROUP_ORDER,
	KIND_SOURCES,
	type SavingsKind,
} from "./savings-kinds";
import type { SavingsSource } from "./savings-sources";
import type { Fact, KindWords } from "./wording";
import { GUIDE_WORDS } from "./words";

/** The id of an access group's h2, which "On this page" links to. */
const groupId = (group: AccessGroup) => `group-${group}`;

/** The id of the "On this page" heading, which names its navigation (as an article's, #167). */
const CONTENTS_ID = "on-this-page";

/**
 * Follows a link to a part of this page as the browser does without the app, as an article's "On
 * this page" does (src/articles/ArticleElements.tsx): a fragment navigation, which scrolls to the
 * heading and starts the next Tab there. The app's router would read "#…" as an address; the
 * address's path doesn't change, so the title and the h1's focus (`useHeadingFocus`) stay.
 */
function toFragment(href: string) {
	window.location.hash = href;
}

/**
 * "On this page" (#308, owner approved): after the intro, a link to each access group's section,
 * named by its heading, so a long page can be crossed in one step. A named navigation, each link
 * a 44px target, as it stands alone on its line.
 */
function Contents() {
	const { SAVINGS } = useWords(GUIDE_WORDS);
	return (
		<nav aria-labelledby={CONTENTS_ID} className="flex flex-col gap-1">
			<h2 id={CONTENTS_ID} className="text-body font-semibold">
				{SAVINGS.contents}
			</h2>
			<RouterProvider navigate={toFragment}>
				<ol className="flex flex-col text-body">
					{GROUP_ORDER.map((group) => (
						<li key={group}>
							<Link href={`#${groupId(group)}`} className={ownLineLink}>
								{SAVINGS.groups[group].heading}
							</Link>
						</li>
					))}
				</ol>
			</RouterProvider>
		</nav>
	);
}

/**
 * After a kind's "Where to check" line (#321): a link to "How to check a firm or scheme", which
 * explains each register, on its own line, the link itself a 44px target (CR321-5). The register's
 * own link stays first.
 */
function CheckGuide() {
	const { SAVINGS, CHECK_FIRM } = useWords(GUIDE_WORDS);
	const href = usePageHref();
	return (
		<p className="flex min-h-11 flex-wrap items-center gap-x-1">
			{SAVINGS.checkGuide}{" "}
			<Link href={href("/check-a-firm")} className={ownLineLink}>
				{CHECK_FIRM.title}
			</Link>
		</p>
	);
}

/**
 * After EPF's "Taking money out" line (#321, copy §26, owner approved): a link to "Your EPF
 * accounts" on the EPF page, which explains each account, on its own line, the link a 44px target,
 * named as the Guides name the section, as "More on each register:" is laid out (`CheckGuide`).
 */
function AccountsGuide() {
	const { SAVINGS } = useWords(GUIDE_WORDS);
	const { NAV } = useWords(SITE_WORDS);
	const href = usePageHref();
	return (
		<p className="flex min-h-11 flex-wrap items-center gap-x-1">
			{SAVINGS.accountsGuide}{" "}
			<Link href={href(sectionPath("epf-accounts"))} className={ownLineLink}>
				{NAV["epf-accounts"]}
			</Link>
		</p>
	);
}

/** A fact: its sentence, or its sentence and then its link (`KIND_SOURCES`). */
function FactText({
	fact,
	source,
}: {
	fact: Fact;
	source: SavingsSource | undefined;
}) {
	if (typeof fact === "string") return fact;
	if (!source) throw new Error(`No source for the link "${fact.link}"`);
	return (
		<>
			{fact.text} <SourceLink source={source}>{fact.link}</SourceLink>
		</>
	);
}

/**
 * One kind (#308): its name as an h3 with its picker line under it, then its facts as a list of
 * terms, each named the same for every kind, in the same order: what it is, what moves its value,
 * who oversees or protects it, taking money out, its Shariah status where the scheme states one,
 * tax relief, its own record, and where to check a firm, where there's a register for it. A plain
 * section, not a named region: fourteen more landmarks would crowd a screen reader's list (CR308-13).
 * The "Where to check" row ends with a link to "How to check a firm or scheme" (#321), and EPF's
 * "Taking money out" with a link to "Your EPF accounts" on the EPF page (#321, copy §26).
 */
function Kind({ kind }: { kind: SavingsKind }) {
	const { SAVINGS } = useWords(GUIDE_WORDS);
	const words: KindWords = SAVINGS.kinds[kind];
	const links = KIND_SOURCES[kind];
	const { labels } = SAVINGS;
	const rows: (readonly [string, Fact, SavingsSource | undefined])[] = [
		[labels.whatItIs, words.whatItIs, undefined],
		[labels.value, words.value, undefined],
		[labels.oversight, words.oversight, undefined],
		[labels.takingOut, words.takingOut, undefined],
		...(words.shariah === undefined
			? []
			: [[labels.shariah, words.shariah, links.shariah] as const]),
		[labels.taxRelief, words.taxRelief, undefined],
		[labels.record, words.record, links.record],
		...(words.check === undefined
			? []
			: [[labels.check, words.check, links.check] as const]),
	];
	return (
		<section className="flex flex-col gap-2" data-kind={kind}>
			<div className="flex flex-col">
				<h3 id={`kind-${kind}`} className="text-body font-semibold">
					{words.name}
				</h3>
				<p className="text-small text-content-secondary">{words.line}</p>
			</div>
			<dl className="flex flex-col gap-2 text-body">
				{rows.map(([label, fact, source]) => (
					<div key={label} className="flex flex-col">
						<dt className="text-small font-semibold text-content-secondary">
							{label}
						</dt>
						{/* A sentence, so its link is an inline target (WCAG 2.5.8), as the Sources' are. */}
						<dd>
							<p className="wrap-break-word">
								<FactText fact={fact} source={source} />
							</p>
							{label === labels.check ? <CheckGuide /> : null}
							{kind === "epf" && label === labels.takingOut ? (
								<AccountsGuide />
							) : null}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

/**
 * "Kinds of savings and investments" (#308, #301's resolution, spec #306 story 90 and 91), the
 * first page of the Guides' "Savings and investments" group: the 14 kinds What you own lists,
 * grouped by access group, each with the same facts in the same order, then the guide's sources.
 * "On this page", after the intro, links to each group.
 * "Available now" also gives BNM's 2024 survey figure on emergency cash, as a dated national fact
 * (story 91). It shows no rate, never names a platform, app or firm, and never labels anything
 * Shariah itself: a scheme's status is in its own words, with its source. Registers are linked,
 * never copied. No calculator and no link into the app: What you own isn't built yet. Its links on
 * the site go to "How to check a firm or scheme" and EPF's "Your EPF accounts" (#321).
 */
export function SavingsPage() {
	const { SAVINGS } = useWords(GUIDE_WORDS);
	return (
		<GuidePage guide="savings-and-investments" title={SAVINGS.title}>
			<div className="flex flex-col gap-3">
				{SAVINGS.intro.map((text) => (
					<p key={text} className={sentence}>
						{text}
					</p>
				))}
			</div>
			<Contents />
			{GROUP_ORDER.map((group) => (
				<Section
					key={group}
					id={groupId(group)}
					title={SAVINGS.groups[group].heading}
				>
					<p className={sentence}>{SAVINGS.groups[group].note}</p>
					{group === "now" ? (
						<p className={sentence} data-fact="emergency-cash">
							{SAVINGS.emergencyCash}
						</p>
					) : null}
					<div className="flex flex-col gap-6 pt-2">
						{ACCESS_GROUPS[group].map((kind) => (
							<Kind key={kind} kind={kind} />
						))}
					</div>
				</Section>
			))}
		</GuidePage>
	);
}

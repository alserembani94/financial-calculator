import { Link } from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import { Section } from "#/site/ReadingPage";
import { SITE_WORDS } from "#/site/words";
import { GuidePage, languageNoted, sentence } from "./GuidePage";
import {
	ACCESS_GROUPS,
	GROUP_ORDER,
	KIND_SOURCES,
	type SavingsKind,
} from "./savings-kinds";
import type { SavingsSource } from "./savings-sources";
import type { Fact, KindWords } from "./wording";
import { GUIDE_WORDS } from "./words";

/**
 * A register or record, linked on its publisher's site in the page's language, in a new tab. A page
 * only in the other language says so in the link, as the Sources do (PM308-7).
 */
function SourceLink({
	source,
	children,
}: {
	source: SavingsSource;
	children: string;
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const { GUIDE_TEXT } = useWords(GUIDE_WORDS);
	const lang = useLang();
	return (
		<Link
			href={source.href[lang]}
			target="_blank"
			newTabLabel={CONTROLS.newTab}
		>
			{languageNoted(source, children, GUIDE_TEXT)}
		</Link>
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
 * "Available now" also gives BNM's 2024 survey figure on emergency cash, as a dated national fact
 * (story 91). It shows no rate, never names a platform, app or firm, and never labels anything
 * Shariah itself: a scheme's status is in its own words, with its source. Registers are linked,
 * never copied. No calculator and no link into the app: What you own isn't built yet.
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
			{GROUP_ORDER.map((group) => (
				<Section
					key={group}
					id={`group-${group}`}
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

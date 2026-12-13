import type { ReactNode } from "react";
import { ownLineLink } from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import { Section } from "#/site/ReadingPage";
import {
	BNM_SIGNS,
	FIRM_SECTIONS,
	type FirmSection,
	MALAY_NAMES,
	type QuotedSign,
	SC_SIGNS,
	SC_TIPU,
	SECTION_ORDER,
} from "./check-a-firm";
import { GuidePage, sentence } from "./GuidePage";
import { SourceLink } from "./SourceLink";
import { BNM_SCAMS, type SavingsSource, SC_SCAMS } from "./savings-sources";
import type { RegisterWords } from "./wording";
import { GUIDE_WORDS } from "./words";

/**
 * Text with the SC's Malay names in it ("Semak Sebelum Labur", "TIPU"): on the English page each
 * is marked as Malay (`lang="ms"`, WCAG 3.1.2, CR321-4), so a screen reader says it in Malay. On
 * the Malay page the text is as it is.
 */
function MalayMarked({ text }: { text: string }) {
	const lang = useLang();
	if (lang !== "en") return text;
	const parts: ReactNode[] = [];
	let at = 0;
	for (const name of text.matchAll(MALAY_NAMES)) {
		parts.push(
			text.slice(at, name.index),
			<span key={name.index} lang="ms">
				{name[0]}
			</span>,
		);
		at = name.index + name[0].length;
	}
	parts.push(text.slice(at));
	return parts;
}

/** Each section's h2 id: "checks-sc", "checks-bnm", … */
const sectionId = (section: FirmSection) => `checks-${section}`;

/**
 * One register (#321): its name as an h3, what it tells you, then its link on its publisher's site
 * in a new tab, on its own line, as a 44px target. A plain section, not a named region, as the
 * savings guide's kinds are (CR308-13).
 */
function Register({
	words,
	source,
}: {
	words: RegisterWords;
	source: SavingsSource;
}) {
	return (
		<section className="flex flex-col gap-1">
			<h3 className="text-body font-semibold">
				<MalayMarked text={words.name} />
			</h3>
			<p className={sentence}>{words.text}</p>
			<p className="flex min-h-11 items-center text-body">
				<SourceLink source={source} className={ownLineLink}>
					{words.link}
				</SourceLink>
			</p>
		</section>
	);
}

/** A section of registers: the body that keeps them, its note, then each register. */
function Registers({ section }: { section: FirmSection }) {
	const { CHECK_FIRM } = useWords(GUIDE_WORDS);
	const words = CHECK_FIRM.sections[section];
	const registers = Object.entries(FIRM_SECTIONS[section].registers) as [
		string,
		SavingsSource,
	][];
	const registerWords = words.registers as Record<string, RegisterWords>;
	return (
		<Section id={sectionId(section)} title={words.heading}>
			<p className={sentence}>{words.note}</p>
			<div className="flex flex-col gap-5 pt-1">
				{registers.map(([key, source]) => (
					<Register key={key} words={registerWords[key]} source={source} />
				))}
			</div>
		</Section>
	);
}

/**
 * Quoted lines, as their publisher wrote them, in a block quote citing its page: in the page's
 * language where the publisher has it, else in English, marked so (`lang="en"`) for screen readers.
 */
function Quoted({
	signs,
	source,
}: {
	signs: readonly QuotedSign[];
	source: SavingsSource;
}) {
	const lang = useLang();
	return (
		<blockquote cite={source.href[lang]}>
			<ul className="flex list-disc flex-col gap-1 ps-5 text-body wrap-anywhere">
				{signs.map((sign) => (
					<li
						key={sign.en}
						lang={lang === "ms" && sign.inEnglish ? "en" : undefined}
					>
						{sign[lang]}
					</li>
				))}
			</ul>
		</blockquote>
	);
}

/**
 * The SC's TIPU lines (#321): on the English page each Malay line, marked as Malay (`lang="ms"`,
 * CR321-4), then the SC's English gloss; on the Malay page the SC's Malay alone.
 */
function Tipu({ source }: { source: SavingsSource }) {
	const lang = useLang();
	return (
		<blockquote cite={source.href[lang]}>
			<ul className="flex list-disc flex-col gap-1 ps-5 text-body wrap-anywhere">
				{SC_TIPU.map((line) => (
					<li key={line.ms}>
						{lang === "en" ? (
							<>
								<span lang="ms">{line.ms}</span> ({line.gloss})
							</>
						) : (
							line.ms
						)}
					</li>
				))}
			</ul>
		</blockquote>
	);
}

/**
 * "How to check a firm or scheme" (#321, #301's resolution), the second page of the Guides'
 * "Savings and investments" group: each public register and what it tells you, by the body that
 * keeps it (the SC, BNM, PIDM, PPA), each linked on its publisher's own site and never copied; then
 * the warning signs, only as the SC and BNM word them, quoted with their source. No checklist of
 * Petawang's own, and no firm, platform or app named anywhere, not even as an example.
 */
export function CheckFirmPage() {
	const { CHECK_FIRM } = useWords(GUIDE_WORDS);
	const { signs } = CHECK_FIRM;
	return (
		<GuidePage
			guide="check-a-firm"
			title={CHECK_FIRM.title}
			licence={CHECK_FIRM.licence}
		>
			<div className="flex flex-col gap-3">
				{CHECK_FIRM.intro.map((text) => (
					<p key={text} className={sentence}>
						{text}
					</p>
				))}
			</div>
			{SECTION_ORDER.map((section) => (
				<Registers key={section} section={section} />
			))}
			<Section id="warning-signs" title={signs.heading}>
				<p className={sentence}>{signs.intro}</p>
				<p className={sentence}>
					<MalayMarked text={signs.tipu} />
				</p>
				<Tipu source={SC_SCAMS} />
				<p className={sentence}>{signs.scList}</p>
				<Quoted signs={SC_SIGNS} source={SC_SCAMS} />
				<p className="flex min-h-11 items-center text-body">
					<SourceLink source={SC_SCAMS} className={ownLineLink}>
						{signs.scLink}
					</SourceLink>
				</p>
				<p className={sentence}>{signs.bnmList}</p>
				<Quoted signs={BNM_SIGNS} source={BNM_SCAMS} />
				<p className="flex min-h-11 items-center text-body">
					<SourceLink source={BNM_SCAMS} className={ownLineLink}>
						{signs.bnmLink}
					</SourceLink>
				</p>
			</Section>
		</GuidePage>
	);
}

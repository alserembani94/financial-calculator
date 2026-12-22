import { type ReactNode, useState } from "react";
import { articlePath } from "#/articles/article";
import type { Year } from "#/breakdown";
import {
	AmountRow,
	AmountTable,
	Card,
	InlineAlert,
	Link,
	Radio,
	RadioGroup,
	SourceNote,
	Wordmark,
} from "#/design-system";
import { GuideSourceNote } from "#/guides/GuidePage";
import { SHARED_SALARY_WORDS } from "#/salary/shared/words";
import { PAGES, type SchemeId, schemeSource } from "#/seo/pages";
import { rulesFile } from "#/seo/rules-file";
import { usePageHref, useWords } from "#/site/page-language";
import { PageEnd, Section } from "#/site/ReadingPage";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import { SITE_WORDS } from "#/site/words";
import { EPF_ACCOUNTS_SOURCES } from "./epf-accounts";
import { exampleBands, exampleRows } from "./examples";
import { EPF_ACCOUNTS_ID } from "./section-ids";
import type { YearRules } from "./wording";
import { EDUCATION_WORDS } from "./words";

/** The rules each page shows: the same module, and so the same values, as /rules.json. */
const RULES = rulesFile();
/** The years whose rules are law, as /rules.json lists them. The last is the latest. */
const OFFERED = Object.keys(RULES.years);

const sentence = "text-body";
const quiet = "text-small text-content-secondary";

/**
 * The shared layout of every education page: the wordmark, one reading column, and the site's
 * footer (disclaimer, the other education pages). Appearance and motion are behind the header's
 * Change display button (#22).
 */
function EducationLayout({
	scheme,
	children,
}: {
	scheme: SchemeId;
	children: ReactNode;
}) {
	const href = usePageHref();
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader current={scheme} wordmark={<Wordmark href={href("/")} />} />
			<main className="mx-auto w-full page-width px-(--gutter-page) py-6">
				{children}
			</main>
			<SiteFooter current={scheme} />
		</div>
	);
}

function AgeRules({ lines }: { lines: readonly string[] }) {
	const { PAGE_TEXT } = useWords(EDUCATION_WORDS);
	return (
		<>
			<h3 className="text-body font-semibold">{PAGE_TEXT.ages}</h3>
			<ul className="flex list-disc flex-col gap-1 ps-5 text-body">
				{lines.map((line) => (
					<li key={line}>{line}</li>
				))}
			</ul>
		</>
	);
}

function RulesFileLine({ scheme }: { scheme: SchemeId }) {
	const { PAGE_TEXT } = useWords(EDUCATION_WORDS);
	const [before, link, after] = PAGE_TEXT.rulesFile[scheme];
	return (
		<p className={quiet}>
			{before}
			{/* A whole page load: the rules file is a file, not a route. */}
			<Link href="/rules.json" routerOptions={{ reloadDocument: true }}>
				{link}
			</Link>
			{after}
		</p>
	);
}

/** The two payers' columns, in the page's language. */
const youAndEmployer = (text: { you: string; employer: string }) => [
	{ id: "you", label: text.you },
	{ id: "employer", label: text.employer },
];

function EpfRates({ rules, year }: { rules: YearRules; year: string }) {
	const { epfText, PAGE_TEXT, rowLabel } = useWords(EDUCATION_WORDS);
	const r = rules.epf;
	const text = epfText(r, Number(year));
	return (
		<>
			<p className={sentence}>{text.scope}</p>
			<p className={sentence}>
				{text.table} {text.rates}
			</p>
			<p className={sentence}>{text.above}</p>
			<p className={sentence}>{text.floor}</p>
			<AgeRules lines={text.ages} />
			<h3 className="text-body font-semibold">{text.examples}</h3>
			<AmountTable
				caption={text.caption}
				rowHeader={PAGE_TEXT.wage}
				columns={youAndEmployer(PAGE_TEXT)}
				rows={exampleRows(r.partA, r.wageFloor).map((row) => ({
					id: String(row.to),
					label: rowLabel(row),
					amounts: { you: row.employee, employer: row.employer },
				}))}
			/>
		</>
	);
}

function SocsoRates({ rules, year }: { rules: YearRules; year: string }) {
	const { bandLabel, PAGE_TEXT, socsoText } = useWords(EDUCATION_WORDS);
	const payers = youAndEmployer(PAGE_TEXT);
	const r = rules.socso;
	const text = socsoText(r, Number(year));
	const columns = text.lindung
		? [payers[0], { id: "lindung", label: text.lindungColumn }, payers[1]]
		: payers;
	return (
		<>
			<p className={sentence}>{text.categories}</p>
			<p className={sentence}>
				{text.rates} {text.ceiling}
			</p>
			{text.lindung ? (
				<p className={sentence}>{text.lindung.join(" ")}</p>
			) : null}
			<AgeRules lines={text.ages} />
			<h3 className="text-body font-semibold">{PAGE_TEXT.examples}</h3>
			<AmountTable
				caption={text.caption}
				rowHeader={PAGE_TEXT.wage}
				columns={columns}
				rows={exampleBands(r.bands).map((band) => {
					const cell = band.firstCategory as {
						employee: number;
						employer: number;
						employeeLindung24Jam?: number;
					};
					return {
						id: String(band.above),
						label: bandLabel(band),
						amounts: {
							you: cell.employee,
							employer: cell.employer,
							lindung: cell.employeeLindung24Jam ?? 0,
						},
					};
				})}
			/>
		</>
	);
}

function EisRates({ rules, year }: { rules: YearRules; year: string }) {
	const { bandLabel, eisText, PAGE_TEXT } = useWords(EDUCATION_WORDS);
	const r = rules.eis;
	const text = eisText(r, Number(year));
	return (
		<>
			<p className={sentence}>
				{text.rates} {text.ceiling}
			</p>
			<AgeRules lines={text.ages} />
			<h3 className="text-body font-semibold">{PAGE_TEXT.examples}</h3>
			<AmountTable
				caption={text.caption}
				rowHeader={PAGE_TEXT.wage}
				columns={youAndEmployer(PAGE_TEXT)}
				rows={exampleBands(r.bands).map((band) => ({
					id: String(band.above),
					label: bandLabel(band),
					amounts: { you: band.employee, employer: band.employer },
				}))}
			/>
		</>
	);
}

function PcbRates({ rules }: { rules: YearRules }) {
	const { pcbText } = useWords(EDUCATION_WORDS);
	const text = pcbText(rules.pcb);
	return (
		<>
			{text.method.map((line) => (
				<p key={line} className={sentence}>
					{line}
				</p>
			))}
			<h3 className="text-body font-semibold">{text.reliefsHeading}</h3>
			<ul className="divide-y divide-line-neutral">
				{text.reliefs.map((relief) => (
					<AmountRow
						key={relief.id}
						as="li"
						title={relief.title}
						amount={relief.amount}
					/>
				))}
			</ul>
			<ToolLinkLine
				page="tax-relief"
				sentence={text.toTaxRelief}
				className={sentence}
			/>
			<h3 className="text-body font-semibold">{text.ratesHeading}</h3>
			<p className={sentence}>
				{text.none} {text.bands}
			</p>
			{/* As AmountTable does: a table where it fits, and below 24rem a list of the same rows,
			    one form at a time, so screen readers hear it once. */}
			<div className="@container">
				<div className="hidden overflow-x-auto rounded-card border border-line-neutral @sm:block">
					<table className="w-full border-collapse text-body">
						<caption className="sr-only">{text.caption}</caption>
						<thead className="bg-surface-neutral text-small text-content-secondary">
							<tr>
								<th scope="col" className="px-4 py-3 text-start font-semibold">
									{text.incomeColumn}
								</th>
								<th scope="col" className="px-4 py-3 text-end font-semibold">
									{text.rateColumn}
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-line-neutral">
							{text.rows.map((row) => (
								<tr key={row.id}>
									<th scope="row" className="px-4 py-3 text-start font-normal">
										{row.label}
									</th>
									<td className="whitespace-nowrap px-4 py-3 text-end font-numeric">
										{row.rate}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<ul
					aria-label={text.caption}
					className="divide-y divide-line-neutral rounded-card border border-line-neutral @sm:hidden"
				>
					{text.rows.map((row) => (
						<li key={row.id} className="px-(--padding-inset) py-3 @2xs:px-4">
							<p className="text-body">{row.label}</p>
							<dl className="mt-1 flex flex-wrap items-baseline gap-x-4">
								<dt className="flex-auto text-small text-content-secondary">
									{text.rateColumn}
								</dt>
								<dd className="ms-auto text-end font-numeric">{row.rate}</dd>
							</dl>
						</li>
					))}
				</ul>
			</div>
			<p className={sentence}>{text.rebate}</p>
		</>
	);
}

/**
 * The article a scheme's proposal links to, by slug (#162): the link sits inside the note and goes
 * when the note goes. Only PCB's; no other page gets a link.
 */
const PROPOSAL_ARTICLES: Partial<Record<SchemeId, string>> = {
	pcb: "belanjawan-2027",
};

/**
 * A proposal, only where one exists and is useful (#38). Never in a table, never in a figure. It
 * ends with a link to its article where there is one (#162): the link goes when the note goes.
 */
function Proposal({ scheme }: { scheme: SchemeId }) {
	const { PAGE_TEXT, PROPOSALS } = useWords(EDUCATION_WORDS);
	const href = usePageHref();
	const proposal = PROPOSALS[scheme];
	if (!proposal) return null;
	const article = PROPOSAL_ARTICLES[scheme];
	return (
		<InlineAlert title={PAGE_TEXT.proposal.title}>
			<p>
				{proposal} {PAGE_TEXT.proposal.body}
			</p>
			{article ? (
				<p>
					{/* On its own line, so it can be the 44px target the other links are. */}
					<Link
						href={href(articlePath(article))}
						className="min-h-11 items-center"
					>
						{PAGE_TEXT.proposal.link}
					</Link>
				</p>
			) : null}
		</InlineAlert>
	);
}

/** A list of names, each with its sentence: the EPF accounts, or the voluntary contributions. */
function NamedLines({
	items,
}: {
	items: readonly { name: string; text: string }[];
}) {
	return (
		// A doubled Malay word is joined (U+2060), so "sekurang-kurangnya" can't break at its hyphen:
		// at 200% text on a 314px phone it's wider than the line, so it may break anywhere.
		<dl className="flex flex-col gap-2 text-body wrap-break-word">
			{items.map(({ name, text }) => (
				<div key={name} className="flex flex-col">
					<dt className="font-semibold">{name}</dt>
					<dd>{text}</dd>
				</div>
			))}
		</dl>
	);
}

/**
 * "Your EPF accounts" (#321, #301's resolution), on the EPF page only, after its rates: the three
 * accounts under 55, what changes at 55, and the voluntary contributions EPF names. The Guides'
 * Deductions and Savings and investments groups link to it (`/epf#your-epf-accounts`). Its sources
 * follow the scheme's own in Sources.
 */
function EpfAccounts() {
	const { EPF_ACCOUNTS: A } = useWords(EDUCATION_WORDS);
	return (
		<Section id={EPF_ACCOUNTS_ID} title={A.heading}>
			{A.intro.map((text) => (
				<p key={text} className={sentence}>
					{text}
				</p>
			))}
			<h3 className="pt-2 text-body font-semibold">{A.accountsHeading}</h3>
			<NamedLines items={A.accounts} />
			<p className={sentence}>{A.allThree}</p>
			<p className={sentence}>{A.moving}</p>
			<h3 className="pt-2 text-body font-semibold">{A.from55.heading}</h3>
			<p className={sentence}>{A.from55.text}</p>
			<h3 className="pt-2 text-body font-semibold">{A.voluntary.heading}</h3>
			<p className={sentence}>{A.voluntary.intro}</p>
			<NamedLines items={A.voluntary.schemes} />
			<p className={sentence}>{A.voluntary.terms}</p>
		</Section>
	);
}

/**
 * An education page (#38): one statutory scheme explained from its published rules, for the
 * latest year that is law, with a switch for the other offered years.
 */
export function EducationPage({ scheme }: { scheme: SchemeId }) {
	const { CONTROLS, READING, sourcePublisher, sourceTitle } =
		useWords(SITE_WORDS);
	const { headline, PAGE_TEXT, WHAT_IT_IS } = useWords(EDUCATION_WORDS);
	// The term hint opens "What it is"; its one home is the Salary screen's words.
	const { TERMS } = useWords(SHARED_SALARY_WORDS);
	const href = usePageHref();
	const [year, setYear] = useState(OFFERED[OFFERED.length - 1]);
	const rules = RULES.years[year];
	const own = rules[scheme];
	// /rules.json's years are the calculator's YEARS, as strings.
	const shownYear = Number(year) as Year;
	const source = schemeSource(scheme, shownYear);
	const updated = PAGES.find((p) => p.id === scheme)?.dateModified;
	return (
		<EducationLayout scheme={scheme}>
			<article
				aria-labelledby="page-heading"
				className="flex max-w-2xl flex-col gap-8"
			>
				<h1
					id="page-heading"
					// A long word at 200% text breaks rather than push the page sideways.
					className="hyphens-auto font-display text-title-lg wrap-break-word"
				>
					{headline(scheme)}
				</h1>

				<Section id="what-it-is" title={PAGE_TEXT.whatItIs}>
					<p className={sentence}>
						{[TERMS[scheme].text, ...WHAT_IT_IS[scheme]].join(" ")}
					</p>
				</Section>

				<Section id="who-pays" title={PAGE_TEXT.whoPays}>
					<Card>
						<RadioGroup
							label={PAGE_TEXT.year}
							variant="segmented"
							stackWhenNarrow
							value={year}
							onChange={setYear}
						>
							{OFFERED.map((y) => (
								<Radio key={y} value={y}>
									{y}
								</Radio>
							))}
						</RadioGroup>
						{scheme === "epf" ? <EpfRates rules={rules} year={year} /> : null}
						{scheme === "socso" ? (
							<SocsoRates rules={rules} year={year} />
						) : null}
						{scheme === "eis" ? <EisRates rules={rules} year={year} /> : null}
						{scheme === "pcb" ? <PcbRates rules={rules} /> : null}
						<RulesFileLine scheme={scheme} />
					</Card>
				</Section>

				<Proposal scheme={scheme} />

				{scheme === "epf" ? <EpfAccounts /> : null}

				<Section id="sources" title={READING.sources}>
					<SourceNote
						publisher={sourcePublisher(source.id)}
						title={sourceTitle(source.id, shownYear)}
						checkedOn={own.checkedOn}
						href={own.source.url}
						sourceLabel={CONTROLS.source}
						checkedLabel={CONTROLS.checked}
						newTabLabel={CONTROLS.newTab}
					/>
					{scheme === "epf"
						? EPF_ACCOUNTS_SOURCES.map((s) => (
								<GuideSourceNote key={s.href.en} source={s} />
							))
						: null}
				</Section>

				<p>
					<Link href={href("/salary")} className="min-h-11 items-center">
						{PAGE_TEXT.toSalary}
					</Link>
				</p>

				<PageEnd licence={PAGE_TEXT.licence} updated={updated} />
			</article>
		</EducationLayout>
	);
}

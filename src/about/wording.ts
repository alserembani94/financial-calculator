// /about's words (#39, spec #27 §2.2, §4.4). The brand's own wording (the long about text, the
// privacy line, what Petawang is not) comes from src/seo/brand.ts word for word; the sources, the
// golden-case count and the licence come from the code that uses them, never typed here. The
// disclaimer, the education pages' headings and the assumptions are read from the modules that
// own them (see below). Each string is a whole sentence, for translation (docs/brand.md).
// Who's behind Petawang is the owner's, in ./who.ts.

import { LATEST_YEAR, yearFacts } from "#/breakdown";
import { formatRinggit } from "#/design-system";
import { ATTRIBUTION, CLAUDE_LABELS as CLAUDE } from "#/seo/pages";
import { formatDate } from "#/site/language";
import { GOLDEN_CASES } from "./golden";

/** A count as people read it: 4,169. */
const count = (n: number) => new Intl.NumberFormat("en-MY").format(n);
/** Where EPF stops coming from the Third Schedule's rows, as the Salary screen reads it. */
const { epfRoundsUpAbove } = yearFacts(LATEST_YEAR);

export const ABOUT_TEXT = {
	sections: {
		what: "What Petawang is",
		who: "Who's behind it",
		isNot: "What it isn't",
		how: "How the figures are worked out",
		data: "Your data",
		tool: "Calculator tool",
		reuse: "Reusing the rules and the text",
		pages: "Petawang's pages",
	},
	/** Shown in "Who's behind it" only while the owner's text is missing (./who.ts). */
	placeholder: {
		title: "Placeholder: the owner's words go here",
		body: "Who makes Petawang, and how to get in touch, will be written here by the owner. Nothing in this section is drafted for them.",
	},
	contact: "Get in touch: ",
	profile: "More about who makes it: ",
	how: {
		sourcesHeading: "Where the rules come from",
		sources: `Each scheme's rules come from its publisher's own document. These are the sources of ${LATEST_YEAR}'s rules, each with the day Petawang last checked it.`,
		lawHeading: "Law only",
		law: "Petawang uses only rules that are law. A proposal, such as one announced in a Budget, may be shown on a page for information, labelled as not yet law, and is never used in a figure.",
		roundingHeading: "Whole sen, rounded as published",
		rounding: [
			"Every amount is worked out in whole sen, so no fraction of a sen is gained or lost along the way.",
			"EPF, SOCSO and EIS come from the publishers' contribution tables, rounded as the tables are.",
			`Above ${formatRinggit(epfRoundsUpAbove)}, EPF is a rate of the wage, and the total is rounded up to the next ringgit as the Third Schedule says. It doesn't say how the total is split, so a payslip may differ by up to ${formatRinggit(100)}.`,
			"PCB follows LHDN's specification, for a salary that is the same every month. LHDN's own method works each month out again from the pay so far, so a payslip's PCB can differ.",
		],
		rulesFile: ["Each method is set out in full in the ", "rules file", "."],
		checkedHeading: "Checked against worked cases",
		checked: `The calculator is checked against ${count(GOLDEN_CASES)} worked cases, each worked out separately from the same published rules. Every amount must match to the sen.`,
		/** The list under it is the Salary screen's own `ASSUMPTIONS`, which has their one home. */
		assumptionsHeading: "What every figure assumes",
	},
	data: [
		"The Salary screen keeps your details in this browser, so they're there when you come back, until you clear them.",
		"There are no accounts and no analytics, and the pages load nothing from other sites: even the fonts are Petawang's own.",
	],
	/**
	 * The calculator tool (#242, ADR-0010): #210's agreed meaning, the host and ADR-0010's residual
	 * about the assistant's provider (both for the lawyer, #210 questions 13 and 14), and the steps
	 * for Claude (#215), with Claude's own labels (`CLAUDE_LABELS`). The address follows the last
	 * step, from `CALCULATOR_TOOL`. "MCP" is never on the page (CONTEXT.md); only /llms.txt says it.
	 */
	tool: {
		what: "An AI assistant can use Petawang's calculator tool to work out a salary breakdown, with the same rules as the Salary screen.",
		sends:
			"If you ask an assistant to use it, the assistant sends Petawang the figures you gave it. Petawang works out the breakdown, sends it back and keeps nothing: no record of the figures, no logs, no account.",
		host: "Petawang runs on Cloudflare, so each request passes through Cloudflare on the way, as every page does.",
		provider:
			"The assistant's provider can keep your conversation, figures included, under its own terms. Petawang can't change that.",
		pages:
			"What you type into Petawang's own pages still never leaves your device.",
		addHeading: "Adding it to Claude",
		addIntro: "There's nothing to sign in to at Petawang. In Claude:",
		steps: [
			`Open "${CLAUDE.settings}", then "${CLAUDE.connectors}".`,
			`Choose "${CLAUDE.addConnector}".`,
			"Give it a name, such as Petawang, and enter this address: ",
		],
		plans: "On a Team or Enterprise plan, an owner may need to add it.",
	},
	reuse: {
		licence: [
			"The rules file, ",
			"/rules.json",
			", the summary at ",
			"/llms.txt",
			" and the text of the education pages are shared under ",
			"CC BY 4.0",
			". You may copy and adapt them, commercially too.",
		],
		/** docs/licence.md's limit, word for word: the law itself stays the publishers'. */
		law: "The statutory rules are the publishers' (EPF, PERKESO, LHDN). The licence covers how Petawang collects and writes them, not the law.",
		credit: `To credit them, name "${ATTRIBUTION}", link the licence, and say if you changed anything.`,
	},
	updated: (iso: string) => `Page updated ${formatDate(iso, "en")}.`,
} as const;

/**
 * The brand's standard lines that only /about shows, word for word (docs/brand.md). The
 * disclaimer is the footer's (`FOOTER.disclaimer`, src/site/wording.ts) and each education
 * page's heading is its page's (`headline`, src/education/wording.ts): /about reads them there,
 * so each string has one home to translate.
 */
export { IS_NOT, LONG_ABOUT, PRIVACY_LINE } from "#/seo/brand";
/** Each page's name, as /about links it: its title without the site name. */
export { OG_TITLES } from "#/seo/titles";

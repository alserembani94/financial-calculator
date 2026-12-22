// #226: CCRIS on Commitments says what the approved copy says (docs/research/commitments-copy.md
// §7 and §7.1), in both languages, so a copy edit without a code edit fails, and the other way
// round. The explainer's first two paragraphs are the guide's own (#224), held to §7.1 here too.
// Only the Yes/No answers are drafts, not in the copy (owner question on #226).

import { describe, expect, it } from "vitest";
import { copyPairs, copySection } from "#/guides/test/copy";
import {
	NAMED_BUREAUS_AND_LENDERS,
	recordState,
	stringsIn,
} from "#/guides/test/names";
import * as guidesEn from "#/guides/wording";
import * as guidesMs from "#/guides/wording.ms";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** §7's rows, in order: [where, English, Malay]. */
const ROWS = [
	...copySection("## 7. CCRIS in the list").matchAll(
		/^\| (.+?) \| (.+?) \| (.+?) \|$/gm,
	),
]
	.map(([, where, english, malay]) => [where, english, malay])
	.filter(([where]) => where !== "Where" && !/^-+$/.test(where));

/** A row's [English, Malay], by where it goes, and the nth if there are several. */
const row = (where: string, nth = 0) => {
	const found = ROWS.filter(([w]) => w === where)[nth];
	if (!found) throw new Error(`no copy row ${where}`);
	return [found[1], found[2]] as const;
};

const SUMMARY = row("Summary line (phones)");

describe("CCRIS on Commitments says what the copy says (#226)", () => {
	it.each([
		["en", en.CCRIS, 1],
		["ms", ms.CCRIS, 2],
	] as const)(
		"%s: tags, lines, the summary, the guarantor and the card",
		(_, CCRIS, col) => {
			const at = (where: string, nth = 0) => row(where, nth)[col - 1];
			expect(CCRIS.tags.shows).toBe(
				at("Tag: house, car, personal, card, PTPTN"),
			);
			expect(CCRIS.tagLines.shows).toBe(at("Tag line"));
			expect(CCRIS.tags.mayNot).toBe(at("Tag: BNPL"));
			expect(CCRIS.tagLines.mayNot).toBe(at("Tag line, BNPL"));
			expect(CCRIS.tags.depends).toBe(at("Tag: other loan"));
			expect(CCRIS.tagLines.depends).toBe(at("Tag line, other loan"));
			expect(`${CCRIS.summary(3, 4)} ${CCRIS.check}`).toBe(
				SUMMARY[col - 1].replace("{n}", "3").replace("{m}", "4"),
			);
			expect(`${CCRIS.summary(1, 1)} ${CCRIS.check}`).toBe(
				at("Summary line, one loan of a kind that shows (draft, #226)"),
			);
			expect(`${CCRIS.summary(0, 1)} ${CCRIS.check}`).toBe(
				at("Summary line, one loan of another kind (draft, #226)"),
			);
			expect(at("Card line (draft, #226)")).toContain(
				CCRIS.card.line("car", "Myvi"),
			);
			expect(CCRIS.guarantor.question).toBe(at("Guarantor question"));
			expect(CCRIS.guarantor.yes).toBe(at("Guarantor yes"));
			expect(CCRIS.card.title).toBe(at("Laptop card title"));
			expect(CCRIS.card.subtitle).toBe(at("Laptop card subtitle"));
			expect(Object.values(CCRIS.card.groups)).toEqual(
				[0, 1, 2, 3].map((nth) => at("Group", nth)),
			);
			expect(CCRIS.card.notPartNote).toBe(at("Group note, not part"));
			expect(CCRIS.card.link).toBe(at("Link"));
			expect(CCRIS.explainer.open).toBe(at("Explainer link"));
		},
	);

	it.each([
		["en", en.CCRIS, guidesEn.CCRIS, 0],
		["ms", ms.CCRIS, guidesMs.CCRIS, 1],
	] as const)(
		"%s: the explainer, word for word from §7.1",
		(_, CCRIS, GUIDE, col) => {
			const pairs = copyPairs('### 7.1 "What is CCRIS?" sheet').map(
				(pair) => pair[col],
			);
			expect([
				CCRIS.explainer.open,
				...GUIDE.whatItIs.text,
				...CCRIS.explainer.lines,
				CCRIS.explainer.guide,
				CCRIS.explainer.close,
			]).toEqual(pairs);
		},
	);

	it("says nothing of the person's own record, asks for no report, and names no bureau or lender", () => {
		const strings = [...stringsIn(en.CCRIS), ...stringsIn(ms.CCRIS)];
		const summaries = [en.CCRIS, ms.CCRIS].flatMap((CCRIS) => [
			CCRIS.summary(3, 4),
			CCRIS.summary(1, 1),
			CCRIS.summary(0, 1),
		]);
		for (const text of [...strings, ...summaries]) {
			expect(recordState(text)).toEqual([]);
			expect(text).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		}
	});
});

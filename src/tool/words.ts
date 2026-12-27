// The calculator tool's words in each language it answers in (#239): its own (./wording.ts), and
// the Salary screen's and the site's that a result repeats. Named picks, not whole modules, so the
// Worker's bundle carries only these.

import {
	ASSUMPTIONS as assumptionsEn,
	BREAKDOWN as breakdownEn,
	eisBasis as eisBasisEn,
	epfBasis as epfBasisEn,
	notes as notesEn,
	OPTIONS_TEXT as optionsEn,
	OTHER_PAY_ASSUMPTIONS as otherPayAssumptionsEn,
	otherPayBasis as otherPayBasisEn,
	otherPayName as otherPayNameEn,
	pcbBasis as pcbBasisEn,
	socsoBasis as socsoBasisEn,
	zakatNoneBasis as zakatNoneBasisEn,
} from "#/salary/wording";
import {
	ASSUMPTIONS as assumptionsMs,
	BREAKDOWN as breakdownMs,
	eisBasis as eisBasisMs,
	epfBasis as epfBasisMs,
	notes as notesMs,
	OPTIONS_TEXT as optionsMs,
	OTHER_PAY_ASSUMPTIONS as otherPayAssumptionsMs,
	otherPayBasis as otherPayBasisMs,
	otherPayName as otherPayNameMs,
	pcbBasis as pcbBasisMs,
	socsoBasis as socsoBasisMs,
	zakatNoneBasis as zakatNoneBasisMs,
} from "#/salary/wording.ms";
import type { ByLang, Words } from "#/site/language";
import {
	FOOTER as footerEn,
	sourcePublisher as sourcePublisherEn,
	sourceTitle as sourceTitleEn,
} from "#/site/wording";
import {
	FOOTER as footerMs,
	sourcePublisher as sourcePublisherMs,
	sourceTitle as sourceTitleMs,
} from "#/site/wording.ms";
import {
	SALARY_ONLY as salaryOnlyEn,
	WARNINGS as warningsEn,
	YEAR_NOTE as yearNoteEn,
} from "./wording";
import {
	SALARY_ONLY as salaryOnlyMs,
	WARNINGS as warningsMs,
	YEAR_NOTE as yearNoteMs,
} from "./wording.ms";

const en = {
	notes: notesEn,
	epfBasis: epfBasisEn,
	socsoBasis: socsoBasisEn,
	eisBasis: eisBasisEn,
	pcbBasis: pcbBasisEn,
	assumptions: { ...assumptionsEn, noExtras: salaryOnlyEn },
	otherPayAssumptions: otherPayAssumptionsEn,
	otherPayName: otherPayNameEn,
	otherPayBasis: otherPayBasisEn,
	reliefs: breakdownEn.working.reliefs,
	disclaimer: footerEn.disclaimer,
	zakat: breakdownEn.zakat,
	zakatAppliesTo: optionsEn.zakat.help,
	zakatAppliesToOtherPay: optionsEn.zakat.helpOtherPay,
	zakatNoneBasis: zakatNoneBasisEn,
	sourcePublisher: sourcePublisherEn,
	sourceTitle: sourceTitleEn,
	yearNote: yearNoteEn,
	warnings: warningsEn,
};

export const TOOL_WORDS: ByLang<Words<typeof en>> = {
	en,
	ms: {
		notes: notesMs,
		epfBasis: epfBasisMs,
		socsoBasis: socsoBasisMs,
		eisBasis: eisBasisMs,
		pcbBasis: pcbBasisMs,
		assumptions: { ...assumptionsMs, noExtras: salaryOnlyMs },
		otherPayAssumptions: otherPayAssumptionsMs,
		otherPayName: otherPayNameMs,
		otherPayBasis: otherPayBasisMs,
		reliefs: breakdownMs.working.reliefs,
		disclaimer: footerMs.disclaimer,
		zakat: breakdownMs.zakat,
		zakatAppliesTo: optionsMs.zakat.help,
		zakatAppliesToOtherPay: optionsMs.zakat.helpOtherPay,
		zakatNoneBasis: zakatNoneBasisMs,
		sourcePublisher: sourcePublisherMs,
		sourceTitle: sourceTitleMs,
		yearNote: yearNoteMs,
		warnings: warningsMs,
	},
};

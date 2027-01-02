// The calculator tool's words in each language it answers in (#239): its own (./wording.ts), and
// the Salary and Commitments screens' and the site's that a result repeats. Named picks, not whole
// modules, so the Worker's bundle leaves the rest of each module out.

import {
	DSR as dsrEn,
	HERO as heroEn,
	KIND_NAMES as kindNamesEn,
	NDI as ndiEn,
} from "#/commitments/wording";
import {
	DSR as dsrMs,
	HERO as heroMs,
	KIND_NAMES as kindNamesMs,
	NDI as ndiMs,
} from "#/commitments/wording.ms";
import {
	ASSUMPTIONS as assumptionsEn,
	BREAKDOWN as breakdownEn,
	eisBasis as eisBasisEn,
	epfBasis as epfBasisEn,
	nisabNote as nisabNoteEn,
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
	nisabNote as nisabNoteMs,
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
	ACCESS as accessEn,
	KINDS as ownKindsEn,
	WORKING as ownWorkingEn,
	SPLIT as splitEn,
} from "#/what-you-own/wording";
import {
	ACCESS as accessMs,
	KINDS as ownKindsMs,
	WORKING as ownWorkingMs,
	SPLIT as splitMs,
} from "#/what-you-own/wording.ms";
import {
	COMMITMENTS as commitmentsEn,
	SALARY_ONLY as salaryOnlyEn,
	WARNINGS as warningsEn,
	WHAT_YOU_OWN as whatYouOwnEn,
	YEAR_NOTE as yearNoteEn,
} from "./wording";
import {
	COMMITMENTS as commitmentsMs,
	SALARY_ONLY as salaryOnlyMs,
	WARNINGS as warningsMs,
	WHAT_YOU_OWN as whatYouOwnMs,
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
	nisabNote: nisabNoteEn,
	sourcePublisher: sourcePublisherEn,
	sourceTitle: sourceTitleEn,
	yearNote: yearNoteEn,
	warnings: warningsEn,
	whatYouOwn: {
		...whatYouOwnEn,
		access: accessEn,
		kinds: ownKindsEn,
		percent: splitEn.percent,
		working: ownWorkingEn,
	},
	commitments: {
		...commitmentsEn,
		noMeasures: heroEn.noMeasures,
		kindNames: kindNamesEn,
		dsr: dsrEn,
		ndi: ndiEn,
		// The page shows BNM's pair of figures elsewhere on the card; here the words stand alone.
		ndiSignal: {
			...ndiEn.signal,
			clear: `${ndiEn.signal.clear}. ${ndiEn.signal.neutral}`,
		},
	},
};

/** One language's words. */
export type ToolWords = Words<typeof en>;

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
		nisabNote: nisabNoteMs,
		sourcePublisher: sourcePublisherMs,
		sourceTitle: sourceTitleMs,
		yearNote: yearNoteMs,
		warnings: warningsMs,
		whatYouOwn: {
			...whatYouOwnMs,
			access: accessMs,
			kinds: ownKindsMs,
			percent: splitMs.percent,
			working: ownWorkingMs,
		},
		commitments: {
			...commitmentsMs,
			noMeasures: heroMs.noMeasures,
			kindNames: kindNamesMs,
			dsr: dsrMs,
			ndi: ndiMs,
			// The page shows BNM's pair of figures elsewhere on the card; here the words stand alone.
			ndiSignal: {
				...ndiMs.signal,
				clear: `${ndiMs.signal.clear}. ${ndiMs.signal.neutral}`,
			},
		},
	},
};

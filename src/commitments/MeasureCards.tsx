// DSR and NDI cards (#220, copy §8 and §9): BNM's two measures, each with its own signal against
// a named public benchmark, its working and its sources. Commitments shows them under its hero;
// Your map (#228) shows the same cards from the same `Measures`, so each takes its heading level
// and nothing from the page around it.

import { type ReactNode, useId } from "react";
import {
	BenchmarkScale,
	Card,
	Disclosure,
	formatRinggit,
	MeasureCard,
	type SignalTone,
	SourceNote,
} from "#/design-system";
import { SALARY_WORDS } from "#/salary/words";
import { useLang, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import type { DsrSide, Measures, NdiSide } from "./index";
import {
	BENCHMARKS,
	type CommitmentsSource,
	FSR_2024_H1,
	PIDM_DSR,
} from "./sources";
import type { measuresWithout } from "./take-home";
import { COMMITMENTS_WORDS } from "./words";

/** The signal's tone on each side: BNM marks above 60% for care (CONTEXT.md, "Concern side"). */
export const DSR_TONE: Record<DsrSide, SignalTone> = {
	above: "concern",
	below: "clear",
};
/** NDI's neutral line has no side: BNM didn't look at NDI under RM 1,000 alone (#195). */
const NDI_TONE: Record<NdiSide, SignalTone> = {
	concern: "concern",
	neutral: "none",
	clear: "clear",
};

/**
 * A figure wider than the card (millions, at 200% text on a phone) breaks inside itself, as the
 * hero's and the lists' do, rather than run past the card.
 */
const FIT = "wrap-anywhere";

/** The scale runs from 0% to 100%: a DSR above it sits at the end, and its text gives the figure. */
const SCALE_MAX = 10_000;

interface CardProps {
	measures: Measures;
	/** The same in a month without overtime and commission; null when neither is counted (#568). */
	without?: ReturnType<typeof measuresWithout>;
	/** The card title's level, to fit the page outline. @default 2 */
	headingLevel?: 2 | 3;
}

/**
 * A benchmark's source, as Salary and Your map show theirs (PM220-2): its publisher and title,
 * linked to it in the page's language, opening in a new tab, and the day it was last checked.
 */
function Source({
	source,
	title,
}: {
	source: CommitmentsSource;
	/** Its title as the page's wording gives it. */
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
 * A card's working: "How this is worked out", closed at first, as a heading one level under the
 * card's (#523). The figure, its signal and its dated sources stay outside it, always in view.
 */
function Working({
	level,
	title,
	measure,
	children,
}: {
	level: 2 | 3;
	title: string;
	/** The card's title: both cards have a working, so its button's name says whose it is. */
	measure: string;
	children: ReactNode;
}) {
	return (
		<Disclosure
			title={title}
			triggerLabel={`${title}: ${measure}`}
			level={level === 2 ? 3 : 4}
		>
			<div className="flex flex-col gap-1">{children}</div>
		</Disclosure>
	);
}

/**
 * The debt service ratio card (copy §8): the DSR, its signal against BNM's 60% high-DSR line, a
 * 0% to 100% scale with the line marked and PIDM's 30% to 40% shaded, PIDM's "advisable" as
 * PIDM's word, the CCRIS line, how it's worked out, and the sources. With no loans and credit, a
 * line asking for one instead.
 */
export function DsrCard({ measures, without, headingLevel = 2 }: CardProps) {
	const { DSR } = useWords(COMMITMENTS_WORDS);
	const { VARYING } = useWords(SALARY_WORDS);
	const headingId = useId();
	const { dsr, loans, takeHome } = measures;
	if (dsr === null) {
		const Heading = `h${headingLevel}` as const;
		return (
			<section aria-labelledby={headingId} data-measure="dsr">
				<Card>
					<Heading
						id={headingId}
						className="text-small font-semibold text-content-secondary"
					>
						{DSR.title}
					</Heading>
					<p className="text-body">{DSR.none}</p>
				</Card>
			</section>
		);
	}
	const { basisPoints, side } = dsr;
	return (
		<section aria-label={DSR.title} data-measure="dsr">
			<MeasureCard
				title={DSR.title}
				headingLevel={headingLevel}
				className={FIT}
				value={DSR.percent(basisPoints)}
				valueData={{ "data-figure": "dsr", "data-basis-points": basisPoints }}
				context={DSR.figure(basisPoints)}
				alsoAs={
					without?.dsr
						? VARYING.without(
								without.kinds,
								DSR.percent(without.dsr.basisPoints),
							)
						: undefined
				}
				signal={{ tone: DSR_TONE[side], label: DSR.signal[side] }}
				scale={
					<BenchmarkScale
						min={0}
						max={SCALE_MAX}
						value={basisPoints}
						benchmark={BENCHMARKS.dsrHigh.basisPoints}
						concernSide="above"
						valueLabel={DSR.percent(basisPoints)}
						benchmarkLabel={DSR.marker}
						band={{
							from: BENCHMARKS.pidmAdvisable.from,
							to: BENCHMARKS.pidmAdvisable.to,
							label: DSR.band,
						}}
						label={DSR.scale(basisPoints)}
					/>
				}
				source={
					<div className="flex flex-col gap-1">
						<Source source={FSR_2024_H1} title={DSR.sources.fsr} />
						<Source source={PIDM_DSR} title={DSR.sources.pidm} />
					</div>
				}
			>
				{side === "above" ? (
					<p className="text-small text-content-primary">{DSR.above}</p>
				) : null}
				<p className="text-small text-content-secondary">{DSR.pidm}</p>
				<p className="text-small text-content-secondary">{DSR.ccris}</p>
				<Working
					level={headingLevel}
					title={DSR.workingTitle}
					measure={DSR.title}
				>
					<p>{DSR.working(loans, takeHome)}</p>
				</Working>
			</MeasureCard>
		</section>
	);
}

/**
 * The net disposable income card (copy §9): NDI, its signal (the concern side only when it's under
 * RM 1,000 with a DSR above 60%, a neutral line when only the first holds, the clear side
 * otherwise), how it's worked out with BNM's Belanjawanku remark and the lender-practice line, and
 * the source. Below zero, the line under the figure says by how much loans and credit are more than
 * take-home, as the hero does (PM220-1). With no loans and credit there's no NDI to show: the DSR
 * card asks for one.
 */
export function NdiCard({ measures, without, headingLevel = 2 }: CardProps) {
	const { NDI } = useWords(COMMITMENTS_WORDS);
	const { VARYING } = useWords(SALARY_WORDS);
	const { ndi, loans, takeHome } = measures;
	if (ndi === null) return null;
	const { sen, side } = ndi;
	return (
		<section aria-label={NDI.title} data-measure="ndi">
			<MeasureCard
				title={NDI.title}
				headingLevel={headingLevel}
				className={FIT}
				value={formatRinggit(sen)}
				valueData={{ "data-figure": "ndi", "data-sen": sen }}
				context={sen < 0 ? NDI.over(-sen) : NDI.figure(sen)}
				alsoAs={
					without?.ndi
						? VARYING.without(without.kinds, formatRinggit(without.ndi.sen))
						: undefined
				}
				signal={{ tone: NDI_TONE[side], label: NDI.signal[side] }}
				source={<Source source={FSR_2024_H1} title={NDI.source} />}
			>
				{side === "concern" ? (
					<p className="text-small text-content-primary">{NDI.concern}</p>
				) : null}
				<Working
					level={headingLevel}
					title={NDI.workingTitle}
					measure={NDI.title}
				>
					<p>{NDI.working(takeHome, loans)}</p>
					<p>{NDI.belanjawanku}</p>
					<p>{NDI.lenders}</p>
				</Working>
			</MeasureCard>
		</section>
	);
}

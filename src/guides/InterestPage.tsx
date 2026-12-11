import { useWords } from "#/site/page-language";
import { Section } from "#/site/ReadingPage";
import { GuidePage, sentence, ToCommitments } from "./GuidePage";
import { GUIDE_WORDS } from "./words";

/**
 * "How loan interest works" (#225, copy §15), the Guides' second "Loans and credit" page: the two
 * ways interest is charged, the same loan both ways (the Commitments form's own worked example,
 * from `flatExample`), what changed for hire purchase and personal financing, paying off early, and
 * where a reader finds their own loan's method. Headed sections in a `GuidePage`, with no
 * calculator. It never names a lender, and says what changed and when, so it stays true after the
 * dates pass; its sources' "check again by" dates make a build warn once they have (#225).
 */
export function InterestPage() {
	const { INTEREST } = useWords(GUIDE_WORDS);
	return (
		<GuidePage guide="interest" title={INTEREST.title}>
			<Section id="two-ways" title={INTEREST.twoWays.heading}>
				<p className={sentence}>{INTEREST.twoWays.onBalance}</p>
				<p className={sentence}>{INTEREST.twoWays.flat}</p>
			</Section>

			<Section id="same-loan-both-ways" title={INTEREST.example.heading}>
				<p className={sentence} data-figure="flat-example">
					{INTEREST.example.text}
				</p>
			</Section>

			<Section id="what-changed" title={INTEREST.changed.heading}>
				<p className={sentence}>{INTEREST.changed.car}</p>
				<p className={sentence}>{INTEREST.changed.personal}</p>
			</Section>

			<Section id="paying-off-early" title={INTEREST.early.heading}>
				<p className={sentence}>{INTEREST.early.text}</p>
			</Section>

			<Section id="where-to-find-yours" title={INTEREST.yours.heading}>
				<p className={sentence}>{INTEREST.yours.text}</p>
			</Section>

			<ToCommitments id="interest-to-commitments">
				{INTEREST.toCommitments}
			</ToCommitments>
		</GuidePage>
	);
}

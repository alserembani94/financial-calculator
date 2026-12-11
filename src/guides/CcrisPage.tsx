import { useWords } from "#/site/page-language";
import { Section } from "#/site/ReadingPage";
import { GuidePage, sentence, ToCommitments } from "./GuidePage";
import { GUIDE_WORDS } from "./words";

/**
 * "What is CCRIS?" (#224, copy §14), the first of the Guides' "Loans and credit" pages: headed
 * sections in a `GuidePage`, with no calculator. It explains the record; it never names a credit
 * bureau or a lender, never asks for a report, and says nothing about anyone's own record. Its one
 * link into the app goes to Commitments.
 */
export function CcrisPage() {
	const { CCRIS } = useWords(GUIDE_WORDS);
	return (
		<GuidePage guide="ccris" title={CCRIS.title}>
			<Section id="what-it-is" title={CCRIS.whatItIs.heading}>
				{CCRIS.whatItIs.text.map((text) => (
					<p key={text} className={sentence}>
						{text}
					</p>
				))}
			</Section>

			<Section id="what-it-holds" title={CCRIS.holds.heading}>
				<p className={sentence}>{CCRIS.holds.text}</p>
			</Section>

			<Section id="what-it-does-not-hold" title={CCRIS.doesNotHold.heading}>
				<p className={sentence}>{CCRIS.doesNotHold.text}</p>
			</Section>

			<Section id="who-can-see-it" title={CCRIS.whoCanSee.heading}>
				<ul className="flex list-disc flex-col gap-1 ps-5 text-body">
					{CCRIS.whoCanSee.items.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			</Section>

			<Section id="if-an-entry-is-wrong" title={CCRIS.wrong.heading}>
				<p className={sentence}>{CCRIS.wrong.text}</p>
			</Section>

			<ToCommitments id="ccris-to-commitments">
				{CCRIS.toCommitments}
			</ToCommitments>
		</GuidePage>
	);
}

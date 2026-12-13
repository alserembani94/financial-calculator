import { useWords } from "#/site/page-language";
import { Section } from "#/site/ReadingPage";
import { GuidePage, sentence, ToTool } from "./GuidePage";
import { GUIDE_WORDS } from "./words";

/**
 * "How tax relief works" (#334, tax-relief-copy.md §15), under Guides: Deductions after PCB: relief,
 * rebate and donation, the same RM1,000 three ways and near the rebate's line (every figure worked
 * out from the year's rules, `reliefsGuideFigures`), the order of the working, what PCB counts and
 * Form TP1, when reliefs are claimed (with PCB as final tax, s.77C, here and not on the page),
 * keeping receipts (s.82A(1)), what Petawang does and doesn't, and a link to Tax relief. Headed
 * sections in a `GuidePage`, with no calculator, no limits table and no tips: it explains how the
 * working goes, never what to claim or spend.
 */
export function ReliefsPage() {
	const { RELIEFS } = useWords(GUIDE_WORDS);
	return (
		<GuidePage guide="reliefs" title={RELIEFS.title}>
			<Section id="three-ways" title={RELIEFS.ways.heading}>
				<p className={sentence}>{RELIEFS.ways.relief}</p>
				<p className={sentence}>{RELIEFS.ways.rebate}</p>
				<p className={sentence}>{RELIEFS.ways.donation}</p>
			</Section>

			<Section id="same-amount-three-ways" title={RELIEFS.example.heading}>
				<p className={sentence}>{RELIEFS.example.base}</p>
				<p className={sentence}>{RELIEFS.example.relief}</p>
				<p className={sentence}>{RELIEFS.example.donation}</p>
				<p className={sentence}>{RELIEFS.example.rebate}</p>
				<p className={sentence}>{RELIEFS.example.edge}</p>
			</Section>

			<Section id="order-of-working" title={RELIEFS.order.heading}>
				<ol className="flex list-decimal flex-col gap-1 ps-6 text-body">
					{RELIEFS.order.steps.map((step) => (
						<li key={step}>{step}</li>
					))}
				</ol>
				<p className={sentence}>{RELIEFS.order.petawang}</p>
			</Section>

			<Section id="pcb-and-tp1" title={RELIEFS.pcb.heading}>
				<p className={sentence}>{RELIEFS.pcb.counts}</p>
				<p className={sentence}>{RELIEFS.pcb.tp1}</p>
				<p className={sentence}>{RELIEFS.pcb.same}</p>
			</Section>

			<Section id="when-reliefs-are-claimed" title={RELIEFS.when.heading}>
				<p className={sentence}>{RELIEFS.when.filing}</p>
				<p className={sentence}>{RELIEFS.when.dates}</p>
				<p className={sentence}>{RELIEFS.when.finalTax}</p>
			</Section>

			<Section id="keeping-receipts" title={RELIEFS.receipts.heading}>
				<p className={sentence}>{RELIEFS.receipts.text}</p>
			</Section>

			<Section id="what-petawang-does" title={RELIEFS.petawang.heading}>
				<p className={sentence}>{RELIEFS.petawang.text}</p>
			</Section>

			<ToTool id="reliefs-to-tax-relief" to="/tax-relief">
				{RELIEFS.toTool}
			</ToTool>
		</GuidePage>
	);
}

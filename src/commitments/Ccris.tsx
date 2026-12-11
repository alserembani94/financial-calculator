// CCRIS on Commitments (#226, spec #205 "CCRIS", copy §7 and §7.1): each loan's tag by its kind,
// the phone's summary line under the loans, the laptop's "What lenders can see in CCRIS" card, the
// guarantor question, and the "What is CCRIS?" explainer every first mention opens. Everything here
// is about kinds of loan, never about the person's own record, which Petawang never sees: nothing
// asks for a report, and nothing names a credit bureau or a lender (spec #205, story 59).

import { useEffect, useId, useState } from "react";
import { DialogTrigger } from "react-aria-components";
import { Button, Card, Dialog, Link, Radio, RadioGroup } from "#/design-system";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { GUIDE_WORDS } from "#/guides/words";
import { useLang, usePageHref, useWords } from "#/site/page-language";
import { sitePath } from "#/site/site-pages";
import { SITE_WORDS } from "#/site/words";
import {
	CCRIS_GROUPS,
	CCRIS_TAG_OF,
	type CcrisGroup,
	type CcrisKinds,
	type CcrisTag,
	GUARANTOR_ANSWERS,
	type Guarantor,
	type Kind,
} from "./index";
import { ECCRIS } from "./sources";
import { COMMITMENTS_WORDS } from "./words";

/** The guarantor question's fixed id (#206). It's no link's key, so it has no `name` of its own. */
export const GUARANTOR_ID = "commitment-guarantor";
/** The laptop card's fixed id: #227's "Where to learn more" follows it in the results column. */
export const CCRIS_CARD_ID = "commitment-ccris";
/** The phone's summary line's fixed id. */
export const CCRIS_SUMMARY_ID = "commitment-ccris-summary";

/** "What is CCRIS?" as a full page: the guide (#224). */
const GUIDE = sitePath("ccris");

/** A tag's chip: solid for what shows, dashed for what may not or depends (mockup `ccris-en.png`). */
const CHIP: Record<CcrisTag, string> = {
	shows: "border-solid",
	mayNot: "border-dashed",
	depends: "border-dashed",
};

/**
 * A loan's tag, by its kind alone (copy §7): pressed, it shows its one line, then "What is CCRIS?".
 * Other monthly payments have none. `describedBy` names the line, so the tags in a list can be told
 * apart.
 */
export function CcrisTagChip({
	kind,
	describedBy,
}: {
	kind: Kind;
	describedBy: string;
}) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const [open, setOpen] = useState(false);
	const lineId = useId();
	const tag = CCRIS_TAG_OF[kind];
	if (tag === null) return null;
	return (
		<div className="flex max-w-full flex-col items-start" data-ccris-tag={tag}>
			{/* The whole 44px row is the target; the chip is drawn inside it. */}
			<Button
				variant="tertiary"
				aria-expanded={open}
				aria-controls={open ? lineId : undefined}
				aria-describedby={describedBy}
				className="min-h-11 max-w-full px-0 text-start no-underline"
				onPress={() => setOpen(!open)}
			>
				<span
					className={`rounded-chip border border-line-neutral px-2 py-0.5 text-small text-content-secondary wrap-anywhere ${CHIP[tag]}`}
				>
					{CCRIS.tags[tag]}
				</span>
			</Button>
			{open ? (
				<div
					id={lineId}
					className="flex flex-col items-start text-small text-content-secondary"
				>
					<p>{CCRIS.tagLines[tag]}</p>
					<CcrisExplainer />
				</div>
			) : null}
		</div>
	);
}

/**
 * "What is CCRIS?" (copy §7.1): a link-like button that opens the explainer, as a sheet on phones
 * and inline, right under it, from laptop width (`lg`). Either way focus moves into it, and goes
 * back to the button when it's closed. It ends with "Read the full guide", the /ccris page.
 */
export function CcrisExplainer() {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const wide = useMediaQuery(LG_QUERY);
	const [open, setOpen] = useState(false);
	const triggerId = useId();
	const panelId = useId();
	if (!wide)
		return (
			<DialogTrigger>
				<Button variant="tertiary" className="min-h-11 px-0 text-start">
					{CCRIS.explainer.open}
				</Button>
				<Dialog title={CCRIS.explainer.open} closeLabel={CONTROLS.close}>
					{({ close }) => (
						<div className="flex flex-col gap-4">
							<ExplainerText />
							<Button variant="secondary" className="w-full" onPress={close}>
								{CCRIS.explainer.close}
							</Button>
						</div>
					)}
				</Dialog>
			</DialogTrigger>
		);
	return (
		<>
			<Button
				id={triggerId}
				variant="tertiary"
				aria-expanded={open}
				aria-controls={open ? panelId : undefined}
				className="min-h-11 px-0 text-start"
				onPress={() => setOpen(!open)}
			>
				{CCRIS.explainer.open}
			</Button>
			{open ? (
				<InlineExplainer
					id={panelId}
					onClose={() => {
						setOpen(false);
						// Back to the button that opened it, once the panel has gone.
						requestAnimationFrame(() =>
							document.getElementById(triggerId)?.focus(),
						);
					}}
				/>
			) : null}
		</>
	);
}

/** The explainer inline, on laptops: focus moves to its heading as it opens. */
function InlineExplainer({ id, onClose }: { id: string; onClose: () => void }) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const headingId = useId();
	useEffect(() => {
		const frame = requestAnimationFrame(() =>
			document.getElementById(headingId)?.focus(),
		);
		return () => cancelAnimationFrame(frame);
	}, [headingId]);
	return (
		<section
			id={id}
			aria-labelledby={headingId}
			className="flex w-full flex-col gap-3 rounded-card bg-surface-neutral p-4 text-body text-content-primary"
			data-ccris-explainer="inline"
		>
			<h3
				id={headingId}
				tabIndex={-1}
				className="font-display text-title-sm outline-none"
			>
				{CCRIS.explainer.open}
			</h3>
			<ExplainerText />
			<Button variant="secondary" className="self-start" onPress={onClose}>
				{CCRIS.explainer.close}
			</Button>
		</section>
	);
}

/**
 * The explainer's words (copy §7.1): the guide's own first paragraph, then its second and the rest
 * as a list, and the link to the full guide.
 */
function ExplainerText() {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const { CCRIS: GUIDE_CCRIS } = useWords(GUIDE_WORDS);
	const href = usePageHref();
	const [first, ...rest] = GUIDE_CCRIS.whatItIs.text;
	return (
		<div className="flex flex-col gap-3 text-body">
			<p>{first}</p>
			<ul className="flex list-disc flex-col gap-2 ps-5">
				{[...rest, ...CCRIS.explainer.lines].map((line) => (
					<li key={line}>{line}</li>
				))}
			</ul>
			<p>
				<Link href={href(GUIDE)}>{CCRIS.explainer.guide}</Link>
			</p>
		</div>
	);
}

/** eCCRIS, in a new tab: BNM's own site, where anyone sees their own report free. */
function EccrisLink({ children }: { children: string }) {
	const { CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	return (
		<Link
			href={ECCRIS.href[lang]}
			target="_blank"
			newTabLabel={CONTROLS.newTab}
		>
			{children}
		</Link>
	);
}

/**
 * Phones, under the loans list (copy §7, "Summary line"): how many of the person's loans and credit
 * are the kind lenders see in CCRIS, the link to eCCRIS, and "What is CCRIS?". It counts kinds of
 * loan, never what any report holds.
 */
export function CcrisSummary({ kinds }: { kinds: CcrisKinds }) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	return (
		<div
			id={CCRIS_SUMMARY_ID}
			className="flex flex-col items-start gap-1 rounded-card bg-surface-neutral p-3 text-small text-content-secondary"
			// Counts, not money: no `data-figure`, which marks amounts in sen (#206).
			data-ccris-kinds={kinds.kinds}
			data-ccris-loans={kinds.loans}
		>
			<p>
				{CCRIS.summary(kinds.kinds, kinds.loans)}{" "}
				<EccrisLink>{CCRIS.check}</EccrisLink>
			</p>
			<CcrisExplainer />
		</div>
	);
}

/**
 * "Have you guaranteed a loan for someone else?" (copy §7): Yes or No, kept as that alone. With Yes,
 * the line that a guaranteed loan shows in the guarantor's report too, and isn't counted here.
 */
export function GuarantorQuestion({
	guarantor,
	onGuarantor,
}: {
	guarantor: Guarantor | undefined;
	onGuarantor: (guarantor: Guarantor) => void;
}) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	return (
		<div className="flex flex-col gap-2">
			<RadioGroup
				id={GUARANTOR_ID}
				label={CCRIS.guarantor.question}
				orientation="horizontal"
				value={guarantor ?? null}
				onChange={(value) => onGuarantor(value as Guarantor)}
			>
				{GUARANTOR_ANSWERS.map((answer) => (
					<Radio key={answer} value={answer}>
						{CCRIS.guarantor.answers[answer]}
					</Radio>
				))}
			</RadioGroup>
			{/* Heard as it shows, when Yes is chosen. Kept in the page while empty, with no gap. */}
			<p
				aria-live="polite"
				className="text-small text-content-secondary"
				data-note="guarantor"
			>
				{guarantor === "yes" ? CCRIS.guarantor.yes : ""}
			</p>
		</div>
	);
}

/** The guarantor question as its own card: on phones, at the end of the lists. */
export function GuarantorCard(props: {
	guarantor: Guarantor | undefined;
	onGuarantor: (guarantor: Guarantor) => void;
}) {
	return (
		<Card>
			<GuarantorQuestion {...props} />
		</Card>
	);
}

/**
 * Laptops (`lg`), in the results column, under DSR and NDI (copy §7, mockup
 * `ccris-desktop-en.png`): "What lenders can see in CCRIS", the person's own lines named under the
 * group their kind is in, the link to eCCRIS, "What is CCRIS?" inline, and the guarantor question
 * at the end. Only the groups with a line show. `names` are the lines' names as the lists show
 * them; Salary's zakat, when shown, is one of "not part of CCRIS".
 */
export function CcrisCard({
	names,
	guarantor,
	onGuarantor,
}: {
	names: Record<CcrisGroup, readonly string[]>;
	guarantor: Guarantor | undefined;
	onGuarantor: (guarantor: Guarantor) => void;
}) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const headingId = useId();
	const notes: Partial<Record<CcrisGroup, string>> = {
		mayNot: CCRIS.tagLines.mayNot,
		depends: CCRIS.tagLines.depends,
		notPart: CCRIS.card.notPartNote,
	};
	return (
		<section id={CCRIS_CARD_ID} aria-labelledby={headingId}>
			<Card>
				<div className="flex flex-col items-start gap-1">
					<h2 id={headingId} className="text-title-sm">
						{CCRIS.card.title}
					</h2>
					<p className="text-small text-content-secondary">
						{CCRIS.card.subtitle}
					</p>
					<CcrisExplainer />
				</div>
				{CCRIS_GROUPS.filter((group) => names[group].length > 0).map(
					(group) => (
						<div
							key={group}
							className="flex flex-col gap-1"
							data-ccris-group={group}
						>
							<h3 className="text-small font-semibold text-content-secondary">
								{CCRIS.card.groups[group]}
							</h3>
							<p className="text-body wrap-break-word">
								{names[group].join(" · ")}
							</p>
							{notes[group] ? (
								<p className="text-small text-content-secondary">
									{notes[group]}
								</p>
							) : null}
						</div>
					),
				)}
				<p>
					<EccrisLink>{CCRIS.card.link}</EccrisLink>
				</p>
				<div className="border-t border-line-neutral pt-(--gap-stack)">
					<GuarantorQuestion guarantor={guarantor} onGuarantor={onGuarantor} />
				</div>
			</Card>
		</section>
	);
}

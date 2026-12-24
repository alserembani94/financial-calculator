// CCRIS on Commitments (#226, spec #205 "CCRIS", copy §7 and §7.1): each loan's tag by its kind,
// the phone's summary line under the loans, the laptop's "What lenders can see in CCRIS" card, the
// guarantor question, and the "What is CCRIS?" explainer every first mention opens. Everything here
// is about kinds of loan, never about the person's own record, which Petawang never sees: nothing
// asks for a report, and nothing names a credit bureau or a lender (spec #205, story 59).

import { useEffect, useId, useRef, useState } from "react";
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
	GUARANTOR_ANSWERS,
	type Guarantor,
	type Kind,
} from "./index";
import { ECCRIS } from "./sources";
import { COMMITMENTS_WORDS } from "./words";

/** The guarantor question's fixed id (#206). It's no link's key, so it has no `name` of its own. */
export const GUARANTOR_ID = "commitment-guarantor";
/** The laptop card's fixed id: #227's "Where to learn more" sits beside it. */
export const CCRIS_CARD_ID = "commitment-ccris";
/** The phone's summary line's fixed id. */
export const CCRIS_SUMMARY_ID = "commitment-ccris-summary";

/** "What is CCRIS?" as a full page: the guide (#224). */
const GUIDE = sitePath("ccris");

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
		// No box of its own: the tag sits on its row's line of facts, and what it opens takes the full
		// width under them, so the tag doesn't move as it's pressed (#523).
		<div className="contents" data-ccris-tag={tag}>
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
					// Solid for what shows, dashed for what may not or depends (mockup `ccris-en.png`).
					className={`rounded-chip border border-line-neutral px-2 py-0.5 text-small text-content-secondary wrap-anywhere ${tag === "shows" ? "border-solid" : "border-dashed"}`}
				>
					{CCRIS.tags[tag]}
				</span>
			</Button>
			{open ? (
				<div
					id={lineId}
					className="flex basis-full flex-col items-start text-small text-content-secondary"
				>
					<p>{CCRIS.tagLines[tag]}</p>
					<CcrisExplainer host="tag" />
				</div>
			) : null}
		</div>
	);
}

/** Where a "What is CCRIS?" sits: a tag's line, the phone summary, the laptop card, or the empty state. */
export type ExplainerHost = "tag" | "summary" | "card" | "empty";

/**
 * Where focus goes when the page crosses the laptop width with an explainer open and its button
 * has gone with the old layout: the same place's button in the new one, or the summary's and the
 * card's for each other (one is on phones, the other on laptops), or else the guarantor question,
 * which closes the card on laptops and follows the lists on phones (a phone with no loans has no
 * summary).
 */
const RESCUE: Record<ExplainerHost, readonly ExplainerHost[]> = {
	tag: ["tag"],
	summary: ["card"],
	card: ["summary"],
	empty: ["empty"],
};
const TRIGGER = "data-ccris-explainer-trigger";

/** Focus has nowhere to be: on `<body>`, or on an element the last layout took away. */
const focusLost = () => {
	const at = document.activeElement;
	return at === null || at === document.body || !at.isConnected;
};

/**
 * "What is CCRIS?" (copy §7.1): a link-like button that opens the explainer, as a sheet on phones
 * and inline, right under it, from laptop width (`lg`). Either way focus moves into it, and goes
 * back to the button when it's closed. It ends with "Read the full guide", the /ccris page.
 *
 * The sheet and the inline panel are two components, so crossing the laptop width starts the new
 * one closed (CR226-4, QA226-1): nothing opens by itself. If one was open as the width crossed,
 * focus goes to the new layout's button for it, never to `<body>`.
 */
export function CcrisExplainer({ host }: { host: ExplainerHost }) {
	const wide = useMediaQuery(LG_QUERY);
	const open = useRef(false);
	const triggerId = useId();
	const onOpenChange = (isOpen: boolean) => {
		open.current = isOpen;
	};
	useEffect(
		() => () => {
			if (!open.current) return;
			open.current = false;
			// Only when the width crossed: a close or a page change places focus itself.
			if (window.matchMedia(LG_QUERY).matches === wide) return;
			// After the new layout is in, and after the sheet has tried to give focus back.
			requestAnimationFrame(() => {
				if (!focusLost()) return;
				const target =
					document.getElementById(triggerId) ??
					RESCUE[host]
						.map((at) =>
							document.querySelector<HTMLElement>(`[${TRIGGER}="${at}"]`),
						)
						.find((found) => found !== null) ??
					document.querySelector<HTMLElement>(
						`#${GUARANTOR_ID} input:checked, #${GUARANTOR_ID} input`,
					);
				target?.focus();
			});
		},
		[wide, host, triggerId],
	);
	return wide ? (
		<InlineExplainer
			host={host}
			triggerId={triggerId}
			onOpenChange={onOpenChange}
		/>
	) : (
		<SheetExplainer
			host={host}
			triggerId={triggerId}
			onOpenChange={onOpenChange}
		/>
	);
}

type VariantProps = {
	host: ExplainerHost;
	/** The button's id: the same for both, so focus can find the new one by it. */
	triggerId: string;
	onOpenChange: (open: boolean) => void;
};

/** Phones: the explainer as a design-system sheet; focus goes in, and back to the button on close. */
function SheetExplainer({ host, triggerId, onOpenChange }: VariantProps) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<DialogTrigger onOpenChange={onOpenChange}>
			<Button
				id={triggerId}
				variant="tertiary"
				className="min-h-11 px-0 text-start"
				{...{ [TRIGGER]: host }}
			>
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
}

/** Laptops: the explainer inline, right under its button, which it opens and closes. */
function InlineExplainer({ host, triggerId, onOpenChange }: VariantProps) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const [open, setOpen] = useState(false);
	const panelId = useId();
	const toggle = (isOpen: boolean) => {
		setOpen(isOpen);
		onOpenChange(isOpen);
	};
	return (
		<>
			<Button
				id={triggerId}
				variant="tertiary"
				aria-expanded={open}
				aria-controls={open ? panelId : undefined}
				className="min-h-11 px-0 text-start"
				onPress={() => toggle(!open)}
				{...{ [TRIGGER]: host }}
			>
				{CCRIS.explainer.open}
			</Button>
			{open ? (
				<InlinePanel
					id={panelId}
					onClose={() => {
						toggle(false);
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

/** The inline explainer's panel: focus moves to its heading as it opens. */
function InlinePanel({ id, onClose }: { id: string; onClose: () => void }) {
	const { CCRIS } = useWords(COMMITMENTS_WORDS);
	const heading = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		const frame = requestAnimationFrame(() => heading.current?.focus());
		return () => cancelAnimationFrame(frame);
	}, []);
	const headingId = useId();
	return (
		<section
			id={id}
			aria-labelledby={headingId}
			className="flex w-full flex-col gap-3 rounded-card bg-surface-neutral p-4 text-body text-content-primary"
			data-ccris-explainer="inline"
		>
			<h3
				id={headingId}
				ref={heading}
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
			<CcrisExplainer host="summary" />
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

/**
 * Laptops (`lg`), in a row of its own beside "Where to learn more" (copy §7, #523): "What lenders
 * can see in CCRIS", the person's own lines named under the group their kind is in, the link to
 * eCCRIS, "What is CCRIS?" inline, and the guarantor question at the end. Only the groups with a line show. `names` are the lines' names as the lists show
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
					<CcrisExplainer host="card" />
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

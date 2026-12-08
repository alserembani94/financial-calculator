import type { ReactNode } from "react";
import {
	DialogTrigger,
	Heading,
	Button as RACButton,
	Dialog as RACDialog,
} from "react-aria-components";
import { Dialog } from "../components/Dialog";
import { Popover } from "../components/Popover";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { useMediaQuery } from "../lib/useMediaQuery";

const trigger = tv({
	extend: focusRing,
	base: [
		"-m-2 inline-flex min-h-11 max-w-full cursor-pointer items-center rounded-chip p-2 text-small font-medium text-interactive-primary",
		"underline decoration-dotted underline-offset-4 transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:decoration-solid data-pressed:text-interactive-primary-active",
	],
});

/** Matches the sm breakpoint in styles.css (600px). */
const wideQuery = "(min-width: 37.5rem)";

export interface TermHintProps {
	/** The trigger's whole text, as a question: "What is EIS?". */
	label: string;
	/** The explanation's heading: "Employment Insurance (EIS)". */
	title: string;
	/** The explanation: a sentence or two, in plain words. */
	children: ReactNode;
	/** Accessible name of the sheet's close button on phones, from the site's wording ("Close"). */
	closeLabel: string;
}

/**
 * A short explanation of a term, one tap away: a popover from 600px, a bottom
 * sheet on phones. Supporting detail only; nothing in it is needed to
 * understand or trust the result.
 *
 * **Use it** next to a term people may not know (EIS, PCB, SKBBK), usually as
 * an `AmountRow`'s `hint`. **Don't use it** for anything required to read the
 * figure, for long explanations (link to a page), or for instructions.
 *
 * **Default variant:** there's one: a small dotted-underline link.
 *
 * **Good:**
 * ```tsx
 * <TermHint label="What is EIS?" title="Employment Insurance (EIS)" closeLabel={CONTROLS.close}>
 *   Temporary income and help finding work if you lose your job.
 * </TermHint>
 * ```
 *
 * **Bad:** `<TermHint label="Important!" …>` (say what it explains).
 *
 * **States:** hovered (solid underline), pressed, keyboard focus (ring), open
 * (as `Popover` from 600px, as `Dialog` below it). Escape or a tap outside
 * closes it and focus returns to the link.
 */
export function TermHint({
	label,
	title,
	children,
	closeLabel,
}: TermHintProps) {
	const wide = useMediaQuery(wideQuery);
	return (
		<DialogTrigger>
			<RACButton className={trigger()}>{label}</RACButton>
			{wide ? (
				<Popover className="w-80" placement="bottom start">
					<RACDialog className="flex flex-col gap-2 p-4 outline-none">
						<Heading slot="title" className="text-title-sm">
							{title}
						</Heading>
						<div className="text-small text-content-secondary">{children}</div>
					</RACDialog>
				</Popover>
			) : (
				<Dialog title={title} closeLabel={closeLabel}>
					{children}
				</Dialog>
			)}
		</DialogTrigger>
	);
}

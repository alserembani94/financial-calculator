import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "../lib/tv";

const alert = tv({
	slots: {
		// A container, so a narrow alert (a phone with large text) stacks its icon above the words
		// and an amount in the title keeps the width (spec #13 §8). At 100% text it's side by side
		// from 16rem of content, which a 320px phone has.
		root: "@container rounded-card p-(--padding-inset)",
		layout: "flex flex-col gap-3 @3xs:flex-row",
		icon: "mt-0.5 size-5 shrink-0",
		title: "text-body font-semibold",
		body: "text-small",
	},
	variants: {
		tone: {
			neutral: {
				root: "bg-surface-neutral",
				icon: "text-content-secondary",
				title: "text-content-primary",
				body: "text-content-secondary",
			},
			warning: {
				root: "bg-warning-surface",
				icon: "text-warning-content",
				title: "text-warning-content",
				body: "text-warning-content",
			},
			negative: {
				root: "bg-negative-surface",
				icon: "text-negative",
				title: "text-negative",
				body: "text-negative",
			},
			positive: {
				root: "bg-positive-surface",
				icon: "text-positive",
				title: "text-positive",
				body: "text-positive",
			},
		},
	},
	defaultVariants: { tone: "neutral" },
});

const icons = {
	neutral: Info,
	warning: TriangleAlert,
	negative: CircleX,
	positive: CircleCheck,
};

export interface InlineAlertProps
	extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
	/**
	 * What kind of message it is. Status colours are for real system states
	 * only, never for someone's figures or for decoration.
	 * - `neutral`: information that helps read the screen, such as a rule that's proposed but not law.
	 * - `warning`: something that changes or limits a result, such as a wage ceiling.
	 * - `negative`: something went wrong and needs fixing. Announced straight away to screen readers.
	 * - `positive`: something worked, such as "Saved on this device". Announced politely.
	 * @default "neutral"
	 */
	tone?: "neutral" | "warning" | "negative" | "positive";
	/** The key fact in a few words, including the detail that matters: "SOCSO and EIS stop rising at RM 6,000". */
	title: string;
	/** At most one or two sentences after the title. */
	children?: ReactNode;
}

/**
 * A short message about part of the screen, with an icon, a bold title and a
 * sentence. It never holds the result itself and can't be dismissed.
 *
 * **Use it** for a fact that changes how to read something nearby. **Don't use
 * it** for a measure's signal (signals have their own amber and blue, because
 * Petawang describes numbers, not people), for a field error (`errorMessage`
 * on the field), or for long content.
 *
 * **Default variant:** `neutral`.
 *
 * **Good:**
 * ```tsx
 * <InlineAlert tone="warning" title="SOCSO and EIS stop rising at RM 6,000">
 *   Above that wage, both contributions stay the same.
 * </InlineAlert>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <InlineAlert tone="negative" title="Your debt is too high" />   // judges the person; use a signal
 * <InlineAlert tone="positive" title="Great job!" />              // praise isn't a system state
 * ```
 *
 * **Layout:** the icon sits beside the text, and above it when the alert is
 * narrower than 16rem (a phone with large text), so the text keeps the width.
 *
 * **States:** none; it's static. The icon shape differs per tone (circle-i,
 * triangle, cross, tick), so the meaning never rests on colour.
 */
export function InlineAlert({
	tone = "neutral",
	title,
	children,
	className,
	role,
	...props
}: InlineAlertProps) {
	const s = alert({ tone });
	const Icon = icons[tone];
	const defaultRole =
		tone === "negative" ? "alert" : tone === "positive" ? "status" : undefined;
	return (
		<div
			{...props}
			role={role ?? defaultRole}
			className={s.root({ class: className })}
		>
			<div className={s.layout()}>
				<Icon aria-hidden="true" className={s.icon()} />
				<div className="flex flex-col gap-1">
					<p className={s.title()}>{title}</p>
					{children ? <div className={s.body()}>{children}</div> : null}
				</div>
			</div>
		</div>
	);
}

import type { HTMLAttributes } from "react";
import { tv } from "../lib/tv";

const card = tv({
	base: "flex flex-col gap-(--gap-stack) rounded-card border border-line-neutral bg-surface-elevated p-(--padding-card) text-content-primary",
});

export interface CardProps extends HTMLAttributes<HTMLDivElement> {}

/**
 * A raised container that groups related content, such as a set of form
 * fields or a block of figures. It's static: not clickable, no states.
 *
 * **Use it** to separate one group of content from the page around it.
 * **Don't use it** around every element (cards inside cards), as a button or
 * link (make the actual control the interactive part), or for the one dominant
 * result, which gets its own treatment on `surface-accent`.
 *
 * **Default variant:** there's one: `surface-elevated` with a `line-neutral`
 * outline and no shadow (depth comes from surface colour). Padding follows
 * `--padding-card` (16px on phones, 24px from 600px), and children stack with
 * `--gap-stack`.
 *
 * **Good:**
 * ```tsx
 * <Card>
 *   <h2 className="text-title-sm">Your details</h2>
 *   <NumberField label="Age" />
 * </Card>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Card onClick={open}>…</Card>       // put a Button or Link inside instead
 * <Card><Card>…</Card></Card>         // nested cards flatten the hierarchy
 * ```
 *
 * **States:** none. Takes any `div` attribute; `className` adds to its styles.
 */
export function Card({ className, ...props }: CardProps) {
	return <div {...props} className={card({ class: className })} />;
}

import type { HTMLAttributes } from "react";

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLSpanElement> {}

/**
 * Text that screen readers read but nobody sees, for context the visual layout
 * already gives sighted people.
 *
 * **Use it** to complete a name that's clear from position, such as "for EPF"
 * after a repeated "Change" link, or to label a figure column. **Don't use it**
 * to hide information sighted people would also need; if it matters, show it.
 *
 * **Default variant:** there's one.
 *
 * **Good:**
 * ```tsx
 * <Link href="/salary/epf">Change<VisuallyHidden> EPF rate</VisuallyHidden></Link>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <VisuallyHidden>This figure is an estimate.</VisuallyHidden>  // everyone needs to know that
 * ```
 *
 * **States:** none.
 */
export function VisuallyHidden({ className, ...props }: VisuallyHiddenProps) {
	return (
		<span
			{...props}
			className={className ? `sr-only ${className}` : "sr-only"}
		/>
	);
}

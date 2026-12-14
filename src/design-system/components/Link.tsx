import { ExternalLink } from "lucide-react";
import {
	composeRenderProps,
	Link as RACLink,
	type LinkProps as RACLinkProps,
} from "react-aria-components";
import { composeTailwindRenderProps, focusRing } from "../lib/styles";
import { tv } from "../lib/tv";

const link = tv({
	extend: focusRing,
	base: [
		"inline-flex cursor-pointer items-baseline gap-1 rounded-chip text-interactive-primary underline decoration-1 underline-offset-4",
		"transition-colors duration-(--motion-hover) ease-standard",
		"data-hovered:decoration-2 data-pressed:text-interactive-primary-active",
		"data-disabled:cursor-not-allowed data-disabled:text-content-tertiary data-disabled:no-underline",
	],
});

/**
 * For a link on a line of its own, as its `className`: a 44px target (WCAG 2.5.8), as it has no
 * sentence around it to be exempt as an inline link. On the link itself, never only on its line's
 * `<p>`, or the link stays its text's height (CR321-5).
 */
export const ownLineLink = "min-h-11 items-center";

/**
 * A link that opens in a new tab says so to screen readers, in words the caller gives; one that
 * doesn't takes none. `target` is one of the browser's names, so a new tab is always seen here.
 */
export type LinkProps = Omit<RACLinkProps, "target"> &
	(
		| {
				target: "_blank";
				/**
				 * Accessible note added to the link, so screen-reader users aren't surprised, from
				 * the site's wording ("(opens in a new tab)"). Shown as an icon for everyone else.
				 */
				newTabLabel: string;
		  }
		| { target?: "_self" | "_parent" | "_top"; newTabLabel?: undefined }
	);

/**
 * Takes the person somewhere: another page in Petawang, or a source on another
 * site. Internal links navigate through the app's router (set up in
 * `__root.tsx`), so they don't reload the page.
 *
 * **Use it** for navigation and for sources ("Source: EPF, Basic Savings
 * 2026"). **Don't use it** to run an action on this screen; use `Button`.
 * Link text says where it goes; never "click here".
 *
 * **Default variant:** there's one: underlined sea-teal text, inline with the
 * sentence around it. External links (`target="_blank"`) get a small icon and
 * an accessible `newTabLabel` ("(opens in a new tab)").
 *
 * **Good:**
 * ```tsx
 * <Link href="/map">See your map</Link>
 * <Link href="https://www.kwsp.gov.my" target="_blank" newTabLabel={CONTROLS.newTab}>EPF's Basic Savings table</Link>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Link href="#" onPress={save}>Save</Link>   // an action is a Button
 * <Link href="/map">Click here</Link>         // says nothing about where it goes
 * ```
 *
 * **States:**
 * - **Hovered** (`data-hovered`): the underline thickens.
 * - **Pressed** (`data-pressed`): darker sea-teal.
 * - **Keyboard focus** (`data-focus-visible`): a 2px ring with a 2px gap.
 * - **Disabled** (`isDisabled`): muted, no underline, not focusable.
 *
 * Takes every React Aria `Link` prop (`href`, `target`, `rel`, `onPress`, …).
 * `className` adds to the styles.
 */
export function Link({
	newTabLabel,
	className,
	children,
	...props
}: LinkProps) {
	const opensNewTab = props.target === "_blank";
	return (
		<RACLink
			{...props}
			rel={opensNewTab ? (props.rel ?? "noreferrer") : props.rel}
			className={composeTailwindRenderProps(className, link())}
		>
			{composeRenderProps(children, (children) => (
				<>
					{children}
					{opensNewTab ? (
						<>
							<ExternalLink
								aria-hidden="true"
								className="size-4 shrink-0 self-center"
							/>
							<span className="sr-only">{` ${newTabLabel}`}</span>
						</>
					) : null}
				</>
			))}
		</RACLink>
	);
}

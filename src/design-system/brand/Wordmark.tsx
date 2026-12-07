import {
	Link as RACLink,
	type LinkProps as RACLinkProps,
} from "react-aria-components";
import { focusRing } from "../lib/styles";
import { tv } from "../lib/tv";
import { Mark } from "./Mark";

const wordmark = tv({
	slots: {
		root: "inline-flex items-center gap-2 text-content-primary",
		word: "font-display font-semibold leading-none",
	},
	variants: {
		size: {
			small: { word: "text-title-sm" },
			medium: { word: "text-title-md-fit" },
			large: { word: "text-title-lg" },
		},
	},
	defaultVariants: { size: "medium" },
});

/**
 * The logo as a link: no underline or colour change, only the focus ring. At least 44px tall,
 * as every target is: the height of the header's buttons, so a row it shares with them doesn't
 * grow. On a row of its own (a narrow screen with large text) it adds a little height.
 */
const wordmarkLink = tv({
	extend: focusRing,
	base: "inline-flex min-h-11 cursor-pointer items-center rounded-chip",
});

const markSize = { small: "small", medium: "medium", large: "large" } as const;

export interface WordmarkProps {
	/**
	 * - `small`: compact headers.
	 * - `medium`: the page header. On a narrow screen with large text (320px, 200%), the
	 *   word shrinks to fit the screen less the page gutters, even in a wide fallback font.
	 *   It follows the screen, not its parent: use it only in a full-width header row.
	 * - `large`: covers and the landing page.
	 * @default "medium"
	 */
	size?: "small" | "medium" | "large";
	/** Pass on to the mark: one soft ping on first appearance. See `Mark`. @default false */
	ping?: boolean;
	/**
	 * Makes the logo a link to this address, named by the word ("petawang"). In the page header
	 * it's the homepage, `/`, on every page.
	 */
	href?: string;
	/** With `href`: passed on to the router, as on `Link` (e.g. `{ reloadDocument: true }`). */
	routerOptions?: RACLinkProps["routerOptions"];
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * The full logo: the mark beside "petawang" in lowercase Fraunces. Screen
 * readers read the word; the mark is decorative.
 *
 * **Use it** once per page, in the header. **Don't** set the name in another
 * font, capitalise it, or separate it as "Peta Wang" (it reads as a person's
 * name).
 *
 * **Default variant:** `medium`.
 *
 * **Good:** `<Wordmark href="/" />` in the top bar.
 *
 * **Bad:** `<span className="font-sans font-bold">Petawang</span>` as a logo.
 *
 * **States:** none, or with `href` a link's: keyboard focus (`data-focus-visible`) draws the
 * 2px focus ring around the logo.
 */
export function Wordmark({
	size = "medium",
	ping = false,
	href,
	routerOptions,
	className,
}: WordmarkProps) {
	const s = wordmark({ size });
	const logo = (
		<span className={s.root({ class: href ? undefined : className })}>
			<Mark size={markSize[size]} ping={ping} />
			<span className={s.word()}>petawang</span>
		</span>
	);
	if (!href) return logo;
	return (
		<RACLink
			href={href}
			routerOptions={routerOptions}
			className={wordmarkLink({ class: className })}
		>
			{logo}
		</RACLink>
	);
}

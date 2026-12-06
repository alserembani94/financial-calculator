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
			medium: { word: "text-title-md" },
			large: { word: "text-title-lg" },
		},
	},
	defaultVariants: { size: "medium" },
});

const markSize = { small: "small", medium: "medium", large: "large" } as const;

export interface WordmarkProps {
	/**
	 * - `small`: compact headers.
	 * - `medium`: the page header.
	 * - `large`: covers and the landing page.
	 * @default "medium"
	 */
	size?: "small" | "medium" | "large";
	/** Pass on to the mark: one soft ping on first appearance. See `Mark`. @default false */
	ping?: boolean;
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
 * **Good:** `<Wordmark />` in the top bar.
 *
 * **Bad:** `<span className="font-sans font-bold">Petawang</span>` as a logo.
 *
 * **States:** none.
 */
export function Wordmark({
	size = "medium",
	ping = false,
	className,
}: WordmarkProps) {
	const s = wordmark({ size });
	return (
		<span className={s.root({ class: className })}>
			<Mark size={markSize[size]} ping={ping} />
			<span className={s.word()}>petawang</span>
		</span>
	);
}

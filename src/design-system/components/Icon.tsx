import type { LucideIcon } from "lucide-react";
import { tv } from "../lib/tv";

const icon = tv({
	base: "shrink-0",
	variants: {
		size: {
			small: "size-4",
			medium: "size-5",
			large: "size-6",
		},
	},
	defaultVariants: { size: "medium" },
});

export interface IconProps {
	/** A Lucide icon component, such as `Info` from "lucide-react". */
	icon: LucideIcon;
	/**
	 * - `small` (16px): beside small text, such as a source note.
	 * - `medium` (20px): beside body text and in controls.
	 * - `large` (24px): in navigation.
	 * @default "medium"
	 */
	size?: "small" | "medium" | "large";
	/**
	 * Give a label only when the icon means something on its own, with no words
	 * next to it. Without one, the icon is hidden from screen readers as
	 * decoration.
	 */
	label?: string;
	/** Adds to the icon's styles, such as a colour token: `text-content-secondary`. */
	className?: string;
}

/**
 * A Lucide icon at one of three sizes, in the current text colour, on a 1.5px
 * stroke to match the type.
 *
 * **Use it** to support words: next to a label, a title or in a control.
 * **Don't use it** instead of words. An icon on its own needs a `label`, and
 * even then words are clearer. Colour comes from the text colour, so set it
 * with a content or status token, never a raw colour.
 *
 * **Default variant:** `medium`, decorative (no label).
 *
 * **Good:**
 * ```tsx
 * <p className="flex items-center gap-2"><Icon icon={Lock} size="small" /> Stays on this device</p>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Icon icon={Info} />   // alone and unlabelled: screen readers get nothing
 * ```
 *
 * **States:** none.
 */
export function Icon({ icon: Glyph, size, label, className }: IconProps) {
	return (
		<Glyph
			strokeWidth={1.5}
			aria-hidden={label ? undefined : true}
			aria-label={label}
			role={label ? "img" : undefined}
			className={icon({ size, class: className })}
		/>
	);
}

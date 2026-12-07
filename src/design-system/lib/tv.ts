import { createTV } from "tailwind-variants/config";

/**
 * `tv` configured for Petawang's tokens.
 *
 * tailwind-merge only knows Tailwind's default scales, so without this it reads
 * `text-small` (a font size) and `text-content-secondary` (a colour) as the same
 * kind of class and drops one. Listing our scales here keeps both.
 * Add any new text style, radius role, shadow or font token here too.
 */
export const tv = createTV({
	twMergeConfig: {
		extend: {
			theme: {
				text: [
					"display",
					"title-lg",
					"title-md",
					"title-md-fit",
					"measure-fit",
					"title-sm",
					"amount-hero-fit-lg",
					"amount-hero-fit",
					"amount-hero-lg",
					"amount-hero",
					"amount-row",
					"body",
					"small",
					"caption",
				],
				radius: ["bar", "checkbox", "chip", "control", "card", "sheet", "full"],
				shadow: ["overlay"],
				font: ["sans", "display", "numeric"],
				ease: ["standard", "exit", "spring-gentle"],
			},
		},
	},
});

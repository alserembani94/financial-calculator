import { LoaderCircle } from "lucide-react";
import {
	composeRenderProps,
	ProgressBar,
	Button as RACButton,
	type ButtonProps as RACButtonProps,
} from "react-aria-components";
import { composeTailwindRenderProps, focusRing } from "../lib/styles";
import { tv } from "../lib/tv";

const button = tv({
	extend: focusRing,
	base: [
		"relative inline-flex min-h-11 items-center justify-center gap-2 rounded-control text-body font-semibold",
		"cursor-default transition-colors duration-(--motion-hover) ease-standard",
		"[&_svg]:size-5 [&_svg]:shrink-0",
		"data-disabled:cursor-not-allowed",
	],
	variants: {
		variant: {
			primary: [
				"min-h-12 px-5 py-2 bg-interactive-primary text-on-interactive",
				"data-hovered:bg-interactive-primary-hover data-pressed:bg-interactive-primary-active",
				"data-disabled:bg-surface-neutral data-disabled:text-content-tertiary",
			],
			secondary: [
				"min-h-12 border border-interactive-secondary px-5 py-2 text-interactive-primary",
				"data-hovered:bg-interactive-subtle data-pressed:bg-interactive-subtle",
				"data-disabled:border-line-neutral data-disabled:text-content-tertiary",
			],
			tertiary: [
				"px-1 text-interactive-primary underline decoration-1 underline-offset-4",
				"data-hovered:decoration-2 data-pressed:text-interactive-primary-active",
				"data-disabled:text-content-tertiary data-disabled:no-underline",
			],
		},
	},
	defaultVariants: { variant: "primary" },
});

/**
 * A button's look, for a link that stands where a button stands elsewhere: the header's Edit
 * details is a button on Salary and, on every other page, a link to Salary with the form open
 * (#121). It's still a link to screen readers and the browser. Anything else that goes to a page
 * is a `Link`, which looks like one.
 */
export const buttonStyles = button;

interface ButtonBaseProps extends Omit<RACButtonProps, "isPending"> {
	/**
	 * How much the button stands out.
	 * - `primary`: the one main action on a screen. Filled sea-teal. Use at most one per screen.
	 * - `secondary`: other actions next to a primary one, or the main action where a filled button would shout. Outlined.
	 * - `tertiary`: a light action inside content, such as "Show as table". Underlined text.
	 * @default "primary"
	 */
	variant?: "primary" | "secondary" | "tertiary";
}

/** A button that can be pending names its spinner; one that can't takes no name for it. */
export type ButtonProps = ButtonBaseProps &
	(
		| {
				/** Shows a spinner in place of the label, and ignores presses. */
				isPending: boolean;
				/**
				 * Accessible name of the spinner shown while `isPending` is true, from the site's
				 * wording ("Working on it"). Screen readers announce it; the button's own label
				 * stays as its name.
				 */
				pendingLabel: string;
		  }
		| { isPending?: undefined; pendingLabel?: undefined }
	);

/**
 * A button runs an action: it changes something on this screen or submits what
 * the person entered. Its label starts with a verb and says what happens.
 *
 * **Use it** for actions. **Don't use it** to go to another page; use `Link`
 * (coming in a later slice), so the browser treats it as navigation.
 *
 * **Default variant:** `primary`. One primary button per screen: if everything
 * is important, nothing is. On phones, a must-take action is one full-width
 * primary button pinned to the bottom (`className="w-full"`).
 *
 * **Good:**
 * ```tsx
 * <Button onPress={showBreakdown}>See your breakdown</Button>
 * <Button variant="secondary" onPress={reset}>Change your details</Button>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Button>OK</Button>                          // says nothing about what happens
 * <Button className="bg-negative">Delete</Button> // red is for input errors, not actions
 * <Button onPress={() => navigate("/map")}>Your map</Button> // navigation is a Link
 * ```
 *
 * **States** (from React Aria's data attributes):
 * - **Hovered** (`data-hovered`): primary darkens; secondary gets a quiet fill; tertiary's underline thickens. In dark mode, primary lightens.
 * - **Pressed** (`data-pressed`): primary darkens further; secondary keeps its fill.
 * - **Keyboard focus** (`data-focus-visible`): a 2px sea-teal ring with a 2px gap. Never on mouse click.
 * - **Disabled** (`isDisabled`, `data-disabled`): greyed, not focusable, no hover. Prefer explaining why an action isn't available over disabling it silently.
 * - **Pending** (`isPending`, `data-pending`): a spinner replaces the label, the button keeps its width and stays focusable, presses are ignored, and screen readers hear `pendingLabel`, which a button given `isPending` must have.
 *
 * Takes every React Aria `Button` prop (`onPress`, `type`, `isDisabled`,
 * `isPending`, …). `className` adds to the styles; it never replaces them.
 */
export function Button({
	variant,
	pendingLabel,
	className,
	children,
	...props
}: ButtonProps) {
	return (
		<RACButton
			{...props}
			className={composeTailwindRenderProps(className, button({ variant }))}
		>
			{composeRenderProps(children, (children, { isPending }) => (
				<>
					<span
						className={
							isPending
								? "invisible inline-flex items-center gap-2"
								: "contents"
						}
					>
						{children}
					</span>
					{isPending ? (
						<ProgressBar
							isIndeterminate
							aria-label={pendingLabel}
							className="absolute inset-0 flex items-center justify-center"
						>
							<LoaderCircle aria-hidden="true" className="animate-spin" />
						</ProgressBar>
					) : null}
				</>
			))}
		</RACButton>
	);
}

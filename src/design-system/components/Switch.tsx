import { type ReactNode, useId } from "react";
import {
	composeRenderProps,
	Switch as RACSwitch,
	type SwitchProps as RACSwitchProps,
} from "react-aria-components";
import { composeTailwindRenderProps } from "../lib/styles";
import { tv } from "../lib/tv";

const track = tv({
	base: [
		"flex h-7 w-12 shrink-0 items-center rounded-full border border-interactive-secondary bg-surface-neutral px-0.5",
		"transition-colors duration-(--motion-hover) ease-standard",
		"group-data-hovered:border-content-secondary",
		"group-data-selected:border-interactive-primary group-data-selected:bg-interactive-primary",
		"group-data-disabled:border-line-neutral group-data-disabled:bg-surface-neutral",
		"group-data-disabled:group-data-selected:border-content-tertiary group-data-disabled:group-data-selected:bg-content-tertiary",
		"group-data-focus-visible:outline-2 group-data-focus-visible:outline-offset-2 group-data-focus-visible:outline-focus-ring",
	],
});

const thumb = tv({
	base: [
		"size-5 rounded-full bg-content-secondary transition-transform duration-(--motion-spring) ease-spring-gentle motion-reduce:transition-none",
		"group-data-selected:translate-x-5.5 group-data-selected:bg-on-interactive",
		"group-data-disabled:bg-content-tertiary group-data-disabled:group-data-selected:bg-on-interactive",
	],
});

export interface SwitchProps extends RACSwitchProps {
	/** The label, naming what the switch turns on: "Include LINDUNG 24 Jam". */
	children: ReactNode;
	/** One sentence under the label saying what it changes. Read by screen readers too. */
	description?: string;
}

/**
 * Turns something on or off straight away, like a light switch. The result
 * updates as soon as it's flipped; there's nothing to submit.
 *
 * **Use it** for a setting that applies immediately. **Don't use it** for a
 * choice that takes effect on submit, or to agree to something (use
 * `Checkbox`), or for more than two states (use `RadioGroup`).
 *
 * **Default variant:** there's one.
 *
 * **Good:**
 * ```tsx
 * <Switch defaultSelected description="SOCSO's 24-hour cover (SKBBK). It's on unless you've opted out.">
 *   Include LINDUNG 24 Jam
 * </Switch>
 * ```
 *
 * **Bad:**
 * ```tsx
 * <Switch>On</Switch>                 // the label must name the setting, not its state
 * <Switch>I accept the terms</Switch> // agreement is a Checkbox
 * ```
 *
 * **States:**
 * - **Hovered** (`data-hovered`): the track's edge darkens.
 * - **On** (`isSelected`, `data-selected`): sea-teal track, thumb to the end.
 * - **Keyboard focus** (`data-focus-visible`): a 2px ring around the track.
 * - **Disabled** (`isDisabled`, `data-disabled`): muted and not focusable.
 *
 * The thumb travels on the gentle spring (`ease-spring-gentle`, `--motion-spring`), settling with a hint of give; with less motion it moves instantly.
 * The whole row is the touch target. Takes every React Aria `Switch` prop
 * (`isSelected`, `defaultSelected`, `onChange`, …). `className` adds to the
 * row's styles.
 */
export function Switch({
	description,
	className,
	children,
	...props
}: SwitchProps) {
	const descriptionId = useId();
	return (
		<div className="flex flex-col">
			<RACSwitch
				{...props}
				aria-describedby={
					description ? descriptionId : props["aria-describedby"]
				}
				className={composeTailwindRenderProps(
					className,
					"group flex min-h-11 cursor-default items-center gap-3 text-body text-content-primary data-disabled:text-content-tertiary",
				)}
			>
				{composeRenderProps(children, (children) => (
					<>
						<span className={track()}>
							<span className={thumb()} />
						</span>
						<span>{children}</span>
					</>
				))}
			</RACSwitch>
			{description ? (
				<p
					id={descriptionId}
					className="min-w-0 ps-15 text-small text-content-secondary wrap-anywhere"
				>
					{description}
				</p>
			) : null}
		</div>
	);
}

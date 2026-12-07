import { SunMoon } from "lucide-react";
import {
	DialogTrigger,
	Heading,
	Dialog as RACDialog,
} from "react-aria-components";
import {
	Button,
	Icon,
	MotionSwitcher,
	Popover,
	ThemeSwitcher,
} from "#/design-system";
import { HeaderLanguage, PanelLanguage } from "./prototype-78/LanguageSwitch";

/** The words of the header's display settings (#22). */
export const DISPLAY = {
	/** The header button: a verb, as every button's label is (docs/brand.md). */
	button: "Change display",
	/** The panel's title, and its name for screen readers. */
	title: "Display",
	appearance: "Appearance",
	motion: "Motion",
} as const;

/**
 * Appearance and motion, behind one button at the end of every page's header (#22). The button
 * opens a small panel anchored to it, holding both choices with their visible labels. Being one
 * button, it's the only thing it adds before the page's h1 in the tab and reading order.
 *
 * The choices apply at once and are kept in this browser only; `public/preferences.js` applies
 * them before the first paint (ADR-0006). Clear on the Salary screen leaves them as they are.
 */
export function DisplaySettings() {
	return (
		// PROTOTYPE (#78): the language switch beside or inside this panel.
		<div className="flex items-center gap-1">
			<HeaderLanguage />
			<DialogTrigger>
				{/* On a phone the words would push the header onto another row, so only the icon shows,
			    in a 44px target; the words stay as its name for screen readers. */}
				<Button
					variant="tertiary"
					className="no-underline max-sm:-me-2 max-sm:min-w-11"
				>
					<Icon icon={SunMoon} />
					<span className="max-sm:sr-only">{DISPLAY.button}</span>
				</Button>
				{/* 27rem leaves more than 24rem inside, so each choice sits in one row (RadioGroup's
			    stackWhenNarrow); on a phone it is as wide as the page's column, and they stack. React Aria
			    places it, keeping 12px from the screen's edges, and caps its height to scroll inside. */}
				<Popover
					placement="bottom end"
					className="w-108 max-w-[calc(100vw-2*var(--gutter-page))] overflow-y-auto"
				>
					<RACDialog className="flex flex-col gap-6 p-4 outline-none">
						<Heading slot="title" className="text-title-sm">
							{DISPLAY.title}
						</Heading>
						<ThemeSwitcher label={DISPLAY.appearance} />
						<MotionSwitcher label={DISPLAY.motion} />
						<PanelLanguage />
					</RACDialog>
				</Popover>
			</DialogTrigger>
		</div>
	);
}

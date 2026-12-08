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
import { useWords } from "./page-language";
import { SITE_WORDS } from "./words";

/**
 * Appearance and motion, behind one button at the end of every page's header (#22). The button
 * opens a small panel anchored to it, holding both choices with their visible labels. Being one
 * button, it's the only thing it adds before the page's h1 in the tab and reading order.
 *
 * The choices apply at once and are kept in this browser only; `public/preferences.js` applies
 * them before the first paint (ADR-0006). Clear on the Salary screen leaves them as they are.
 */
export function DisplaySettings() {
	const { DISPLAY } = useWords(SITE_WORDS);
	return (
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
					<ThemeSwitcher
						label={DISPLAY.appearance}
						deviceLabel={DISPLAY.themes.device}
						lightLabel={DISPLAY.themes.light}
						darkLabel={DISPLAY.themes.dark}
					/>
					<MotionSwitcher
						label={DISPLAY.motion}
						deviceLabel={DISPLAY.motions.device}
						reducedLabel={DISPLAY.motions.reduced}
						fullLabel={DISPLAY.motions.full}
					/>
				</RACDialog>
			</Popover>
		</DialogTrigger>
	);
}

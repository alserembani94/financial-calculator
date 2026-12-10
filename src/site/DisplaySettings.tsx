import { SunMoon } from "lucide-react";
import { useState } from "react";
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
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { useWords } from "./page-language";
import { SITE_WORDS } from "./words";

/**
 * Appearance and motion, behind one button at the end of every page's header (#22). The button
 * opens a small panel anchored to it, holding both choices with their visible labels. Being one
 * button, it's the only thing it adds before the page's h1 in the tab and reading order.
 *
 * The choices apply at once and are kept in this browser only; `public/preferences.js` applies
 * them before the first paint (ADR-0006). Clear on the Salary screen leaves them as they are.
 *
 * The header shows this button on laptop and wider only (#119 E, #121, #122), and its panel holds
 * the compact choices: an icon and one short word each ("Device", "Light", "Dark"). Below `lg`
 * the same compact choices are in the Menu drawer (`SiteMenu`).
 */
export function DisplaySettings() {
	const { DISPLAY } = useWords(SITE_WORDS);
	const themes = DISPLAY.short.themes;
	const motions = DISPLAY.short.motions;
	// Closed when the window narrows below `lg`, where the button is hidden and couldn't take focus
	// back (QA122-2), and for good, so it doesn't open again on widening.
	const [isOpen, setOpen] = useState(false);
	const isLaptop = useMediaQuery(LG_QUERY);
	if (isOpen && !isLaptop) setOpen(false);
	return (
		<DialogTrigger isOpen={isOpen && isLaptop} onOpenChange={setOpen}>
			{/* Shown from `lg` only (#122), where its words always fit. */}
			{/* PROTOTYPE (#197): icon-only, named for screen readers. */}
			<Button
				variant="tertiary"
				aria-label={DISPLAY.button}
				className="min-w-11 px-0 no-underline"
			>
				<Icon icon={SunMoon} size="large" />
			</Button>
			{/* 20rem holds each compact choice on one row. React Aria places it, keeping 12px from the
			    screen's edges, and caps its height to scroll inside. */}
			<Popover
				placement="bottom end"
				className="w-80 max-w-[calc(100vw-2*var(--gutter-page))] overflow-y-auto"
			>
				<RACDialog className="flex flex-col gap-4 p-4 outline-none">
					<Heading slot="title" className="text-title-sm">
						{DISPLAY.title}
					</Heading>
					<ThemeSwitcher
						label={DISPLAY.appearance}
						size="compact"
						deviceLabel={themes.device}
						lightLabel={themes.light}
						darkLabel={themes.dark}
					/>
					<MotionSwitcher
						label={DISPLAY.motion}
						size="compact"
						deviceLabel={motions.device}
						reducedLabel={motions.reduced}
						fullLabel={motions.full}
					/>
				</RACDialog>
			</Popover>
		</DialogTrigger>
	);
}

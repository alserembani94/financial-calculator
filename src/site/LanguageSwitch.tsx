import { useRouter } from "@tanstack/react-router";
import { Languages } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { Icon, Link } from "#/design-system";
import { DisplaySettings } from "./DisplaySettings";
import { useLang, useWords } from "./page-language";
import { saveLanguage } from "./saved-language";
import { OTHER, twinHref } from "./twin-href";
import { SITE_WORDS } from "./words";

/** Nothing to subscribe to without a router. */
const noRouter = () => () => {};

/**
 * The address now shown, as the browser has it: from the router's history, so it follows an
 * in-app navigation (Salary to Your map) while the header stays mounted. A screen rendered with
 * no router (in a unit test) reads the window's address.
 */
function usePathname(): string {
	const router = useRouter({ warn: false });
	return useSyncExternalStore(
		router ? (onChange) => router.history.subscribe(onChange) : noRouter,
		() => (router ? router.history.location : window.location).pathname,
	);
}

/**
 * The language switch (#78 C, #109): a translate icon and the other language's name, written in
 * that language ("Bahasa Melayu" on an English page, "English" on a Malay one), always underlined
 * as a link is (#78 C). In the header on laptop and wider, just before Change display; below that,
 * in the Menu drawer under its own heading (`MenuLanguage`, #122), so it always has room for the
 * full name.
 *
 * A plain link to the same page in the other language, with `lang` and `hreflang`, not a toggle:
 * each language has its own address. It loads the whole page, so the new page arrives with its
 * own shell (`<html lang>`, title, head tags). Choosing it saves the language on this device
 * (`saveLanguage`), which only `/` reads. Salary details and Your map's savings are in local
 * storage, so the other page shows them too.
 *
 * Not in a build without the Malay pages (launch-switch.ts, `LanguageSwitch`), so nothing links
 * to them.
 */
function Switch({
	className,
	short = false,
}: {
	className: string;
	/** The short name ("BM", "EN") on screen, then the full name for screen readers (#217). */
	short?: boolean;
}) {
	const lang = useLang();
	const { LANGUAGE_NAMES } = useWords(SITE_WORDS);
	const pathname = usePathname();
	const to = OTHER[lang];
	return (
		<Link
			href={twinHref(lang, pathname)}
			lang={to}
			// React Aria's Link drops `hrefLang`, so the anchor it renders gets it here. It always
			// renders an anchor, as the link always has an address. The choice is saved on the click
			// that follows the link, before React Aria's own handler starts the page load: not on
			// `onPress`, which a key ends on its release, after the next page may have started loading.
			// A middle click opens the twin in a new tab with no click event: it saves too.
			render={(props) =>
				"href" in props ? (
					<a
						{...props}
						hrefLang={to}
						onClickCapture={() => saveLanguage(to)}
						onAuxClick={(e) => {
							if (e.button === 1) saveLanguage(to);
						}}
					/>
				) : (
					<span {...props} />
				)
			}
			routerOptions={{ reloadDocument: true }}
			// A 44px target, as Change display's button and the drawer's links are. Text size as in #78 C.
			className={`min-h-11 items-center gap-1.5 text-small font-semibold ${className}`}
		>
			<Icon icon={Languages} />
			{short ? (
				<>
					{/* The name starts with the words shown, so voice control can say "click BM" (WCAG
					    2.5.3, QA217-1): "BM Bahasa Melayu". */}
					{LANGUAGE_NAMES[to].short}
					<span className="sr-only"> {LANGUAGE_NAMES[to].name}</span>
				</>
			) : (
				LANGUAGE_NAMES[to].name
			)}
		</Link>
	);
}

/**
 * In the header, laptop and wider: "BM" or "EN" (#217, map #189), so the row has room for More
 * and the pages to come, with room either side, as Change display's button has.
 */
function HeaderSwitch() {
	return <Switch className="px-2" short />;
}

/**
 * In the Menu drawer below laptop width (#122, #119 E): a heading ("Language", in the page's
 * language), then the switch, its icon in line with the heading's start.
 */
function DrawerLanguage() {
	const { NAV } = useWords(SITE_WORDS);
	return (
		<div className="flex flex-col">
			{/* In the look of the Appearance and Motion labels below it (Field's Label), so the
			    drawer's three settings have one heading style (PM122-4). */}
			<h3 className="text-body font-medium text-content-primary">
				{NAV.language}
			</h3>
			<Switch className="w-fit" />
		</div>
	);
}

/** A build without the Malay pages shows nothing in the switch's place. */
function Nothing() {
	return null;
}

/**
 * Whether this build has the Malay pages (launch-switch.ts), replaced at build by `malayDefine`.
 * The development server and the unit tests always have them, and so has every production build
 * since Malay launched (#114); with the launch switch off, only with `MALAY_PAGES=on`. Read here, in the module that chooses, so the
 * bundler sees `false ? Switch : Nothing` and drops the switch, its hooks and its icon; a
 * constant imported from another module left the icon in (`checkNoMalay`).
 */
declare const __MALAY_PAGES__: boolean;

/**
 * The language switch, or nothing in a build without the Malay pages, so nothing on a page links
 * to them. Chosen here, not inside the switch, so such a build ships none of the switch's code.
 */
export const LanguageSwitch: () => ReactNode = __MALAY_PAGES__
	? HeaderSwitch
	: Nothing;

/**
 * The drawer's language entry, heading and switch, or nothing (not even the heading) in a build
 * without the Malay pages, which ships none of its code.
 */
export const MenuLanguage: () => ReactNode = __MALAY_PAGES__
	? DrawerLanguage
	: Nothing;

/** The end of a header with no other actions: the language switch, then Change display. */
function SwitchAndDisplay() {
	return (
		<div className="flex items-center gap-1">
			<HeaderSwitch />
			<DisplaySettings />
		</div>
	);
}

/**
 * The end of every page's header on laptop and wider (`SiteHeader`): the language switch just
 * before Change display, or Change display alone, as before #109, in a build without the Malay
 * pages. Below that, both are in the Menu drawer (#122).
 */
export const HeaderSettings: () => ReactNode = __MALAY_PAGES__
	? SwitchAndDisplay
	: DisplaySettings;

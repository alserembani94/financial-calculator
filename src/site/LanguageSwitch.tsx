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
 * The header's language switch (#78 C, #109): a translate icon and the other language's name,
 * written in that language ("Bahasa Melayu" on an English page, "English" on a Malay one), always
 * underlined as a link is (#78 C). Under 40.5rem it shows "BM" or "EN"; the full name stays its
 * name for screen readers. The full name first fits beside Salary's Edit details and Change
 * display's words at 645px (English, measured; Malay fits at every width), so 40.5rem (648px)
 * keeps the header on one row (a11y.spec). It sits
 * just before Change display on every page.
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
function Switch() {
	const lang = useLang();
	const { LANGUAGE_NAMES } = useWords(SITE_WORDS);
	const pathname = usePathname();
	const to = OTHER[lang];
	const { name, short } = LANGUAGE_NAMES[to];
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
			// A 44px target on a phone, as Change display's icon button has. Text size as in #78 C.
			className="min-h-11 items-center gap-1.5 px-2 text-small font-semibold max-[40.5rem]:min-w-11 max-[40.5rem]:justify-center"
		>
			<Icon icon={Languages} />
			<span className="max-[40.5rem]:sr-only">{name}</span>
			<span className="min-[40.5rem]:hidden" aria-hidden="true">
				{short}
			</span>
		</Link>
	);
}

/** A build without the Malay pages shows nothing in the switch's place. */
function Nothing() {
	return null;
}

/**
 * Whether this build has the Malay pages (launch-switch.ts), replaced at build by `malayDefine`.
 * The development server and the unit tests always have them; a production build has them only
 * once Malay launches, or with `MALAY_PAGES=on`. Read here, in the module that chooses, so the
 * bundler sees `false ? Switch : Nothing` and drops the switch, its hooks and its icon; a
 * constant imported from another module left the icon in (`checkNoMalay`).
 */
declare const __MALAY_PAGES__: boolean;

/**
 * The language switch, or nothing in a build without the Malay pages, so nothing on a page links
 * to them. Chosen here, not inside the switch, so such a build ships none of the switch's code.
 */
export const LanguageSwitch: () => ReactNode = __MALAY_PAGES__
	? Switch
	: Nothing;

/** The end of a header with no other actions: the language switch, then Change display. */
function SwitchAndDisplay() {
	return (
		<div className="flex items-center gap-1">
			<Switch />
			<DisplaySettings />
		</div>
	);
}

/**
 * The end of a page's header (education, About, Your map, not-found): the language switch just
 * before Change display, or Change display alone, as before #109, in a build without the Malay
 * pages, so its markup is the same as before.
 */
export const HeaderSettings: () => ReactNode = __MALAY_PAGES__
	? SwitchAndDisplay
	: DisplaySettings;

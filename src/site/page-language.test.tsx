// The page language from the layout (#108): `useWords` and `usePageHref` follow it, the link
// helper keeps /ms, and the Malay wording modules are typed to match the English ones.

import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { useLocale } from "react-aria-components";
import { describe, expect, expectTypeOf, it } from "vitest";
import { SiteFooter } from "#/site/SiteFooter";
import {
	type ByLang,
	type Lang,
	langOfCode,
	pageHref,
	type Words,
} from "./language";
import { PageLanguage, useLang, usePageHref, useWords } from "./page-language";
import {
	LOCALE_KEY,
	STRINGS_KEY,
	supplyReactAriaStrings,
} from "./react-aria-strings";
import { MS_MARK, markWords } from "./test/mark-words";
import type * as en from "./wording";
import { SITE_WORDS } from "./words";

/** A feature's words in both languages, told apart, as Malay copy will be. */
const GREETING: ByLang<{ hello: string; count: (n: number) => string }> = {
	en: { hello: "Hello", count: (n) => `${n} pages` },
	ms: { hello: "Helo", count: (n) => `${n} halaman` },
};

/** A compiled component, as screens are: words and a link from the page language. */
function Probe() {
	const { hello, count } = useWords(GREETING);
	const href = usePageHref();
	return (
		<a href={href("/about")}>
			{hello}, {count(2)}
		</a>
	);
}

const inLang = (lang: Lang, children: ReactNode) => (
	<PageLanguage lang={lang}>{children}</PageLanguage>
);

describe("the page language", () => {
	it("switching the layout's language changes the words and links of a mounted screen", () => {
		const { rerender } = render(inLang("en", <Probe />));
		const link = () => screen.getByRole("link");
		expect(link()).toHaveTextContent("Hello, 2 pages");
		expect(link()).toHaveAttribute("href", "/about");
		// The same element, re-rendered: the React Compiler must not keep the English cached.
		const before = link();
		rerender(inLang("ms", <Probe />));
		expect(link()).toBe(before);
		expect(link()).toHaveTextContent("Helo, 2 halaman");
		expect(link()).toHaveAttribute("href", "/ms/about");
		rerender(inLang("en", <Probe />));
		expect(link()).toHaveTextContent("Hello, 2 pages");
		expect(link()).toHaveAttribute("href", "/about");
	});

	it("does the same for a real screen part, the footer, with marked Malay words", () => {
		const marked: typeof SITE_WORDS = {
			en: SITE_WORDS.en,
			ms: markWords(SITE_WORDS.ms),
		};
		// The footer reads SITE_WORDS itself; here the marked copy stands in through the same hook.
		function Footer() {
			const { FOOTER } = useWords(marked);
			const href = usePageHref();
			return <a href={href("/about")}>{FOOTER.about}</a>;
		}
		const { rerender } = render(inLang("en", <Footer />));
		expect(screen.getByRole("link")).toHaveTextContent(
			/^About Petawang and how it works things out$/,
		);
		rerender(inLang("ms", <Footer />));
		expect(screen.getByRole("link")).toHaveTextContent(
			`${MS_MARK}${SITE_WORDS.ms.FOOTER.about}`,
		);
		expect(screen.getByRole("link")).toHaveAttribute("href", "/ms/about");
	});

	it("re-renders the real footer's links under /ms when the layout turns Malay", () => {
		const { container, rerender } = render(inLang("en", <SiteFooter />));
		const hrefs = () =>
			[...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
		expect(hrefs()).toEqual([
			"/epf",
			"/socso",
			"/eis",
			"/pcb",
			"/reliefs",
			"/ccris",
			"/interest",
			"/savings-and-investments",
			"/check-a-firm",
			"/epf#your-epf-accounts",
			"/about",
		]);
		rerender(inLang("ms", <SiteFooter />));
		expect(hrefs()).toEqual([
			"/ms/epf",
			"/ms/socso",
			"/ms/eis",
			"/ms/pcb",
			"/ms/reliefs",
			"/ms/ccris",
			"/ms/interest",
			"/ms/savings-and-investments",
			"/ms/check-a-firm",
			"/ms/epf#your-epf-accounts",
			"/ms/about",
		]);
	});

	it("throws for a screen outside any layout, rather than show English by default", () => {
		function Bare() {
			return <p>{useLang()}</p>;
		}
		expect(() => render(<Bare />)).toThrow(
			"no PageLanguage above this component",
		);
	});

	it("gives React Aria the layout's locale (I18nProvider): en-MY or ms-MY", () => {
		function Locale() {
			return <p>{useLocale().locale}</p>;
		}
		const { container, rerender } = render(inLang("en", <Locale />));
		expect(container).toHaveTextContent(/^en-MY$/);
		rerender(inLang("ms", <Locale />));
		expect(container).toHaveTextContent(/^ms-MY$/);
	});
});

describe("pageHref, the link helper", () => {
	it("keeps English addresses as they are and puts Malay ones under /ms", () => {
		for (const path of [
			"/salary",
			"/about",
			"/epf",
			"/map",
			"/salary#x",
			"/a?b=1",
		]) {
			expect(pageHref("en", path)).toBe(path);
			expect(pageHref("ms", path)).toBe(`/ms${path}`);
		}
		// The home: / in English, /ms in Malay, each of which goes on to its Salary page.
		expect(pageHref("en", "/")).toBe("/");
		expect(pageHref("ms", "/")).toBe("/ms");
	});

	it("takes any string, and throws on one that isn't an English site address", () => {
		const wide: string[] = [
			"about",
			"",
			"//evil.example/x",
			// Browsers read a backslash as a slash: this is //evil.example too (SEC121-1).
			"/\\evil.example/x",
			"https://example.com",
			"/ms",
			"/ms/about",
			"/ms?x",
			"/ms#y",
		];
		for (const lang of ["en", "ms"] as const)
			for (const path of wide)
				expect(() => pageHref(lang, path), `${lang} ${path}`).toThrow(
					/pageHref/,
				);
		// A slug that only starts like ms is a page of its own.
		expect(pageHref("ms", "/msx")).toBe("/ms/msx");
	});

	it("reads the page language from <html lang>, and anything else as English", () => {
		expect(langOfCode("ms-MY")).toBe("ms");
		for (const code of [
			"en-MY",
			"",
			"ms",
			"MS-MY",
			"ms-my",
			"en",
			"id-ID",
			" ms-MY",
		])
			expect(langOfCode(code), code).toBe("en");
	});
});

describe("the Malay wording modules", () => {
	it("give React Aria a Malay table covering every package and word the English one has", () => {
		const keys = (table: object) =>
			Object.entries(table).map(([pkg, words]) => [
				pkg,
				Object.keys(words).sort(),
			]);
		expect(keys(SITE_WORDS.ms.REACT_ARIA)).toEqual(
			keys(SITE_WORDS.en.REACT_ARIA),
		);
		// Its stepper names come from the Malay CONTROLS.
		expect(
			SITE_WORDS.ms.REACT_ARIA["@react-aria/numberfield"].increase({
				fieldLabel: "Umur",
			}),
		).toBe(SITE_WORDS.ms.CONTROLS.increase("Umur"));
	});

	it("a Malay page gives React Aria the Malay table and ms-MY, as src/main.tsx does", () => {
		const globals = window as unknown as Record<symbol, unknown>;
		const before = [globals[LOCALE_KEY], globals[STRINGS_KEY]];
		try {
			const lang = langOfCode("ms-MY");
			supplyReactAriaStrings(lang, SITE_WORDS[lang].REACT_ARIA);
			expect(globals[LOCALE_KEY]).toBe("ms-MY");
			expect(globals[STRINGS_KEY]).toBe(SITE_WORDS.ms.REACT_ARIA);
		} finally {
			[globals[LOCALE_KEY], globals[STRINGS_KEY]] = before;
		}
	});

	it("widen strings, keep functions, arrays, nesting and React nodes (types)", () => {
		expectTypeOf<Words<"a" | "b">>().toEqualTypeOf<string>();
		expectTypeOf<Words<string>>().toEqualTypeOf<string>();
		expectTypeOf<Words<number>>().toEqualTypeOf<number>();
		expectTypeOf<Words<{ a: "x"; b: { c: "y" } }>>().toEqualTypeOf<{
			readonly a: string;
			readonly b: { readonly c: string };
		}>();
		expectTypeOf<Words<readonly ["a", "b"]>>().toEqualTypeOf<
			readonly [string, string]
		>();
		expectTypeOf<Words<(n: number) => "a" | "b">>().toEqualTypeOf<
			(n: number) => string
		>();
		expectTypeOf<Words<(x: string) => ReactNode[]>>().toEqualTypeOf<
			(x: string) => ReactNode[]
		>();
		expectTypeOf<Words<{ a?: "x" }>>().toEqualTypeOf<{ readonly a?: string }>();
		// The English module fits its own Words, and the Malay one is typed to it.
		expectTypeOf<typeof en.CONTROLS>().toExtend<Words<typeof en.CONTROLS>>();
		expectTypeOf(SITE_WORDS.ms.FOOTER.deductions).toEqualTypeOf<
			(links: readonly ReactNode[]) => ReactNode[]
		>();
	});

	it("reject a Malay module with a missing word or a function with other arguments (types)", () => {
		type Controls = Words<typeof en.CONTROLS>;
		const { close: _close, ...missing } = SITE_WORDS.en.CONTROLS;
		// @ts-expect-error: no Close
		const noClose: Controls = missing;
		const byNumber = {
			...SITE_WORDS.en.CONTROLS,
			increase: (n: number) => `${n}`,
		};
		// @ts-expect-error: increase takes the field's name, a string
		const wrongArgs: Controls = byNumber;
		// @ts-expect-error: a word must be a string
		const notWord: Controls = { ...SITE_WORDS.en.CONTROLS, close: 1 };
		expect([noClose, wrongArgs, notWord]).toHaveLength(3);
	});
});

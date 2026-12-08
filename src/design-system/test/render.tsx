import { type RenderOptions, render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import type { Lang } from "#/site/language";
import { PageLanguage } from "#/site/page-language";

/**
 * Renders with the same providers as an English page (language `en`, locale en-MY), so formatting
 * and words match what people see. `renderInLang` renders as a page in another language.
 */
export function renderInApp(
	ui: ReactElement,
	options?: Omit<RenderOptions, "wrapper">,
) {
	return renderInLang("en", ui, options);
}

/** `renderInApp` as a page in `lang`: the layout's language and its locale. */
export function renderInLang(
	lang: Lang,
	ui: ReactElement,
	options?: Omit<RenderOptions, "wrapper">,
) {
	return render(ui, {
		wrapper: ({ children }: { children: ReactNode }) => (
			<PageLanguage lang={lang}>{children}</PageLanguage>
		),
		...options,
	});
}

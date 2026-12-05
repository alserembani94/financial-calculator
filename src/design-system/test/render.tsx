import { type RenderOptions, render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { I18nProvider } from "react-aria-components";

function AppProviders({ children }: { children: ReactNode }) {
	return <I18nProvider locale="en-MY">{children}</I18nProvider>;
}

/** Renders with the same providers as the app (locale en-MY), so formatting matches what people see. */
export function renderInApp(
	ui: ReactElement,
	options?: Omit<RenderOptions, "wrapper">,
) {
	return render(ui, { wrapper: AppProviders, ...options });
}

// Tests only: the site's header on any page, by the words of the page last visited.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { getRouter } from "#/router";
import { clear } from "#/salary/storage";
import * as salaryEn from "#/salary/wording";
import * as salaryMs from "#/salary/wording.ms";
import type { Words } from "../language";
import * as en from "../wording";
import * as ms from "../wording.ms";

export const { NAV, DISPLAY, FOOTER } = en;

/** The words of the page `visit` last loaded: Malay under /ms, English otherwise (#110). */
export let W: Words<typeof en> = en;

export let WS: Words<typeof salaryEn> = salaryEn;

/** Called at the top of each test file: nothing a test saved stays after it (#641). */
export function freshHeader() {
	afterEach(() => {
		vi.unstubAllGlobals();
		clear();
		localStorage.clear();
	});
}

/** The whole app at an address, as a visit to it would load it. */
export async function visit(path: string) {
	const malay = /^\/ms(?:[/#]|$)/.test(path);
	W = malay ? ms : en;
	WS = malay ? salaryMs : salaryEn;
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

// The site's header comes first: an article's own `<header>` (inside its `<article>`, so not a
// banner in a browser) is one here too, as happy-dom's roles don't look at where it is.
export const header = () => screen.getAllByRole("banner")[0];

export const nav = () =>
	within(header()).getByRole("navigation", { name: W.NAV.name });

export const more = () =>
	within(nav()).getByRole("button", { name: W.NAV.more });

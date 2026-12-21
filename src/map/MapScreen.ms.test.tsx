// Your map on its Malay address (#112): the headings and the overview in Malay, and no English from
// the wording modules left on the page (the EPF retirement savings tile's words, which replaced the
// field and the measure in #421, are MapScreen.retire.ms.test.tsx's). Every expected word is typed here, as in
// MapScreen.test.tsx, so a change of wording fails a test. React Aria keeps the table it first
// reads for the page's life, so this file gives it the Malay one first, as src/main.tsx does on a
// Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { ownEpf } from "#/what-you-own/test/epf-figure";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-01",
			...more,
		}),
	);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-07T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	localStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll(
		"p, li, div, h1, h2, h3, th, td, caption, dt, dd, label",
	))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return view;
}

/**
 * PIDM's English title, which the DSR card's Malay source note quotes as it is and says so (#228,
 * as on Commitments): PIDM has no Malay page (malay-wording.test's ENGLISH_TITLES_IN_MALAY).
 */
const QUOTED_IN_ENGLISH = new Set(["commitments.DSR.sources.pidm"]);

/** Every English string of two words or more that differs from its Malay one. */
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words &&
				!QUOTED_IN_ENGLISH.has(path) &&
				/\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);
/** The English wording modules' strings found in a page's text. */
const englishIn = (page: string) => {
	expect(ENGLISH.length).toBeGreaterThan(500);
	return ENGLISH.filter((words) => page.includes(words));
};

describe("Your map in Malay (#112)", () => {
	it("the page: back link, h1 and intro, and the empty state", async () => {
		const { container } = await visit("/ms/map");
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Peta anda",
		);
		expect(
			screen.getByRole("link", { name: "Kembali ke pecahan gaji" }),
		).toHaveAttribute("href", "/ms/salary");
		expect(
			screen.getByText(
				"Setiap angka diambil daripada halaman yang memaparkan butirannya. Penanda aras ditunjukkan, bersama sumbernya, hanya jika ada badan awam yang menerbitkannya. Angka-\u2060angka ini tidak digabungkan menjadi satu angka yang menilai kewangan anda.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", {
				level: 2,
				name: "Peta anda masih kosong",
			}),
		).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "Masukkan gaji" })).toHaveAttribute(
			"href",
			"/ms/salary",
		);
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the overview with the EPF retirement savings tile (#421): no English left on the page", async () => {
		saved();
		await ownEpf({ persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 });
		const { container } = await visit("/ms/map");
		const tile = document.querySelector('[data-tile="retire"]');
		expect(tile?.querySelector('[data-figure="retire"]')).not.toBeNull();
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});
});

// Your map's DSR and NDI cards (#228) became the Left after commitments tile (#419): their
// figure checks are in MapScreen.overview.ms.test.tsx.

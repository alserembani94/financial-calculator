// Your map from a prefilled link on its Malay address (#183): the band, its notes and Discard's
// confirmation in Malay, and no English from the wording modules left on the page. Every expected
// word is typed here from #180, so a change of wording fails a test.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const saved = () =>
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
		}),
	);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-07T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll(
		"p, li, div, h1, h2, h3, button, a",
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

const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([, words]) => norm(words)),
);
const englishIn = (page: string) =>
	ENGLISH.filter((words) => page.includes(words));

const TITLE = "Butiran ini daripada pautan";
const band = () => screen.queryByRole("region", { name: TITLE });
/** The word joiner in "apa-apa", as the page writes it. */
const apa = "apa-⁠apa";

async function axeOpen(container: HTMLElement) {
	const working = screen.queryByRole("button", { name: "Cara ini dikira" });
	if (working && working.getAttribute("aria-expanded") !== "true")
		await userEvent.setup().click(working);
	return axe(container);
}

describe("Your map from a prefilled link, in Malay (#183)", () => {
	it("the band with the new line and Buang", async () => {
		const { container } = await visit("/ms/map#gross=5000&age=30&epf=45000");
		expect(text(band())).toBe(
			`${TITLE} Butiran ini belum disimpan. Jika anda menyimpannya, ia kekal pada peranti ini. Tahun tidak disimpan. Simpan sebagai butiran saya Buang`,
		);
		expect(englishIn(text(container))).toEqual([]);
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("the replacing line, and the notes", async () => {
		saved();
		await visit("/ms/map#gross=8000&age=40&epf=x&year=2027");
		expect(text(band())).toBe(
			[
				TITLE,
				`Butiran ini belum disimpan. Jika anda menggantikan butiran yang disimpan, ${apa} yang tiada dalam pautan ini turut dikosongkan. Tahun tidak disimpan.`,
				"Sebahagian nilai dalam pautan tidak dapat digunakan.",
				"Pautan ini meminta peraturan tahun 2027, yang tiada dalam Petawang, jadi peraturan tahun 2026 digunakan.",
				"Gantikan butiran saya Buang",
			].join(" "),
		);
	});

	it("a link for a newer Petawang: the note alone", async () => {
		const { container } = await visit("/ms/map#gross=5000&age=30&v=2");
		const note = `Pautan ini dibuat untuk versi Petawang yang lebih baharu, jadi tiada ${apa} daripadanya digunakan.`;
		expect(text(screen.getByRole("region", { name: note }))).toBe(note);
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("a link with nothing usable: the note alone", async () => {
		await visit("/ms/map#gross=abc");
		const note = "Sebahagian nilai dalam pautan tidak dapat digunakan.";
		expect(text(screen.getByRole("region", { name: note }))).toBe(note);
	});

	it("Buang: the focused confirmation, with the saved Details shown", async () => {
		saved();
		const { container } = await visit("/ms/map#gross=8000&age=40");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Buang" }));
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Butiran daripada pautan dibuang. Butiran yang disimpan dipaparkan.",
			),
		);
		expect(band()).toBeNull();
		expect(englishIn(text(container))).toEqual([]);
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("storage blocked: the blocked line", async () => {
		const thrower = () => {
			throw new DOMException("Blocked", "SecurityError");
		};
		const blocked = {
			getItem: thrower,
			setItem: thrower,
			removeItem: thrower,
			clear: () => {},
		};
		vi.stubGlobal("localStorage", blocked);
		vi.stubGlobal("sessionStorage", blocked);
		try {
			await visit("/ms/map#gross=5000&age=30");
			expect(text(band())).toBe(
				`${TITLE} Pelayar ini tidak membenarkan Petawang menyimpan butiran, jadi butiran ini hilang apabila anda menutupnya. Buang`,
			);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});

describe("Save and Replace in Malay (#184)", () => {
	it("Simpan sebagai butiran saya: the focused confirmation", async () => {
		const { container } = await visit("/ms/map#gross=5000&age=30&epf=45000");
		await userEvent
			.setup()
			.click(
				screen.getByRole("button", { name: "Simpan sebagai butiran saya" }),
			);
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Disimpan sebagai butiran anda pada peranti ini",
			),
		);
		expect(englishIn(text(container))).toEqual([]);
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("a married link without the spouse: the line and the way to Gaji, no Simpan", async () => {
		const { container } = await visit(
			"/ms/map#gross=5000&age=30&status=married",
		);
		expect(text(band())).toBe(
			`${TITLE} Butiran ini belum disimpan. Jika anda menyimpannya, ia kekal pada peranti ini. Tahun tidak disimpan. Untuk menyimpannya, pilih dahulu di halaman Gaji sama ada pasangan anda bekerja. Pilih di halaman Gaji Buang`,
		);
		expect(
			screen.getByRole("link", { name: "Pilih di halaman Gaji" }),
		).toHaveAttribute("href", "/ms/salary#edit");
		expect(englishIn(text(container))).toEqual([]);
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("Gantikan butiran saya, with saved Details", async () => {
		saved();
		await visit("/ms/map#gross=8000&age=40");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Gantikan butiran saya" }));
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Disimpan sebagai butiran anda pada peranti ini",
			),
		);
	});
});

describe("Your map from a link with commitments, in Malay (#229)", () => {
	it("commitments only and no saved salary: the band links to Komitmen, in Malay (PM229-1)", async () => {
		const { container } = await visit("/ms/map#loan=car:500");
		expect(text(band())).toBe(
			`${TITLE} Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan. Lihat komitmen ini di halaman Komitmen. Simpan sebagai butiran saya Buang`,
		);
		expect(
			screen
				.getByRole("link", { name: "Lihat komitmen ini di halaman Komitmen." })
				.getAttribute("href"),
		).toBe("/ms/commitments");
		expect(englishIn(text(container))).toEqual([]);
		expect(await axeOpen(container)).toHaveNoViolations();
	});

	it("DSR and NDI from the link's lines, the band in Malay, no English but PIDM's quoted title", async () => {
		saved();
		const { container } = await visit("/ms/map#loan=car:1154.83");
		expect(text(band())).toBe(
			`${TITLE} Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan. Simpan sebagai butiran saya Buang`,
		);
		expect(
			document
				.querySelector('[data-figure="dsr"]')
				?.getAttribute("data-basis-points"),
		).toBe("2706");
		const page = text(container);
		// PIDM's English title, quoted on the Malay DSR card (MapScreen.ms.test).
		expect(
			englishIn(page).filter(
				(words) => words !== '"What is debt service ratio?"',
			),
		).toEqual([]);
		expect(await axeOpen(container)).toHaveNoViolations();
	});
});

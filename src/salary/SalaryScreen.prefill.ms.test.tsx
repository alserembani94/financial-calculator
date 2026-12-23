// Salary from a prefilled link on its Malay address (#185): the band, the details card's line, the
// spouse question and the confirmations in Malay, and no English from the wording modules left on
// the page. Every expected word is typed here, so a change of wording fails a test.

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

describe("Salary from a prefilled link, in Malay (#185)", () => {
	it("the band, and the card's line in place of the saved one", async () => {
		const { container } = await visit("/ms/salary#gross=5000&age=30");
		expect(text(band())).toBe(
			`${TITLE} Butiran ini belum disimpan. Jika anda menyimpannya, ia kekal pada peranti ini. Tahun tidak disimpan. Simpan sebagai butiran saya Buang`,
		);
		expect(
			screen.getByText("Menggunakan butiran daripada pautan. Belum disimpan."),
		).toBeInTheDocument();
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("married without the spouse: the line asks here, with no Simpan", async () => {
		const { container } = await visit(
			"/ms/salary#gross=5000&age=30&status=married",
		);
		expect(text(band())).toBe(
			`${TITLE} Butiran ini belum disimpan. Jika anda menyimpannya, ia kekal pada peranti ini. Tahun tidak disimpan. Untuk menyimpannya, pilih dahulu sama ada pasangan anda bekerja. Buang`,
		);
		expect(englishIn(text(container))).toEqual([]);
	});

	it("Gantikan butiran saya, then the focused confirmation", async () => {
		saved();
		await visit("/ms/salary#gross=8000&age=40");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Gantikan butiran saya" }));
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Disimpan sebagai butiran anda pada peranti ini",
			),
		);
	});

	it("Buang: saved details shown again", async () => {
		saved();
		const { container } = await visit("/ms/salary#gross=8000&age=40");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Buang" }));
		await waitFor(() =>
			expect(text(document.activeElement)).toBe(
				"Butiran daripada pautan dibuang. Butiran yang disimpan dipaparkan.",
			),
		);
		expect(englishIn(text(container))).toEqual([]);
	});
});

describe("Divorced or widowed in a link, in Malay (#208)", () => {
	it("counts the children with the status chosen", async () => {
		const { container } = await visit(
			"/ms/salary#gross=8000&age=40&status=divorced-or-widowed&kids=1",
		);
		// One child counted: RM482.50 PCB, not single's RM514.20.
		expect(text(container)).toContain("RM 6,551.20");
		const edit = screen
			.getAllByRole("button", { name: "Edit butiran" })
			.at(-1) as HTMLElement;
		await userEvent.setup().click(edit);
		expect(
			screen.getByRole("radio", { name: /^Bercerai atau kematian pasangan/ }),
		).toBeChecked();
		expect(englishIn(text(container))).toEqual([]);
	});

	it("single with children: the note in Malay", async () => {
		await visit("/ms/salary#gross=8000&age=40&status=single&kids=2");
		expect(text(band())).toContain(
			"Sebahagian nilai dalam pautan tidak dapat digunakan.",
		);
	});
});

describe("Salary from a link with commitments, in Malay (#229)", () => {
	it("commitments only and no saved salary: the band links to Komitmen, in Malay (PM229-1)", async () => {
		const { container } = await visit("/ms/salary#loan=car:500");
		expect(text(band())).toBe(
			`${TITLE} Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan. Lihat komitmen ini di halaman Komitmen. Simpan sebagai butiran saya Buang`,
		);
		expect(
			screen
				.getByRole("link", { name: "Lihat komitmen ini di halaman Komitmen." })
				.getAttribute("href"),
		).toBe("/ms/commitments");
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the card from the link's lines, the band's commitment lines in Malay, no English, axe", async () => {
		saved();
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "rent",
						amount: 90_000,
						name: "",
						enteredIn: "2026-12",
					},
				],
			}),
		);
		const { container } = await visit("/ms/salary#loan=car:1154.83");
		expect(text(band())).toBe(
			`${TITLE} Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan. Menyimpan akan menggantikan seluruh senarai komitmen anda. Gantikan butiran saya Buang`,
		);
		const card = screen.getByRole("heading", {
			name: "Komitmen anda",
			level: 3,
		}).parentElement as HTMLElement;
		expect(
			card
				.querySelector('[data-figure="left-after"]')
				?.getAttribute("data-sen"),
		).toBe(String(426_820 - 115_483));
		expect(text(card)).toContain(
			"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan.",
		);
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("with a salary in the link: the rules line says so, in Malay", async () => {
		await visit("/ms/salary#gross=8000&age=40&loan=car:1154.83");
		await waitFor(() =>
			expect(
				screen.getByText(
					"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji dalam pautan.",
				),
			).toBeInTheDocument(),
		);
	});
});

// Your map's overview in Malay (#419): the English file's twin, for the words. Malay written from
// the meaning for the Malay specialist's review; figures are the English file's. Your map's overview
// (#419, spec #415 "Testing Decisions", seam 2): the page rendered in the app,
// through the router, from saved Salary and Commitments records. Every expected word is typed
// here from the spec, CONTEXT.md and Commitments' copy, never imported from a wording module, so a
// change of wording fails a test. Figure checks carried over from #228's DSR and NDI cards: the
// tile shows the same figures Commitments does (RM 5,000 at 30, single: take-home RM 4,268.20).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";

vi.mock("#/devtools", () => ({ default: () => null }));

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
const lines = (...each: Record<string, unknown>[]) =>
	localStorage.setItem(
		"petawang-commitments",
		JSON.stringify({
			lines: each.map((line, i) => ({
				id: i + 1,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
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
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3, span"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

const tile = (id: string) =>
	document.querySelector<HTMLElement>(`[data-tile="${id}"]`);
const figure = (id: string, name: string) =>
	tile(id)?.querySelector(`[data-figure="${name}"]`);
const dsrBasisPoints = () =>
	figure("left", "dsr")?.getAttribute("data-basis-points") ?? null;
/** The picture inside `node` whose text alternative reads `name` (white space as one space). */
const img = (node: HTMLElement, name: string | RegExp) =>
	[...node.querySelectorAll<HTMLElement>('[role="img"]')].find((el) => {
		const label = norm(el.getAttribute("aria-label") ?? "");
		return typeof name === "string" ? label === name : name.test(label);
	});
const grid = () => screen.queryByRole("list", { name: "Gambaran keseluruhan" });

const TITLES = [
	"Baki selepas komitmen",
	"Gaji bersih",
	"Simpanan kecemasan",
	"Simpanan persaraan KWSP",
	"Jumlah yang anda berhutang",
	"Nilai bersih",
	"Pelepasan cukai tahun ini",
];

describe("Peta anda, gambaran keseluruhan: tiada apa-apa disimpan", () => {
	it("shows the welcome block in Malay, and no grid", async () => {
		const { container } = await visit("/ms/map");
		const welcome = screen.getByRole("region", {
			name: "Peta anda masih kosong",
		});
		expect(text(welcome)).toBe(
			`Peta anda masih kosong Peta anda menghimpunkan apa yang anda masukkan di setiap halaman. Mulakan dengan Gaji. Apa yang akan dipaparkan di sini ${TITLES.join(" ")} Masukkan gaji`,
		);
		expect(
			within(welcome).getByRole("link", { name: "Masukkan gaji" }),
		).toHaveAttribute("href", "/ms/salary");
		expect(grid()).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("Peta anda, gambaran keseluruhan: jubin", () => {
	it("names the grid and every tile in Malay, linking to the Malay pages", async () => {
		saved({ age: 41, status: "married-spouse-working", children: 2 });
		lines({ kind: "car", amount: 115_483 }, { kind: "rent", amount: 100_000 });
		const { container } = await visit("/ms/map");
		const items = [
			...(grid() as HTMLElement).querySelectorAll<HTMLElement>(":scope > li"),
		];
		expect(
			items.map(
				(li) =>
					within(li).getByRole("heading", { level: 2 }).querySelector("a")
						?.textContent,
			),
		).toEqual(TITLES);
		expect(
			screen.getByRole("link", { name: "Baki selepas komitmen" }),
		).toHaveAttribute("href", "/ms/commitments");
		expect(
			screen.getByRole("link", { name: "Baki selepas komitmen" }),
		).toHaveAccessibleDescription("Lihat Komitmen");
		expect(
			screen.getByText(
				"Tentang anda: umur 41 · Berkahwin, pasangan bekerja · 2 anak · peraturan tahun 2026",
			),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("Left after commitments in Commitments' Malay words, with the NDI line as BNM's measure", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 }, { kind: "rent", amount: 100_000 });
		await visit("/ms/map");
		expect(dsrBasisPoints()).toBe("2706");
		expect(text(tile("left"))).toBe(
			[
				"Baki selepas komitmen",
				"RM 2,113.37 sebulan",
				"Daripada gaji bersih RM 4,268.20, selepas komitmen RM 2,154.83",
				"Komitmen Baki",
				"Nisbah khidmat hutang (DSR)",
				"27.06%",
				"Di bawah garis DSR tinggi 60% BNM",
				"27.06% BNM 60%",
				"Sumber: BNM, PIDM",
				"Pendapatan boleh guna bersih (NDI), ukuran BNM yang menolak pinjaman dan kredit sahaja: RM 3,113.37 sebulan",
				"Lihat Komitmen →",
			].join(" "),
		);
	});

	it("above BNM's 60%: the concern side and the pair note in Malay", async () => {
		saved({ salary: 300_000 });
		lines({ kind: "house", amount: 180_000 });
		await visit("/ms/map");
		const left = text(tile("left"));
		expect(left).toContain("Melebihi garis DSR tinggi 60% BNM");
		expect(left).toContain(
			"Di bawah RM 1,000 dengan DSR melebihi 60%, gandingan yang ditandakan oleh analisis BNM",
		);
	});

	it("payments only, above take-home: the over line in Malay, not a prompt for loans", async () => {
		saved();
		lines({ kind: "rent", amount: 500_000 });
		await visit("/ms/map");
		expect(figure("left", "over")?.getAttribute("data-sen")).toBe("73180");
		const left = text(tile("left"));
		expect(left).toContain(
			"Komitmen anda RM 731.80 sebulan lebih daripada gaji bersih.",
		);
		expect(left).not.toContain("Pinjaman dan kredit anda");
		expect(left).not.toContain("Tambah pinjaman atau kad");
		expect(left).not.toContain("Tambah komitmen");
	});

	it("with Salary only: take-home and the prompt for commitments, in Malay", async () => {
		saved();
		await visit("/ms/map");
		expect(text(tile("left"))).toBe(
			"Baki selepas komitmen RM 4,268.20 sebulan Gaji bersih, sebelum komitmen Tambah komitmen untuk melihat bakinya. Lihat Komitmen →",
		);
		expect(text(tile("takehome"))).toMatch(
			/^Gaji bersih RM 4,268\.20 sebulan Daripada gaji kasar RM 5,000\.00 /,
		);
		expect(
			img(
				tile("takehome") as HTMLElement,
				"Daripada gaji kasar RM 5,000.00: Gaji bersih RM 4,268.20, KWSP RM 550.00, PERKESO RM 61.90, SIP RM 9.90, PCB RM 110.00.",
			),
		).toBeTruthy();
	});

	it("with Commitments only: the salary prompts in Malay", async () => {
		lines({ kind: "car", amount: 115_483 });
		await visit("/ms/map");
		expect(text(tile("left"))).toBe(
			"Baki selepas komitmen Masukkan gaji dan umur untuk melihat baki selepas komitmen. Lihat Gaji →",
		);
		expect(text(tile("takehome"))).toBe(
			"Gaji bersih Masukkan gaji dan umur untuk melihat gaji bersih anda. Lihat Gaji →",
		);
	});

	it("with Salary only, the four prompt tiles in Malay, each leading to the Malay page that fills it; Tax relief this year shows what it can (#422)", async () => {
		saved();
		await visit("/ms/map");
		const prompts = {
			buffer: [
				"Simpanan kecemasan Tambah komitmen untuk melihat berapa bulan harta boleh guna sekarang dapat menampungnya. Lihat Komitmen →",
				"/ms/commitments",
			],
			retire: [
				"Simpanan persaraan KWSP Masukkan simpanan KWSP di Harta anda untuk melihat angka ini. Lihat Harta anda →",
				"/ms/what-you-own#edit-epf",
			],
			owe: [
				"Jumlah yang anda berhutang Tambah pinjaman anda di Komitmen untuk melihat angka ini. Lihat Komitmen →",
				"/ms/commitments",
			],
			networth: [
				"Nilai bersih Tambah harta anda untuk melihat angka ini. Lihat Harta anda →",
				"/ms/what-you-own",
			],
		};
		for (const [id, [words, href]] of Object.entries(prompts)) {
			expect(text(tile(id))).toBe(words);
			expect(within(tile(id) as HTMLElement).getByRole("link")).toHaveAttribute(
				"href",
				href,
			);
		}
		// Tax relief this year shows what it can with Salary alone (#422; decision #406, 3).
		expect(text(tile("tax"))).toMatch(
			/^Pelepasan cukai tahun ini RM \S+ Anggaran bayaran balik .* Lihat Pelepasan cukai →$/,
		);
		// No English left in the overview.
		expect(text(grid())).not.toMatch(/\b(See|Add|a month|Left|Take-home)\b/);
	});
});

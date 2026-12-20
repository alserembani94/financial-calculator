// Your map on its Malay address (#112): the headings, the field, the states, the measure, the
// chart's name, age reader and table, the working and its sources in Malay, and no English from
// the wording modules left on the page. Every expected word is typed here, as in
// MapScreen.test.tsx, so a change of wording fails a test. React Aria keeps the table it first
// reads for the page's life, so this file gives it the Malay one first, as src/main.tsx does on a
// Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

const MEASURE = "Simpanan persaraan KWSP pada umur 60";
const measure = () => screen.queryByRole("region", { name: MEASURE });
const CHART = '[data-chart="projection"]';

/** Your map's figure from 55: shown there, changed on What you own (#311). */
const FROM55 = "Baki Akaun 55 dan Akaun Emas sekarang";
async function enter(label: string, typed: string) {
	const user = userEvent.setup();
	if (label === FROM55)
		await ownEpf({ akaun55: Math.round(Number(typed) * 100), emas: 0 });
	else await user.type(screen.getByRole("textbox", { name: label }), typed);
	await waitFor(() => expect(measure()).not.toBeNull());
	return user;
}
async function openWorking() {
	const button = screen.getByRole("button", { name: "Cara ini dikira" });
	await userEvent.setup().click(button);
	expect(button).toHaveAttribute("aria-expanded", "true");
	return document.getElementById(
		button.getAttribute("aria-controls") as string,
	) as HTMLElement;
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
				"Setiap ukuran dibandingkan dengan penanda aras yang diterbitkan, dan setiap satu ada isyaratnya sendiri. Ukuran-\u2060ukuran ini tidak digabungkan menjadi satu angka.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", {
				level: 2,
				name: "Peta anda bermula dengan gaji anda",
			}),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Masukkan gaji anda" }),
		).toHaveAttribute("href", "/ms/salary");
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the field under 55, the prompt, and the option", async () => {
		saved();
		const { container } = await visit("/ms/map");
		expect(
			screen.getByRole("heading", {
				level: 2,
				name: "Simpanan persaraan KWSP anda",
			}),
		).toBeInTheDocument();
		const field = screen.getByRole("textbox", {
			name: "Baki Akaun Persaraan sekarang",
		});
		expect(field).toHaveAccessibleDescription(
			"Ada di skrin utama aplikasi KWSP dan di bahagian Simpanan, atau dalam i\u2060-\u2060Akaun.",
		);
		expect(
			screen.getByText(
				"Masukkan baki Akaun Persaraan di atas untuk melihat anggaran simpanan persaraan KWSP anda menjelang umur 60.",
			),
		).toBeInTheDocument();
		const option = screen.getByRole("radiogroup", { name: "Dividen untuk" });
		expect(
			within(option)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Simpanan Konvensional", "Simpanan Shariah"]);
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the figure from 55, the note on accounts saved before 55, and the link to What you own (#311)", async () => {
		saved({
			age: 57,
			savingsNow: {
				amount: 20_000_000,
				band: "under-55",
				enteredOn: "2026-08-02",
			},
		});
		const { container } = await visit("/ms/map");
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(screen.getByText(FROM55)).toBeInTheDocument();
		// The figure shown (the net worth card, #319, shows the same amount too).
		const shown = document
			.querySelector('[data-figure="epf-now"]')
			?.closest("dl") as HTMLElement;
		expect(within(shown).getByRole("term")).toHaveTextContent(FROM55);
		expect(
			within(shown)
				.getAllByRole("definition")
				.map((each) => norm(each.textContent ?? "")),
		).toEqual([
			"RM 200,000.00",
			"Dimasukkan pada 2 Ogos 2026",
			"Pada umur 55, KWSP telah memindahkan simpanan ketiga-\u2060tiga akaun anda ke Akaun 55. Kemas kini angka ini berdasarkan i\u2060-\u2060Akaun.",
			"Juga dipaparkan di Harta anda, bersama akaun KWSP anda yang lain.",
		]);
		expect(
			screen.getByRole("link", { name: "Ubah di Harta anda" }),
		).toHaveAttribute("href", "/ms/what-you-own#edit-epf");
		await openWorking();
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("under 55, the figure shared with Harta anda: its line, and another tab's change (#311)", async () => {
		saved();
		const { container } = await visit("/ms/map");
		const box = () =>
			screen.getByRole("textbox", { name: "Baki Akaun Persaraan sekarang" });
		await ownEpf({ persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 });
		expect(norm((box() as HTMLInputElement).value)).toBe("RM 45,000.00");
		const also =
			"Juga dipaparkan di Harta anda, bersama akaun KWSP anda yang lain.";
		expect(screen.getByText(also)).toBeInTheDocument();
		expect(box()).toHaveAccessibleDescription(expect.stringContaining(also));
		expect(englishIn(text(container))).toEqual([]);
		// With the working open: happy-dom doesn't hide a closed panel's links.
		await openWorking();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("an old figure: the date and the note about the statement", async () => {
		saved({
			savingsNow: {
				amount: 4_500_000,
				band: "under-55",
				enteredOn: "2026-05-01",
			},
		});
		await visit("/ms/map");
		expect(
			screen.getByText(
				"Dimasukkan pada 1 Mei 2026. Penyata KWSP anda mungkin menunjukkan jumlah yang lebih baharu.",
			),
		).toBeInTheDocument();
	});

	it("the measure: figure, condition, signal, chart, key, Basic Savings line, estimate line and source", async () => {
		saved();
		const { container } = await visit("/ms/map");
		await enter("Baki Akaun Persaraan sekarang", "45000");
		const card = measure() as HTMLElement;
		const copy = card.cloneNode(true) as Element;
		copy.querySelector(CHART)?.replaceWith(" [chart] ");
		expect(text(copy)).toBe(
			[
				MEASURE,
				"Lebih kurang RM 691,000 hingga RM 952,000",
				"Dengan andaian kuasa beli gaji anda kekal seperti hari ini dan peraturan KWSP tidak berubah. Angka ini untuk tahun 2056, dalam nilai wang hari ini.",
				"Melebihi Simpanan Asas KWSP pada umur 60 dalam ketiga-\u2060tiga senario",
				"[chart]",
				"Kawasan berlorek: dari dividen rendah hingga tinggi. Garis: median. Garis putus-\u2060putus: tahap simpanan KWSP pada umur 60.",
				"KWSP menetapkan Simpanan Asas sebagai jumlah untuk persaraan asas: RM 270,000 pada umur 60 bagi tahun 2026, dan meningkat kepada RM 390,000 menjelang 2030.",
				"Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.",
				"Sumber: KWSP, Kecukupan Pendapatan Persaraan, 2026 (dibuka dalam tab baharu). Disemak 5 November 2026.",
			].join(" "),
		);
		await openWorking();
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		[
			"below in all three: 50 on RM1,700 with nothing yet",
			{ salary: 170000, age: 50 },
			"Baki Akaun Persaraan sekarang",
			"0",
			"Di bawah Simpanan Asas KWSP pada umur 60 dalam ketiga-\u2060tiga senario",
		],
		[
			"depending on dividends from 55",
			{ salary: 500000, age: 57 },
			"Baki Akaun 55 dan Akaun Emas sekarang",
			"200000",
			"Melebihi atau di bawah Simpanan Asas KWSP pada umur 60, bergantung pada dividen",
		],
	])("the signal, %s", async (_, details, label, typed, signal) => {
		saved(details);
		await visit("/ms/map");
		await enter(label, typed);
		expect(
			within(measure() as HTMLElement).getByText(signal),
		).toBeInTheDocument();
	});

	it("the chart: its name, axis, tier labels, line labels, age reader and table", async () => {
		saved();
		await visit("/ms/map");
		const user = await enter("Baki Akaun Persaraan sekarang", "45000");
		const card = within(measure() as HTMLElement);
		expect(
			card.getByRole("img", {
				name: "Simpanan persaraan KWSP anda dari umur 30 hingga 60, dalam nilai wang hari ini",
			}),
		).toBeInTheDocument();
		const chart = document.querySelector(CHART) as HTMLElement;
		expect(within(chart).getByText("Umur sekarang, 30")).toBeInTheDocument();
		expect(
			[...chart.querySelectorAll("[data-tier-label]")].map((l) =>
				norm(l.textContent ?? ""),
			),
		).toEqual([
			"Asas RM 270 ribu",
			"Mencukupi RM 650 ribu",
			"Dipertingkat RM 1.3 juta",
		]);
		expect(
			[...chart.querySelectorAll("dl > div")].map((item) => text(item)),
		).toEqual([
			"Dividen rendah, 5.20% RM 691,000",
			"Median, 5.90% RM 787,000",
			"Tinggi, 6.90% RM 952,000",
		]);
		const reader = card.getByRole("slider", { name: "Umur" });
		expect(norm(reader.getAttribute("aria-valuetext") ?? "")).toBe(
			"Umur 60: rendah lebih kurang RM 691,000, median lebih kurang RM 787,000, tinggi lebih kurang RM 952,000",
		);
		expect(chart.querySelector("dl")?.previousElementSibling?.textContent).toBe(
			"Umur 60",
		);
		await user.click(reader);
		await user.keyboard("{Home}");
		// Savings now as entered: not a projection, so no "lebih kurang".
		expect(norm(reader.getAttribute("aria-valuetext") ?? "")).toBe(
			"Umur 30: rendah RM 45,000, median RM 45,000, tinggi RM 45,000",
		);
		const table = card.getByRole("table", {
			name: "Simpanan persaraan KWSP mengikut umur, dalam nilai wang hari ini",
		});
		const rows = within(table)
			.getAllByRole("row")
			.map((row) =>
				[...row.querySelectorAll("th, td")].map((cell) =>
					norm(cell.textContent ?? ""),
				),
			);
		expect(rows[0]).toEqual(["Umur", "Rendah", "Median", "Tinggi"]);
		expect(rows.at(-1)).toEqual([
			"60",
			"RM 691,000",
			"RM 787,000",
			"RM 952,000",
		]);
	});

	it("how this is worked out: every assumption and the three sources, in Malay", async () => {
		saved();
		await visit("/ms/map");
		await enter("Baki Akaun Persaraan sekarang", "45000");
		expect(
			screen.getByRole("heading", { level: 2, name: "Cara ini dikira" }),
		).toBeInTheDocument();
		const panel = await openWorking();
		expect(
			within(panel)
				.getAllByRole("listitem")
				.map((li) => norm(li.textContent ?? "")),
		).toEqual([
			"Gaji anda kekal RM 5,000.00 sebulan dalam nilai wang hari ini, iaitu naik seiring harga sehingga umur 60.",
			"Kadar caruman KWSP tahun 2026 digunakan untuk setiap tahun.",
			"Sebelum umur 55, 75% caruman masuk ke Akaun Persaraan. Mulai umur 55, semuanya masuk ke Akaun Emas. Akaun Sejahtera dan Akaun Fleksibel tidak diambil kira.",
			"Dividen 5.20%, 5.90% dan 6.90%: kadar terendah, median dan tertinggi yang diisytiharkan oleh KWSP untuk Simpanan Konvensional dari 2016 hingga 2025. Dividen yang lalu tidak menjanjikan dividen yang sama pada masa depan.",
			"Caruman sepanjang tahun dikira mendapat dividen setengah tahun.",
			"Harga naik 1.8% setahun, iaitu purata indeks harga pengguna DOSM dari 2016 hingga 2025. Nilai wang hari ini sudah mengambil kira kenaikan itu.",
		]);
		expect(
			[...panel.querySelectorAll("p")].map((p) => norm(p.textContent ?? "")),
		).toEqual([
			"Sumber: KWSP, Kadar dividen, 2016 hingga 2025 (dibuka dalam tab baharu). Disemak 7 Disember 2026.",
			"Sumber: KWSP, Kecukupan Pendapatan Persaraan, 2026 (dibuka dalam tab baharu). Disemak 5 November 2026.",
			"Sumber: DOSM, Indeks Harga Pengguna, 2016 hingga 2025 (dibuka dalam tab baharu). Disemak 7 Disember 2026.",
		]);
	});

	it("Simpanan Shariah: its own dividends, working and source note", async () => {
		saved({ savingsType: "syariah" });
		const { container } = await visit("/ms/map");
		await enter("Baki Akaun Persaraan sekarang", "45000");
		expect(
			screen.getByRole("radio", { name: "Simpanan Shariah" }),
		).toBeChecked();
		const panel = await openWorking();
		const working = text(panel);
		expect(working).toContain(
			"Dividen 4.75%, 5.65% dan 6.40%: kadar terendah, median dan tertinggi yang diisytiharkan oleh KWSP untuk Simpanan Shariah dari 2017 hingga 2025.",
		);
		expect(working).toContain(
			"Sumber: KWSP, Kadar dividen Simpanan Shariah, 2017 hingga 2025 (dibuka dalam tab baharu).",
		);
		expect(englishIn(text(container))).toEqual([]);
	});

	it.each([
		[
			62,
			"Tiada unjuran mulai umur 60, kerana tahap simpanan KWSP diukur pada umur itu. Kini anda tidak lagi mencarum, dan majikan anda mencarum 4%.",
		],
		[
			76,
			"Tiada unjuran mulai umur 60, kerana tahap simpanan KWSP diukur pada umur itu. Mulai umur 75, tiada caruman KWSP langsung.",
		],
	])("from 60: no projection, at %d", async (age, line) => {
		saved({ age });
		const { container } = await visit("/ms/map");
		expect(
			screen.getByRole("heading", { level: 2, name: MEASURE }),
		).toBeInTheDocument();
		expect(screen.getByText(line)).toBeInTheDocument();
		expect(englishIn(text(container))).toEqual([]);
	});

	it("over the limit: the error starts with Sila", async () => {
		saved();
		await visit("/ms/map");
		const user = userEvent.setup();
		const field = screen.getByRole("textbox", {
			name: "Baki Akaun Persaraan sekarang",
		});
		await user.type(field, "5000001{Enter}");
		expect(
			await screen.findByText("Sila masukkan jumlah sehingga RM5,000,000"),
		).toBeInTheDocument();
	});

	it("below 0: the error says what to enter, in Malay (#436)", async () => {
		saved();
		await visit("/ms/map");
		const user = userEvent.setup();
		const field = screen.getByRole("textbox", {
			name: "Baki Akaun Persaraan sekarang",
		});
		await user.type(field, "-500{Enter}");
		expect(
			await screen.findByText("Sila masukkan jumlah RM0 atau lebih"),
		).toBeInTheDocument();
	});
});

describe("Your map in Malay: DSR and NDI from Commitments (#228, copy §12)", () => {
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
	const SAVINGS = {
		savingsNow: {
			amount: 4_500_000,
			band: "under-55",
			enteredOn: "2026-12-01",
		},
	};

	it("Commitments' cards in Malay, with the way to /ms/commitments", async () => {
		saved(SAVINGS);
		lines({ kind: "car", amount: 115_483 }, { kind: "rent", amount: 100_000 });
		const { container } = await visit("/ms/map");
		const dsr = screen.getByRole("region", {
			name: "Nisbah khidmat hutang (DSR)",
		});
		const ndi = screen.getByRole("region", {
			name: "Pendapatan boleh guna bersih (NDI)",
		});
		expect(text(dsr)).toMatch(
			/^Nisbah khidmat hutang \(DSR\) 27\.06% 27\.06% daripada gaji bersih anda digunakan untuk pinjaman dan kredit\. Di bawah garis DSR tinggi 60% BNM /,
		);
		expect(text(ndi)).toMatch(
			/^Pendapatan boleh guna bersih \(NDI\) RM 3,113\.37 RM 3,113\.37 sebulan berbaki selepas pinjaman dan kredit\. Di luar kumpulan yang ditandakan oleh analisis BNM /,
		);
		expect(
			screen.getByRole("link", { name: "Lihat komitmen anda" }),
		).toHaveAttribute("href", "/ms/commitments");
		await openWorking();
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("with no loans and credit, the card in Malay and no DSR or NDI", async () => {
		saved(SAVINGS);
		lines({ kind: "rent", amount: 100_000 });
		const { container, unmount } = await visit("/ms/map");
		expect(
			screen.queryByRole("region", { name: "Nisbah khidmat hutang (DSR)" }),
		).toBeNull();
		const card = () =>
			screen.getByRole("heading", { name: "Komitmen anda", level: 2 })
				.parentElement as HTMLElement;
		expect(card()).toContainElement(
			screen.getByText(
				"Masukkan pinjaman dan kredit anda untuk melihat DSR dan NDI.",
			),
		);
		// A payment is saved: the way to see it (PM228-2).
		expect(
			within(card()).getByRole("link", { name: "Lihat komitmen anda" }),
		).toHaveAttribute("href", "/ms/commitments");
		expect(
			within(card()).queryByRole("link", { name: "Masukkan komitmen" }),
		).toBeNull();
		await openWorking();
		expect(englishIn(text(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		unmount();

		// Nothing saved: the way to add them.
		lines();
		await visit("/ms/map");
		expect(
			within(card()).getByRole("link", { name: "Masukkan komitmen" }),
		).toHaveAttribute("href", "/ms/commitments");
		expect(
			within(card()).queryByRole("link", { name: "Lihat komitmen anda" }),
		).toBeNull();
	});
});

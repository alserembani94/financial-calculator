// The Salary screen on a Malay page (#110): its headings, labels, errors and stepper names in
// Malay, and React Aria's own words from the Malay table. React Aria keeps the table it first
// reads for the page's life, so this file gives it the Malay one before anything renders, as
// src/main.tsx does on a Malay page (the Malay tests share an app only with each other, vitest.config.ts).

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR } from "#/breakdown";
import { renderInLang } from "#/design-system/test/render";
import { text } from "#/design-system/test/text";
import { stubResizableWidth } from "#/design-system/test/width";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { SalaryScreen } from "./SalaryScreen";
import { clearSaved } from "./shared/test/clear-saved";
import { clear, salaryStorageKey } from "./storage";
import * as ms from "./wording.ms";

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
			savedOn: "2026-12-01",
			...more,
		}),
	);

const salaryBox = () => screen.getByRole("textbox", { name: "Gaji bulanan" });
const ageBox = () => screen.getByRole("textbox", { name: "Umur" });
const nbsp = /\u00a0/g;

/** The line to Tax relief (#333), whole, with its link to /ms/tax-relief. */
function expectTaxReliefLine(year: number) {
	const sentence = `PCB hanya mengambil kira sebahagian pelepasan. Lihat pelepasan lain bagi tahun ${year} di halaman Pelepasan cukai.`;
	const line = screen
		.getAllByRole("paragraph")
		.find((p) => text(p).replace(/\s+/g, " ") === sentence);
	expect(line).toBeDefined();
	expect(
		within(line as HTMLElement).getByRole("link", { name: "Pelepasan cukai" }),
	).toHaveAttribute("href", "/ms/tax-relief");
	return line as HTMLElement;
}

afterEach(() => {
	vi.unstubAllGlobals();
	clear();
	localStorage.clear();
});

describe("Salary screen in Malay (#110)", () => {
	it("shows the empty state, the fields and their errors in Malay", async () => {
		const user = userEvent.setup();
		const { container } = renderInLang("ms", <SalaryScreen />);
		expect(
			screen.getByRole("heading", { name: "Pecahan gaji" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", { name: "Lihat ke mana perginya gaji anda" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", { name: "Butiran anda" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("radiogroup", { name: "Taraf perkahwinan" }),
		).toBeInTheDocument();
		for (const label of Object.values(ms.STATUS_LABEL))
			expect(
				screen.getByRole("radio", { name: (name) => name.startsWith(label) }),
			).toBeInTheDocument();
		expect(
			screen.getByText("Gaji sahaja, sebelum sebarang potongan."),
		).toBeInTheDocument();

		await user.type(salaryBox(), "-300");
		await user.tab();
		expect(
			screen.getByText("Sila masukkan RM0 atau lebih"),
		).toBeInTheDocument();
		await user.clear(salaryBox());
		await user.tab();
		expect(
			screen.getByText("Sila masukkan gaji bulanan anda"),
		).toBeInTheDocument();
		await user.type(salaryBox(), "200000");
		await user.tab();
		expect(
			screen.getByText("Sila masukkan jumlah sehingga RM100,000"),
		).toBeInTheDocument();
		await user.type(ageBox(), "120");
		await user.tab();
		expect(
			screen.getByText("Sila masukkan umur dari 15 hingga 99"),
		).toBeInTheDocument();
		await user.clear(ageBox());
		await user.type(ageBox(), "27.5");
		await user.tab();
		expect(
			screen.getByText("Sila masukkan umur genap anda"),
		).toBeInTheDocument();
		await user.clear(ageBox());
		await user.tab();
		expect(screen.getByText("Sila masukkan umur anda")).toBeInTheDocument();
		// With no salary too, the way to Tax relief, in Malay, to the Malay page (#333).
		expectTaxReliefLine(LATEST_YEAR);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("names the children stepper in Malay, with React Aria's Malay words", async () => {
		const user = userEvent.setup();
		renderInLang("ms", <SalaryScreen />);
		await user.click(
			screen.getByRole("radio", {
				name: (name) => name.startsWith("Berkahwin, pasangan bekerja"),
			}),
		);
		const children = screen.getByRole("textbox", {
			name: "Anak bawah 18 tahun",
		});
		expect(children).toHaveAttribute("aria-roledescription", "Medan nombor");
		await user.click(
			screen.getByRole("button", { name: "Tambahkan anak bawah 18 tahun" }),
		);
		expect(children).toHaveValue("1");
		expect(
			screen.getByRole("button", { name: "Kurangkan anak bawah 18 tahun" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /Increase|Decrease/ }),
		).toBeNull();
		await user.clear(children);
		await waitFor(() =>
			expect(document.querySelector("[data-live-announcer]")).toHaveTextContent(
				"Kosong",
			),
		);
	});

	it("shows the breakdown, the employer's part, how it's worked out and the sources in Malay", () => {
		saved();
		const { container } = renderInLang("ms", <SalaryScreen />);
		expect(
			screen.getByText(/RM 5,000\.00 sebulan · umur 30 · Bujang/),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("button", { name: "Edit butiran" }).length,
		).toBeGreaterThan(0);
		expect(
			screen.getByRole("heading", { name: "Gaji bersih sebulan", level: 2 }),
		).toBeInTheDocument();
		const region = screen.getByRole("region", { name: "Pecahan gaji anda" });
		for (const row of Object.values(ms.BREAKDOWN.rows))
			expect(within(region).getAllByText(row).length).toBeGreaterThan(0);
		for (const heading of [
			"Ke mana perginya gaji anda",
			"Apa yang majikan anda bayar",
			"Cara ini dikira",
			"Sumber",
		])
			expect(
				screen.getByRole("heading", { name: heading }),
			).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Kosongkan butiran yang disimpan" }),
		).toBeInTheDocument();
		// A source line: the Malay acronym, the Malay title, and the day in Malay.
		const sources = screen.getByRole("heading", { name: "Sumber" })
			.parentElement as HTMLElement;
		expect(text(sources)).toContain(
			"Sumber: KWSP, Kadar caruman Jadual Ketiga, mulai 1 Oktober 2025 (dibuka dalam tab baharu). Disemak 24 Oktober 2026.",
		);
		expect(
			within(sources).getAllByText("(dibuka dalam tab baharu)").length,
		).toBe(3);
		// No English from the wording modules is left on the page: every English string of two
		// words or more that differs from its Malay one (the copy test's walk).
		const page = text(container);
		const english = pairs.flatMap(([, en, ms]) =>
			[...en]
				.filter(
					([path, words]) =>
						ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
				)
				.map(([, words]) => words.replace(nbsp, " ")),
		);
		expect(english.length).toBeGreaterThan(300);
		expect(english.filter((words) => page.includes(words))).toEqual([]);
		expect(page).not.toMatch(/\b(?:Checked|Source:)/);
		// Under the tax result, the way to Tax relief, in Malay, to the Malay page (#333).
		const line = expectTaxReliefLine(LATEST_YEAR);
		const where = screen.getByRole("heading", {
			name: "Ke mana perginya gaji anda",
		}).parentElement as HTMLElement;
		expect(where.lastElementChild).toBe(line);
	});

	it("says which value is out of date over the last breakdown, in Malay", async () => {
		saved();
		const user = userEvent.setup();
		renderInLang("ms", <SalaryScreen />);
		await user.click(
			screen.getAllByRole("button", { name: "Edit butiran" })[0],
		);
		await user.clear(salaryBox());
		expect(
			screen.getByText("Angka belum dikemas kini. Semak gaji anda."),
		).toBeInTheDocument();
		await user.clear(ageBox());
		expect(
			screen.getByText("Angka belum dikemas kini. Semak gaji dan umur anda."),
		).toBeInTheDocument();
		await user.type(salaryBox(), "6000");
		expect(
			await screen.findByText("Angka belum dikemas kini. Semak umur anda."),
		).toBeInTheDocument();
	});

	it("writes the saved day in Malay in the age note", () => {
		saved({ savedOn: "2026-01-01" });
		renderInLang("ms", <SalaryScreen />);
		expect(
			screen.getByText("Butiran ini disimpan pada 1 Januari 2026"),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Edit umur anda" }),
		).toBeInTheDocument();
	});

	it("gives a term's sheet its Malay close and React Aria's Malay dismiss", async () => {
		saved();
		const user = userEvent.setup();
		renderInLang("ms", <SalaryScreen />);
		await user.click(
			screen.getAllByRole("button", { name: "Apakah KWSP?" })[0],
		);
		await act(async () => {});
		expect(
			screen.getAllByRole("button", { name: "Tutup", hidden: true }),
		).not.toHaveLength(0);
		expect(
			screen.queryAllByRole("button", { name: "Dismiss", hidden: true }),
		).toEqual([]);
	});

	it("Kosongkan butiran yang disimpan asks first, in Malay, naming what goes and what stays (#223)", async () => {
		saved();
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({ lines: [{ id: 1, kind: "rent", amount: 80000 }] }),
		);
		localStorage.setItem("petawang-theme", "dark");
		const user = userEvent.setup();
		const { container } = renderInLang("ms", <SalaryScreen />);
		await user.click(
			screen.getByRole("button", { name: "Kosongkan butiran yang disimpan" }),
		);
		const question = screen.getByRole("group", {
			name: "Ini mengosongkan semua yang Petawang simpan tentang anda pada peranti ini: gaji, perubahan gaji, simpanan, komitmen, pelepasan cukai, senarai Harta anda, susunan petak di Peta anda dan tetapan Simulator. Tetapan bahasa dan paparan kekal.",
		});
		const keep = within(question).getByRole("button", { name: "Kekalkan" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();
		await user.click(keep);
		expect(localStorage.getItem(salaryStorageKey)).not.toBeNull();
		await user.click(
			screen.getByRole("button", { name: "Kosongkan butiran yang disimpan" }),
		);
		await user.click(
			within(
				screen.getByRole("group", { name: /^Ini mengosongkan/ }),
			).getByRole("button", { name: "Kosongkan butiran yang disimpan" }),
		);
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		expect(localStorage.getItem("petawang-commitments")).toBeNull();
		expect(localStorage.getItem("petawang-theme")).toBe("dark");
		await waitFor(() =>
			expect(document.activeElement?.textContent).toMatch(
				/Dikosongkan daripada peranti ini/,
			),
		);
	});
});

describe("Salary screen in Malay: the commitments card (#228, copy §12)", () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => vi.useRealTimers());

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
	const card = () =>
		screen.getByRole("heading", { name: "Komitmen anda", level: 3 })
			.parentElement as HTMLElement;
	/** English from the wording modules left in the card: none. */
	const english = (node: Element) => {
		const shown = text(node);
		return pairs.flatMap(([, en, ms]) =>
			[...en]
				.filter(
					([path, words]) =>
						ms.get(path) !== words &&
						/\p{L}+\s+\p{L}+/u.test(words) &&
						shown.includes(words.replace(nbsp, " ")),
				)
				.map(([path]) => path),
		);
	};

	it("with none saved, in Malay, with the way to /ms/commitments", async () => {
		saved();
		const { container } = renderInLang("ms", <SalaryScreen />);
		expect(text(card())).toBe(
			"Komitmen anda Masukkan komitmen anda untuk melihat baki selepas semuanya dibayar. Masukkan komitmen",
		);
		expect(
			within(card()).getByRole("link", { name: "Masukkan komitmen" }),
		).toHaveAttribute("href", "/ms/commitments");
		expect(english(card())).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("with commitments, under and over take-home, in Malay", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 }, { kind: "rent", amount: 100_000 });
		const { container, unmount } = renderInLang("ms", <SalaryScreen />);
		expect(text(card())).toBe(
			"Komitmen anda RM 1,154.83 sebulan digunakan untuk pinjaman dan kredit dan RM 1,000.00 untuk bayaran bulanan lain, dengan baki RM 2,113.37. Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan. Lihat komitmen anda",
		);
		expect(
			within(card()).getByRole("link", { name: "Lihat komitmen anda" }),
		).toHaveAttribute("href", "/ms/commitments");
		expect(english(card())).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		unmount();

		saved({ salary: 300_000 });
		lines(
			{ kind: "house", amount: 180_000 },
			{ kind: "rent", amount: 120_000 },
		);
		renderInLang("ms", <SalaryScreen />);
		expect(text(card())).toBe(
			"Komitmen anda RM 1,800.00 sebulan digunakan untuk pinjaman dan kredit dan RM 1,200.00 untuk bayaran bulanan lain. Komitmen anda RM 372.80 sebulan lebih daripada gaji bersih. Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan. Lihat komitmen anda",
		);
		expect(english(card())).toEqual([]);
	});

	it("names this year's rules in Malay, with another year shown on Salary too (PM228-1)", async () => {
		saved();
		lines({ kind: "car", amount: 115_483 });
		const user = userEvent.setup();
		renderInLang("ms", <SalaryScreen />);
		const rules =
			"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan.";
		expect(within(card()).getByText(rules)).toBeVisible();
		await user.click(screen.getByRole("button", { name: /^Peraturan tahun/ }));
		await user.click(screen.getByRole("radio", { name: "2025" }));
		expect(
			screen.getByRole("button", { name: /^Peraturan tahun 2025/ }),
		).toBeVisible();
		expect(within(card()).getByText(rules)).toBeVisible();
		expect(
			card()
				.querySelector('[data-figure="left-after"]')
				?.getAttribute("data-sen"),
		).toBe(String(426_820 - 115_483));
		expect(english(card())).toEqual([]);
	});
});

describe("Salary screen in Malay: the Cleared note stays through the edits after a clear (#454)", () => {
	it("keeps 'Dikosongkan daripada peranti ini' while the form is filled in again, until Selesai", async () => {
		saved();
		const user = userEvent.setup();
		renderInLang("ms", <SalaryScreen />);
		await clearSaved(user, "Kosongkan butiran yang disimpan");
		const note = await screen.findByText("Dikosongkan daripada peranti ini");
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		expect(screen.getByText("Dikosongkan daripada peranti ini")).toBe(note);
		await user.click(await screen.findByRole("button", { name: "Selesai" }));
		expect(screen.queryByText("Dikosongkan daripada peranti ini")).toBeNull();
	});

	it("on a wide screen, with no Selesai, keeps it until focus leaves the card (CR454-1)", async () => {
		stubResizableWidth(true);
		saved();
		const user = userEvent.setup();
		renderInLang("ms", <SalaryScreen />);
		await clearSaved(user, "Kosongkan butiran yang disimpan");
		const note = await screen.findByText("Dikosongkan daripada peranti ini");
		const card = note.closest("section");
		await user.type(salaryBox(), "5000");
		await user.type(ageBox(), "30");
		expect(screen.getByText("Dikosongkan daripada peranti ini")).toBe(note);
		for (let i = 0; i < 40 && card?.contains(document.activeElement); i++)
			await user.tab();
		expect(card?.contains(document.activeElement)).toBe(false);
		expect(screen.queryByText("Dikosongkan daripada peranti ini")).toBeNull();
	});

	it("on a wide screen, a press outside the card ends it only once released (QA454-1)", async () => {
		stubResizableWidth(true);
		saved();
		const user = userEvent.setup();
		renderInLang("ms", <SalaryScreen />);
		await clearSaved(user, "Kosongkan butiran yang disimpan");
		const note = await screen.findByText("Dikosongkan daripada peranti ini");
		await user.pointer({ keys: "[MouseLeft>]", target: document.body });
		expect(note.closest("section")?.contains(document.activeElement)).toBe(
			false,
		);
		expect(screen.getByText("Dikosongkan daripada peranti ini")).toBe(note);
		await user.pointer({ keys: "[/MouseLeft]", target: document.body });
		await waitFor(() =>
			expect(screen.queryByText("Dikosongkan daripada peranti ini")).toBeNull(),
		);
	});
});

it("Salary screen in Malay: where its zakat also counts (#652)", () => {
	saved({ zakat: true });
	renderInLang("ms", <SalaryScreen />);
	const line = screen.getByText(/^Zakat ini turut dikira dalam/, {
		selector: "p",
	});
	expect(text(line)).toBe(
		"Zakat ini turut dikira dalam Komitmen dan Pelepasan cukai. Anda boleh menambah jenis zakat lain di halaman Komitmen.",
	);
	expect(
		within(line)
			.getAllByRole("link")
			.map((link) => link.getAttribute("href")),
	).toEqual(["/ms/commitments", "/ms/tax-relief"]);
});

describe("Salary screen in Malay: hints for an adopted child and the wife deduction (#447)", () => {
	it("says under Bercerai atau kematian pasangan that a single person with an adopted child picks it", () => {
		renderInLang("ms", <SalaryScreen />);
		const option = screen.getByRole("radio", {
			name: /^Bercerai atau kematian pasangan/,
		});
		expect(option.closest("label")).toHaveTextContent(
			"Bercerai atau kematian pasanganJuga untuk orang bujang yang mempunyai anak angkat: LHDN meletakkan mereka sekumpulan dengan orang yang bercerai atau kematian pasangan.",
		);
	});

	it("says PPZ publishes no deduction for a husband, in Malay", () => {
		saved({ status: "married-spouse-working", zakat: true });
		renderInLang("ms", <SalaryScreen />);
		expect(
			screen.getByRole("switch", { name: "Sertakan potongan untuk isteri" }),
		).toHaveAccessibleDescription(
			"PPZ membenarkan suami menolak RM 5,000 setahun untuk isterinya. PPZ tidak menyediakan potongan untuk suami.",
		);
		expect(ms.OPTIONS_TEXT.wife.help).toContain("RM\u00a05,000");
	});
});

// Commitments in Malay: a loan's interest and details (#222), and keeping the list current as months
// pass (#223).

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import { englishIn } from "#/site/test/english-in";
import { commitmentsStorageKey } from "./storage";
import {
	freshCommitments,
	LOANS,
	PAYMENTS,
	pick,
	savedLines,
	sheet,
	visit,
} from "./test/commitments-screen.ms";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

/** A row as it reads without its CCRIS tag, which the #226 tests read on their own. */
const untagged = (row: Element) => {
	const copy = row.cloneNode(true) as Element;
	for (const tag of copy.querySelectorAll("[data-ccris-tag]")) tag.remove();
	return read(copy);
};

describe("Commitments in Malay: how interest is charged and loan details (#222)", () => {
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: "Simpan komitmen" }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	const field = (form: HTMLElement, name: string) =>
		within(form).getByRole("textbox", { name });

	it("a car loan: Bagaimana faedah dikira?, Atas baki first, the hint, Apa bezanya? and a flat rate", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Pinjaman kereta atau motosikal");
		const group = within(form).getByRole("radiogroup", {
			name: "Bagaimana faedah dikira?",
		});
		const [balance, flat] = within(group).getAllByRole("radio");
		const HINT =
			"Pinjaman yang ditandatangani sebelum Jun 2026 biasanya berkadar rata. Perjanjian atau Lembaran Penjelasan Produk anda menyatakannya.";
		expect(balance).toHaveAccessibleName("Atas baki");
		expect(balance).toBeChecked();
		expect(balance).toHaveAccessibleDescription(
			`Faedah dikira atas jumlah yang belum dibayar sahaja, jadi ia berkurang apabila anda membayar. Peraturan bagi pinjaman kereta baharu sejak Jun 2026. ${HINT}`,
		);
		expect(flat).toHaveAccessibleName("Kadar rata");
		await user.click(
			within(form).getByRole("button", { name: "Apa bezanya?" }),
		);
		expect(read(form)).toContain(
			"Bagi RM 50,000.00 selama 7 tahun, kadar rata 3.00% mengenakan faedah RM 10,500.00, iaitu lebih kurang 5.57% setahun atas baki. Jika pinjaman dijelaskan awal, pinjaman kadar rata memberi rebat yang dikira dengan Peraturan 78, jadi jumlah yang dijimatkan lebih kecil berbanding pinjaman atas baki.",
		);
		// The Malay guide (#225), in a new tab.
		const guide = within(form).getByRole("link", {
			name: "Baca cara faedah pinjaman dikira (dibuka dalam tab baharu)",
		});
		expect(guide).toHaveAttribute("href", "/ms/interest");
		expect(guide).toHaveAttribute("target", "_blank");
		await user.click(flat);
		expect(flat).toHaveAccessibleDescription(
			"Faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman. Kebanyakan pinjaman kereta yang ditandatangani sebelum Jun 2026.",
		);
		await user.type(within(form).getAllByRole("textbox")[0], "720.24");
		const rate = field(form, "Kadar rata setahun (pilihan)");
		const months = field(form, "Tempoh perjanjian dalam bulan (pilihan)");
		await user.type(rate, "31");
		await save(user, form);
		expect(read(form)).toContain("Sila masukkan kadar dari 0.01% hingga 30%");
		await user.clear(rate);
		await user.type(rate, "3");
		// A rate without its months (#453).
		expect(read(form)).toContain(
			"Masukkan tempoh perjanjian dalam bulan untuk melihat kadar itu setahun atas baki.",
		);
		await user.type(months, "500");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan tempoh perjanjian sebagai nombor bulat, dari 1 hingga 420 bulan",
		);
		await user.clear(months);
		await user.type(months, "84");
		expect(read(form)).toContain("Itu lebih kurang 5.57% setahun atas baki.");
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(form)).toHaveNoViolations();
		await save(user, form);
		await closed();
		expect(read(screen.getByRole("region", { name: LOANS }))).toBe(
			"Pinjaman dan kredit Pinjaman kereta atau motosikal Kadar rata 3.00% Tersenarai dalam CCRIS RM 720.24 Jumlah sebulan RM 720.24 1 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("a personal loan: its lines, with January 2027 for banks", async () => {
		await visit();
		const form = await pick(userEvent.setup(), "Pinjaman peribadi");
		const [balance, flat] = within(
			within(form).getByRole("radiogroup", {
				name: "Bagaimana faedah dikira?",
			}),
		).getAllByRole("radio");
		expect(balance).toHaveAccessibleDescription(
			"Faedah dikira atas jumlah yang belum dibayar sahaja, jadi ia berkurang apabila anda membayar. Bank tidak boleh menawarkan pinjaman peribadi kadar rata mulai Januari 2027.",
		);
		expect(flat).toHaveAccessibleDescription(
			"Faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman. Biasa bagi pinjaman lama, serta pinjaman koperasi dan pemberi pinjam wang.",
		);
	});

	it("Tambah butiran pinjaman (pilihan): baki bulan, baki terhutang, Islam atau konvensional, and who lends", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Pinjaman lain");
		const toggle = within(form).getByRole("button", {
			name: "Tambah butiran pinjaman (pilihan)",
		});
		expect(toggle).toHaveAttribute("aria-expanded", "false");
		await user.click(toggle);
		expect(read(form)).toContain(
			"Dengan butiran ini, baris ini dikira hingga bulan terakhirnya.",
		);
		const left = field(form, "Baki bulan");
		expect(left).toHaveAccessibleDescription(
			"Ada pada penyata terkini, atau tempoh dalam perjanjian tolak bulan yang sudah dibayar.",
		);
		const contract = within(form).getByRole("radiogroup", {
			name: "Islam atau konvensional? (pilihan)",
		});
		expect(
			within(contract)
				.getAllByRole("radio")
				.map((r) => norm(r.closest("label")?.textContent ?? "")),
		).toEqual(["Islam", "Konvensional", "Tidak pasti"]);
		await user.click(
			within(form).getByRole("button", {
				name: /Pemberi pinjaman \(pilihan\)$/,
			}),
		);
		expect(
			screen.getAllByRole("option").map((o) => norm(o.textContent ?? "")),
		).toEqual([
			"Koperasi",
			"Pemberi pinjam wang berlesen",
			"Keluarga atau kawan",
			"Lain-lain",
		]);
		await user.click(screen.getByRole("option", { name: "Koperasi" }));
		await user.type(within(form).getAllByRole("textbox")[0], "200");
		await user.type(field(form, "Baki yang masih terhutang (pilihan)"), "5000");
		expect(read(form)).toContain(
			"Anda memasukkan jumlah bulanan, jadi jumlah itu yang dikira.",
		);
		await user.type(left, "421");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan baki bulan sebagai nombor bulat, dari 1 hingga 420",
		);
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(form)).toHaveNoViolations();
		await user.clear(left);
		await user.type(left, "24");
		// The amount still owed's own limit (PM222-3, draft).
		const owed = field(form, "Baki yang masih terhutang (pilihan)");
		await user.clear(owed);
		await user.type(owed, "10000000.01");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan baki terhutang sehingga RM 10,000,000.00",
		);
		expect(englishIn(read(form))).toEqual([]);
		await user.clear(owed);
		await user.type(owed, "10000000");
		await save(user, form);
		await closed();
	});
});

// #223 in Malay: the countdown fact, an ended line with Buang and Masih membayar, the reminders,
// Buang semua komitmen and the blocked note, every word from copy §6 and §11 (the note's second
// sentence a draft), and no English.
describe("Commitments in Malay: keeping the list current (#223)", () => {
	const list = (name: string) => screen.getByRole("region", { name });
	const rowsOf = (name: string) =>
		within(list(name)).queryAllByRole("listitem").map(untagged);
	const button = (name: string) => screen.getByRole("button", { name });

	it("the countdown, an ended line, Masih membayar and Buang, in Malay", async () => {
		savedLines([
			{
				kind: "car",
				amount: 70_670,
				name: "Myvi",
				monthsLeft: 3,
				enteredIn: "2026-11",
			},
			{ kind: "ptptn", amount: 17_813, monthsLeft: 2, enteredIn: "2026-07" },
			{
				kind: "bnpl",
				amount: 12_000,
				paymentsLeft: 6,
				often: "fortnightly",
				enteredIn: "2026-11",
			},
		]);
		const { container } = await visit();
		expect(rowsOf(LOANS)).toEqual([
			"Myvi Pinjaman kereta atau motosikal · Tamat Januari 2027 RM 706.70",
			"PTPTN atau pinjaman pendidikan Dijadual tamat pada Ogos 2026 Tidak dikira dalam jumlah sejak itu. Buang Masih membayar RM 178.13",
			// 4 payments left this month, paid in 2 months (#446).
			"Beli sekarang, bayar kemudian Tinggal 4 bayaran RM 240.00",
		]);
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		// Both actions are told apart by the line's name, in Malay, never "Edit …" (QA223-3).
		for (const name of ["Buang", "Masih membayar"])
			expect(button(name)).toHaveAccessibleDescription(
				"PTPTN atau pinjaman pendidikan",
			);
		const user = userEvent.setup();
		await user.click(button("Buang"));
		const question = screen.getByRole("group", {
			name: "Buang PTPTN atau pinjaman pendidikan?",
		});
		await waitFor(() =>
			expect(
				within(question).getByRole("button", { name: "Kekalkan" }),
			).toHaveFocus(),
		);
		await user.click(
			within(question).getByRole("button", { name: "Kekalkan" }),
		);
		await user.click(button("Masih membayar"));
		const form = sheet();
		expect(
			within(form).getByRole("textbox", { name: "Baki bulan" }),
		).toHaveValue("");
		// Focus starts at months left (QA223-4).
		await waitFor(() =>
			expect(
				within(form).getByRole("textbox", { name: "Baki bulan" }),
			).toHaveFocus(),
		);
		expect(englishIn(read(form))).toEqual([]);
		await user.type(
			within(form).getByRole("textbox", { name: "Baki bulan" }),
			"6",
		);
		await user.click(
			within(form).getByRole("button", { name: "Simpan perubahan" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(rowsOf(LOANS)[1]).toBe(
			"PTPTN atau pinjaman pendidikan Tamat Mei 2027 RM 178.13",
		);
	});

	it("the reminders: a line with no end after 6 months, and a card's statement 2 months old", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000, enteredIn: "2026-06" },
			{ kind: "card", amount: 300_000, statement: "2026-08" },
		]);
		const { container } = await visit();
		expect(rowsOf(PAYMENTS)).toEqual([
			"Sewa Dimasukkan pada Jun 2026. Masih sama? RM 900.00",
		]);
		expect(rowsOf(LOANS)).toEqual([
			"Kad kredit Minimum: 5% daripada RM 3,000.00 · Penyata Ogos 2026 Penyata Ogos 2026. Penyata yang lebih baharu mungkin menunjukkan jumlah berbeza. RM 150.00",
		]);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("Buang semua komitmen asks with the count, and clears the list", async () => {
		savedLines([
			{ kind: "rent", amount: 90_000 },
			{ kind: "car", amount: 70_670 },
		]);
		const { container } = await visit();
		const user = userEvent.setup();
		await user.click(button("Buang semua komitmen"));
		const question = screen.getByRole("group", {
			name: "Buang kesemua 2 komitmen? Tindakan ini tidak boleh dibatalkan.",
		});
		const keep = within(question).getByRole("button", { name: "Kekalkan" });
		await waitFor(() => expect(keep).toHaveFocus());
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		await user.click(within(question).getByRole("button", { name: "Buang" }));
		expect(
			JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null"),
		).toEqual({ lines: [], lastId: 2 });
		await waitFor(() => expect(button("Tambah komitmen")).toHaveFocus());
	});

	it("storage blocked: the note in Malay, with what changing the language does", async () => {
		const blocked = () => {
			throw new Error("blocked");
		};
		vi.stubGlobal("localStorage", {
			getItem: blocked,
			setItem: blocked,
			removeItem: blocked,
			clear: () => {},
		});
		try {
			const { container } = await visit();
			const page = read(container);
			expect(page).toContain(
				"Pelayar ini tidak menyimpan butiran, jadi komitmen anda kekal selagi tab ini dibuka sahaja. Jika anda menukar bahasa, halaman ini dimuatkan semula dan komitmen anda akan hilang.",
			);
			expect(englishIn(page)).toEqual([]);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});

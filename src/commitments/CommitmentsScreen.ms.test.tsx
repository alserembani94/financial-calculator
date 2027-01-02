// Commitments on its Malay address (#218, #221): the page, the picker, the forms, the errors, the
// lists, editing and the inline confirmation in Malay, and no English from the wording modules left
// on the page. The rest is in CommitmentsScreen.figures.ms, .loans.ms and .ccris.ms. Every expected
// word is typed in these files from docs/research/commitments-copy.md, as in
// CommitmentsScreen.test.tsx.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import { salaryStorageKey } from "#/salary/storage";
import { englishIn } from "#/site/test/english-in";
import { commitmentsStorageKey, saveSalaryPaid } from "./storage";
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

/** Each kind's name example (#437), by the kind's Malay name on the picker. */
const NAME_EXAMPLES: Record<string, string> = {
	"Pinjaman rumah": "Rumah keluarga",
	"Kad kredit": "Kad barang dapur",
	"PTPTN atau pinjaman pendidikan": "Pinjaman ijazah",
	"Beli sekarang, bayar kemudian": "Telefon baharu",
	"Pinjaman lain": "Pinjaman koperasi",
	Sewa: "Bilik dekat tempat kerja",
	"Bayaran tetap lain": "Yuran gim",
};

describe("Commitments in Malay (#218)", () => {
	it("the page: title, h1, intro, privacy line, empty state and the header's Komitmen", async () => {
		const { container } = await visit();
		expect(document.title).toBe(
			"Komitmen anda: pinjaman dan bayaran bulanan · Petawang",
		);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Komitmen anda",
		);
		const page = read(container);
		for (const line of [
			"Pinjaman dan bayaran bulanan lain anda, serta baki gaji bersih selepas semuanya dibayar.",
			"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana.",
			"Belum ada apa-apa. Tambah pinjaman, kad kredit atau bayaran yang anda buat setiap bulan.",
			"Tidak pasti apa yang anda berhutang? Laporan CCRIS daripada Bank Negara Malaysia menyenaraikan pinjaman yang direkodkan oleh bank, dan boleh disemak secara percuma di eCCRIS.",
		])
			expect(page).toContain(line);
		const nav = within(screen.getByRole("banner")).getByRole("navigation", {
			name: "Halaman",
		});
		expect(
			within(nav)
				.getAllByRole("link")
				.map((a) => [a.textContent, a.getAttribute("href")]),
		).toEqual([
			["Gaji", "/ms/salary"],
			["Peta anda", "/ms/map"],
		]);
		// Komitmen is under Alatan (#324), which is marked, as this page is one of its tools.
		const tools = within(nav).getByRole("button", { name: "Alatan" });
		expect(tools).toHaveAttribute("data-current", "true");
		expect(tools).toHaveAccessibleDescription(
			"Halaman ini ada dalam senarai ini",
		);
		expect(englishIn(page)).toEqual([]);
		// Nothing listed, so no line to Tax relief: there are no commitments for it to be about (#333).
		expect(page).not.toContain("Pelepasan cukai.");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("the picker: both groups with their DSR notes and each kind's example", async () => {
		await visit();
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Tambah komitmen" }));
		const dialog = sheet();
		expect(dialog).toHaveAccessibleName("Tambah komitmen");
		const text = read(dialog);
		for (const line of [
			"Apakah jenis komitmen ini?",
			"Pinjaman dan kredit Dikira dalam nisbah khidmat hutang (DSR) anda.",
			"Bayaran bulanan lain Tidak dikira dalam DSR.",
			"Pinjaman rumah Pembiayaan perumahan",
			"Pinjaman kereta atau motosikal Sewa beli",
			"Pinjaman peribadi Pembiayaan peribadi, pinjaman tunai",
			"Kad kredit Termasuk kad caj",
			"Beli sekarang, bayar kemudian Bayar ansuran semasa membeli",
			"PTPTN atau pinjaman pendidikan Pinjaman dan pembiayaan pendidikan",
			"Pinjaman lain Koperasi, keluarga atau pinjaman lain",
			"Sewa Bilik, rumah atau kedai",
			"Insurans atau takaful Hayat, perubatan, kenderaan",
			"Bayaran tetap lain Asuhan anak, sara keluarga, langganan",
			"Batal",
		])
			expect(text).toContain(line);
		expect(
			within(dialog).getByRole("button", { name: "Kad kredit" }),
		).toHaveAccessibleDescription("Termasuk kad caj");
		expect(
			within(dialog).getByRole("button", { name: "Tutup" }),
		).toBeInTheDocument();
		expect(englishIn(text)).toEqual([]);
	});

	it.each([
		["Pinjaman rumah", "Tambah pinjaman rumah", "Ansuran bulanan"],
		[
			"Kad kredit",
			"Tambah kad kredit",
			"Jumlah terhutang dalam penyata terkini",
		],
		[
			"PTPTN atau pinjaman pendidikan",
			"Tambah PTPTN atau pinjaman pendidikan",
			"Ansuran bulanan",
		],
		[
			"Beli sekarang, bayar kemudian",
			"Tambah beli sekarang, bayar kemudian",
			"Jumlah setiap bayaran",
		],
		["Pinjaman lain", "Tambah pinjaman lain", "Jumlah setiap bulan"],
		["Sewa", "Tambah sewa", "Jumlah setiap bulan"],
		["Bayaran tetap lain", "Tambah bayaran tetap lain", "Jumlah"],
	])(
		"%s: the form's title and its required number",
		async (kind, title, label) => {
			await visit();
			const form = await pick(userEvent.setup(), kind);
			expect(form).toHaveAccessibleName(title);
			expect(within(form).getAllByRole("textbox")[0]).toHaveAccessibleName(
				label,
			);
			expect(
				within(form).getByRole("textbox", { name: "Nama (pilihan)" }),
			).toHaveAccessibleDescription(
				`Untuk rujukan anda sahaja, contohnya "${NAME_EXAMPLES[kind]}". Sehingga 40 aksara.`,
			);
			expect(
				within(form).getByRole("button", { name: "Kembali ke jenis komitmen" }),
			).toBeInTheDocument();
			expect(englishIn(read(form))).toEqual([]);
		},
	);

	it("the hints: house, card, PTPTN and other regular payment", async () => {
		await visit();
		const user = userEvent.setup();
		const hints: [string, string][] = [
			[
				"Pinjaman rumah",
				"Jumlah yang anda bayar setiap bulan, seperti dalam penyata.",
			],
			[
				"Kad kredit",
				"Dikira sebagai bayaran minimum: 5% daripada jumlah terhutang atau RM 50.00, mengikut mana yang lebih tinggi. Ini anggaran. Ansuran pelan bayaran mudah ditambah di atasnya.",
			],
			[
				"PTPTN atau pinjaman pendidikan",
				"Bayaran balik bulanan anda, termasuk ujrah 1%. Jika dipotong daripada gaji, masukkan jumlah yang sama.",
			],
			[
				"Bayaran tetap lain",
				"Bayaran tetap yang anda setuju untuk terus dibuat. Perbelanjaan harian seperti makanan dan minyak tidak dikira di sini.",
			],
		];
		for (const [kind, hint] of hints) {
			const form = await pick(user, kind);
			expect(read(form)).toContain(hint);
			// The card's figure shows its source and date (CLAUDE.md), the other kinds none.
			const source = within(form).queryByText(/^Sumber:/);
			if (kind === "Kad kredit")
				expect(norm(source?.textContent ?? "")).toBe(
					"Sumber: BNM, dokumen dasar Kad Kredit dan Kad Kredit-i, 19 Disember 2025. RM 50.00 diambil daripada contoh pengiraannya.",
				);
			else expect(source).toBeNull();
			await user.click(within(form).getByRole("button", { name: "Batal" }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		}
	});

	it.each([
		["", "Sila masukkan jumlahnya"],
		["0", "Sila masukkan jumlah melebihi RM 0.00"],
		["1000000.01", "Sila masukkan jumlah sehingga RM 1,000,000.00"],
	])("%j: the error starts with Sila", async (typed, error) => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Sewa");
		if (typed) await user.type(within(form).getAllByRole("textbox")[0], typed);
		await user.click(
			within(form).getByRole("button", { name: "Simpan komitmen" }),
		);
		expect(norm(within(form).getByText(/^Sila/).textContent ?? "")).toBe(error);
	});

	it("the lists, editing and the inline confirmation", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		let form = await pick(user, "Pinjaman kereta atau motosikal");
		await user.type(within(form).getAllByRole("textbox")[0], "706.70");
		await user.type(
			within(form).getByRole("textbox", { name: "Nama (pilihan)" }),
			"Myvi",
		);
		await user.click(
			within(form).getByRole("button", { name: "Simpan komitmen" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		form = await pick(user, "Sewa");
		await user.type(within(form).getAllByRole("textbox")[0], "900");
		await user.click(
			within(form).getByRole("button", { name: "Simpan komitmen" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		const list = (name: string) => screen.getByRole("region", { name });
		expect(read(list(LOANS))).toBe(
			"Pinjaman dan kredit Myvi Pinjaman kereta atau motosikal Tersenarai dalam CCRIS RM 706.70 Jumlah sebulan RM 706.70 1 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Sewa RM 900.00 Jumlah sebulan RM 900.00",
		);
		expect(read(container)).toContain("Disimpan pada peranti ini.");
		expect(localStorage.getItem(commitmentsStorageKey)).not.toBeNull();
		expect(englishIn(read(container))).toEqual([]);
		// At the page's foot, one line to Tax relief, in Malay, to the Malay page (#333).
		const foot = screen.getByRole("main").lastElementChild as HTMLElement;
		expect(read(foot)).toBe(
			"Sesetengah komitmen ini mungkin dikira untuk pelepasan cukai. Lihat Pelepasan cukai.",
		);
		expect(
			within(foot).getByRole("link", { name: "Pelepasan cukai" }),
		).toHaveAttribute("href", "/ms/tax-relief");

		await user.click(screen.getByRole("button", { name: "Edit sewa" }));
		form = sheet();
		expect(form).toHaveAccessibleName("Edit sewa");
		expect(read(form)).toContain(
			"Untuk menukar jenis, buang yang ini dan tambah yang baharu.",
		);
		expect(
			within(form).getByRole("button", { name: "Simpan perubahan" }),
		).toBeInTheDocument();
		await user.click(
			within(form).getByRole("button", { name: "Buang komitmen ini" }),
		);
		const question = within(form).getByRole("group", { name: "Buang sewa?" });
		expect(
			within(question)
				.getAllByRole("button")
				.map((b) => b.textContent),
		).toEqual(["Buang", "Kekalkan"]);
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
		await user.click(within(question).getByRole("button", { name: "Buang" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Jumlah sebulan RM 0.00",
		);
		expect(
			screen.getByRole("button", { name: "Edit Myvi" }),
		).toBeInTheDocument();
	});

	it("a full list: the message in place of Tambah komitmen", async () => {
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: Array.from({ length: 20 }, (_, i) => ({
					id: i + 1,
					kind: "rent",
					amount: 10_000,
					name: "",
					enteredIn: "2026-12",
				})),
			}),
		);
		await visit();
		expect(
			screen.getByText(
				"Anda sudah menambah 20 baris, had maksimum senarai ini. Buang satu untuk menambah yang lain.",
			),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Tambah komitmen" }),
		).toBeNull();
	});
});

describe("Commitments in Malay: card, BNPL, insurance, other payments and zakat (#221)", () => {
	const list = (name: string) => screen.getByRole("region", { name });
	const save = (user: ReturnType<typeof userEvent.setup>, form: HTMLElement) =>
		user.click(within(form).getByRole("button", { name: "Simpan komitmen" }));
	const closed = () =>
		waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

	it("a card: Bulan penyata in Malay months, and its fact", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Kad kredit");
		const month = within(form).getByRole("button", { name: /Bulan penyata$/ });
		expect(month).toHaveTextContent("Disember 2026");
		await user.click(month);
		expect(
			screen.getAllByRole("option").map((o) => norm(o.textContent ?? "")),
		).toEqual([
			"Disember 2026",
			"November 2026",
			"Oktober 2026",
			"September 2026",
			"Ogos 2026",
			"Julai 2026",
			"Jun 2026",
			"Mei 2026",
			"April 2026",
			"Mac 2026",
			"Februari 2026",
			"Januari 2026",
		]);
		await user.click(screen.getByRole("option", { name: "Ogos 2026" }));
		await user.type(within(form).getAllByRole("textbox")[0], "3000");
		expect(englishIn(read(form))).toEqual([]);
		await save(user, form);
		await closed();
		expect(read(list(LOANS))).toBe(
			// An August statement is 4 months old in December: its note, in Malay (#223).
			"Pinjaman dan kredit Kad kredit Minimum: 5% daripada RM 3,000.00 · Penyata Ogos 2026 Tersenarai dalam CCRIS Penyata Ogos 2026. Penyata yang lebih baharu mungkin menunjukkan jumlah berbeza. RM 150.00 Jumlah sebulan RM 150.00 1 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("BNPL: Baki bayaran, Kekerapan, the two-weekly note and its error", async () => {
		await visit();
		const user = userEvent.setup();
		const form = await pick(user, "Beli sekarang, bayar kemudian");
		const often = within(form).getByRole("radiogroup", { name: "Kekerapan" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Bulanan", "Setiap dua minggu"]);
		await user.type(within(form).getAllByRole("textbox")[0], "120");
		await user.click(
			within(often).getByRole("radio", { name: "Setiap dua minggu" }),
		);
		expect(read(form)).toContain("Dikira sebagai RM 260.00 sebulan.");
		await save(user, form);
		expect(read(form)).toContain(
			"Sila masukkan baki bayaran sebagai nombor bulat, dari 1 hingga 60",
		);
		expect(englishIn(read(form))).toEqual([]);
		expect(await axe(form)).toHaveNoViolations();
		await user.type(
			within(form).getByRole("textbox", { name: "Baki bayaran" }),
			"4",
		);
		// 4 payments left are paid in 2 months: RM 480.00 over 2, under the average (#446).
		expect(read(form)).toContain("Dikira sebagai RM 240.00 sebulan.");
		await save(user, form);
		await closed();
		expect(read(list(LOANS))).toBe(
			"Pinjaman dan kredit Beli sekarang, bayar kemudian Tinggal 4 bayaran Mungkin tiada dalam CCRIS RM 240.00 Jumlah sebulan RM 240.00 0 daripada 1 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
	});

	it("insurance yearly, and an other payment with Untuk apa", async () => {
		const { container } = await visit();
		const user = userEvent.setup();
		let form = await pick(user, "Insurans atau takaful");
		const often = within(form).getByRole("radiogroup", { name: "Kekerapan" });
		expect(
			within(often)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual([
			"Setiap bulan",
			"Setiap 3 bulan",
			"Setiap 6 bulan",
			"Setiap tahun",
		]);
		await user.type(within(form).getAllByRole("textbox")[0], "1200");
		await user.click(
			within(often).getByRole("radio", { name: "Setiap tahun" }),
		);
		expect(read(form)).toContain("Dikira sebagai RM 100.00 sebulan.");
		await save(user, form);
		await closed();

		form = await pick(user, "Bayaran tetap lain");
		await user.click(within(form).getByRole("button", { name: /Untuk apa$/ }));
		expect(
			screen.getAllByRole("option").map((o) => norm(o.textContent ?? "")),
		).toEqual([
			"Asuhan anak atau yuran sekolah",
			"Sara keluarga",
			"Utiliti dan telefon",
			"Langganan",
			"Cukai jalan",
			"Caj hartanah",
			"Lain-lain",
		]);
		await user.click(screen.getByRole("option", { name: "Cukai jalan" }));
		expect(englishIn(read(form))).toEqual([]);
		expect(read(form)).toContain(
			'Cukai pintu, cukai tanah dan yuran penyelenggaraan termasuk dalam "Caj hartanah".',
		);
		await user.click(
			within(form).getByRole("radio", { name: "Setiap 6 bulan" }),
		);
		await user.type(within(form).getAllByRole("textbox")[0], "90");
		await save(user, form);
		await closed();
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Insurans atau takaful RM 1,200.00 setahun, dikira sebagai RM 100.00 sebulan RM 100.00 Bayaran tetap lain RM 90.00 setiap 6 bulan, dikira sebagai RM 15.00 sebulan RM 15.00 Jumlah sebulan RM 115.00",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	// #638. "Now" is 10 December 2026.
	it("the next month a payment is due: its field, the one after it, and both rows", async () => {
		savedLines([
			{
				kind: "insurance",
				amount: 30_000,
				often: "halfYearly",
				nextDue: "2027-02",
			},
			{
				kind: "insurance",
				amount: 120_000,
				often: "yearly",
				nextDue: "2026-12",
			},
		]);
		await visit();
		expect(read(list(PAYMENTS))).toContain(
			"RM 300.00 setiap 6 bulan · Seterusnya Februari 2027",
		);
		expect(read(list(PAYMENTS))).toContain(
			"RM 1,200.00 setahun · Perlu dibayar bulan ini",
		);
		const user = userEvent.setup();
		await user.click(screen.getAllByRole("button", { name: /^Edit / })[0]);
		const form = screen.getByRole("dialog");
		expect(
			within(form).getByRole("button", {
				name: /Bulan bayaran seterusnya \(pilihan\)$/,
			}),
		).toHaveTextContent("Februari 2027");
		expect(read(form)).toContain(
			"Selepas itu, Ogos 2027 dan setiap 6 bulan seterusnya.",
		);
		expect(englishIn(read(form))).toEqual([]);
	});

	// The states with words of their own (#651): Salary's, below the nisab, and a line with no kind.
	const salary = (amount: number) =>
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({
				salary: amount,
				age: 30,
				status: "single",
				children: 0,
				skbbk: true,
				zakat: true,
				wifeDeduction: false,
				savedOn: "2026-06-05",
			}),
		);
	const openZakat = async (user: ReturnType<typeof userEvent.setup>) => {
		await user.click(screen.getByRole("button", { name: "Edit Zakat" }));
		return sheet();
	};

	it("the Zakat row and its sheet, from the kinds to the total", async () => {
		salary(500_000);
		savedLines([{ kind: "rent", amount: 90_000 }]);
		const { container } = await visit();
		expect(read(list(PAYMENTS))).toBe(
			"Bayaran bulanan lain Sewa RM 900.00 Zakat Zakat pendapatan Pilih cara ia dibayar. Sementara itu, semuanya dikira di sini. RM 86.25 Jumlah sebulan RM 986.25",
		);
		expect(englishIn(read(container))).toEqual([]);
		const user = userEvent.setup();
		const dialog = await openZakat(user);
		const press = (name: string) =>
			user.click(within(dialog).getByRole("button", { name }));
		await press("Tambah zakat");
		expect(dialog).toHaveAccessibleName("Zakat jenis apa?");
		expect(
			within(dialog)
				.getAllByRole("listitem")
				.map((item) => read(item)),
		).toEqual([
			"Zakat pendapatan",
			"Zakat fitrah",
			"Zakat wang simpanan",
			"Zakat emas",
			"Zakat saham dan pelaburan",
			"Zakat aset digital",
			"Zakat perniagaan",
			"Zakat lain Seperti zakat perak, tanaman atau ternakan. Sedekah, wakaf, fidyah dan kaffarah bukan zakat, jadi tidak dimasukkan di sini.",
		]);
		await press("Zakat wang simpanan");
		expect(englishIn(read(dialog))).toEqual([]);
		await user.type(within(dialog).getAllByRole("textbox")[0], "1200");
		await save(user, dialog);
		expect(read(dialog)).toContain(
			"Zakat yang anda bayar Tambah setiap jenis yang anda bayar secara berkala. Zakat yang dibayar sekali sahaja dimasukkan di halaman Pelepasan cukai. Zakat pendapatan Daripada pecahan gaji anda Pilih cara ia dibayar. Sementara itu, semuanya dikira di sini. RM 86.25 Zakat wang simpanan RM 1,200.00 setahun, dikira sebagai RM 100.00 sebulan RM 100.00 Tambah zakat Dikira sebulan RM 186.25 Zakat setahun RM 2,235.00",
		);
		expect(await axe(dialog)).toHaveNoViolations();
	});

	// #652: Salary's own, then typed in its place, then two typed; and with Salary's option off.
	it("Salary's zakat or your own amount", async () => {
		salary(500_000);
		const { unmount } = await visit();
		const user = userEvent.setup();
		const dialog = await openZakat(user);
		const press = (name: string) =>
			user.click(within(dialog).getByRole("button", { name }));
		await press("Zakat pendapatan");
		expect(read(dialog)).toContain("Daripada pecahan gaji anda RM 86.25");
		expect(
			within(dialog).getByRole("link", { name: "Ubah di halaman Gaji" }),
		).toHaveAttribute("href", "/ms/salary");
		await press("Taip jumlah saya sendiri");
		expect(read(dialog)).toContain(
			"Jumlah ini menggantikan RM 86.25 sebulan daripada pecahan gaji anda.",
		);
		await user.type(within(dialog).getAllByRole("textbox")[0], "100");
		await save(user, dialog);
		// Not saved until how it's paid is answered (#653).
		const paid = within(dialog).getByRole("radiogroup", {
			name: "Bagaimana zakat ini dibayar?",
		});
		expect(paid).toHaveAccessibleDescription(
			"Sila pilih cara zakat ini dibayar",
		);
		within(paid).getByRole("radio", {
			name: "Melalui majikan (potongan gaji atau Borang TP1)",
		});
		await user.click(
			within(paid).getByRole("radio", { name: "Saya bayar sendiri" }),
		);
		await save(user, dialog);
		expect(read(dialog)).toContain(
			"Menggantikan RM 86.25 daripada halaman Gaji",
		);
		await press("Tambah zakat");
		await press("Zakat pendapatan");
		await user.type(within(dialog).getAllByRole("textbox")[0], "50");
		await user.click(
			within(dialog).getByRole("radio", { name: "Saya bayar sendiri" }),
		);
		await save(user, dialog);
		await user.click(
			within(dialog).getAllByRole("button", {
				name: "Edit Zakat pendapatan",
			})[0],
		);
		await press("Guna angka Gaji");
		const question = within(dialog).getByRole("group", {
			name: "Buang kedua-\u2060dua jumlah yang anda taip dan guna angka Gaji?",
		});
		within(question).getByRole("button", { name: "Kekalkan jumlah saya" });
		expect(englishIn(read(dialog))).toEqual([]);
		unmount();
		localStorage.clear();
		await visit();
		const form = await pick(user, "Zakat");
		await user.click(
			within(form).getByRole("button", { name: "Zakat pendapatan" }),
		);
		expect(
			within(form).getByRole("link", {
				name: "Halaman Gaji boleh menganggarkannya untuk anda",
			}),
		).toHaveAttribute("href", "/ms/salary");
	});

	// #654: all covered, part of it, the sheet's line, and no salary.
	it("zakat lower PCB covers", async () => {
		const savings = (zakatPaid: "payroll" | "self") =>
			savedLines([
				{
					kind: "otherPayment",
					purpose: "zakat",
					zakatKind: "savings",
					often: "yearly",
					amount: 120_000,
					zakatPaid,
				},
			]);
		const row = () => read(list(PAYMENTS).querySelector('[data-kind="zakat"]'));
		salary(700_000);
		savings("self");
		saveSalaryPaid("payroll");
		const { container, unmount } = await visit();
		expect(englishIn(read(container))).toEqual([]);
		expect(row()).toBe(
			"Zakat Zakat pendapatan · Zakat wang simpanan RM 130.75 lagi sudah ditampung oleh PCB yang lebih rendah RM 100.00",
		);
		const dialog = await openZakat(userEvent.setup());
		expect(read(dialog)).toContain(
			"Dikira sebulan RM 100.00 Ditampung oleh PCB yang lebih rendah RM 130.75 Zakat setahun RM 2,769.00",
		);
		expect(englishIn(read(dialog))).toEqual([]);
		expect(await axe(dialog)).toHaveNoViolations();
		unmount();
		savings("payroll");
		saveSalaryPaid("payroll");
		const second = await visit();
		expect(row()).toBe(
			"Zakat Zakat pendapatan · Zakat wang simpanan RM 230.75 sudah ditampung oleh PCB yang lebih rendah RM 0.00",
		);
		second.unmount();
		localStorage.clear();
		savings("payroll");
		await visit();
		expect(row()).toBe(
			"Zakat Zakat wang simpanan Tambah gaji anda untuk melihat jumlah yang ditampung oleh PCB yang lebih rendah. RM 100.00",
		);
	});

	// #657: next, this month in the row and under the main total, and Salary's once a year.
	it("when zakat is due", async () => {
		const savings = (nextDue: string) => ({
			kind: "otherPayment",
			purpose: "zakat",
			zakatKind: "savings",
			often: "yearly",
			amount: 120_000,
			zakatPaid: "payroll",
			nextDue,
		});
		const note = (name: string) =>
			norm(document.querySelector(`[data-note="${name}"]`)?.textContent ?? "");
		salary(700_000);
		savedLines([savings("2027-02")]);
		saveSalaryPaid({ paid: "self", often: "yearly", nextDue: "2027-03" });
		const { unmount } = await visit();
		expect(note("zakat-due")).toBe(
			"Seterusnya: Zakat wang simpanan, Februari 2027",
		);
		const user = userEvent.setup();
		const dialog = await openZakat(user);
		await user.click(
			within(dialog).getByRole("button", { name: "Zakat pendapatan" }),
		);
		within(dialog).getByRole("radio", { name: "Setiap tahun" });
		expect(read(dialog)).toContain(
			"Jika anda mengikut kalendar Islam, semak bulan ini setiap tahun, kerana tarikhnya lebih awal kira-kira 11 hari.",
		);
		expect(englishIn(read(dialog))).toEqual([]);
		expect(await axe(dialog)).toHaveNoViolations();
		unmount();
		savedLines([savings("2026-12")]);
		saveSalaryPaid({ paid: "self", often: "yearly", nextDue: "2027-03" });
		const second = await visit();
		expect(note("zakat-due")).toBe(
			"Perlu dibayar bulan ini: Zakat wang simpanan, RM 1,200.00",
		);
		expect(note("due-now")).toBe(
			"Perlu dibayar bulan ini: Zakat wang simpanan, RM 1,200.00. Sebahagian atau semuanya ditampung oleh PCB yang lebih rendah.",
		);
		second.unmount();
		savedLines([savings("2026-12")]);
		saveSalaryPaid({ paid: "self", often: "yearly", nextDue: "2026-12" });
		const { container } = await visit();
		expect(note("due-now")).toBe(
			"Perlu dibayar bulan ini: 2 bayaran, berjumlah RM 2,769.00. Sebahagian atau semua zakat ditampung oleh PCB yang lebih rendah.",
		);
		expect(englishIn(read(container))).toEqual([]);
	});

	it("zakat with no kind yet, and none due below the nisab", async () => {
		salary(500_000);
		savedLines([{ kind: "otherPayment", purpose: "zakat", amount: 10_000 }]);
		const { unmount } = await visit();
		const user = userEvent.setup();
		const dialog = await openZakat(user);
		expect(read(within(dialog).getByRole("listitem"))).toContain(
			"Pilih jenis zakat ini",
		);
		await user.click(
			within(within(dialog).getByRole("listitem")).getByRole("button"),
		);
		await user.click(
			within(dialog).getByRole("button", { name: "Zakat emas" }),
		);
		expect(read(dialog)).toContain(
			"Zakat daripada pecahan gaji anda, RM 86.25 sebulan, akan dikira juga.",
		);
		await user.click(
			within(dialog).getByRole("button", { name: "Simpan perubahan" }),
		);
		unmount();
		salary(250_000);
		await visit();
		expect(read(await openZakat(user))).toContain(
			"Zakat pendapatan Tiada zakat, di bawah nisab",
		);
	});
});

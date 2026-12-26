// Pay changes on its Malay address (#578, #579): one test for each state with different words, typed
// here, and no English left on the page.

import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { text } from "#/design-system/test/text";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { englishIn } from "#/site/test/english-in";
import { visit } from "#/site/test/visit";
import * as siteMs from "#/site/wording.ms";
import { clearPayChanges, type Entry } from "./storage";
import {
	button,
	choose,
	dialog,
	earlier,
	later,
	open as openIn,
	refuseWrites,
	unpaid,
} from "./test/page";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearPayChanges();
});

const open = (changes: Parameters<typeof openIn>[0] = [], more = {}) =>
	openIn(changes, { path: "/ms/pay-changes", ...more });
const main = () => text(screen.getByRole("main"));
const allMalay = async () => {
	expect(englishIn(text(document.body))).toEqual([]);
	expect(await axe(document.body)).toHaveNoViolations();
};

describe("Perubahan gaji (#578)", () => {
	it("leads to the Malay Salary page without a salary", async () => {
		await visit("/ms/pay-changes");
		expect(
			screen.getByRole("heading", { name: "Perubahan gaji" }),
		).toBeVisible();
		expect(main()).toContain("Mulakan dengan gaji anda");
		expect(screen.getByRole("link", { name: "Masukkan gaji" })).toHaveAttribute(
			"href",
			"/ms/salary#edit",
		);
		await allMalay();
	});

	it("shows the usual take-home while nothing has changed", async () => {
		await open();
		expect(main()).toContain("Gaji bersih anda setiap bulan");
		expect(main()).toContain("Gaji sama setiap bulan.");
		expect(main()).toContain("Gaji sekarang Sepanjang tahun");
		await allMalay();
	});

	it("shows the changes and the two months side by side", async () => {
		const user = await open([
			earlier(1, 500_000, 4),
			unpaid(2, 5, 6),
			later(3, 700_000, 10),
		]);
		expect(main()).toContain("Gaji bersih anda pada bulan Oktober");
		expect(main()).toMatch(/Lebih RM [\d.,]+ berbanding bulan September/);
		expect(main()).toContain("Gaji terdahulu Januari hingga April, 4 bulan");
		expect(main()).toContain("Tiada gaji Mei hingga Jun, 2 bulan");
		expect(button("Gaji naik, Julai")).toBeVisible();
		const table = screen.getByRole("table", {
			name: "September dan Oktober, bersebelahan",
		});
		expect(
			within(table)
				.getAllByRole("rowheader")
				.map((th) => text(th)),
		).toEqual([
			"Gaji",
			"KWSP",
			"PERKESO",
			"SIP",
			"PCB",
			"Gaji bersih",
			"Masuk ke KWSP dengan majikan",
		]);
		await user.click(button("PCB"));
		expect(main()).toContain(
			"PCB membahagikan cukai setahun kepada setiap bulan.",
		);
		await allMalay();
	});

	it("adds a salary, with the errors beside the fields", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		await user.click(button("Tambah perubahan"));
		expect(
			screen.getByRole("dialog", {
				name: "Apakah yang berubah pada tahun 2026?",
			}),
		).toBeVisible();
		await allMalay();
		await user.click(dialog().getByRole("button", { name: /akan berubah/ }));
		await user.click(dialog().getByRole("button", { name: "Tambah" }));
		const said = () => text(screen.getByRole("dialog"));
		expect(said()).toContain("Sila masukkan gaji");
		expect(said()).toContain("Sila pilih bulan");
		await choose(user, "Bulan pertama", "Mei");
		expect(said()).toContain("Gaji terdahulu anda berakhir pada bulan Jun.");
		await choose(user, "Bulan pertama", "Januari 2027 atau kemudian");
		expect(
			dialog().getByRole("link", { name: "halaman Gaji" }),
		).toHaveAttribute("href", "/ms/salary#edit");
		await allMalay();
	});

	it("warns about a salary below the minimum wage (#596)", async () => {
		await open([earlier(1, 150_000, 6)]);
		expect(main()).toContain(
			"Di bawah gaji minimum, iaitu RM 1,700.00 sebulan",
		);
		expect(main()).toContain(
			"Gaji minimum ialah kadar untuk kerja sepenuh masa",
		);
		await allMalay();
	});

	it("adds months without pay, with the errors beside the fields (#593)", async () => {
		const user = await open([unpaid(1, 5, 6)]);
		expect(main()).toContain("Gaji di halaman Gaji Januari hingga April");
		expect(button("Gaji bermula, Julai")).toBeVisible();
		await user.click(button("Edit tiada gaji, Mei hingga Jun"));
		await user.click(
			dialog().getByRole("button", { name: "Buang perubahan ini" }),
		);
		const said = () => text(screen.getByRole("dialog"));
		expect(said()).toContain("Buang bulan tanpa gaji, Mei hingga Jun?");
		await allMalay();
		await user.keyboard("{Escape}");
		await user.click(button("Tambah perubahan"));
		await user.click(dialog().getByRole("button", { name: /^Bulan tanpa/ }));
		expect(said()).toContain("gaji anda dikira seperti biasa.");
		await user.click(dialog().getByRole("button", { name: "Tambah" }));
		expect(said()).toContain("Sila pilih bulan");
		await choose(user, "Bulan pertama", "Mei");
		await choose(user, "Bulan terakhir", "Julai");
		expect(said()).toContain("Anda sudah menambah bulan tanpa gaji");
		await allMalay();
		await user.keyboard("{Escape}");
		await user.click(button("Tambah perubahan"));
		await user.click(dialog().getByRole("button", { name: /akan berubah/ }));
		await user.type(dialog().getByRole("textbox"), "0");
		expect(said()).toContain("RM0 dikira sebagai bulan tanpa gaji.");
		await allMalay();
	});

	it("asks before it removes or resets, and says when nothing is kept", async () => {
		const user = await open([earlier(1, 500_000, 6)]);
		refuseWrites();
		await user.click(button("Edit gaji terdahulu, Januari hingga Jun"));
		await user.click(dialog().getByRole("button", { name: "Buang gaji ini" }));
		expect(text(screen.getByRole("dialog"))).toContain(
			"Buang RM 5,000.00, Januari hingga Jun?",
		);
		await user.click(dialog().getByRole("button", { name: "Kekalkan" }));
		await user.click(
			dialog().getByRole("button", { name: "Simpan perubahan" }),
		);
		expect(main()).toContain("Pelayar ini tidak menyimpan butiran");
		await user.click(button("Kosongkan perubahan"));
		expect(main()).toContain("Buang semua perubahan yang anda tambah");
		await allMalay();
	});

	it("shows another employer, other pay and Form TP3 (#580 to #582)", async () => {
		const user = await open(
			[
				{ ...earlier(1, 500_000, 6), moved: true } as Entry,
				{ type: "start", id: 2, item: 1, kind: "travel", from: 7 },
				{ type: "once", id: 3, kind: "bonus", amount: 600_000, month: 12 },
			],
			{
				otherPay: [
					{ id: 1, kind: "travel", amount: 120_000, epf: false, taxed: false },
					{ id: 2, kind: "overtime", amount: 30_000 },
				],
			},
		);
		expect(main()).toContain(
			"Julai hingga Disember. Jumlahnya di halaman Gaji.",
		);
		expect(main()).toContain("jadi RM 1,200.00 dikenakan cukai");
		expect(
			button("Majikan baharu, elaun perjalanan bermula, Julai"),
		).toBeVisible();
		expect(
			screen.getByRole("table", { name: "Dengan dan tanpa Borang TP3" }),
		).toBeVisible();
		await user.click(button("Edit gaji terdahulu, Januari hingga Jun"));
		expect(text(screen.getByRole("dialog"))).toContain(
			"Antara elaun ini, yang mana anda terima juga di sana?",
		);
		await allMalay();
		await user.keyboard("{Escape}");
		await user.click(button(/^Edit bonus, Disember/));
		expect(text(screen.getByRole("dialog"))).toContain(
			"PERKESO dan SIP tidak dipotong daripada bonus.",
		);
		await allMalay();
	});
});

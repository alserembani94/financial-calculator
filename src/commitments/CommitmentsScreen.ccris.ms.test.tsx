// Commitments in Malay: what lenders can see in CCRIS (#226), and the links to learn more (#227).

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import { stubResizableWidth } from "#/design-system/test/width";
import {
	NAMED_BUREAUS_AND_LENDERS,
	recordState,
	TELLS_THE_PERSON,
} from "#/guides/test/names";
import { englishIn } from "#/site/test/english-in";
import {
	freshCommitments,
	LOANS,
	PAYMENTS,
	savedLines,
	savedSalary,
	visit,
} from "./test/commitments-screen.ms";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

// #226 in Malay: the tags, the phone's summary line and guarantor card, the laptop's card, and the
// "Apa itu CCRIS?" explainer as a sheet and inline, every word from copy §7 and §7.1 (the Ya/Tidak
// answers drafts), and no English.
describe("Commitments in Malay: CCRIS (#226)", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});
	const CARD = "Apa yang pemberi pinjaman boleh lihat dalam CCRIS";
	const QUESTION = "Adakah anda penjamin pinjaman orang lain?";
	const GUARANTEED =
		"Pinjaman yang anda jamin juga tersenarai dalam laporan CCRIS anda, walaupun anda tidak membayarnya. Ia tidak dikira di sini.";
	const EXPLAINER = [
		"CCRIS (Sistem Maklumat Rujukan Kredit Pusat) ialah rekod Bank Negara Malaysia tentang pinjaman dan kredit yang diambil daripada bank dan beberapa pemberi pinjaman lain. Bagi setiap satu, rekod ini menyimpan jumlah pinjaman, baki yang belum dibayar, dan sama ada setiap bayaran bulanan dalam 12 bulan lepas dibuat tepat pada masanya.",
		"Ia hanya rekod, bukan senarai hitam dan bukan skor. CCRIS tidak meluluskan atau menolak sesiapa. Setiap pemberi pinjaman membuat keputusan sendiri.",
		"Pemberi pinjaman menyemaknya apabila seseorang memohon pinjaman atau kad kredit.",
		"Sesiapa sahaja boleh melihat laporan sendiri secara percuma di eCCRIS, laman web Bank Negara Malaysia.",
		"Maklumat yang salah dibetulkan oleh pemberi pinjaman yang melaporkannya.",
		"Petawang tidak pernah melihat laporan anda. Petawang hanya menunjukkan jenis pinjaman yang biasanya tersenarai di situ.",
	];
	const LINES = [
		{ kind: "car", amount: 70_670, name: "Myvi" },
		{ kind: "ptptn", amount: 17_813 },
		{ kind: "card", amount: 300_000 },
		{ kind: "bnpl", amount: 12_000 },
		{ kind: "otherLoan", amount: 20_000, lender: "cooperative" },
		{ kind: "rent", amount: 90_000 },
		{ kind: "insurance", amount: 10_000 },
	];
	const list = (name: string) => screen.getByRole("region", { name });
	const tagsIn = (name: string) =>
		within(list(name))
			.queryAllByRole("listitem")
			.map(
				(row) =>
					row.querySelector("[data-ccris-tag] button")?.textContent ?? null,
			);

	it("phones: the tags with their lines, the summary line, the guarantor card, in Malay", async () => {
		savedSalary();
		savedLines(LINES);
		const { container } = await visit();
		expect(tagsIn(LOANS)).toEqual([
			"Tersenarai dalam CCRIS",
			"Tersenarai dalam CCRIS",
			"Tersenarai dalam CCRIS",
			"Mungkin tiada dalam CCRIS",
			"Bergantung pada pemberi pinjaman",
		]);
		expect(tagsIn(PAYMENTS)).toEqual([null, null]);
		const user = userEvent.setup();
		const tags = within(list(LOANS)).getAllByRole("button", {
			expanded: false,
			name: /CCRIS|pemberi pinjaman/,
		});
		for (const tag of [tags[0], tags[3], tags[4]]) await user.click(tag);
		const opened = (tag: HTMLElement) =>
			read(document.getElementById(tag.getAttribute("aria-controls") ?? ""));
		expect(opened(tags[0])).toBe(
			"Pemberi pinjaman yang menyertai CCRIS melaporkan jenis pinjaman ini, bersama rekod bayaran 12 bulan. Apa itu CCRIS?",
		);
		expect(opened(tags[3])).toBe(
			"Pelan daripada bank dilaporkan. Penyedia lain mungkin melapor kepada biro kredit swasta sahaja. Apa itu CCRIS?",
		);
		expect(opened(tags[4])).toBe(
			"Sesetengah pinjaman koperasi tersenarai dalam CCRIS, bergantung pada siapa yang membiayainya. Pinjaman daripada keluarga tidak tersenarai. Apa itu CCRIS?",
		);
		const summary = document.getElementById(
			"commitment-ccris-summary",
		) as HTMLElement;
		expect(list(LOANS).contains(summary)).toBe(true);
		expect(read(summary)).toBe(
			"3 daripada 5 pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS, bersama rekod bayaran 12 bulan lepas. Semak secara percuma di eCCRIS. (dibuka dalam tab baharu) Apa itu CCRIS?",
		);
		expect(
			within(summary).getByRole("link", { name: /^Semak secara percuma/ }),
		).toHaveAttribute("href", "https://eccris.bnm.gov.my/eccris/");
		const group = screen.getByRole("radiogroup", { name: QUESTION });
		expect(
			within(group)
				.getAllByRole("radio")
				.map((radio) => radio.closest("label")?.textContent),
		).toEqual(["Ya", "Tidak"]);
		await user.click(within(group).getByRole("radio", { name: "Ya" }));
		expect(screen.getByText(GUARANTEED)).toBeInTheDocument();
		expect(screen.queryByRole("region", { name: CARD })).toBeNull();
		const page = read(container);
		expect(englishIn(page)).toEqual([]);
		expect(recordState(page)).toEqual([]);
		expect(page).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("phones: Apa itu CCRIS? as a sheet, focus in it and back on Tutup, and Baca panduan penuh to /ms/ccris", async () => {
		savedLines(LINES);
		await visit();
		const user = userEvent.setup();
		const open = within(
			document.getElementById("commitment-ccris-summary") as HTMLElement,
		).getByRole("button", { name: "Apa itu CCRIS?" });
		await user.click(open);
		const dialog = await screen.findByRole("dialog", {
			name: "Apa itu CCRIS?",
		});
		await waitFor(() =>
			expect(dialog.contains(document.activeElement)).toBe(true),
		);
		expect(within(dialog).getByText(EXPLAINER[0])).toBeInTheDocument();
		expect(
			within(dialog)
				.getAllByRole("listitem")
				.map((item) => item.textContent),
		).toEqual(EXPLAINER.slice(1));
		expect(
			within(dialog).getByRole("link", { name: "Baca panduan penuh" }),
		).toHaveAttribute("href", "/ms/ccris");
		expect(englishIn(read(dialog))).toEqual([]);
		expect(recordState(read(dialog))).toEqual([]);
		expect(await axe(dialog)).toHaveNoViolations();
		const closes = within(dialog).getAllByRole("button", { name: "Tutup" });
		await user.click(closes[closes.length - 1]);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(open));
	});

	it("laptops: Apa yang pemberi pinjaman boleh lihat dalam CCRIS, grouped by kind, with the explainer inline", async () => {
		stubResizableWidth(true);
		savedSalary();
		savedLines(LINES);
		const { container } = await visit();
		const card = list(CARD);
		expect(read(card)).toBe(
			[
				CARD,
				"Mengikut jenis pinjaman. Petawang tidak melihat laporan anda.",
				"Apa itu CCRIS?",
				"Tersenarai dalam CCRIS, bersama rekod bayaran 12 bulan",
				"Pinjaman kereta atau motosikal (Myvi)\u00a0· PTPTN atau pinjaman pendidikan\u00a0· Kad kredit",
				"Mungkin tiada",
				"Beli sekarang, bayar kemudian",
				"Pelan daripada bank dilaporkan. Penyedia lain mungkin melapor kepada biro kredit swasta sahaja.",
				"Bergantung pada pemberi pinjaman",
				"Pinjaman lain",
				"Sesetengah pinjaman koperasi tersenarai dalam CCRIS, bergantung pada siapa yang membiayainya. Pinjaman daripada keluarga tidak tersenarai.",
				"Bukan sebahagian daripada CCRIS",
				"Sewa\u00a0· Insurans atau takaful",
				"Sewa, insurans dan bayaran lain bukan pinjaman.",
				"Semak laporan anda secara percuma di eCCRIS (dibuka dalam tab baharu)",
				QUESTION,
				"Ya Tidak",
			]
				.join(" ")
				.replace(/\s+/g, " "),
		);
		expect(document.getElementById("commitment-ccris-summary")).toBeNull();
		const user = userEvent.setup();
		const open = within(card).getByRole("button", { name: "Apa itu CCRIS?" });
		await user.click(open);
		const inline = within(card).getByRole("region", { name: "Apa itu CCRIS?" });
		await waitFor(() =>
			expect(document.activeElement).toBe(
				within(inline).getByRole("heading", { name: "Apa itu CCRIS?" }),
			),
		);
		expect(
			within(inline).getByRole("link", { name: "Baca panduan penuh" }),
		).toHaveAttribute("href", "/ms/ccris");
		await user.click(within(card).getByRole("radio", { name: "Ya" }));
		expect(within(card).getByText(GUARANTEED)).toBeInTheDocument();
		const page = read(container);
		expect(englishIn(page)).toEqual([]);
		expect(recordState(page)).toEqual([]);
		expect(page).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		expect(await axe(container)).toHaveNoViolations();
		await user.click(within(inline).getByRole("button", { name: "Tutup" }));
		await waitFor(() => expect(document.activeElement).toBe(open));
	});
});

describe("Commitments in Malay: where to learn more (#227)", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});
	const TITLE = "Ketahui lebih lanjut";
	const learnMore = () => screen.getByRole("region", { name: TITLE });
	const NEW_TAB = "(dibuka dalam tab baharu)";
	/**
	 * Each body's Malay page where it has one (AKPK's /ms, PIDM's /my, BNM's /bm); PIDM's lists
	 * English articles, so it says so. eCCRIS and FMOS as BNM links them, in both languages.
	 */
	const LINKS = [
		[
			"AKPK, yang ditubuhkan oleh Bank Negara Malaysia, menyediakan khidmat kaunseling percuma tentang pengurusan wang dan hutang.",
			"https://www.akpk.org.my/ms",
		],
		[
			"eCCRIS, daripada Bank Negara Malaysia, memaparkan laporan CCRIS anda secara percuma.",
			"https://eccris.bnm.gov.my/eccris/",
		],
		[
			"Halaman celik kewangan PIDM (dalam bahasa Inggeris) menerangkan pinjaman, kad kredit dan DSR.",
			"https://www.pidm.gov.my/my/finlit/manage-your-financial-commitments",
		],
		[
			"BNMLINK menerima pertanyaan dan aduan tentang bank dan penyedia perkhidmatan kewangan lain.",
			"https://www.bnm.gov.my/bm/hubungi-kami/pertanyaan-atau-aduan/",
		],
		[
			"Perkhidmatan Ombudsman Pasaran Kewangan (FMOS) menyelesaikan pertikaian dengan bank dan syarikat insurans secara percuma.",
			"https://www.fmos.org.my/",
		],
	];
	const CHECKED = "Pautan disemak 11 Disember 2026.";
	const expectCard = () => {
		const card = learnMore();
		expect(
			within(card).getByRole("heading", { level: 2, name: TITLE }),
		).toBeInTheDocument();
		expect(
			within(card)
				.getAllByRole("link")
				.map((link) => [
					norm(link.textContent ?? ""),
					link.getAttribute("href"),
					link.getAttribute("target"),
					link.getAttribute("rel"),
				]),
		).toEqual(
			LINKS.map(([text, href]) => [
				`${text} ${NEW_TAB}`,
				href,
				"_blank",
				"noreferrer",
			]),
		);
		expect(read(card)).toBe(
			[TITLE, ...LINKS.map(([text]) => `${text} ${NEW_TAB}`), CHECKED].join(
				" ",
			),
		);
		// Never "anda patut", "anda perlu" or the like (brand.md, Malay voice).
		expect(read(card)).not.toMatch(TELLS_THE_PERSON);
		return card;
	};
	const follows = (a: Element, b: Element) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s: before only the line to Tax relief, with no English left",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			savedSalary();
			savedLines([
				{ kind: "car", amount: 70_670, name: "Myvi" },
				{ kind: "ptptn", amount: 17_813 },
				{ kind: "rent", amount: 90_000 },
			]);
			const { container } = await visit();
			const card = expectCard();
			const foot = screen.getByRole("main").lastElementChild as HTMLElement;
			expect(follows(card, foot)).toBe(true);
			expect(
				within(foot).getByRole("link", { name: "Pelepasan cukai" }),
			).toHaveAttribute("href", "/ms/tax-relief");
			expect(englishIn(read(container))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each([
		["a phone", false],
		["a laptop", true],
	])("on %s with no salary and no lines: still shown", async (_, wide) => {
		if (wide) stubResizableWidth(true);
		const { container } = await visit();
		const card = expectCard();
		expect(
			follows(
				screen.getByRole("region", {
					name: "Masukkan gaji untuk membandingkan",
				}),
				card,
			),
		).toBe(true);
		expect(englishIn(read(container))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		[
			"DSR above 60% and NDI under RM 1,000",
			170_000,
			[{ kind: "house", amount: 150_000 }],
		],
		[
			"NDI under RM 1,000 alone",
			170_000,
			[{ kind: "personal", amount: 60_000 }],
		],
		["no loans", 500_000, [{ kind: "rent", amount: 90_000 }]],
		["lines and no salary", null, [{ kind: "car", amount: 70_670 }]],
	] as const)(
		"is the same card whatever the signals: %s",
		async (_, salary, lines) => {
			if (salary !== null) savedSalary(salary);
			savedLines([...lines]);
			await visit();
			expectCard();
		},
	);

	it("no link carries what the person entered", async () => {
		savedSalary(612_345);
		savedLines([
			{ kind: "car", amount: 70_671, name: "Myvi Kuning" },
			{ kind: "rent", amount: 91_234, name: "Bilik Setapak" },
		]);
		const { container } = await visit();
		for (const link of within(learnMore()).getAllByRole("link")) {
			const href = link.getAttribute("href") ?? "";
			const url = new URL(href);
			expect([url.search, url.hash]).toEqual(["", ""]);
			expect(href).not.toMatch(/Myvi|Kuning|Bilik|Setapak|6123|707|912/i);
		}
		// Every link out of Petawang on the page is as plain.
		const external = container.querySelectorAll("a[href^='http']");
		expect(external.length).toBeGreaterThan(0);
		for (const link of external)
			expect(link.getAttribute("href")).not.toMatch(
				/Myvi|Kuning|Bilik|Setapak|612345/i,
			);
	});
});

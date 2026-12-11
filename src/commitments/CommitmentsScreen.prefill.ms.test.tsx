// Commitments from a prefilled link in Malay (#229): the Malay twin of
// CommitmentsScreen.prefill.test.tsx. The band's commitment lines are copy §13's Malay, the rest
// the band's own (#180); every word is typed here, never imported, so a change of wording fails.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { clearCommitments, commitmentsStorageKey } from "./storage";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	clearCommitments();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const part of copy.querySelectorAll(
		"span, p, li, div, h1, h2, h3, label, button, a",
	))
		part.append(" ");
	return norm(copy.textContent ?? "").replaceAll("⁠", "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

/** PIDM's English title, quoted as it is on the Malay DSR card (CommitmentsScreen.ms.test). */
const QUOTED_IN_ENGLISH = new Set(["commitments.DSR.sources.pidm"]);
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

const savedSalary = () =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-05",
		}),
	);
const savedLines = () =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: [
				{
					id: 1,
					kind: "car",
					amount: 70_670,
					name: "Myvi",
					enteredIn: "2026-11",
				},
			],
		}),
	);
const stored = () =>
	JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
		lines: { kind: string; amount: number; name: string }[];
	} | null;

const TITLE = "Butiran ini daripada pautan";
const LINE_COMMITMENTS =
	"Halaman ini menunjukkan komitmen daripada pautan. Komitmen ini belum disimpan.";
const REPLACE_NOTE =
	"Menyimpan akan menggantikan seluruh senarai komitmen anda.";
const UNUSABLE = "Sebahagian nilai dalam pautan tidak dapat digunakan.";

const band = () => screen.queryByRole("region", { name: TITLE });
const bandText = () =>
	[...(band()?.querySelectorAll("h2, p, button, a") ?? [])].map((node) =>
		norm(node.textContent ?? "").replaceAll("⁠", ""),
	);
const rows = (name: string) => {
	const region = screen.queryByRole("region", { name });
	if (!region) return [];
	return within(region)
		.queryAllByRole("listitem")
		.map((row) => {
			const copy = row.cloneNode(true) as Element;
			for (const tag of copy.querySelectorAll("[data-ccris-tag]")) tag.remove();
			return read(copy);
		});
};

describe("Commitments from a prefilled link, in Malay (#229)", () => {
	it("a /ms/ link: the lines named by their kind in Malay, the band in Malay, no English, and axe", async () => {
		savedSalary();
		const { container, router } = await visit(
			"/ms/commitments#loan=house:1819.40&pay=insurance:100",
		);
		expect(bandText()).toEqual([
			TITLE,
			LINE_COMMITMENTS,
			"Simpan sebagai butiran saya",
			"Buang",
		]);
		expect(rows("Pinjaman dan kredit")).toEqual(["Pinjaman rumah RM 1,819.40"]);
		expect(rows("Bayaran bulanan lain")).toEqual([
			"Insurans atau takaful RM 100.00",
		]);
		expect(
			screen.getByText(
				"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji yang anda simpan.",
			),
		).toBeInTheDocument();
		expect(screen.queryByText("Disimpan pada peranti ini.")).toBeNull();
		await waitFor(() => expect(router.state.location.hash).toBe(""));
		expect(router.state.location.pathname).toBe("/ms/commitments");
		const page = read(container);
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("a salary in the link: the rules line says so, in Malay", async () => {
		await visit("/ms/commitments#gross=8000&age=40&loan=car:500");
		expect(
			screen.getByText(
				"Gaji bersih menggunakan peraturan tahun 2026, daripada gaji dalam pautan.",
			),
		).toBeInTheDocument();
	});

	it("Replace: the note, the button, and the whole list swapped", async () => {
		savedLines();
		const { container } = await visit("/ms/commitments#bnpl=89");
		expect(bandText()).toEqual([
			TITLE,
			LINE_COMMITMENTS,
			REPLACE_NOTE,
			"Gantikan butiran saya",
			"Buang",
		]);
		const page = read(container);
		expect(ENGLISH.filter((words) => page.includes(words))).toEqual([]);
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Gantikan butiran saya" }));
		await screen.findByText("Disimpan sebagai butiran anda pada peranti ini");
		expect(
			stored()?.lines.map(({ kind, amount, name }) => [kind, amount, name]),
		).toEqual([["bnpl", 8_900, ""]]);
	});

	it("Discard: the saved list as it was, in Malay", async () => {
		savedLines();
		await visit("/ms/commitments#bnpl=89");
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Buang" }));
		await screen.findByText("Butiran daripada pautan dibuang.");
		expect(
			screen.getByText("Butiran yang disimpan dipaparkan."),
		).toBeInTheDocument();
		expect(rows("Pinjaman dan kredit")).toEqual([
			expect.stringMatching(/^Myvi .*RM 706\.70$/),
		]);
	});

	it("over 20 lines: the first 20 and the usual note, in Malay", async () => {
		const many = Array.from({ length: 21 }, (_, i) => `card=${i + 1}`);
		await visit(`/ms/commitments#${many.join("&")}`);
		expect(bandText()).toContain(UNUSABLE);
		expect(rows("Pinjaman dan kredit")).toHaveLength(20);
	});
});

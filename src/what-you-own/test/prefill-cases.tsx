// Tests only (#320): What you own from a prefilled link, in one language: the band, Save, Replace
// (which also takes the Simulator's include boxes back on), Discard, edits that stay unsaved, the
// usual note, a link's gold as one value, and the form hashes that are never links.
// WhatYouOwnScreen.prefill.test.tsx runs it in English and WhatYouOwnScreen.prefill.ms.test.tsx in
// Malay, with every expected word typed from the copy (§30's drafts), never imported.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { clearCommitments } from "#/commitments/storage";
import { dropUnsaved, readUnsaved, unsavedStorageKey } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { simulatorStorageKey } from "#/simulator/storage";
import { inEnglish } from "#/site/test/in-english";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

export interface PrefillWords {
	/** The page's address: "/what-you-own" or "/ms/what-you-own". */
	path: string;
	heading: string;
	title: string;
	lineOwn: string;
	lineNew: string;
	replaceOwn: string;
	/** The list line when the link leaves EPF as saved (PM320-2), and EPF's line (PM320-1). */
	replaceOwnButEpf: string;
	replaceEpf: string;
	unusable: string;
	save: string;
	replace: string;
	discard: string;
	saved: string;
	discarded: string;
	showingSaved: string;
	/** The hero's label. */
	hero: string;
	/** The names the list gives a bank account, an ASNB unit trust and gold. */
	bank: string;
	asnb: string;
	gold: string;
	/** "Edit {name}, {value}". */
	editLabel: (name: string, value: string) => string;
	removeLabel: (name: string, value: string) => string;
	remove: string;
	/** The form's value field, and its Save. */
	value: string;
	formSave: string;
	/** The EPF form's first field (Akaun Persaraan). */
	persaraan: string;
	/** Salary's band line on a page that doesn't show What you own, and its link. */
	seeOwn: string;
	salaryPath: string;
	mapPath: string;
	simulatorPath: string;
	/** The Simulator's line while a link's list shows, and its link to What you own (§30). */
	simulatorLine: string;
	simulatorLink: string;
	/** English left on the page, for the Malay run; none for the English one. */
	english: string[];
}

const norm = (value: string) => value.replace(/\s+/g, " ").trim();

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

const SALARY = {
	salary: 500_000,
	age: 30,
	status: "single",
	children: 0,
	skbbk: true,
	zakat: false,
	wifeDeduction: false,
	savedOn: "2026-06-05",
};
const bank = (id: number, value: number, name = "") => ({
	id,
	kind: "bank",
	name,
	asAt: "2026-12",
	value,
});
const savedOwn = (items: Record<string, unknown>[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 5, items }),
	);
const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		items: Record<string, unknown>[];
	} | null;

export function prefillCases(w: PrefillWords) {
	const behaviour = inEnglish(w.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-14T09:00:00"));
		localStorage.setItem(salaryStorageKey, JSON.stringify(SALARY));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearCommitments();
		clearWhatYouOwn();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	const band = () => screen.queryByRole("region", { name: w.title });
	const bandLines = () =>
		[...(band()?.querySelectorAll("h2, p, button, :not(p) > a") ?? [])].map(
			(node) => norm(node.textContent ?? "").replaceAll("⁠", ""),
		);
	const net = () =>
		Number(
			document
				.querySelector('[data-figure="net-worth"]')
				?.getAttribute("data-sen"),
		);
	// Names compared with spaces as typed: the page's figures keep a no-break space after "RM".
	const button = (name: string) =>
		screen.queryByRole("button", {
			name: (accessible) => norm(accessible) === name,
		});
	const RM = (text: string) => text.replace(/\s/g, " ");

	describe(`What you own from a prefilled link (#320): ${w.path}`, () => {
		it("a link of items shows them unsaved, in place of nothing saved, with the band", async () => {
			const { container, router } = await visit(
				`${w.path}#own=bank:5000&own=asnb:12000.50`,
			);
			expect(bandLines()).toEqual([w.title, w.lineOwn, w.save, w.discard]);
			expect(net()).toBe(1_700_050);
			expect(button(w.editLabel(w.asnb, "RM 12,000.50"))).toBeInTheDocument();
			// Read and cleared from the address; nothing saved.
			expect(router.history.location.hash).toBe("");
			expect(kept()).toBeNull();
			for (const words of w.english)
				expect(norm(container.textContent ?? "")).not.toContain(words);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("Save keeps the items under new ids, and says so", async () => {
			await visit(`${w.path}#own=bank:5000&own=gold:8500`);
			await userEvent.setup().click(button(w.save) as HTMLElement);
			await waitFor(() =>
				expect(norm(document.activeElement?.textContent ?? "")).toBe(w.saved),
			);
			expect(kept()?.items).toEqual([
				bank(1, 500_000),
				{ id: 2, kind: "gold", name: "", asAt: "2026-12", value: 850_000 },
			]);
			expect(sessionStorage.getItem(unsavedStorageKey)).toBeNull();
			expect(net()).toBe(1_350_000);
		});

		behaviour(
			"a bank account at RM 0 from a link is listed, counted as 0, and kept by Save (#450)",
			async () => {
				await visit(`${w.path}#own=bank:0&own=gold:8500`);
				expect(button(w.editLabel(w.bank, "RM 0.00"))).toBeInTheDocument();
				expect(net()).toBe(850_000);
				await userEvent.setup().click(button(w.save) as HTMLElement);
				await waitFor(() =>
					expect(norm(document.activeElement?.textContent ?? "")).toBe(w.saved),
				);
				expect(kept()?.items).toEqual([
					bank(1, 0),
					{ id: 2, kind: "gold", name: "", asAt: "2026-12", value: 850_000 },
				]);
			},
		);

		it("Replace swaps the whole saved list, and takes the Simulator's include boxes back on", async () => {
			savedOwn([bank(1, 100, "Old"), bank(3, 200)]);
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({ version: 2, off: [3] }),
			);
			await visit(`${w.path}#own=bank:5000`);
			// No EPF key: EPF stays as saved, and the line says so (PM320-2).
			expect(bandLines()).toEqual([
				w.title,
				w.lineOwn,
				w.replaceOwnButEpf,
				w.replace,
				w.discard,
			]);
			// The saved list doesn't show while the link's does.
			expect(net()).toBe(500_000);
			await userEvent.setup().click(button(w.replace) as HTMLElement);
			expect(kept()?.items).toEqual([bank(4, 500_000)]);
			expect(
				JSON.parse(localStorage.getItem(simulatorStorageKey) ?? "{}"),
			).not.toHaveProperty("off");
		});

		it("Discard shows the saved list again, unchanged", async () => {
			savedOwn([bank(1, 100)]);
			await visit(`${w.path}#own=bank:5000`);
			await userEvent.setup().click(button(w.discard) as HTMLElement);
			await waitFor(() =>
				expect(norm(document.activeElement?.textContent ?? "")).toBe(
					`${w.discarded}${w.showingSaved}`,
				),
			);
			expect(net()).toBe(100);
			expect(kept()?.items).toEqual([bank(1, 100)]);
			expect(band()).toBeNull();
		});

		behaviour(
			"edits stay unsaved: a link's entry removed is gone from the page, not from what's saved",
			async () => {
				savedOwn([bank(1, 100)]);
				await visit(`${w.path}#own=bank:5000&own=asnb:20`);
				const user = userEvent.setup();
				await user.click(
					button(w.editLabel(w.bank, "RM 5,000.00")) as HTMLElement,
				);
				const dialog = await screen.findByRole("dialog");
				await user.click(
					within(dialog).getByRole("button", {
						name: (accessible) =>
							norm(accessible) === w.removeLabel(w.bank, "RM 5,000.00"),
					}),
				);
				await user.click(
					within(dialog)
						.getAllByRole("button", { name: w.remove })
						.at(-1) as HTMLElement,
				);
				await waitFor(() => expect(net()).toBe(2_000));
				expect(kept()?.items).toEqual([bank(1, 100)]);
				expect(band()).not.toBeNull();
			},
		);

		behaviour(
			"gold from a link is one value: its form keeps the value, not units and a price",
			async () => {
				await visit(`${w.path}#own=gold:8500`);
				const user = userEvent.setup();
				await user.click(
					button(w.editLabel(w.gold, "RM 8,500.00")) as HTMLElement,
				);
				const dialog = await screen.findByRole("dialog");
				const field = within(dialog).getByRole("textbox", {
					name: (accessible) => norm(accessible).startsWith(w.value),
				});
				expect(RM((field as HTMLInputElement).value)).toBe("RM 8,500.00");
			},
		);

		it("values it can't use are left out with the usual note", async () => {
			await visit(`${w.path}#own=crypto:500&own=bank:5000`);
			expect(bandLines()).toEqual([
				w.title,
				w.lineOwn,
				w.unusable,
				w.save,
				w.discard,
			]);
			expect(net()).toBe(500_000);
		});

		behaviour.each(["#edit-epf", "#edit-1"])(
			"%s opens a form, and is never read or cleared as a link",
			async (hash) => {
				savedOwn([bank(1, 100)]);
				await visit(`${w.path}${hash}`);
				expect(await screen.findByRole("dialog")).toBeInTheDocument();
				expect(band()).toBeNull();
				expect(sessionStorage.getItem(unsavedStorageKey)).toBeNull();
			},
		);

		it("EPF keys show in EPF's row, unsaved; Save writes the one shared value", async () => {
			await visit(`${w.path}#epf=45000&epfs=1000&epff=500`);
			expect(net()).toBe(4_650_000);
			expect(kept()).toBeNull();
			await userEvent.setup().click(button(w.save) as HTMLElement);
			expect(kept()?.items).toMatchObject([
				{
					kind: "epf",
					epf: { persaraan: 4_500_000, sejahtera: 100_000, fleksibel: 50_000 },
				},
			]);
			// Written through to Salary's record (#311).
			expect(
				JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}").savingsNow,
			).toMatchObject({ amount: 4_500_000 });
		});

		behaviour(
			"Your map's Net worth tile counts the link's list, and its band doesn't link away",
			async () => {
				savedOwn([bank(1, 100)]);
				await visit(`${w.mapPath}#own=bank:5000&own=gold:1`);
				expect(net()).toBe(500_100);
				expect(bandLines()).toEqual([
					w.title,
					w.lineOwn,
					w.replaceOwnButEpf,
					w.replace,
					w.discard,
				]);
			},
		);

		it("the Simulator uses the link's list while it's unsaved, and says so", async () => {
			const view = await visit(`${w.path}#own=bank:5000`);
			view.unmount();
			await visit(w.simulatorPath);
			const line = document.querySelector('[data-note="from-link"]');
			expect(norm(line?.textContent ?? "")).toBe(
				`${w.simulatorLine} ${w.simulatorLink}`,
			);
			expect(
				screen.getByRole("link", { name: w.simulatorLink }),
			).toHaveAttribute("href", w.path);
		});

		it("on a page that doesn't show What you own, the band links there", async () => {
			await visit(`${w.salaryPath}#own=bank:5000`);
			expect(bandLines()).toEqual([
				w.title,
				w.lineOwn,
				w.seeOwn,
				w.save,
				w.discard,
			]);
			expect(screen.getByRole("link", { name: w.seeOwn })).toHaveAttribute(
				"href",
				w.path,
			);
		});

		it("says when saving replaces the saved EPF accounts, and the whole list when the link gives EPF too (PM320-1, PM320-2)", async () => {
			const epf = {
				id: 1,
				kind: "epf",
				name: "",
				asAt: "2026-11",
				epf: { persaraan: 100, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-11-02",
			};
			savedOwn([epf]);
			const first = await visit(`${w.path}#epfs=5000`);
			expect(bandLines()).toEqual([
				w.title,
				w.lineOwn,
				w.replaceEpf,
				w.replace,
				w.discard,
			]);
			first.unmount();
			savedOwn([epf, bank(2, 200)]);
			await visit(`${w.path}#own=bank:1&epf=500`);
			expect(bandLines()).toEqual([
				w.title,
				w.lineOwn,
				w.replaceOwn,
				w.replaceEpf,
				w.replace,
				w.discard,
			]);
		});

		behaviour(
			"an entry edited while unsaved stays one entry, apart from the link's new EPF (QA320-1)",
			async () => {
				await visit(`${w.path}#own=asnb:12000&epf=85000`);
				const user = userEvent.setup();
				await user.click(
					button(w.editLabel(w.asnb, "RM 12,000.00")) as HTMLElement,
				);
				const dialog = await screen.findByRole("dialog");
				const field = within(dialog).getByRole("textbox", {
					name: (accessible) => norm(accessible).startsWith(w.value),
				});
				await user.clear(field);
				await user.type(field, "15000");
				await user.click(
					within(dialog).getByRole("button", {
						name: (accessible) => norm(accessible) === w.formSave,
					}),
				);
				await waitFor(() => expect(net()).toBe(1_500_000 + 8_500_000));
				const own = readUnsaved()?.own;
				expect(own?.items).toEqual([
					{ id: 1, kind: "asnb", name: "", asAt: "2026-12", value: 1_500_000 },
				]);
				expect(own?.epf).toMatchObject({ id: 2, kind: "epf" });
				expect(kept()).toBeNull();
			},
		);

		behaviour(
			"a link of Salary's keys with epf and an age says nothing of What you own on Salary or the Simulator (#320)",
			async () => {
				localStorage.removeItem(salaryStorageKey);
				savedOwn([
					{
						id: 1,
						kind: "epf",
						name: "",
						asAt: "2026-11",
						epf: { persaraan: 100, sejahtera: 0, fleksibel: 0 },
						enteredOn: "2026-11-02",
					},
				]);
				const view = await visit(`${w.salaryPath}#gross=8000&age=30&epf=85000`);
				// As before #320: no link to What you own, and Save, with no saved details to replace.
				expect(bandLines()).toEqual([w.title, w.lineNew, w.save, w.discard]);
				view.unmount();
				await visit(w.simulatorPath);
				expect(document.querySelector('[data-note="from-link"]')).toBeNull();
			},
		);
	});
}

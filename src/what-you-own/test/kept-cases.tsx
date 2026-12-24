// Tests only (#307): what What you own keeps on the device: another tab's changes, what this build
// can't read, and storage blocked or full. Run by
// WhatYouOwnScreen.test.tsx in English and WhatYouOwnScreen.ms.test.tsx in Malay.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { read } from "#/design-system/test/text";
import { describeInEnglish } from "#/site/test/in-english";
import type { Item } from "../index";
import { whatYouOwnStorageKey } from "../storage";
import {
	figure,
	kept,
	named,
	type PageWords,
	pageSetup,
	savedItems,
} from "./page-setup";

export function keptCases(W: PageWords) {
	describe(`${W.path}: what's kept of What you own (#307)`, () => {
		const {
			behaviour,
			visit,
			list,
			addButton,
			sheet,
			rows,
			EMPTY_LIST,
			valueIn,
			nameIn,
			add,
			tileName,
			bank,
		} = pageSetup(W);
		const behaviours = describeInEnglish(W.path);

		behaviours(
			"another tab, and what this build can't read (CR307-1, CR307-2, CR307-3)",
			() => {
				/** Another tab's change: the record written, then the event this tab gets for it. */
				const elsewhere = (record: unknown) =>
					act(() => {
						const value = record === null ? null : JSON.stringify(record);
						if (value === null) localStorage.removeItem(whatYouOwnStorageKey);
						else localStorage.setItem(whatYouOwnStorageKey, value);
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: whatYouOwnStorageKey,
								newValue: value,
								storageArea: localStorage,
							}),
						);
					});
				const bankItem = (id: number, name: string): Item => ({
					id,
					kind: "bank",
					name,
					asAt: "2026-12",
					value: 100_000,
				});
				const epf = {
					id: 2,
					kind: "epf",
					epf: { persaraan: 100 },
					asAt: "2026-11",
				};

				it("shows what another tab added, and adding here keeps both", async () => {
					savedItems([{ name: "Here" }]);
					const user = userEvent.setup();
					await visit();
					await elsewhere({
						version: 1,
						items: [bankItem(1, "Here"), bankItem(2, "There")],
					});
					expect(rows().map((row) => row.split(" ")[0])).toEqual([
						"Here",
						"There",
					]);
					await add(user, bank, "5", "New");
					expect(kept()?.items.map(({ id, name }) => [id, name])).toEqual([
						[1, "Here"],
						[2, "There"],
						[3, "New"],
					]);
				});

				it("after Clear saved details elsewhere, the list empties; a half-typed new item stays in its form, and saving it brings nothing back", async () => {
					savedItems([{ name: "Gone" }]);
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					await user.click(
						within(sheet()).getByRole("button", { name: tileName(bank) }),
					);
					await user.type(nameIn(sheet()), "Typed");
					await elsewhere(null);
					expect(read(list())).toBe(EMPTY_LIST);
					expect(nameIn(sheet())).toHaveValue("Typed");
					await user.type(valueIn(sheet()), "7");
					await user.click(
						within(sheet()).getByRole("button", { name: W.save }),
					);
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					expect(kept()?.items.map(({ name }) => name)).toEqual(["Typed"]);
				});

				it("reads the list again before a save, so a save without word from the other tab brings back nothing removed and loses nothing added", async () => {
					savedItems([{ name: "Removed" }]);
					const user = userEvent.setup();
					await visit();
					// Changed with no event, as a tab that missed it would see.
					localStorage.setItem(
						whatYouOwnStorageKey,
						JSON.stringify({
							version: 1,
							items: [bankItem(2, "Added")],
							lastId: 2,
						}),
					);
					await add(user, bank, "5", "New");
					expect(kept()?.items.map(({ id, name }) => [id, name])).toEqual([
						[2, "Added"],
						[3, "New"],
					]);
					expect(rows().map((row) => row.split(" ")[0])).toEqual([
						"Added",
						"New",
					]);
				});

				it("closes an item's form when another tab removed the item, with focus on Add", async () => {
					savedItems([{ name: "Joint" }, { name: "Other" }]);
					const user = userEvent.setup();
					await visit();
					await user.click(
						screen.getByRole("button", {
							name: named(W.editLabel("Joint", "RM 1,000.00")),
						}),
					);
					// A change to another item leaves the form open.
					await elsewhere({
						version: 1,
						items: [bankItem(1, "Joint"), bankItem(2, "Renamed")],
					});
					expect(sheet()).toHaveAccessibleName(bank);
					await elsewhere({
						version: 1,
						items: [bankItem(2, "Renamed")],
						lastId: 2,
					});
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					await waitFor(() => expect(addButton()).toHaveFocus());
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Renamed"]);
				});

				it("ignores another record's change, and reads every record's at once when all storage is cleared", async () => {
					savedItems([{ name: "Kept" }]);
					await visit();
					await act(() => {
						localStorage.removeItem(whatYouOwnStorageKey);
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: "petawang-commitments",
								storageArea: localStorage,
							}),
						);
					});
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Kept"]);
					await act(() => {
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: null,
								storageArea: localStorage,
							}),
						);
					});
					expect(read(list())).toBe(EMPTY_LIST);
				});

				it("a new item's form open when another tab fills the list: Save adds nothing past 50, and focus goes to the message", async () => {
					savedItems(Array.from({ length: 48 }, () => ({})));
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					await user.click(
						within(sheet()).getByRole("button", { name: tileName(bank) }),
					);
					await user.type(valueIn(sheet()), "5");
					await elsewhere({
						version: 1,
						items: Array.from({ length: 50 }, (_, i) => bankItem(i + 1, "")),
					});
					await user.click(
						within(sheet()).getByRole("button", { name: W.save }),
					);
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					await waitFor(() => expect(screen.getByText(W.full)).toHaveFocus());
					expect(rows()).toHaveLength(50);
					expect(kept()?.items).toHaveLength(50);
				});

				it("full, then Clear saved details elsewhere: the list empties, and a save brings nothing back (RE307-1)", async () => {
					savedItems([{ name: "Private" }]);
					const real = localStorage;
					vi.stubGlobal("localStorage", {
						getItem: (key: string) => real.getItem(key),
						setItem: (key: string, value: string) => {
							if (key === whatYouOwnStorageKey)
								throw new DOMException("Full", "QuotaExceededError");
							real.setItem(key, value);
						},
						removeItem: (key: string) => real.removeItem(key),
						key: (i: number) => real.key(i),
						get length() {
							return real.length;
						},
					});
					const user = userEvent.setup();
					await visit();
					await add(user, bank, "5", "Unsaved");
					expect(screen.getByText(W.blocked)).toBeInTheDocument();
					await act(() => {
						real.removeItem(whatYouOwnStorageKey);
						window.dispatchEvent(
							new StorageEvent("storage", {
								key: whatYouOwnStorageKey,
								newValue: null,
								storageArea: real,
							}),
						);
					});
					expect(read(list())).toBe(EMPTY_LIST);
					expect(screen.queryByText(W.blocked)).toBeNull();
					vi.unstubAllGlobals();
					await add(user, bank, "7", "New");
					expect(kept()?.items.map(({ name }) => name)).toEqual(["New"]);
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["New"]);
				});

				it("keeps a saved item this build can't read through a save, and doesn't give its id again", async () => {
					localStorage.setItem(
						whatYouOwnStorageKey,
						JSON.stringify({ version: 1, items: [bankItem(1, "Mine"), epf] }),
					);
					const user = userEvent.setup();
					await visit();
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Mine"]);
					expect(screen.queryByText(W.blocked)).toBeNull();
					await add(user, bank, "5", "New");
					expect(kept()?.items).toEqual([
						bankItem(1, "Mine"),
						epf,
						{ ...bankItem(3, "New"), value: 500 },
					]);
				});

				it("counts a saved item this build can't read towards the 50", async () => {
					localStorage.setItem(
						whatYouOwnStorageKey,
						JSON.stringify({
							version: 1,
							items: [
								...Array.from({ length: 49 }, (_, i) => bankItem(i + 1, "")),
								{ ...epf, id: 50 },
							],
						}),
					);
					await visit();
					expect(screen.getByText(W.full)).toBeInTheDocument();
					expect(screen.queryByRole("button", { name: W.add })).toBeNull();
				});

				it("treats a record a newer build saved as read-only: the note shows, and adding keeps it for this tab only", async () => {
					const newer = JSON.stringify({
						version: 6,
						items: [bankItem(1, "Mine"), epf],
					});
					localStorage.setItem(whatYouOwnStorageKey, newer);
					const user = userEvent.setup();
					await visit();
					expect(screen.getByText(W.blocked)).toBeInTheDocument();
					await add(user, bank, "5", "New");
					expect(rows().map((row) => row.split(" ")[0])).toEqual([
						"Mine",
						"New",
					]);
					expect(localStorage.getItem(whatYouOwnStorageKey)).toBe(newer);
					expect(screen.getByText(W.blocked)).toBeInTheDocument();
				});
			},
		);

		it("with storage blocked, what's added stays for this tab, and the page says so", async () => {
			vi.stubGlobal("localStorage", {
				getItem: () => {
					throw new Error("blocked");
				},
				setItem: () => {
					throw new Error("blocked");
				},
				removeItem: () => {
					throw new Error("blocked");
				},
			});
			const user = userEvent.setup();
			await visit();
			expect(screen.getByText(W.blocked)).toBeInTheDocument();
			await add(user, bank, "250");
			expect(figure("own")).toHaveAttribute("data-sen", "25000");
		});

		behaviour(
			"with storage full, the page says what's added isn't kept",
			async () => {
				const real = localStorage;
				vi.stubGlobal("localStorage", {
					getItem: (key: string) => real.getItem(key),
					setItem: (key: string, value: string) => {
						if (key === whatYouOwnStorageKey)
							throw new DOMException("Full", "QuotaExceededError");
						real.setItem(key, value);
					},
					removeItem: (key: string) => real.removeItem(key),
					key: (i: number) => real.key(i),
					get length() {
						return real.length;
					},
				});
				const user = userEvent.setup();
				await visit();
				expect(screen.queryByText(W.blocked)).toBeNull();
				await add(user, bank, "250");
				expect(screen.getByText(W.blocked)).toBeInTheDocument();
				expect(figure("own")).toHaveAttribute("data-sen", "25000");
			},
		);
	});
}

// Tests only (#307): the What you own page in one language: the top, the total, the list under the
// picker's groups, the picker's 14 kinds, adding, editing and removing a single-value item with its
// errors and "as at" month, and the full list. What's kept is in kept-cases.tsx, units × price in
// units-cases.tsx and the picker's notes in notes-cases.tsx.
// WhatYouOwnScreen.test.tsx runs them in English and WhatYouOwnScreen.ms.test.tsx in Malay, each with
// every expected word typed from docs/research/what-you-own-copy.md in its language, never imported
// from the wording modules, so a change of words fails here first.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import { whatYouOwnStorageKey } from "../storage";
import {
	description,
	figure,
	kept,
	message,
	named,
	type PageWords,
	pageSetup,
	savedItems,
	WHOLE,
} from "./page-setup";

/** Every focus stop from now on, as "tag: its text", until `stop` (prior art: MapScreen.test.tsx). */
export function focusStops() {
	const stops: string[] = [];
	const on = (event: FocusEvent) => {
		const el = event.target as HTMLElement;
		const labelledBy = el
			.getAttribute("aria-labelledby")
			?.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" ");
		const name =
			el.tagName === "INPUT"
				? `#${el.id}`
				: (el.getAttribute("aria-label") ?? labelledBy ?? el.textContent ?? "");
		stops.push(
			`${el.getAttribute("role") ?? el.tagName.toLowerCase()}: ${norm(name)}`,
		);
	};
	document.addEventListener("focusin", on);
	return { stops, stop: () => document.removeEventListener("focusin", on) };
}

export function pageCases(W: PageWords) {
	describe(`${W.path}: What you own with single-value items (#307)`, () => {
		const {
			behaviour,
			visit,
			list,
			addButton,
			sheet,
			rows,
			EPF_NONE,
			EMPTY_LIST,
			valueIn,
			nameIn,
			add,
			tileName,
			bank,
			fd,
		} = pageSetup(W);
		const hero = () => screen.getByRole("region", { name: W.hero });
		/** The "as at" month's or year's button: its name ends with its label. */
		const trigger = (form: HTMLElement, label: string) =>
			within(form).getByRole("button", { name: new RegExp(`${label}$`) });
		async function choose(
			user: ReturnType<typeof userEvent.setup>,
			form: HTMLElement,
			label: string,
			option: string,
		) {
			await user.click(trigger(form, label));
			await user.click(screen.getByRole("option", { name: option }));
		}
		const options = async (
			user: ReturnType<typeof userEvent.setup>,
			form: HTMLElement,
			label: string,
		) => {
			await user.click(trigger(form, label));
			const names = screen
				.getAllByRole("option")
				.map((o) => norm(o.textContent ?? ""));
			await user.keyboard("{Escape}");
			return names;
		};
		/** Add, its picker and the bank account's form, its fields, then Save. */
		const FOCUS_FORM = [
			`button: ${W.add}`,
			`dialog: ${W.pickerTitle}`,
			`button: ${tileName(bank)}`,
			`dialog: ${bank}`,
			"input: #own-name",
			"input: #own-value",
			`button: ${W.save}`,
		];
		const FOCUS_ADD = [...FOCUS_FORM, `button: ${W.add}`];
		const FOCUS_FULL = [...FOCUS_FORM, `p: ${W.full}`];
		const FOCUS_REMOVE = [
			`button: ${norm(W.editLabel("Joint", "RM 3,000.00"))}`,
			`dialog: ${bank}`,
			"input: #own-name",
			`button: ${norm(W.removeLabel("Joint", "RM 3,000.00"))}`,
			`button: ${W.keep}`,
			`button: ${norm(W.removeLabel("Joint", "RM 3,000.00"))}`,
			`button: ${W.keep}`,
			`button: ${W.remove}`,
			`button: ${W.add}`,
		];
		const property = W.groups[2][1][0][0];

		it("starts empty: the top, the total at RM 0.00, the list's line and Add, in the page's title", async () => {
			await visit();
			expect(document.title).toBe(W.title);
			expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
				W.heading,
			);
			expect(screen.getByText(W.intro)).toBeInTheDocument();
			expect(screen.getByText(W.privacy)).toBeInTheDocument();
			expect(read(hero())).toBe(
				norm(
					`${W.hero} RM 0.00 ${W.heroLine("RM 0.00", "RM 0.00")} ${W.withoutEpf} RM 0.00`,
				),
			);
			expect(figure("own")).toHaveAttribute("data-sen", "0");
			expect(read(list())).toBe(EMPTY_LIST);
			expect(addButton()).toBeInTheDocument();
			expect(screen.queryByText(W.blocked)).toBeNull();
			// Nothing is written until something is added.
			expect(kept()).toBeNull();
		});

		it("the picker: all 14 kinds in their three groups, each with its line, every one can be picked while EPF isn't entered", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			const dialog = sheet();
			expect(dialog).toHaveAccessibleName(W.pickerTitle);
			expect(
				within(dialog)
					.getAllByRole("heading", { level: 3 })
					.map((h) => h.textContent),
			).toEqual(W.groups.map(([group]) => group));
			for (const [group, kinds] of W.groups) {
				const section = within(dialog).getByRole("region", { name: group });
				// The tiles, not their "What is this?" buttons (#309).
				const tiles = within(section)
					.getAllByRole("button")
					.filter((b) => b.hasAttribute("data-kind"));
				for (const [i, [name, line]] of kinds.entries()) {
					// Its name holds everything it shows, name then line (QA307-4), and nothing more.
					expect(tiles[i]).toHaveAccessibleName(`${name} ${line}`);
					expect(norm(tiles[i].textContent ?? "")).toBe(
						norm(`${name} ${line}`),
					);
					expect(tiles[i]).toHaveAccessibleDescription("");
					expect(tiles[i]).toBeEnabled();
				}
			}
			expect(
				within(dialog)
					.getAllByRole("button")
					.filter((b) => b.hasAttribute("data-kind")),
			).toHaveLength(14);
			expect(
				within(dialog)
					.getAllByRole("button")
					.filter((b) => b.hasAttribute("disabled")),
			).toEqual([]);
			// Cancel closes it, and focus goes back to Add.
			await user.click(within(dialog).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(addButton()).toHaveFocus());
		});

		it("adds a bank account: named, its value, as at this month by default, under its group, with the total, kept on reload", async () => {
			const user = userEvent.setup();
			const { unmount } = await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			const form = sheet();
			expect(form).toHaveAccessibleName(bank);
			await waitFor(() => expect(nameIn(form)).toHaveFocus());
			expect(description(nameIn(form))).toBe(W.nameHelp);
			// The value has no help line: only a thing's has.
			expect(description(valueIn(form))).toBe("");
			// As at: this month, its help, and its two choices.
			const asAt = within(form).getByRole("group", { name: W.asAt });
			expect(within(asAt).getByText(W.asAtHelp)).toBeInTheDocument();
			expect(trigger(form, W.month)).toHaveTextContent(W.monthName(12));
			expect(trigger(form, W.year)).toHaveTextContent("2026");
			expect(await options(user, form, W.month)).toEqual(
				Array.from({ length: 12 }, (_, i) => W.monthName(i + 1)),
			);
			// This year and nine before it.
			expect(await options(user, form, W.year)).toEqual(
				Array.from({ length: 10 }, (_, i) => String(2026 - i)),
			);
			await user.type(nameIn(form), "Salary account");
			await user.type(valueIn(form), "12500.50");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			// Focus back on Add, which opened the sheet.
			await waitFor(() => expect(addButton()).toHaveFocus());
			expect(read(list())).toBe(
				norm(
					`${W.listHeading} ${W.listHeading} ${W.tableHead} ${W.groups[0][0]} ${EPF_NONE} Salary account ${bank} ${W.monthYear(12, 2026)} RM 12,500.50 ${W.needsAge} ${W.edit}`,
				),
			);
			expect(figure("own")).toHaveAttribute("data-sen", "1250050");
			expect(read(hero())).toBe(
				norm(
					`${W.hero} RM 12,500.50 ${W.heroLine("RM 12,500.50", "RM 0.00")} ${W.withoutEpf} RM 12,500.50`,
				),
			);
			expect(kept()).toEqual({
				version: 5,
				items: [
					{
						id: 1,
						kind: "bank",
						name: "Salary account",
						asAt: "2026-12",
						value: 1_250_050,
					},
				],
			});
			unmount();
			await visit();
			expect(rows()).toEqual([
				norm(
					`Salary account ${bank} ${W.monthYear(12, 2026)} RM 12,500.50 ${W.needsAge} ${W.edit}`,
				),
			]);
			expect(figure("own")).toHaveAttribute("data-sen", "1250050");
		});

		it("a thing: its value is what it would sell for today, at your estimate, listed under Things; the total adds both", async () => {
			const user = userEvent.setup();
			await visit();
			await add(user, fd, "10000");
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(property) }),
			);
			const form = sheet();
			const value = valueIn(form, W.valueThing);
			expect(description(value)).toBe(W.valueThingHelp);
			await user.type(value, "450000");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(
				[...list().querySelectorAll("th[data-group]")].map(
					(heading) => heading.textContent,
				),
			).toEqual([W.groups[0][0], W.groups[2][0]]);
			expect(rows().slice(1)).toEqual([
				norm(
					`${property} ${W.monthYear(12, 2026)} RM 450,000.00 ${W.noLoan} ${W.edit}`,
				),
			]);
			// RM 10,000.00 + RM 450,000.00.
			expect(figure("own")).toHaveAttribute("data-sen", "46000000");
		});

		it("Save with no value, 0.00 (any kind but a bank account, #450) or over RM 100,000,000.00 says what to do, focus on the value; and nothing is kept until it's right", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(fd) }),
			);
			const form = sheet();
			const value = valueIn(form);
			const save = within(form).getByRole("button", { name: W.save });
			await user.click(save);
			expect(value).toHaveFocus();
			expect(value).toHaveAttribute("aria-invalid", "true");
			// Adding, there's no Remove to offer (CR307-14).
			expect(within(form).getByText(W.errorEmptyAdding)).toBeInTheDocument();
			await user.type(value, "0");
			await user.click(save);
			expect(within(form).getByText(W.errorZeroAdding)).toBeInTheDocument();
			await user.clear(value);
			await user.type(value, "100000000.01");
			await user.click(save);
			const tooLarge = within(form).getByText(
				message(W.errorTooLarge("RM 100,000,000.01")),
			);
			// Both amounts break only after a thousands comma (QA307-5), and each is kept whole on a
			// line wherever it fits, so a wrap never makes one read as two numbers (PM310-1).
			expect(tooLarge.innerHTML).toContain(
				`${WHOLE}RM&nbsp;100,<wbr>000,<wbr>000.01</span>`,
			);
			expect(tooLarge.innerHTML).toContain(
				`${WHOLE}(RM&nbsp;100,<wbr>000,<wbr>000.00</span>`,
			);
			expect(kept()).toBeNull();
			// The most it takes is fine.
			await user.clear(value);
			await user.type(value, "100000000");
			await user.click(save);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({
				value: 10_000_000_000,
				asAt: "2026-12",
			});
		});

		it("a bank account takes RM 0.00: an empty account is kept and listed, and edited back to it (#450)", async () => {
			const user = userEvent.setup();
			await visit();
			await add(user, bank, "0", "Joint");
			expect(kept()?.items).toEqual([
				expect.objectContaining({ kind: "bank", name: "Joint", value: 0 }),
			]);
			const edit = screen.getByRole("button", {
				name: named(W.editLabel("Joint", "RM 0.00")),
			});
			await user.click(edit);
			const form = sheet();
			const save = within(form).getByRole("button", { name: W.save });
			await user.clear(valueIn(form));
			// A Save with the field empty turns its errors on, so typing 0.00 next would show the
			// zero error at once if a bank still refused it.
			await user.click(save);
			expect(within(form).getByText(W.errorEmpty)).toBeInTheDocument();
			await user.type(valueIn(form), "0.00");
			expect(within(form).queryByText(W.errorZero)).toBeNull();
			expect(within(form).queryByText(W.errorEmpty)).toBeNull();
			expect(valueIn(form)).not.toHaveAttribute("aria-invalid");
			await user.click(save);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items).toEqual([
				expect.objectContaining({ kind: "bank", value: 0 }),
			]);
		});

		it("a bank account below 0.00 says RM 0.00 or more, not above it, focus on the value; nothing is kept (#450, PM450-1)", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			const form = sheet();
			const value = valueIn(form);
			await user.type(value, "-5");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(value).toHaveFocus();
			expect(value).toHaveAttribute("aria-invalid", "true");
			expect(within(form).getByText(W.errorNegative)).toBeInTheDocument();
			expect(within(form).queryByText(W.errorZeroAdding)).toBeNull();
			expect(kept()).toBeNull();
		});

		behaviour(
			"a name is kept trimmed, at most 40 characters: spaces typed first don't count",
			async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(bank) }),
				);
				const form = sheet();
				await user.type(nameIn(form), `   ${"A".repeat(39)} B`);
				expect(nameIn(form)).toHaveValue(`${"A".repeat(39)} `);
				await user.type(valueIn(form), "10");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()?.items.map(({ name }) => name)).toEqual(["A".repeat(39)]);
			},
		);

		it("a month after this one says to choose this month or earlier, with focus on the month, and isn't saved", async () => {
			vi.setSystemTime(new Date("2026-06-15T09:00:00"));
			const user = userEvent.setup();
			await visit();
			await user.click(addButton());
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			const form = sheet();
			expect(trigger(form, W.month)).toHaveTextContent(W.monthName(6));
			await user.type(valueIn(form), "500");
			await choose(user, form, W.month, W.monthName(7));
			// Nothing said until Save is pressed.
			expect(within(form).queryByText(W.errorFuture)).toBeNull();
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorFuture)).toBeInTheDocument();
			expect(trigger(form, W.month)).toHaveFocus();
			expect(kept()).toBeNull();
			// An earlier year makes July fine: 11 months back, so worth checking (#315).
			await choose(user, form, W.year, "2025");
			expect(within(form).queryByText(W.errorFuture)).toBeNull();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(rows()).toEqual([
				norm(
					`${bank} ${W.monthYear(7, 2025)} RM 500.00 ${W.needsAge} ${W.edit} ${W.staleLine(W.monthYear(7, 2025))}`,
				),
			]);
		});

		it("Edit opens the item's form with what's saved; a change is saved, and focus goes back to its Edit", async () => {
			savedItems([
				{ name: "Joint", value: 300_000, asAt: "2026-03" },
				{ kind: "vehicle", value: 4_500_000, asAt: "2025-11" },
			]);
			const user = userEvent.setup();
			await visit();
			const edit = screen.getByRole("button", {
				name: named(W.editLabel("Joint", "RM 3,000.00")),
			});
			expect(edit).toHaveTextContent(W.edit);
			// An unnamed item's Edit names its kind.
			const vehicle = W.groups[2][1][1][0];
			expect(
				screen.getByRole("button", {
					name: named(W.editLabel(vehicle, "RM 45,000.00")),
				}),
			).toBeInTheDocument();
			await user.click(edit);
			const form = sheet();
			expect(form).toHaveAccessibleName(bank);
			// No Back to the kinds: the kind is fixed.
			expect(within(form).queryByRole("button", { name: W.back })).toBeNull();
			expect(nameIn(form)).toHaveValue("Joint");
			expect(valueIn(form)).toHaveValue("RM\u00a03,000.00");
			expect(trigger(form, W.month)).toHaveTextContent(W.monthName(3));
			expect(trigger(form, W.year)).toHaveTextContent("2026");
			await user.clear(valueIn(form));
			await user.type(valueIn(form), "3200");
			await choose(user, form, W.month, W.monthName(11));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() =>
				expect(
					screen.getByRole("button", {
						name: named(W.editLabel("Joint", "RM 3,200.00")),
					}),
				).toHaveFocus(),
			);
			expect(kept()?.items).toEqual([
				{ id: 1, kind: "bank", name: "Joint", asAt: "2026-11", value: 320_000 },
				{ id: 2, kind: "vehicle", name: "", asAt: "2025-11", value: 4_500_000 },
			]);
			// RM 3,200.00 + RM 45,000.00.
			expect(figure("own")).toHaveAttribute("data-sen", "4820000");
		});

		behaviour(
			"an item saved more than ten years back still offers its year",
			async () => {
				savedItems([{ asAt: "2012-05" }]);
				const user = userEvent.setup();
				await visit();
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel(bank, "RM 1,000.00")),
					}),
				);
				const form = sheet();
				expect(trigger(form, W.year)).toHaveTextContent("2012");
				expect((await options(user, form, W.year)).at(-1)).toBe("2012");
			},
		);

		it("Remove asks first: Keep leaves it, Remove takes it off the list and the total, focus on Add", async () => {
			savedItems([
				{ name: "Joint", value: 300_000 },
				{ kind: "fd", value: 1_000_000 },
			]);
			const user = userEvent.setup();
			await visit();
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel("Joint", "RM 3,000.00")),
				}),
			);
			const form = sheet();
			const remove = within(form).getByRole("button", {
				name: named(W.removeLabel("Joint", "RM 3,000.00")),
			});
			expect(remove).toHaveTextContent(W.remove);
			await user.click(remove);
			const question = within(form).getByRole("group", {
				name: W.removeConfirm("Joint"),
			});
			await waitFor(() =>
				expect(
					within(question).getByRole("button", { name: W.keep }),
				).toHaveFocus(),
			);
			await user.click(within(question).getByRole("button", { name: W.keep }));
			expect(kept()?.items).toHaveLength(2);
			await user.click(
				within(form).getByRole("button", {
					name: named(W.removeLabel("Joint", "RM 3,000.00")),
				}),
			);
			await user.click(
				within(
					within(form).getByRole("group", { name: W.removeConfirm("Joint") }),
				).getByRole("button", { name: W.remove }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(addButton()).toHaveFocus());
			expect(rows()).toEqual([
				norm(
					`${fd} ${W.monthYear(12, 2026)} RM 10,000.00 ${W.needsAge} ${W.edit}`,
				),
			]);
			expect(figure("own")).toHaveAttribute("data-sen", "1000000");
			expect(kept()?.items.map(({ id }) => id)).toEqual([2]);
		});

		behaviour(
			"Back from a form goes to the kinds, with its kind's tile focused; nothing is added",
			async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(fd) }),
				);
				await user.click(within(sheet()).getByRole("button", { name: W.back }));
				expect(sheet()).toHaveAccessibleName(W.pickerTitle);
				await waitFor(() =>
					expect(
						within(sheet()).getByRole("button", { name: tileName(fd) }),
					).toHaveFocus(),
				);
				await user.keyboard("{Escape}");
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()).toBeNull();
			},
		);

		it("holds 50 items: the 50th puts the message in Add's place, with focus on it", async () => {
			savedItems(Array.from({ length: 49 }, () => ({})));
			const user = userEvent.setup();
			await visit();
			await add(user, bank, "1");
			await waitFor(() => expect(screen.getByText(W.full)).toHaveFocus());
			expect(screen.queryByRole("button", { name: W.add })).toBeNull();
			expect(kept()?.items).toHaveLength(50);
		});

		behaviour(
			"after a failed Save, the error follows the value as it's typed, before it leaves the field (QA307-3)",
			async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(fd) }),
				);
				const form = sheet();
				const value = valueIn(form);
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(within(form).getByText(W.errorEmptyAdding)).toBeInTheDocument();
				await user.type(value, "0");
				expect(value).toHaveFocus();
				expect(within(form).getByText(W.errorZeroAdding)).toBeInTheDocument();
				expect(within(form).queryByText(W.errorEmptyAdding)).toBeNull();
				await user.type(value, ".5");
				expect(value).toHaveFocus();
				expect(within(form).queryByText(W.errorZeroAdding)).toBeNull();
				expect(value).not.toHaveAttribute("aria-invalid");
			},
		);

		it("editing, the empty and zero errors offer Remove; adding, they don't (CR307-14)", async () => {
			savedItems([{ kind: "fd", name: "Joint", value: 300_000 }]);
			const user = userEvent.setup();
			await visit();
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel("Joint", "RM 3,000.00")),
				}),
			);
			const form = sheet();
			await user.clear(valueIn(form));
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorEmpty)).toBeInTheDocument();
			await user.type(valueIn(form), "0");
			expect(within(form).getByText(W.errorZero)).toBeInTheDocument();
		});

		it("two unnamed items of a kind have Edit buttons told apart by their values (PM307-7)", async () => {
			savedItems([{ value: 100_000 }, { value: 250_000 }]);
			await visit();
			expect(
				within(list())
					.getAllByRole("button")
					.map((b) => norm(b.getAttribute("aria-label") ?? "")),
			).toEqual([
				norm(W.epfEditNotEntered),
				norm(W.editLabel(bank, "RM 1,000.00")),
				norm(W.editLabel(bank, "RM 2,500.00")),
			]);
		});

		behaviour(
			"an amount in the list breaks only after a thousands comma (QA307-5)",
			async () => {
				savedItems([{ value: 10_000_000_000 }]);
				await visit();
				const value = within(list()).getByText(
					(_, el) =>
						el?.getAttribute("data-figure") === "value" &&
						el.closest('[data-kind="epf"]') === null,
				);
				expect(value.innerHTML).toBe("RM&nbsp;100,<wbr>000,<wbr>000.00");
			},
		);

		behaviour(
			"records every focus stop: Add, the picker, the form, Save, and Add again (CR307-11)",
			async () => {
				const user = userEvent.setup();
				await visit();
				const focus = focusStops();
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(bank) }),
				);
				await waitFor(() => expect(nameIn(sheet())).toHaveFocus());
				await user.click(valueIn(sheet()));
				await user.keyboard("10");
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() => expect(addButton()).toHaveFocus());
				await act(() => new Promise((done) => setTimeout(done, 50)));
				focus.stop();
				expect(focus.stops).toEqual(FOCUS_ADD);
			},
		);

		behaviour(
			"records every focus stop for the 50th item: it ends on the message, once (CR307-11)",
			async () => {
				savedItems(Array.from({ length: 49 }, () => ({})));
				const user = userEvent.setup();
				await visit();
				const focus = focusStops();
				await add(user, bank, "1");
				await waitFor(() => expect(screen.getByText(W.full)).toHaveFocus());
				await act(() => new Promise((done) => setTimeout(done, 50)));
				focus.stop();
				expect(focus.stops.at(-1)).toBe(`p: ${W.full}`);
				expect(
					focus.stops.filter((stop) => stop === `p: ${W.full}`),
				).toHaveLength(1);
				expect(focus.stops).toEqual(FOCUS_FULL);
			},
		);

		behaviour(
			"records every focus stop for Remove: Keep, Remove again, then Add (CR307-11)",
			async () => {
				savedItems([{ name: "Joint", value: 300_000 }, { kind: "fd" }]);
				const user = userEvent.setup();
				await visit();
				const focus = focusStops();
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel("Joint", "RM 3,000.00")),
					}),
				);
				await waitFor(() => expect(nameIn(sheet())).toHaveFocus());
				const removeName = named(W.removeLabel("Joint", "RM 3,000.00"));
				await user.click(
					within(sheet()).getByRole("button", { name: removeName }),
				);
				// Keep inside the question: in Malay, Save and Keep share a word (PM307-2).
				const keepIn = () =>
					within(
						within(sheet()).getByRole("group", {
							name: W.removeConfirm("Joint"),
						}),
					).getByRole("button", { name: W.keep });
				await waitFor(() => expect(keepIn()).toHaveFocus());
				await user.click(keepIn());
				await waitFor(() =>
					expect(
						within(sheet()).getByRole("button", { name: removeName }),
					).toHaveFocus(),
				);
				await user.click(
					within(sheet()).getByRole("button", { name: removeName }),
				);
				await user.click(
					within(
						within(sheet()).getByRole("group", {
							name: W.removeConfirm("Joint"),
						}),
					).getByRole("button", { name: W.remove }),
				);
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() => expect(addButton()).toHaveFocus());
				await act(() => new Promise((done) => setTimeout(done, 50)));
				focus.stop();
				expect(focus.stops).toEqual(FOCUS_REMOVE);
			},
		);

		it("has no axe violations with items, the picker and a form open", async () => {
			savedItems([{ name: "Joint" }, { kind: "property", value: 50_000_000 }]);
			const user = userEvent.setup();
			const { container } = await visit();
			expect(await axe(container)).toHaveNoViolations();
			await user.click(addButton());
			expect(await axe(document.body)).toHaveNoViolations();
			await user.click(
				within(sheet()).getByRole("button", { name: tileName(bank) }),
			);
			await user.click(within(sheet()).getByRole("button", { name: W.save }));
			expect(await axe(document.body)).toHaveNoViolations();
		});

		if (W.englishIn)
			it("leaves no English from the wording modules on the page, the picker or a form", async () => {
				const englishIn = W.englishIn as (text: string) => string[];
				savedItems([{ name: "Joint" }]);
				const user = userEvent.setup();
				await visit();
				expect(englishIn(read(document.body))).toEqual([]);
				await user.click(addButton());
				expect(englishIn(read(document.body))).toEqual([]);
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(property) }),
				);
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				expect(englishIn(read(document.body))).toEqual([]);
			});

		if (W.englishIn)
			it("leaves no English on a units item's line, or in its form with every error (#310)", async () => {
				const englishIn = W.englishIn as (text: string) => string[];
				localStorage.setItem(
					whatYouOwnStorageKey,
					JSON.stringify({
						version: 1,
						items: [
							{
								id: 1,
								kind: "gold",
								name: "",
								asAt: "2026-12",
								units: "20",
								price: "512.4",
							},
							{
								id: 2,
								kind: "shares",
								name: "",
								asAt: "2026-12",
								units: "1",
								price: "3",
							},
						],
					}),
				);
				const user = userEvent.setup();
				await visit();
				expect(englishIn(read(document.body))).toEqual([]);
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel(W.groups[1][1][2][0], "RM 10,248.00")),
					}),
				);
				const form = sheet();
				const [grams, price] = within(form).getAllByRole("textbox").slice(1);
				for (const [g, p] of [
					["abc", "1.23456"],
					["0", "-1"],
					["9999999", "9999999"],
					["1", "0.001"],
				]) {
					await user.clear(grams);
					await user.type(grams, g);
					await user.clear(price);
					await user.type(price, p);
					await user.click(within(form).getByRole("button", { name: W.save }));
					expect(englishIn(read(document.body))).toEqual([]);
				}
			});
	});
}

// Tests only (#311): EPF on the whole What you own page in one language: the row, the form, its
// fields and errors. The figure it shares with Your map is in epf-shared-cases.tsx.
// WhatYouOwnScreen.epf.test.tsx runs both in English and .epf.ms.test.tsx in Malay, each with every
// expected word typed from docs/research/what-you-own-copy.md (§5, §10.2, §10.3, §14) and its §19
// drafts, never imported from the wording modules.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { norm } from "#/design-system/test/text";
import { salaryStorageKey } from "#/salary/storage";
import {
	EPF_ITEM,
	type EpfWords,
	epfSetup,
	kept,
	keptEpf,
	message,
	own,
	read,
	salary,
} from "./epf-setup";
import { focusStops } from "./page-cases";

export function epfCases(W: EpfWords) {
	describe(`${W.path}: EPF by account (#311)`, () => {
		const { behaviour, visit, sheet, epfRow, editEpf, box, save, type } =
			epfSetup(W);
		const hero = () => screen.getByRole("region", { name: W.hero });
		const shown = (label: string) =>
			norm((box(label) as HTMLInputElement).value);
		const total = () => read(sheet().querySelector('[data-figure="total"]'));

		it("is listed before anything is entered, and its form asks the age when none is saved: no Back, no Remove, each account empty until typed (#436)", async () => {
			const user = userEvent.setup();
			const { container } = await visit();
			expect(read(epfRow())).toBe(
				norm(`${W.epfName} ${W.notEntered} ${W.edit}`),
			);
			expect(editEpf()).toHaveAccessibleName(W.editNotEntered);
			await user.click(editEpf());
			const form = sheet();
			expect(form).toHaveAccessibleName(W.epfName);
			expect(within(form).getByText(message(W.intro))).toBeInTheDocument();
			expect(within(form).queryByRole("button", { name: W.back })).toBeNull();
			expect(within(form).queryByRole("button", { name: W.remove })).toBeNull();
			const age = box(W.age);
			await waitFor(() => expect(age).toHaveFocus());
			expect(age).toHaveAccessibleDescription(W.ageHelp);
			// Empty, not RM 0.00: a click puts the caret after the sen (#436).
			for (const label of [W.persaraan, W.sejahtera, W.fleksibel])
				expect(shown(label)).toBe("");
			expect(
				within(form).queryByRole("textbox", { name: W.akaun55 }),
			).toBeNull();
			expect(total()).toBe(norm(`${W.total} RM 0.00`));
			expect(within(form).getByText(message(W.note))).toBeInTheDocument();
			// The voluntary amount's help; its route only once there's an amount.
			expect(box(W.monthly)).toHaveAccessibleDescription(W.monthlyHelp);
			expect(within(form).queryByRole("radiogroup")).toBeNull();
			expect(box(W.invest)).toHaveAccessibleDescription(W.investHelp);
			expect(await axe(container)).toHaveNoViolations();
			// No age: it says so, with focus there.
			await save();
			expect(
				within(form).getByText(message(W.errAgeRequired)),
			).toBeInTheDocument();
			await waitFor(() => expect(age).toHaveFocus());
			await user.type(age, "12");
			expect(
				within(form).getByText(message(W.errAgeRange)),
			).toBeInTheDocument();
			await user.clear(age);
			await user.type(age, "30");
			// All at 0.00 is allowed (story 34).
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(editEpf()).toHaveFocus());
			expect(read(epfRow())).toBe(
				norm(
					`${W.epfName} ${W.monthYear(12, 2026)} RM 0.00 ${W.edit} ${W.accountsLine("RM 0.00", "RM 0.00", "RM 0.00")}`,
				),
			);
			expect(keptEpf()).toEqual({
				id: 1,
				kind: "epf",
				name: "",
				asAt: "2026-12",
				epf: { persaraan: 0, sejahtera: 0, fleksibel: 0 },
				enteredOn: "2026-12-10",
				age: 30,
			});
			// Listed now, so the picker doesn't offer it: 13 kinds.
			await user.click(screen.getByRole("button", { name: W.add }));
			const tiles = within(sheet())
				.getAllByRole("button")
				.filter((b) => b.hasAttribute("data-kind"));
			expect(tiles).toHaveLength(13);
			expect(tiles.map((b) => b.getAttribute("data-kind"))).not.toContain(
				"epf",
			);
			// Its "What is this?" note goes with it: 13 note buttons, none for EPF (#309, CR309-8).
			const notes = within(sheet())
				.getAllByRole("button")
				.filter((b) => b.hasAttribute("aria-expanded"));
			expect(notes).toHaveLength(13);
			expect(
				notes.filter((b) => norm(b.textContent ?? "").endsWith(W.epfName)),
			).toEqual([]);
			expect(sheet().querySelector('[data-kind-choice="epf"]')).toBeNull();
		});

		it("adds EPF from the picker: the accounts and their total as typed, a voluntary amount and its route, and i-Invest units outside the EPF total", async () => {
			salary();
			const user = userEvent.setup();
			const { container, unmount } = await visit();
			await user.click(screen.getByRole("button", { name: W.add }));
			await user.click(
				within(sheet()).getByRole("button", {
					name: `${W.epfName} ${W.epfLine}`,
				}),
			);
			// Salary's age is used: no age asked. Back goes to the picker.
			expect(
				within(sheet()).queryByRole("textbox", { name: W.age }),
			).toBeNull();
			expect(
				within(sheet()).getByRole("button", { name: W.back }),
			).toBeInTheDocument();
			await waitFor(() => expect(box(W.persaraan)).toHaveFocus());
			await type(W.persaraan, "45000");
			await type(W.sejahtera, "9000");
			await type(W.fleksibel, "6000.50");
			expect(total()).toBe(norm(`${W.total} RM 60,000.50`));
			await user.type(box(W.monthly), "500");
			const route = within(sheet()).getByRole("radiogroup", { name: W.route });
			expect(
				within(route)
					.getAllByRole("radio")
					.map((r) => norm(r.closest("label")?.textContent ?? "")),
			).toEqual([norm(W.topup), norm(W.simpan)]);
			await user.type(box(W.invest), "10000");
			const investAsAt = within(sheet()).getByRole("group", {
				name: W.investAsAt,
			});
			expect(investAsAt).toBeInTheDocument();
			// The route is needed with an amount: it says so, with focus on its first choice.
			await save();
			expect(
				within(sheet()).getByText(message(W.errRoute)),
			).toBeInTheDocument();
			await waitFor(() =>
				expect(within(route).getAllByRole("radio")[0]).toHaveFocus(),
			);
			expect(await axe(container)).toHaveNoViolations();
			await user.click(within(route).getByRole("radio", { name: W.topup }));
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			// From the picker, focus back on Add, as after adding anything.
			await waitFor(() =>
				expect(screen.getByRole("button", { name: W.add })).toHaveFocus(),
			);
			const row = norm(
				`${W.epfName} ${W.monthYear(12, 2026)} RM 60,000.50 ${W.edit} ${W.accountsLine("RM 45,000.00", "RM 9,000.00", "RM 6,000.50")} ${W.voluntaryLine("RM 500.00", "i\u2060-\u2060Topup")} ${W.investLine("RM 10,000.00", W.monthYear(12, 2026))}`,
			);
			expect(read(epfRow())).toBe(row);
			// i-Invest counts once in what's owned, never in the EPF total.
			// Without EPF leaves out the accounts and the i-Invest units alike (#312).
			expect(read(hero())).toBe(
				norm(
					// Take-home RM 4,268.20 less the voluntary RM 500.00 a month (#313).
					`${W.hero} RM 70,000.50 ${W.heroLine("RM 70,000.50", "RM 0.00")} ${W.withoutEpf} RM 0.00 ${W.heroLeft} RM 3,768.20`,
				),
			);
			expect(keptEpf()).toEqual({
				id: 1,
				kind: "epf",
				name: "",
				asAt: "2026-12",
				epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_050 },
				enteredOn: "2026-12-10",
				monthly: 50_000,
				route: "topup",
				invest: { value: 1_000_000, asAt: "2026-12" },
				// Written through to Salary's record, for older builds (CR311-2).
				salaryCopy: {
					amount: 4_500_000,
					band: "under-55",
					enteredOn: "2026-12-10",
				},
			});
			expect(
				JSON.parse(localStorage.getItem(salaryStorageKey) ?? "null"),
			).toMatchObject({
				savingsNow: {
					amount: 4_500_000,
					band: "under-55",
					enteredOn: "2026-12-10",
				},
			});
			unmount();
			await visit();
			expect(read(epfRow())).toBe(row);
			await user.click(editEpf());
			expect(shown(W.persaraan)).toBe("RM 45,000.00");
			expect(shown(W.monthly)).toBe("RM 500.00");
			expect(
				within(sheet()).getByRole("radio", { name: W.topup }),
			).toBeChecked();
			expect(shown(W.invest)).toBe("RM 10,000.00");
			// Taking the voluntary amount and i-Invest out takes their lines out.
			await user.clear(box(W.monthly));
			await user.clear(box(W.invest));
			expect(
				within(sheet()).queryByRole("radiogroup", { name: W.route }),
			).toBeNull();
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptEpf()).not.toHaveProperty("monthly");
			expect(keptEpf()).not.toHaveProperty("invest");
			// The accounts didn't change: the day they were entered stays.
			expect(keptEpf()?.enteredOn).toBe("2026-12-10");
		});

		it("asks for Akaun 55 and Akaun Emas from 55, by the age typed, keeping what's typed in each set", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(editEpf());
			await user.type(box(W.age), "57");
			expect(
				within(sheet()).queryByRole("textbox", { name: W.persaraan }),
			).toBeNull();
			// The intro and i-Invest's help follow the accounts shown (PM311-1, CR311-7).
			expect(within(sheet()).getByText(message(W.intro55))).toBeInTheDocument();
			expect(within(sheet()).queryByText(message(W.intro))).toBeNull();
			expect(box(W.invest)).toHaveAccessibleDescription(W.investHelp55);
			await type(W.akaun55, "300000");
			await type(W.emas, "12000");
			expect(total()).toBe(norm(`${W.total} RM 312,000.00`));
			await user.clear(box(W.age));
			await user.type(box(W.age), "54");
			expect(
				within(sheet()).queryByRole("textbox", { name: W.akaun55 }),
			).toBeNull();
			expect(shown(W.persaraan)).toBe("");
			expect(within(sheet()).getByText(message(W.intro))).toBeInTheDocument();
			expect(box(W.invest)).toHaveAccessibleDescription(W.investHelp);
			await user.clear(box(W.age));
			await user.type(box(W.age), "57");
			expect(shown(W.akaun55)).toBe("RM 300,000.00");
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(read(epfRow())).toContain(
				norm(W.accounts55Line("RM 300,000.00", "RM 12,000.00")),
			);
			expect(keptEpf()).toMatchObject({
				epf: { akaun55: 30_000_000, emas: 1_200_000 },
				age: 57,
			});
		});

		it("says what's wrong in each field, in order, and keeps nothing until it's right", async () => {
			salary();
			const user = userEvent.setup();
			await visit();
			await user.click(editEpf());
			await type(W.sejahtera, "5000000.01");
			await user.type(box(W.monthly), "100000.01");
			await user.type(box(W.invest), "100000000.01");
			await save();
			expect(
				within(sheet()).getByText(message(W.errAccount("RM 5,000,000.01"))),
			).toBeInTheDocument();
			expect(
				within(sheet()).getByText(message(W.errMonthly("RM 100,000.01"))),
			).toBeInTheDocument();
			expect(
				within(sheet()).getByText(message(W.errItem("RM 100,000,000.01"))),
			).toBeInTheDocument();
			await waitFor(() => expect(box(W.sejahtera)).toHaveFocus());
			await type(W.sejahtera, "5000000");
			await save();
			await waitFor(() => expect(box(W.monthly)).toHaveFocus());
			expect(kept()).toBeNull();
		});

		behaviour(
			"takes a click and typing in a new item's account: it starts empty, not RM 0.00 (#436)",
			async () => {
				salary();
				const user = userEvent.setup();
				await visit();
				await user.click(editEpf());
				// A click leaves the caret at the end of what's there.
				await user.click(box(W.persaraan));
				await user.keyboard("{End}68000");
				expect(shown(W.persaraan)).toBe("68000");
				await user.tab();
				expect(shown(W.persaraan)).toBe("RM 68,000.00");
				expect(total()).toBe(norm(`${W.total} RM 68,000.00`));
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptEpf()?.epf).toEqual({
					persaraan: 6_800_000,
					sejahtera: 0,
					fleksibel: 0,
				});
			},
		);

		it("keeps a minus sign as typed and says so in each field, saving nothing (#436)", async () => {
			salary();
			const user = userEvent.setup();
			await visit();
			await user.click(editEpf());
			await type(W.sejahtera, "-500");
			expect(shown(W.sejahtera)).toBe("-500");
			await user.type(box(W.monthly), "-100");
			// Formatted as typed, minus sign and all, once left.
			expect(shown(W.sejahtera)).toBe("-RM 500.00");
			await user.type(box(W.invest), "-5");
			const paid = sheet().querySelector<HTMLInputElement>("#epf-paid");
			if (!paid) throw new Error("no paid-in field");
			await user.type(paid, "-1");
			await save();
			// The account, the voluntary amount, i-Invest and the amount paid in, each with its own.
			expect(within(sheet()).getAllByText(message(W.errNegative))).toHaveLength(
				4,
			);
			await waitFor(() => expect(box(W.sejahtera)).toHaveFocus());
			await type(W.sejahtera, "500");
			await save();
			await waitFor(() => expect(box(W.monthly)).toHaveFocus());
			await type(W.monthly, "0");
			await save();
			await waitFor(() => expect(box(W.invest)).toHaveFocus());
			await type(W.invest, "0");
			await save();
			await waitFor(() => expect(paid).toHaveFocus());
			expect(kept()).toBeNull();
		});

		behaviour(
			"reopens a saved item's 0.00 accounts empty, so typing there lands; saved unchanged, they stay 0 and keep the day entered (PM436-2)",
			async () => {
				salary();
				own([
					{
						...EPF_ITEM,
						epf: { persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 },
					},
				]);
				const user = userEvent.setup();
				await visit();
				await user.click(editEpf());
				expect(shown(W.persaraan)).toBe("RM 45,000.00");
				expect(shown(W.sejahtera)).toBe("");
				expect(shown(W.fleksibel)).toBe("");
				expect(total()).toBe(norm(`${W.total} RM 45,000.00`));
				// Saved as it opened: still 0, and not typed again, so the day entered stays.
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptEpf()).toMatchObject({
					epf: { persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 },
					enteredOn: "2026-11-20",
				});
				// A click and typing in an empty account lands, and is saved.
				await user.click(editEpf());
				await user.click(box(W.sejahtera));
				await user.keyboard("{End}94000");
				await user.tab();
				expect(shown(W.sejahtera)).toBe("RM 94,000.00");
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptEpf()).toMatchObject({
					epf: { persaraan: 4_500_000, sejahtera: 9_400_000, fleksibel: 0 },
					enteredOn: "2026-12-10",
				});
			},
		);

		behaviour(
			"leaves an account below 0.00 out of the total while it shows its error (QA436-4)",
			async () => {
				salary();
				const user = userEvent.setup();
				await visit();
				await user.click(editEpf());
				await type(W.persaraan, "68000");
				await type(W.sejahtera, "-500");
				await type(W.fleksibel, "1");
				await user.tab();
				expect(total()).toBe(norm(`${W.total} RM 68,001.00`));
				await type(W.sejahtera, "500");
				await user.tab();
				expect(total()).toBe(norm(`${W.total} RM 68,501.00`));
			},
		);

		it("keeps an age typed with a fraction and says it isn't whole, rather than reading 27.5 as 275 (#436)", async () => {
			const user = userEvent.setup();
			await visit();
			await user.click(editEpf());
			await user.type(box(W.age), "27.5");
			expect(shown(W.age)).toBe("27.5");
			await save();
			expect(
				within(sheet()).getByText(message(W.errAgeNotWhole)),
			).toBeInTheDocument();
			expect(kept()).toBeNull();
		});

		it("says when i-Simpan passes EPF's RM 100,000.00 a year, never for i-Topup, and never stops a save", async () => {
			salary();
			const user = userEvent.setup();
			await visit();
			await user.click(editEpf());
			await user.type(box(W.monthly), "9000");
			const line = W.yearLimit("RM 108,000.00");
			expect(within(sheet()).queryByText(message(line))).toBeNull();
			await user.click(within(sheet()).getByRole("radio", { name: W.simpan }));
			expect(within(sheet()).getByText(message(line))).toBeInTheDocument();
			await user.click(within(sheet()).getByRole("radio", { name: W.topup }));
			expect(within(sheet()).queryByText(message(line))).toBeNull();
			await user.click(within(sheet()).getByRole("radio", { name: W.simpan }));
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptEpf()).toMatchObject({ monthly: 900_000, route: "simpan" });
		});

		it("from 55, shows accounts saved under 55 moved into Akaun 55, with the note, until the form is saved (#279, 12)", async () => {
			salary({ age: 56 });
			own([EPF_ITEM]);
			const { container } = await visit();
			expect(read(epfRow())).toBe(
				norm(
					`${W.epfName} ${W.monthYear(11, 2026)} RM 60,000.00 ${W.edit} ${W.accounts55Line("RM 60,000.00", "RM 0.00")} ${W.moved}`,
				),
			);
			await userEvent.setup().click(editEpf());
			expect(within(sheet()).getByText(message(W.moved))).toBeInTheDocument();
			expect(shown(W.akaun55)).toBe("RM 60,000.00");
			// 0.00 opens empty (PM436-2).
			expect(shown(W.emas)).toBe("");
			expect(await axe(container)).toHaveNoViolations();
			// Nothing is moved in storage until it's saved.
			expect(keptEpf()?.epf).toEqual(EPF_ITEM.epf);
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(read(epfRow())).not.toContain(norm(W.moved));
			expect(keptEpf()).toMatchObject({
				epf: { akaun55: 6_000_000, emas: 0 },
				// Saved as moved, not typed again: still the day they were entered.
				enteredOn: "2026-11-20",
			});
		});

		behaviour(
			"moves focus only where it's asked: Edit, the form's first account, the account that's wrong, Save, then Edit again",
			async () => {
				salary();
				const user = userEvent.setup();
				await visit();
				const { stops, stop } = focusStops();
				await user.click(editEpf());
				await waitFor(() => expect(box(W.persaraan)).toHaveFocus());
				await type(W.fleksibel, "5000000.01");
				await save();
				await waitFor(() => expect(box(W.fleksibel)).toHaveFocus());
				await type(W.fleksibel, "1000");
				await save();
				await waitFor(() => expect(editEpf()).toHaveFocus());
				stop();
				const edited = norm(W.editLabel("RM 1,000.00"));
				expect(stops).toEqual([
					`button: ${norm(W.editNotEntered)}`,
					`dialog: ${W.epfName}`,
					"input: #epf-persaraan",
					"input: #epf-fleksibel",
					`button: ${W.save}`,
					"input: #epf-fleksibel",
					`button: ${W.save}`,
					`button: ${edited}`,
				]);
			},
		);

		behaviour(
			"shows i-Invest on its own line with no voluntary amount, and takes 0.00 as none (QA311-3)",
			async () => {
				salary();
				own([{ ...EPF_ITEM, invest: { value: 200_000, asAt: "2026-11" } }]);
				const user = userEvent.setup();
				await visit();
				expect(epfRow().querySelector('[data-line="voluntary"]')).toBeNull();
				expect(read(epfRow().querySelector('[data-line="invest"]'))).toBe(
					norm(W.investLine("RM 2,000.00", W.monthYear(11, 2026))),
				);
				await user.click(editEpf());
				await user.clear(box(W.invest));
				await user.type(box(W.invest), "0");
				// 0.00 isn't an entry: no month of its own, nothing to check, and saved as none.
				expect(
					within(sheet()).queryByRole("group", { name: W.investAsAt }),
				).toBeNull();
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptEpf()).not.toHaveProperty("invest");
				expect(epfRow().querySelector('[data-line="invest"]')).toBeNull();
			},
		);

		behaviour(
			"keeps an Akaun 55 the page moved past RM 5,000,000.00 as it is; only a figure typed is held to the most (PM311-3)",
			async () => {
				salary({ age: 56 });
				own([
					{
						...EPF_ITEM,
						epf: {
							persaraan: 500_000_000,
							sejahtera: 13_000_000,
							fleksibel: 55,
						},
					},
				]);
				const user = userEvent.setup();
				await visit();
				await user.click(editEpf());
				expect(shown(W.akaun55)).toBe("RM 5,130,000.55");
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptEpf()).toMatchObject({
					epf: { akaun55: 513_000_055, emas: 0 },
				});
				// Read back, and still shown as it is.
				expect(read(epfRow())).toContain(
					norm(W.accounts55Line("RM 5,130,000.55", "RM 0.00")),
				);
				// Typed, the most an account takes applies.
				await user.click(editEpf());
				await type(W.akaun55, "5200000");
				await save();
				expect(
					within(sheet()).getByText(message(W.errAccount("RM 5,200,000.00"))),
				).toBeInTheDocument();
				await waitFor(() => expect(box(W.akaun55)).toHaveFocus());
				// Put back as it was: kept again.
				await type(W.akaun55, "5130000.55");
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			},
		);

		behaviour(
			"doesn't count EPF among the 50 items: with 49 others, one more can still be added",
			async () => {
				own([
					EPF_ITEM,
					...Array.from({ length: 49 }, (_, i) => ({
						id: 10 + i,
						kind: "bank",
						name: "",
						asAt: "2026-12",
						value: 100,
					})),
				]);
				await visit();
				expect(screen.getByRole("button", { name: W.add })).toBeInTheDocument();
			},
		);

		it.runIf(W.englishIn)(
			"leaves no English on the row, the form and its errors",
			async () => {
				salary({ age: 56 });
				own([
					{
						...EPF_ITEM,
						monthly: 900_000,
						route: "simpan",
						invest: { value: 100, asAt: "2026-01" },
					},
				]);
				const user = userEvent.setup();
				const { container } = await visit();
				await user.click(editEpf());
				await type(W.akaun55, "6000000");
				await save();
				const english = W.englishIn?.(read(container.ownerDocument.body)) ?? [];
				expect(english).toEqual([]);
			},
		);
	});
}

// Tests only (#310): What you own's units × price items: unit trusts, shares and gold. Run by
// WhatYouOwnScreen.test.tsx in English and WhatYouOwnScreen.ms.test.tsx in Malay.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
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
	WHOLE,
} from "./page-setup";

export function unitsCases(W: PageWords) {
	describe(`${W.path}: units × price on What you own (#310)`, () => {
		const {
			behaviour,
			visit,
			list,
			addButton,
			sheet,
			rows,
			EPF_NONE,
			nameIn,
			add,
			tileName,
			bank,
		} = pageSetup(W);

		describe("units × price: unit trusts, shares and gold (#310)", () => {
			const [unitTrust, shares, gold] = W.groups[1][1].map(([name]) => name);
			const unitsIn = (form: HTMLElement, label = W.units) =>
				within(form).getByRole("textbox", { name: label });
			const priceIn = (form: HTMLElement, label = W.priceUnit) =>
				within(form).getByRole("textbox", { name: label });
			const totalIn = (form: HTMLElement) =>
				form.querySelector('[data-figure="total"]');
			async function open(
				user: ReturnType<typeof userEvent.setup>,
				tile: string,
			) {
				await user.click(addButton());
				await user.click(
					within(sheet()).getByRole("button", { name: tileName(tile) }),
				);
				const form = sheet();
				await waitFor(() => expect(nameIn(form)).toHaveFocus());
				return form;
			}
			const savedUnits = (items: Record<string, unknown>[]) =>
				localStorage.setItem(
					whatYouOwnStorageKey,
					JSON.stringify({
						version: 1,
						items: items.map((each, i) => ({
							id: i + 1,
							kind: "unittrust",
							name: "",
							asAt: "2026-12",
							units: "1250.5",
							price: "0.7321",
							...each,
						})),
					}),
				);

			it("adds a unit trust: units and a price a unit, the total as it's typed, the line in the list, and the units kept as text", async () => {
				const user = userEvent.setup();
				const { unmount } = await visit();
				const form = await open(user, unitTrust);
				expect(form).toHaveAccessibleName(unitTrust);
				// No value field: units and the price take its place, both with the help line.
				expect(
					within(form).queryByRole("textbox", { name: W.value }),
				).toBeNull();
				expect(description(unitsIn(form))).toBe(W.unitsHelp);
				expect(description(priceIn(form))).toBe(W.unitsHelp);
				expect(unitsIn(form)).toHaveAttribute("inputmode", "decimal");
				expect(priceIn(form)).toHaveAttribute("inputmode", "decimal");
				expect(totalIn(form)).toBeNull();
				await user.type(nameIn(form), "Index fund");
				await user.type(unitsIn(form), "1,250.5");
				expect(totalIn(form)).toBeNull();
				await user.type(priceIn(form), "0.7321");
				// 1,250.5 × RM 0.7321 = RM 915.49105, rounded once to RM 915.49.
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 915.49`));
				expect(totalIn(form)).toHaveAttribute("data-sen", "91549");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() => expect(addButton()).toHaveFocus());
				const row = norm(
					`Index fund ${unitTrust} ${W.monthYear(12, 2026)} RM 915.49 ${W.needsAge} ${W.edit} ${W.unitsLine("1,250.5", "RM 0.7321")}`,
				);
				expect(read(list())).toBe(
					norm(
						`${W.listHeading} ${W.listHeading} ${W.tableHead} ${W.groups[0][0]} ${EPF_NONE} ${W.groups[1][0]} ${row}`,
					),
				);
				expect(figure("own")).toHaveAttribute("data-sen", "91549");
				expect(
					screen.getByRole("button", {
						name: named(W.editLabel("Index fund", "RM 915.49")),
					}),
				).toBeInTheDocument();
				// Kept as the decimal strings read, never a number in ringgit, and no value.
				expect(kept()).toEqual({
					version: 5,
					items: [
						{
							id: 1,
							kind: "unittrust",
							name: "Index fund",
							asAt: "2026-12",
							units: "1250.5",
							price: "0.7321",
						},
					],
				});
				unmount();
				await visit();
				expect(rows()).toEqual([row]);
			});

			it("gold takes grams and a price a gram; one share is one unit; the total adds them, each rounded once", async () => {
				const user = userEvent.setup();
				await visit();
				let form = await open(user, gold);
				expect(form).toHaveAccessibleName(gold);
				await user.type(unitsIn(form, W.grams), "20");
				await user.type(priceIn(form, W.priceGram), "RM 512.40");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 10,248.00`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				form = await open(user, shares);
				await user.type(unitsIn(form), "1");
				// Half a sen goes up: 1 × RM 0.005 is RM 0.01.
				await user.type(priceIn(form), "0.005");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 0.01`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(rows()).toEqual([
					norm(
						`${gold} ${W.monthYear(12, 2026)} RM 10,248.00 ${W.needsAge} ${W.edit} ${W.gramsLine("20", "RM 512.40")}`,
					),
					norm(
						`${shares} ${W.monthYear(12, 2026)} RM 0.01 ${W.needsAge} ${W.edit} ${W.unitsLine("1", "RM 0.005")}`,
					),
				]);
				expect(figure("own")).toHaveAttribute("data-sen", "1024801");
				expect(kept()?.items).toEqual([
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
						price: "0.005",
					},
				]);
			});

			it("says what to do: not a number, more than 4 decimals, 0 or below; focus on the first field that's wrong; nothing kept", async () => {
				const user = userEvent.setup();
				await visit();
				const form = await open(user, unitTrust);
				const save = within(form).getByRole("button", { name: W.save });
				// Nothing said until Save.
				expect(within(form).queryByText(W.errorNotNumber)).toBeNull();
				await user.click(save);
				expect(unitsIn(form)).toHaveFocus();
				expect(unitsIn(form)).toHaveAttribute("aria-invalid", "true");
				expect(priceIn(form)).toHaveAttribute("aria-invalid", "true");
				expect(within(form).getAllByText(W.errorNotNumber)).toHaveLength(2);
				// The errors follow what's typed.
				await user.type(unitsIn(form), "12.34567");
				expect(within(form).getByText(W.errorDecimals)).toBeInTheDocument();
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "abc");
				expect(within(form).getAllByText(W.errorNotNumber)).toHaveLength(2);
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "0");
				expect(within(form).getByText(W.errorNotAboveZero)).toBeInTheDocument();
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "10");
				expect(unitsIn(form)).not.toHaveAttribute("aria-invalid");
				await user.type(priceIn(form), "-1");
				expect(within(form).getByText(W.errorNotAboveZero)).toBeInTheDocument();
				await user.click(save);
				expect(priceIn(form)).toHaveFocus();
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "1.00001");
				expect(within(form).getByText(W.errorDecimals)).toBeInTheDocument();
				// Zeros after the 4th place are fine.
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "1.230000");
				expect(within(form).queryByText(W.errorDecimals)).toBeNull();
				expect(priceIn(form)).not.toHaveAttribute("aria-invalid");
				expect(kept()).toBeNull();
			});

			it("units × price over RM 100,000,000.00 quotes the product on the price, which takes focus; under RM 0.01 says so too", async () => {
				const user = userEvent.setup();
				await visit();
				const form = await open(user, shares);
				await user.type(unitsIn(form), "9999999.9999");
				await user.type(priceIn(form), "10.0001");
				// 9,999,999.9999 × RM 10.0001 = RM 100,000,999.99899999: up to RM 100,001,000.00.
				const total = "RM 100,001,000.00";
				expect(read(totalIn(form))).toBe(norm(`${W.total} ${total}`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(priceIn(form)).toHaveFocus();
				const tooLarge = within(form).getByText(
					message(W.errorTooLarge(total)),
				);
				// Each amount is kept whole where it fits, else breaks after a comma (PM310-1).
				expect(tooLarge.innerHTML).toContain(
					`${WHOLE}RM&nbsp;100,<wbr>001,<wbr>000.00</span>`,
				);
				expect(tooLarge.innerHTML).toContain(
					`${WHOLE}(RM&nbsp;100,<wbr>000,<wbr>000.00</span>`,
				);
				// The Total, an amount alone, breaks only after a comma too (CR310-5).
				expect(totalIn(form)?.innerHTML).toBe(
					`<span>${W.total}</span><span class="min-w-0 tabular-nums wrap-anywhere">RM&nbsp;100,<wbr>001,<wbr>000.00</span>`,
				);
				expect(unitsIn(form)).not.toHaveAttribute("aria-invalid");
				// The most an item takes: 9,999,999.9999 × RM 10 rounds up to RM 100,000,000.00.
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "10");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 100,000,000.00`));
				expect(
					within(form).queryByText(message(W.errorTooLarge(total))),
				).toBeNull();
				// A product under half a sen is nothing: RM 0.00.
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "1");
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "0.0049");
				expect(read(totalIn(form))).toBe(norm(`${W.total} RM 0.00`));
				await user.click(within(form).getByRole("button", { name: W.save }));
				// Each number is above 0, so the error says it's their total (PM310-2).
				expect(
					within(form).getByText(W.errorTotalZeroAdding),
				).toBeInTheDocument();
				expect(within(form).queryByText(W.errorZeroAdding)).toBeNull();
				expect(priceIn(form)).toHaveFocus();
				expect(kept()).toBeNull();
				// Back to the most, which saves.
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "9999999.9999");
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "10");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()?.items[0]).toMatchObject({
					units: "9999999.9999",
					price: "10",
				});
				expect(figure("own")).toHaveAttribute("data-sen", "10000000000");
			});

			behaviour(
				"Edit opens the units and price as kept; a change is saved as text, and Remove names the value",
				async () => {
					savedUnits([{ name: "Fund" }]);
					const user = userEvent.setup();
					await visit();
					await user.click(
						screen.getByRole("button", {
							name: named(W.editLabel("Fund", "RM 915.49")),
						}),
					);
					const form = sheet();
					expect(unitsIn(form)).toHaveValue("1250.5");
					expect(priceIn(form)).toHaveValue("0.7321");
					expect(read(totalIn(form))).toBe(norm(`${W.total} RM 915.49`));
					expect(
						within(form).getByRole("button", {
							name: named(W.removeLabel("Fund", "RM 915.49")),
						}),
					).toBeInTheDocument();
					await user.clear(priceIn(form));
					await user.type(priceIn(form), "0.000001");
					await user.click(within(form).getByRole("button", { name: W.save }));
					expect(within(form).getByText(W.errorDecimals)).toBeInTheDocument();
					await user.clear(priceIn(form));
					await user.type(priceIn(form), "0.75");
					await user.click(within(form).getByRole("button", { name: W.save }));
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					// 1,250.5 × RM 0.75 = RM 937.875: up to RM 937.88.
					expect(kept()?.items).toEqual([
						{
							id: 1,
							kind: "unittrust",
							name: "Fund",
							asAt: "2026-12",
							units: "1250.5",
							price: "0.75",
						},
					]);
					expect(rows()).toEqual([
						norm(
							`Fund ${unitTrust} ${W.monthYear(12, 2026)} RM 937.88 ${W.needsAge} ${W.edit} ${W.unitsLine("1,250.5", "RM 0.75")}`,
						),
					]);
				},
			);

			it("lists less than one unit, or one, as the copy words it", async () => {
				savedUnits([
					{ units: "0.5", price: "2" },
					{ units: "1", price: "2" },
				]);
				await visit();
				expect(rows()).toEqual([
					norm(
						`${unitTrust} ${W.monthYear(12, 2026)} RM 1.00 ${W.needsAge} ${W.edit} ${W.unitsLine("0.5", "RM 2.00")}`,
					),
					norm(
						`${unitTrust} ${W.monthYear(12, 2026)} RM 2.00 ${W.needsAge} ${W.edit} ${W.unitsLine("1", "RM 2.00")}`,
					),
				]);
			});

			it("editing, a product under RM 0.01 says so and offers Remove", async () => {
				savedUnits([{ name: "Fund" }]);
				const user = userEvent.setup();
				await visit();
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel("Fund", "RM 915.49")),
					}),
				);
				const form = sheet();
				await user.clear(priceIn(form));
				await user.type(priceIn(form), "0.0001");
				await user.clear(unitsIn(form));
				await user.type(unitsIn(form), "1");
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(within(form).getByText(W.errorTotalZero)).toBeInTheDocument();
				expect(priceIn(form)).toHaveFocus();
			});

			behaviour(
				"takes at most 24 characters of units or a price, typed or pasted (CR310-4)",
				async () => {
					const user = userEvent.setup();
					await visit();
					const form = await open(user, shares);
					const thirty = "1".repeat(30);
					await user.type(unitsIn(form), thirty);
					expect(unitsIn(form)).toHaveValue("1".repeat(24));
					await user.click(priceIn(form));
					await user.paste(`RM ${thirty}`);
					expect(priceIn(form)).toHaveValue(`RM ${"1".repeat(21)}`);
				},
			);

			behaviour(
				"a units line's figures break only after a thousands comma (QA310-1)",
				async () => {
					savedUnits([
						{ kind: "shares", units: "9999999.9999", price: "10" },
						{ kind: "gold", units: "1", price: "99999999.9999" },
					]);
					await visit();
					const lines = [...document.querySelectorAll("[data-units]")];
					expect(lines.map(read)).toEqual([
						norm(W.unitsLine("9,999,999.9999", "RM 10.00")),
						norm(W.gramsLine("1", "RM 99,999,999.9999")),
					]);
					// Each figure with a comma is kept whole where it fits, else breaks after a comma.
					expect(lines[0].innerHTML).toContain(
						`${WHOLE}9,<wbr>999,<wbr>999.9999</span>`,
					);
					expect(lines[0].innerHTML).toContain(" RM&nbsp;10.00");
					expect(lines[1].innerHTML).toContain(
						`${WHOLE}RM&nbsp;99,<wbr>999,<wbr>999.9999</span>`,
					);
				},
			);

			behaviour(
				"reads a saved units item only if its units and price read, and keeps one it can't as it is",
				async () => {
					savedUnits([
						{ name: "Good" },
						{ name: "Float", units: 1250.5 },
						{ name: "Five places", price: "0.73215" },
						{ name: "Too much", units: "100000000", price: "1.01" },
					]);
					const user = userEvent.setup();
					await visit();
					expect(rows().map((row) => row.split(" ")[0])).toEqual(["Good"]);
					await add(user, bank, "5", "New");
					expect(kept()?.items.map(({ id, name }) => [id, name])).toEqual([
						[1, "Good"],
						[2, "Float"],
						[3, "Five places"],
						[4, "Too much"],
						[5, "New"],
					]);
				},
			);

			behaviour(
				"has no axe violations with units items listed and a units form showing its errors",
				async () => {
					savedUnits([
						{ name: "Fund" },
						{ kind: "gold", units: "20", price: "512.4" },
					]);
					const user = userEvent.setup();
					const { container } = await visit();
					expect(await axe(container)).toHaveNoViolations();
					const form = await open(user, gold);
					await user.type(unitsIn(form, W.grams), "20");
					await user.type(priceIn(form, W.priceGram), "512.4");
					expect(await axe(document.body)).toHaveNoViolations();
					await user.clear(priceIn(form, W.priceGram));
					await user.click(within(form).getByRole("button", { name: W.save }));
					expect(await axe(document.body)).toHaveNoViolations();
				},
			);
		});
	});
}

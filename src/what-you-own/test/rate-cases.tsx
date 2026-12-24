// Tests only (#316, #444): projecting an item on What you own at the person's own rate, and that
// rate's limits, in one language. Run by WhatYouOwnScreen.projection.test.tsx in English and
// WhatYouOwnScreen.projection.ms.test.tsx in Malay.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { norm, read } from "#/design-system/test/text";
import type { Item } from "../index";
import {
	figures,
	ITEMS,
	kept,
	named,
	own,
	type ProjectionWords,
	projectionSetup,
	saveSalary,
} from "./projection-setup";

export function rateCases(W: ProjectionWords) {
	describe(`${W.path}: a rate of the person's own (#316)`, () => {
		const { behaviour, visit, rowOf, row, shows, sheet, edit, rateBox } =
			projectionSetup(W);

		it("takes the person's own rate in place of the record, and goes back with 'Use the published record'", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			let form = await edit(user, W.names.th, "RM 10,000.00");
			expect(
				within(form).queryByRole("button", { name: W.backToRecord }),
			).toBeNull();
			await user.type(rateBox(form), "1");
			// A positive rate below inflation says so, under the field.
			expect(read(form)).toContain(norm(W.below("1.00%", "1.8%")));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).toMatchObject({ kind: "th", ownRate: 100 });
			const f = figures({ ...ITEMS[1], ownRate: 100 } as Item);
			shows("th", W.atOwn(f.median, "1.00%"));
			expect(row("th")).not.toContain(f.medianYear);
			expect(row("th")).toContain(norm(W.below("1.00%", "1.8%")));
			expect(row("th")).not.toContain(norm(W.basis.th));
			// Back to the published record.
			form = await edit(user, W.names.th, "RM 10,000.00");
			await user.click(
				within(form).getByRole("button", { name: W.backToRecord }),
			);
			expect(rateBox(form)).toHaveValue("");
			expect(rateBox(form)).toHaveFocus();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).not.toHaveProperty("ownRate");
			expect(row("th")).toContain(norm(W.basis.th));
		});

		it("a market item: no rate suggested; its own rate may be below zero, within -50% to 50%", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			const form = await edit(user, W.names.prs, "RM 15,000.00");
			expect(rateBox(form)).toHaveAccessibleDescription(W.ownRateHelp);
			expect(rateBox(form)).toHaveValue("");
			expect(
				within(form).queryByRole("button", { name: W.backToRecord }),
			).toBeNull();
			await user.type(rateBox(form), "-60");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(rateBox(form)).toHaveAccessibleDescription(
				expect.stringContaining(W.rateMarket),
			);
			expect(rateBox(form)).toHaveFocus();
			await user.clear(rateBox(form));
			await user.type(rateBox(form), "-3");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			const f = figures({ ...ITEMS[4], ownRate: -300 } as Item);
			shows("prs", W.atOwn(f.median, "-3.00%"));
		});

		it("a scheme's own rate is 0.00% to 15.00% (#444)", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			const form = await edit(user, W.names.th, "RM 10,000.00");
			await user.type(rateBox(form), "15.01");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(rateBox(form)).toHaveAccessibleDescription(
				expect.stringContaining(W.rateScheme),
			);
			expect(kept()?.items[1]).not.toHaveProperty("ownRate");
			await user.clear(rateBox(form));
			await user.type(rateBox(form), "15");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).toMatchObject({ kind: "th", ownRate: 1500 });
		});

		behaviour(
			"a market item's own rate may go past 15.00%, up to 50.00% (#444)",
			async () => {
				saveSalary();
				own(ITEMS);
				await visit();
				const user = userEvent.setup();
				const form = await edit(user, W.names.prs, "RM 15,000.00");
				await user.type(rateBox(form), "50");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()?.items[4]).toMatchObject({ kind: "prs", ownRate: 5000 });
			},
		);

		behaviour(
			"a minus sign on a scheme's own rate shows the error, not the old value (QA316-1)",
			async () => {
				saveSalary();
				own([{ ...ITEMS[1], ownRate: 150 } as Item]);
				await visit();
				const user = userEvent.setup();
				const form = await edit(user, W.names.th, "RM 10,000.00");
				await user.clear(rateBox(form));
				await user.type(rateBox(form), "-2");
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(screen.getByRole("dialog")).toBe(form);
				expect(rateBox(form)).toHaveAccessibleDescription(
					expect.stringContaining(W.rateScheme),
				);
				expect(rateBox(form)).toHaveAttribute("aria-invalid", "true");
				expect(rateBox(form)).toHaveFocus();
				expect(kept()?.items[0]).toMatchObject({ ownRate: 150 });
			},
		);

		it("EPF's own rate below 2.50% on Konvensional savings says the legal minimum", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			await user.click(
				screen.getByRole("button", {
					name: named(W.edit(W.names.epf, "RM 54,000.00")),
				}),
			);
			const form = sheet();
			await user.type(rateBox(form), "2");
			expect(read(form)).toContain(norm(W.epfMinimum));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(row("epf")).toContain(norm(W.epfMinimum));
			const f = figures({ ...ITEMS[7], ownRate: 200 } as Item);
			expect(f.low).toBe(f.high);
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).toHaveAttribute("data-basis", "own");
		});
	});
}

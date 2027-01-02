// The guides under More in the header on laptop and wider (#224, #225, #308, #321).

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { freshHeader, more, NAV, nav, visit, W } from "./test/header";

freshHeader();

vi.mock("#/devtools", () => ({ default: () => null }));

describe("the Loans and credit guides in More (#224, #225)", () => {
	for (const prefix of ["", "/ms"])
		it(`${prefix}/ccris: marks More, says so closed, and ticks ${NAV.ccris} in its own section`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/ccris`);
			expect(
				within(nav())
					.getAllByRole("link")
					.filter((a) => a.hasAttribute("aria-current")),
			).toEqual([]);
			expect(more()).toHaveAttribute("data-current", "true");
			expect(more()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: W.NAV.more });
			const items = within(
				within(menu).getByRole("group", { name: W.NAV.guidesLoans }),
			).getAllByRole("menuitem");
			expect(items.map((i) => i.getAttribute("href"))).toEqual([
				`${prefix}/ccris`,
				`${prefix}/interest`,
			]);
			const [ccris, interest] = items;
			expect(ccris).toHaveAccessibleName(`${W.NAV.ccris} ${W.NAV.thisPage}`);
			expect(ccris).toHaveAccessibleDescription(W.NAV.lines.ccris);
			expect(ccris).toHaveAttribute("data-current", "true");
			expect(ccris.querySelector("svg")).toHaveClass("lucide-file-search");
			expect(interest).toHaveAccessibleName(W.NAV.interest);
			expect(interest).toHaveAccessibleDescription(W.NAV.lines.interest);
			expect(interest).not.toHaveAttribute("data-current");
		});
	for (const prefix of ["", "/ms"])
		it(`${prefix}/interest: marks More, and ticks ${NAV.interest} after What is CCRIS?, with its icon`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/interest`);
			expect(more()).toHaveAttribute("data-current", "true");
			expect(more()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: W.NAV.more });
			const [ccris, interest] = within(
				within(menu).getByRole("group", { name: W.NAV.guidesLoans }),
			).getAllByRole("menuitem");
			expect(ccris).not.toHaveAttribute("data-current");
			expect(interest).toHaveAttribute("href", `${prefix}/interest`);
			expect(interest).toHaveAccessibleName(
				`${W.NAV.interest} ${W.NAV.thisPage}`,
			);
			expect(interest).toHaveAccessibleDescription(W.NAV.lines.interest);
			expect(interest).toHaveAttribute("data-current", "true");
			expect(interest.querySelector("svg")).toHaveClass("lucide-percent");
		});
});

describe("the Savings and investments guides in More (#308, #321)", () => {
	for (const guide of ["savings-and-investments", "check-a-firm"] as const)
		it(`/${guide}: marks More, and ticks ${NAV[guide]} alone, each page with its line`, async () => {
			const user = userEvent.setup();
			await visit(`/${guide}`);
			expect(more()).toHaveAccessibleDescription(NAV.hasThisPage);
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: NAV.more });
			const items = within(
				within(menu).getByRole("group", { name: NAV.guidesSavings }),
			).getAllByRole("menuitem");
			const pages = [
				"savings-and-investments",
				"check-a-firm",
				// A section of EPF's page, never marked as this page.
				"epf-accounts",
			] as const;
			expect(items).toHaveLength(pages.length);
			for (const [i, page] of pages.entries()) {
				expect(items[i]).toHaveAccessibleName(
					page === guide ? `${NAV[page]} ${NAV.thisPage}` : NAV[page],
				);
				expect(items[i]).toHaveAccessibleDescription(NAV.lines[page]);
			}
			expect(
				within(menu)
					.getAllByRole("menuitem")
					.filter((item) => item.hasAttribute("data-current")),
			).toHaveLength(1);
		});
});

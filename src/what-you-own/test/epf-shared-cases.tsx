// Tests only (#311): the one EPF figure What you own shares with Your map, the Simulator and Salary's
// details, in one language: which way it goes, the dividends it's projected on, the day it was
// entered, and another tab's change. Run by WhatYouOwnScreen.epf.test.tsx in English and
// WhatYouOwnScreen.epf.ms.test.tsx in Malay.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { norm } from "#/design-system/test/text";
import type { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";
import {
	DETAILS,
	EPF_ITEM,
	type EpfWords,
	epfSetup,
	keptEpf,
	message,
	own,
	read,
	salary,
} from "./epf-setup";

export function epfSharedCases(W: EpfWords) {
	describe(`${W.path}: EPF shared with Your map, the Simulator and Salary (#311)`, () => {
		const { behaviour, visit, sheet, epfRow, editEpf, box, save, type } =
			epfSetup(W);
		async function go(router: ReturnType<typeof getRouter>, path: string) {
			await act(() => router.navigate({ to: path }));
			await screen.findByRole("heading", { level: 1 });
			await act(async () => {});
		}

		it("carries Your map's saved figure in: under 55 as Akaun Persaraan, from 55 into Akaun 55 with the note to split it", async () => {
			salary({
				savingsNow: {
					amount: 4_500_000,
					band: "under-55",
					enteredOn: "2026-10-01",
				},
			});
			const { unmount } = await visit();
			expect(read(epfRow())).toBe(
				norm(
					`${W.epfName} ${W.monthYear(10, 2026)} RM 45,000.00 ${W.edit} ${W.accountsLine("RM 45,000.00", "RM 0.00", "RM 0.00")}`,
				),
			);
			unmount();
			clear();
			clearWhatYouOwn();
			salary({
				age: 57,
				savingsNow: {
					amount: 30_000_000,
					band: "55-to-59",
					enteredOn: "2026-10-01",
				},
			});
			await visit();
			expect(read(epfRow())).toBe(
				norm(
					`${W.epfName} ${W.monthYear(10, 2026)} RM 300,000.00 ${W.edit} ${W.accounts55Line("RM 300,000.00", "RM 0.00")} ${W.combined}`,
				),
			);
			expect(keptEpf()).toMatchObject({ combined: true });
			await userEvent.setup().click(editEpf());
			expect(
				within(sheet()).getByText(message(W.combined)),
			).toBeInTheDocument();
			await type(W.akaun55, "280000");
			await type(W.emas, "20000");
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptEpf()).not.toHaveProperty("combined");
			expect(read(epfRow())).not.toContain(norm(W.combined));
		});

		behaviour(
			"is one figure with Your map: Akaun Persaraan saved here is what Your map's EPF retirement savings tile projects from, and the other accounts aren't (#421)",
			async () => {
				salary();
				const user = userEvent.setup();
				const { router } = await visit();
				await user.click(editEpf());
				await type(W.persaraan, "45000");
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				const tileFigure = () =>
					document.querySelector('[data-tile="retire"] [data-figure="retire"]');
				await go(router, W.mapPath);
				expect(tileFigure()?.getAttribute("data-now")).toBe("4500000");
				// tests/fixtures/projection-golden.json: 30 on RM5,000 with RM45,000, the median to RM1,000.
				expect(tileFigure()?.getAttribute("data-sen")).toBe("78700000");
				await go(router, W.path);
				await user.click(editEpf());
				await type(W.persaraan, "50000");
				await type(W.fleksibel, "1000");
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await go(router, W.mapPath);
				// Fleksibel isn't Your map's: it stays on What you own.
				expect(tileFigure()?.getAttribute("data-now")).toBe("5000000");
			},
		);

		it("asks which dividends EPF's projections use, kept with Salary's details: Your map, the Simulator and this page follow it (#90, #421)", async () => {
			salary();
			own([EPF_ITEM]);
			const user = userEvent.setup();
			const { container, router } = await visit();
			await user.click(editEpf());
			const choice = within(sheet()).getByRole("radiogroup", {
				name: W.dividends,
			});
			expect(
				within(choice)
					.getAllByRole("radio")
					.map((r) => [
						norm(r.closest("label")?.textContent ?? ""),
						(r as HTMLInputElement).checked,
					]),
			).toEqual([
				[norm(W.conventional), true],
				[norm(W.syariah), false],
			]);
			expect(await axe(container)).toHaveNoViolations();
			// The own rate's note names the record chosen: conventional's years, then Syariah's.
			const years = () => norm(sheet().textContent ?? "");
			expect(years()).toContain("2016");
			await user.click(within(choice).getByRole("radio", { name: W.syariah }));
			expect(years()).not.toContain("2016");
			expect(years()).toContain("2017");
			// Nothing is kept until Save; Cancel keeps conventional.
			await user.click(within(sheet()).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(
				JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}").savingsType,
			).toBe("conventional");
			await user.click(editEpf());
			await user.click(within(sheet()).getByRole("radio", { name: W.syariah }));
			await save();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(
				JSON.parse(localStorage.getItem(salaryStorageKey) ?? "{}"),
			).toMatchObject({ ...DETAILS, savingsType: "syariah" });
			// This page's EPF line uses Syariah's record now.
			await user.click(editEpf());
			expect(
				within(sheet()).getByRole("radio", { name: W.syariah }),
			).toBeChecked();
			await user.click(within(sheet()).getByRole("button", { name: W.cancel }));
			// Your map's tile: Akaun Persaraan RM 45,000.00 at 30 on RM5,000, Syariah's median
			// (tests/fixtures/projection-golden.json: RM751,067.83).
			await go(router, W.mapPath);
			expect(
				document
					.querySelector('[data-tile="retire"] [data-figure="retire"]')
					?.getAttribute("data-sen"),
			).toBe("75100000");
		});

		behaviour(
			"doesn't ask which dividends without Salary's details to keep the choice with",
			async () => {
				own([EPF_ITEM]);
				const user = userEvent.setup();
				await visit();
				await user.click(editEpf());
				expect(
					within(sheet()).queryByRole("radiogroup", { name: W.dividends }),
				).toBeNull();
			},
		);

		behaviour(
			"doesn't ask which dividends while a link's EPF shows: the choice is the link's",
			async () => {
				salary();
				const user = userEvent.setup();
				await visit(`${W.path}#own=bank:1&epf=85000`);
				try {
					await user.click(editEpf());
					expect(
						within(sheet()).queryByRole("radiogroup", { name: W.dividends }),
					).toBeNull();
				} finally {
					// The link's unsaved details stay in this tab: not for the tests after.
					sessionStorage.clear();
				}
			},
		);

		behaviour(
			'moves the day the accounts were entered only when one changes: Your map\'s "Entered" (#89)',
			async () => {
				salary();
				own([EPF_ITEM]);
				const user = userEvent.setup();
				await visit();
				// The voluntary amount alone: the accounts' day stays.
				await user.click(editEpf());
				await user.type(box(W.monthly), "100");
				await user.click(within(sheet()).getByRole("radio", { name: W.topup }));
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptEpf()?.enteredOn).toBe("2026-11-20");
				// An account: today.
				await user.click(editEpf());
				await type(W.fleksibel, "6500");
				await save();
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptEpf()?.enteredOn).toBe("2026-12-10");
			},
		);

		behaviour(
			"follows another tab: Your map's figure, and Salary's age, show here at once",
			async () => {
				salary();
				own([EPF_ITEM]);
				await visit();
				// That tab's build keeps what Salary's record was last given (`salaryCopy`), as this one does.
				const next = JSON.stringify({
					version: 2,
					items: [
						{
							...keptEpf(),
							epf: { ...EPF_ITEM.epf, persaraan: 5_000_000 },
						},
					],
				});
				localStorage.setItem(whatYouOwnStorageKey, next);
				await act(async () => {
					window.dispatchEvent(
						new StorageEvent("storage", {
							key: whatYouOwnStorageKey,
							newValue: next,
						}),
					);
				});
				expect(read(epfRow())).toContain(
					norm(W.accountsLine("RM 50,000.00", "RM 9,000.00", "RM 6,000.00")),
				);
				// Salary saves the new age, keeping Your map's figure as it was (saveSalaryParts).
				const { savingsNow } = JSON.parse(
					localStorage.getItem(salaryStorageKey) ?? "{}",
				);
				salary({ age: 55, savingsNow });
				await act(async () => {
					window.dispatchEvent(
						new StorageEvent("storage", { key: salaryStorageKey }),
					);
				});
				expect(read(epfRow())).toContain(norm(W.moved));
			},
		);

		it("opens EPF's form from Your map's link (#edit-epf), and gives focus to EPF's Edit when it closes", async () => {
			salary({ age: 57 });
			// Followed from Your map's EPF retirement savings tile, which asks for EPF here while
			// there's none (#421). Your map reads a hash for a prefilled link as it goes (spec #181).
			const { router, unmount } = await visit(W.mapPath);
			await userEvent
				.setup()
				.click(
					within(
						document.querySelector('[data-tile="retire"]') as HTMLElement,
					).getByRole("link", { name: W.mapTile }),
				);
			await screen.findByRole("heading", { level: 1, name: W.listHeading });
			await waitFor(() => expect(sheet()).toHaveAccessibleName(W.epfName));
			await waitFor(() => expect(router.history.location.hash).toBe(""));
			await userEvent
				.setup()
				.click(within(sheet()).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			unmount();
			// Typed into the address.
			await visit(`${W.path}#edit-epf`);
			await waitFor(() => expect(sheet()).toHaveAccessibleName(W.epfName));
			expect(
				within(sheet()).queryByRole("button", { name: W.back }),
			).toBeNull();
			await userEvent
				.setup()
				.click(within(sheet()).getByRole("button", { name: W.cancel }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(editEpf()).toHaveFocus());
		});
	});
}

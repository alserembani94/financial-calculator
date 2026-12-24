// Tests only (#316): projections on What you own, on the whole page in one language: each entry at
// the retirement age in today's money, a range on its own published record or one figure at the
// person's own rate (never ringgit of the year on the row, PM316-1), the below-inflation line, a
// scheme's latest declared rate on its own entry and never beside another's, ASNB's Class B
// question, the row's order (value first, PM316-2), and the note under the list: what today's money
// means, no age, EPF's form's age without a salary (CR316-7), or the age reached or passed. A rate
// of the person's own is in rate-cases.tsx. WhatYouOwnScreen.projection.test.tsx runs it in English
// and .projection.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/what-you-own-copy.md (§5, §8, §10 and §25's drafts), never imported from the
// wording modules. The figures come from ../projections.ts, whose arithmetic
// tests/projection-item.test.ts checks.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import { PROJECTION_MAX } from "#/projection/item";
import { getRouter } from "#/router";
import { simulatorStorageKey } from "#/simulator/storage";
import { PageLanguage } from "#/site/page-language";
import type { Item } from "../index";
import { ProjectionCell } from "../Projection";
import { type EntryProjection, savedSettings } from "../projections";
import { whatYouOwnStorageKey } from "../storage";
import {
	BANK,
	figures,
	ITEMS,
	kept,
	own,
	type ProjectionWords,
	projectionSetup,
	saveSalary,
} from "./projection-setup";

export function projectionCases(W: ProjectionWords) {
	describe(`${W.path}: projections (#316)`, () => {
		const { behaviour, visit, list, rowOf, row, shows, sheet, edit, rateBox } =
			projectionSetup(W);
		const note = () => document.querySelector('[data-note="projections"]');

		it("shows each scheme at 60 in today's money, a range on its own record, with ringgit of that year", async () => {
			saveSalary();
			own(ITEMS);
			const { container } = await visit();
			const [asnb, th, sspn, bank] = ITEMS.slice(0, 4).map((item) =>
				figures(item),
			);
			for (const [kind, f, basis] of [
				["asnb", asnb, W.basis.asnb],
				["th", th, W.basis.th],
				["sspn", sspn, W.basis.sspn],
				["bank", bank, W.basis.bank],
			] as const) {
				if (!f) throw new Error(kind);
				// BNM's record is narrow: RM 8,000 rounds to one figure at both ends (CR438-1).
				shows(
					kind,
					f.low === f.high
						? W.atOne(f.low, basis)
						: W.atRange(f.low, f.high, basis),
				);
				expect(f.low === f.high, kind).toBe(kind === "bank");
				// Ringgit of the year isn't on the row (PM316-1).
				expect(row(kind), kind).not.toContain(f.lowYear);
				expect(row(kind), kind).not.toContain("2056");
			}
			// One figure typed by hand, not worked out with the page's own code.
			shows("bank", W.atOne("RM 6,000", W.basis.bank));
			// EPF on its dividend record, with the salary's contributions.
			const epf = figures({ ...ITEMS[7] });
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).not.toBeNull();
			expect(epf.low).not.toBe(epf.high);
			// Bank savings: even the record's highest is below inflation.
			// Inflation shows to one decimal, as on Your map (CR316-5).
			expect(row("bank")).toContain(norm(W.belowRecord("1.04%", "1.8%")));
			expect(row("th")).not.toContain(norm(W.belowRecord("3.50%", "1.8%")));
			// The note under the list names the retirement age and says what today's money means.
			expect(read(note())).toBe(
				norm(`${W.uses(60)} ${W.todaysMoney} ${W.changeAge}`),
			);
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"an empty bank account reads less than RM 1,000 at 60, as one figure, and doesn't say it falls (#450, PM450-2; CR438-1)",
			async () => {
				saveSalary();
				const empty: Item = { ...BANK, value: 0 };
				own([empty]);
				await visit();
				const f = figures(empty);
				expect([f.low, f.high, f.lowYear, f.highYear]).toEqual(
					Array(4).fill("RM\u00a00"),
				);
				shows("bank", W.atLess(W.basis.bank));
				expect(row("bank")).not.toContain(
					norm(W.atRange(f.low, f.high, W.basis.bank)[0]),
				);
				expect(rowOf("bank").querySelector('[data-line="below"]')).toBeNull();
				expect(row("bank")).not.toContain(norm(W.belowRecord("1.04%", "1.8%")));
			},
		);

		it("a deposit at its own rate, a market item waiting for one, and nothing for a house", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const fd = figures(ITEMS[5]);
			shows("fd", W.atDeposit(fd.median, "3.85%"));
			expect(row("fd")).not.toContain(fd.medianYear);
			expect(row("prs")).toContain(norm(W.needsRate(60)));
			expect(
				rowOf("property").querySelector('[data-line^="projection"]'),
			).toBeNull();
			expect(row("property")).not.toContain("60");
			own([{ ...ITEMS[5], rate: undefined } as Item]);
			window.dispatchEvent(
				new StorageEvent("storage", { key: whatYouOwnStorageKey }),
			);
			await waitFor(() =>
				expect(row("fd")).toContain(norm(W.needsDepositRate(60))),
			);
		});

		it("shows a scheme's latest declared rate on its own entry, never beside another scheme's", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			expect(row("asnb")).toContain(norm(W.latest.asnb));
			expect(row("th")).toContain(norm(W.latest.th));
			expect(row("sspn")).toContain(norm(W.latest.sspn));
			const rows = list().querySelectorAll("[data-row]");
			for (const li of rows) {
				const kind = li.getAttribute("data-kind");
				const latest = li.querySelectorAll('[data-line="latest"]');
				// At most one declared rate a row, and only the row's own scheme's.
				expect(latest.length, String(kind)).toBeLessThanOrEqual(1);
				for (const line of latest)
					expect(line.getAttribute("data-scheme")).toBe(kind);
				const text = read(li);
				const others = Object.entries(W.latest).filter(([k]) => k !== kind);
				for (const [, other] of others)
					expect(text, `${kind} row`).not.toContain(norm(other));
				// One rate basis on a row: never two schemes' records named together.
				const bases = Object.values(W.basis).filter((b) =>
					text.includes(norm(b)),
				);
				expect(bases.length, `${kind} row`).toBeLessThanOrEqual(1);
			}
			// Each declared rate shows once on the whole page.
			const page = read(document.body);
			for (const line of Object.values(W.latest))
				expect(page.split(norm(line)).length - 1).toBe(1);
			// No declared rate for bank savings: BNM's average isn't a declaration.
			expect(rowOf("bank").querySelector('[data-line="latest"]')).toBeNull();
		});

		it("asks ASNB's Class B question; yes uses the record after zakat", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			const form = await edit(user, W.names.asnb, "RM 20,000.00");
			const group = within(form).getByRole("radiogroup", { name: W.classB });
			expect(group).toHaveAccessibleDescription(W.classBHelp);
			expect(within(group).getByRole("radio", { name: W.no })).toBeChecked();
			expect(rateBox(form)).toHaveAccessibleDescription(
				W.ownRateHelpRecord(W.basis.asnb),
			);
			await user.click(within(group).getByRole("radio", { name: W.yes }));
			expect(rateBox(form)).toHaveAccessibleDescription(
				W.ownRateHelpRecord(W.basis.asnbClassB),
			);
			expect(await axe(form)).toHaveNoViolations();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({ kind: "asnb", classB: true });
			const f = figures({ ...ITEMS[0], classB: true } as Item);
			shows("asnb", W.atRange(f.low, f.high, W.basis.asnbClassB));
			// The declared rate is ASB's full one: on a Class B entry it says so (QA316-3).
			expect(row("asnb")).toContain(norm(W.latestClassB));
			expect(row("asnb")).not.toContain(norm(W.latest.asnb));
		});

		behaviour(
			"opens an entry's form from the Simulator's \"Edit on What you own\" (#edit-5, #318), and the hash goes",
			async () => {
				saveSalary();
				own(ITEMS);
				const router = getRouter(
					createMemoryHistory({ initialEntries: [`${W.path}#edit-5`] }),
				);
				await act(() => router.load());
				const view = render(<RouterProvider router={router} />);
				await screen.findByRole("heading", { level: 1 });
				await waitFor(() => expect(sheet()).toBeTruthy());
				expect(rateBox(sheet())).toBeTruthy();
				expect(within(sheet()).getByDisplayValue("RM 15,000.00")).toBeTruthy();
				await waitFor(() => expect(router.history.location.hash).toBe(""));
				// Nothing here opened it: on close, focus goes to that entry's Edit (CR318-3).
				const user = userEvent.setup();
				await user.keyboard("{Escape}");
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() =>
					expect(document.getElementById("own-5-edit")).toHaveFocus(),
				);
				view.unmount();
				// And after Save.
				const again = getRouter(
					createMemoryHistory({ initialEntries: [`${W.path}#edit-5`] }),
				);
				await act(() => again.load());
				const saved = render(<RouterProvider router={again} />);
				await waitFor(() => expect(sheet()).toBeTruthy());
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() =>
					expect(document.getElementById("own-5-edit")).toHaveFocus(),
				);
				saved.unmount();
				// An entry that isn't on the list: nothing opens, and the hash goes too.
				const other = getRouter(
					createMemoryHistory({ initialEntries: [`${W.path}#edit-99`] }),
				);
				await act(() => other.load());
				render(<RouterProvider router={other} />);
				await screen.findByRole("heading", { level: 1 });
				await waitFor(() => expect(other.history.location.hash).toBe(""));
				expect(screen.queryByRole("dialog")).toBeNull();
			},
		);

		it("EPF's i-Simpan past its yearly limit is counted up to it, and its row says so; i-Topup's isn't (#445)", async () => {
			saveSalary();
			const simpan = { ...ITEMS[7], monthly: 1_000_000, route: "simpan" };
			own([simpan as Item]);
			const view = await visit();
			expect(row("epf")).toContain(norm(W.epfYearCap));
			// Kept as entered: the entry itself isn't changed or blocked.
			expect(kept()?.items[0]).toMatchObject({ monthly: 1_000_000 });
			view.unmount();
			own([{ ...simpan, route: "topup" } as Item]);
			await visit();
			expect(row("epf")).not.toContain(norm(W.epfYearCap));
			expect(list().querySelector('[data-line="epf-year-cap"]')).toBeNull();
		});

		it("without an age saved, says projections need one and links Salary's form; nothing is projected", async () => {
			own(ITEMS);
			const { container } = await visit();
			expect(read(note())).toBe(norm(`${W.noAge} ${W.noAgeLink}`));
			expect(row("asnb")).toContain(norm(W.needsAge));
			expect(
				within(note() as HTMLElement).getByRole("link", { name: W.noAgeLink }),
			).toHaveAttribute("href", expect.stringMatching(/\/salary#edit$/));
			expect(list().querySelector('[data-line="projection"]')).toBeNull();
			expect(list().querySelector('[data-line="needs-rate"]')).toBeNull();
			// A scheme's declared rate is a fact about it, shown all the same.
			expect(row("asnb")).toContain(norm(W.latest.asnb));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("with the age saved at the retirement age, or past it, says nothing is projected", async () => {
			saveSalary(60);
			own(ITEMS);
			const view = await visit();
			expect(read(note())).toBe(norm(`${W.ageReached(60, 60)} ${W.changeAge}`));
			expect(row("asnb")).toContain(norm(W.reached));
			expect(list().querySelector('[data-line="projection"]')).toBeNull();
			view.unmount();
			saveSalary(65);
			await visit();
			expect(read(note())).toBe(norm(`${W.ageReached(65, 60)} ${W.changeAge}`));
		});

		it("without a salary saved, uses the age given in EPF's form: what doesn't need a salary projects, and EPF says what it leaves out (CR316-7)", async () => {
			const epf = { ...ITEMS[7], age: 37 } as Item;
			own([...ITEMS.slice(0, 7), epf]);
			const { container } = await visit();
			expect(read(note())).toBe(
				norm(`${W.uses(60)} ${W.todaysMoney} ${W.changeAge}`),
			);
			const asnb = figures(ITEMS[0], 23);
			shows("asnb", W.atRange(asnb.low, asnb.high, W.basis.asnb));
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).not.toBeNull();
			expect(row("epf")).toContain(norm(W.epfNoSalary));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("projects to the Simulator's retirement age, says where it's set, and follows another tab's change (CR317-7, CR317-8)", async () => {
			saveSalary();
			own(ITEMS);
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({ version: 1, retire: 65 }),
			);
			await visit();
			const at65 = figures(ITEMS[0], 35);
			expect(read(note())).toBe(
				norm(`${W.uses(65)} ${W.todaysMoney} ${W.changeAge}`),
			);
			shows("asnb", W.atRange(at65.low, at65.high, W.basis.asnb));
			expect(
				within(note() as HTMLElement).getByRole("link", { name: W.changeAge }),
			).toHaveAttribute("href", W.path.replace("what-you-own", "simulator"));

			// Another tab sets 50 on the Simulator: the figures follow.
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({ version: 1, retire: 50 }),
			);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: simulatorStorageKey }),
				);
			});
			await waitFor(() =>
				expect(read(note())).toBe(
					norm(`${W.uses(50)} ${W.todaysMoney} ${W.changeAge}`),
				),
			);
			const at50 = figures(ITEMS[0], 20);
			shows("asnb", W.atRange(at50.low, at50.high, W.basis.asnb));

			// A retirement age at the person's age: nothing projected, and where to change it.
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({ version: 1, retire: 30 }),
			);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: simulatorStorageKey }),
				);
			});
			await waitFor(() =>
				expect(read(note())).toBe(
					norm(`${W.ageReached(30, 30)} ${W.changeAge}`),
				),
			);
			expect(list().querySelector('[data-line="projection"]')).toBeNull();

			// Cleared (Clear saved details, or no record): back to 60.
			localStorage.removeItem(simulatorStorageKey);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: simulatorStorageKey }),
				);
			});
			await waitFor(() =>
				expect(read(note())).toBe(
					norm(`${W.uses(60)} ${W.todaysMoney} ${W.changeAge}`),
				),
			);
		});

		behaviour(
			"a newer build's Simulator record: its retirement age is read all the same",
			async () => {
				saveSalary();
				own(ITEMS);
				localStorage.setItem(
					simulatorStorageKey,
					JSON.stringify({ version: 2, retire: 58, compare: 1 }),
				);
				await visit();
				expect(read(note())).toBe(
					norm(`${W.uses(58)} ${W.todaysMoney} ${W.changeAge}`),
				);
			},
		);

		it("EPF's form's age at 60 or past it says it's that age, not Salary's", async () => {
			own([{ ...ITEMS[7], age: 61 } as Item]);
			await visit();
			expect(read(note())).toBe(
				norm(`${W.ageReachedEpf(61, 60)} ${W.changeAge}`),
			);
		});

		behaviour(
			"heads each figure with its column and its item for screen readers; things have what's left after the loan (#525)",
			async () => {
				saveSalary();
				own(ITEMS);
				await visit();
				/** A figure's headers, as its cell names them. */
				const headers = (kind: string, selector: string) =>
					(rowOf(kind).querySelector(selector)?.closest("td")?.headers ?? "")
						.split(" ")
						.map((id) => read(document.getElementById(id)));
				const money = ["Money and schemes", W.names.asnb];
				expect(headers("asnb", "[data-as-at]")).toEqual(["As at", ...money]);
				expect(headers("asnb", '[data-figure="value"]')).toEqual([
					"Now",
					...money,
				]);
				expect(headers("asnb", '[data-line="projection"]')).toEqual([
					"At 60, in today's money",
					...money,
				]);
				expect(headers("property", '[data-line="no-loan"]')).toEqual([
					"Yours after the loan",
					"Things",
					"Property",
				]);
			},
		);

		it("says i-Invest units aren't in EPF's projection, only when they're entered (#438)", async () => {
			saveSalary();
			own([
				{ ...ITEMS[7], invest: { value: 1_000_000, asAt: "2026-11" } } as Item,
			]);
			const { container, unmount } = await visit();
			const line = rowOf("epf").querySelector('[data-line="epf-invest"]');
			expect(read(line)).toBe(norm(W.epfInvest));
			// After the line that says what the figure rests on.
			expect(line?.previousElementSibling).toHaveAttribute(
				"data-line",
				"basis",
			);
			expect(await axe(container)).toHaveNoViolations();
			unmount();
			own([ITEMS[7]]);
			await visit();
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).not.toBeNull();
			expect(row("epf")).not.toContain(norm(W.epfInvest));
		});

		behaviour(
			"shows projected figures to RM1,000, and the values typed to the sen (#438)",
			async () => {
				saveSalary();
				// RM 20,000.55 typed: the row keeps its sen; the projection has none.
				own([{ ...ITEMS[0], value: 2_000_055 } as Item]);
				await visit();
				const line = rowOf("asnb").querySelector('[data-line="projection"]');
				expect(read(line)).not.toMatch(/\.\d\d\b/);
				expect(read(line)).toMatch(/RM\s[\d,]+,000 /);
				expect(Number(line?.getAttribute("data-low")) % 100_000).toBe(0);
				expect(Number(line?.getAttribute("data-high")) % 100_000).toBe(0);
				expect(row("asnb")).toContain("RM 20,000.55");
			},
		);

		it("at RM 1 trillion in today's money, says more than it, with no range (#438, CR316-1)", async () => {
			saveSalary();
			// PRS: a market item keeps rates up to 50% (#444); a scheme stops at 15%.
			const big = {
				id: 1,
				kind: "prs",
				name: "",
				asAt: "2026-12",
				value: 10_000_000_000,
				ownRate: 5000,
			} as Item;
			own([big]);
			await visit();
			const line = rowOf("prs").querySelector('[data-line="projection"]');
			expect(read(line)).toBe(norm(W.beyond));
			expect(read(line)).not.toContain(".00");
			expect(read(rowOf("prs").querySelector('[data-line="beyond"]'))).toBe(
				norm(W.beyondNote),
			);
		});

		it("a figure that rounds below RM1,000 reads less than RM 1,000, never RM 0 (CR438-1)", async () => {
			saveSalary(30);
			// RM 400 in a bank account at BNM's record: under RM 500 at 60 in today's money, both ends.
			const bank = { ...ITEMS[3], value: 40_000 } as Item;
			// RM 300 at the person's own 1.00% a year, a year from 60.
			const asnb = { ...ITEMS[0], value: 30_000, ownRate: 100 } as Item;
			own([bank]);
			const view = await visit();
			expect(figures(bank).low).toBe(figures(bank).high);
			expect(figures(bank).high).toBe("RM\u00a00");
			shows("bank", W.atLess(W.basis.bank));
			expect(row("bank")).not.toMatch(/RM 0\b/);
			view.unmount();
			localStorage.clear();
			saveSalary(59);
			own([asnb]);
			await visit();
			expect(figures(asnb, 1).median).toBe("RM\u00a00");
			shows("asnb", W.atLessOwn("1.00%"));
			expect(row("asnb")).not.toMatch(/RM 0\b/);
		});

		behaviour(
			"a range whose ends round to the same RM1,000 shows one figure (CR438-1)",
			async () => {
				saveSalary(59);
				const th = ITEMS[1];
				own([th]);
				await visit();
				const f = figures(th, 1);
				expect(f.low).toBe(f.high);
				shows("th", W.atOne(f.median, W.basis.th));
				expect(row("th")).not.toContain(
					norm(W.atRange(f.low, f.high, W.basis.th)[0]),
				);
			},
		);

		behaviour(
			"only the high estimate at the cap: the middle figure alone, not 'more than' (CR438-2)",
			() => {
				const outcome = (todaysMoney: number) => ({
					rate: 0,
					todaysMoney,
					ringgitOfTheYear: todaysMoney,
					beyondToday: todaysMoney >= PROJECTION_MAX,
					beyondNominal: todaysMoney >= PROJECTION_MAX,
				});
				const entry = (median: number): EntryProjection => ({
					state: "projected",
					on: { basis: "record", record: "asnb", classB: false },
					projection: {
						years: 40,
						inflation: 180,
						basis: "record",
						low: outcome(Math.min(median, 400_000_000_000)),
						median: outcome(median),
						high: outcome(PROJECTION_MAX),
						belowInflation: false,
					},
					withSalary: false,
					yearCapped: false,
				});
				const lines = (median: number) =>
					render(
						<PageLanguage lang={W.path.startsWith("/ms") ? "ms" : "en"}>
							<ProjectionCell
								item={ITEMS[0]}
								entry={entry(median)}
								settings={{ ...savedSettings(), retirementAge: 60 }}
								years={40}
							/>
						</PageLanguage>,
					);
				const view = lines(500_000_000_000);
				const line = view.container.querySelector('[data-line="projection"]');
				expect(read(line)).toBe(
					norm(W.atOne("RM 5,000,000,000", W.basis.asnb)[0]),
				);
				expect(line?.getAttribute("data-high")).toBe("500000000000");
				view.unmount();
				// The middle at the cap too: more than it.
				const capped = lines(PROJECTION_MAX);
				expect(
					read(capped.container.querySelector('[data-line="projection"]')),
				).toBe(norm(W.beyond));
			},
		);

		behaviour(
			"past RM 1 trillion only in ringgit of the year, still shows today's money (CR316-1)",
			async () => {
				saveSalary(37);
				const big = {
					id: 1,
					kind: "prs",
					name: "",
					asAt: "2026-12",
					value: 10_000_000_000,
					ownRate: 5000,
				} as Item;
				own([big]);
				await visit();
				const f = figures(big, 23);
				// RM 749,625,142,441.15, to RM1,000.
				expect(f.median).toBe("RM\u00a0749,625,142,000");
				shows("prs", W.atOwn(f.median, "50.00%"));
				expect(row("prs")).not.toContain(norm(W.beyond));
			},
		);
	});
}

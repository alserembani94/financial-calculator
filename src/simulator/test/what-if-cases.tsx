// Tests only (#318, #445): what the Simulator's total adds up, entry by entry, the what-ifs, the
// amount to compare with, and EPF's yearly limit on what's added, in one language. Run by
// SimulatorScreen.test.tsx in English and SimulatorScreen.ms.test.tsx in Malay.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { formatRinggit } from "#/design-system";
import { norm, read } from "#/design-system/test/text";
import { shownAmount } from "#/projection";
import type { Item } from "#/what-you-own/index";
import { reachedAt } from "../project";
import { allowedOut } from "./guards";
import {
	BANK,
	described,
	EPF,
	expected,
	f,
	HOUSE,
	keepSettings,
	kept,
	named,
	own,
	type PageWords,
	pageSetup,
	saveSalary,
} from "./page-setup";

export function whatIfCases(W: PageWords) {
	describe("The Simulator's entries and what-ifs", () => {
		const { behaviour, behaviours, visit, field, page, byAge, result } =
			pageSetup(W);

		describe(`${W.path}: what's in it, what-ifs and the amount to compare with (#318)`, () => {
			const UNIT: Item = {
				id: 9,
				kind: "unittrust",
				name: "",
				asAt: "2026-12",
				units: "100",
				price: "2",
			} as Item;
			const list = () => screen.getByRole("region", { name: W.parts.heading });
			const row = (key: string) =>
				list().querySelector(`[data-row="${key}"]`) as HTMLElement;
			const box = (name: string) =>
				screen.getByRole("checkbox", { name: named(W.parts.include(name)) });
			const total = () =>
				Number(
					document
						.querySelector('[data-figure="total"]')
						?.getAttribute("data-sen"),
				);
			/** Everything kept on the device, both storages, as text. */
			const everything = () =>
				JSON.stringify([
					Object.entries(localStorage).sort(),
					Object.entries(sessionStorage).sort(),
				]);

			it("an SSPN entry stays in the total, its box on, with a line on what it's usually for; no other entry has it (#451)", async () => {
				saveSalary();
				const SSPN = {
					id: 5,
					kind: "sspn",
					name: "",
					asAt: "2026-12",
					value: 500_000,
				} as Item;
				own([EPF, BANK, SSPN]);
				await visit();
				const sspn = row("5");
				expect(within(sspn).getByRole("checkbox")).toBeChecked();
				expect(read(sspn)).toContain(norm(W.parts.sspn));
				expect(sspn.querySelector('[data-line="sspn"]')?.textContent).toBe(
					W.parts.sspn,
				);
				expect(list().querySelectorAll('[data-line="sspn"]')).toHaveLength(1);
				expect(read(row("epf"))).not.toContain(norm(W.parts.sspn));
				expect(read(row("4"))).not.toContain(norm(W.parts.sspn));
			});

			it("shows each entry's box, value now, estimate and basis in a table, names the things under it, and links to What you own once", async () => {
				saveSalary();
				own([
					{ ...EPF, monthly: 50_000, route: "topup" } as Item,
					BANK,
					HOUSE,
					UNIT,
				]);
				const { container } = await visit();
				const r = expected();
				// What you own's order. The unit trust has no rate, so its box is off and can't be ticked.
				expect(
					[...list().querySelectorAll("[data-row]")].map((part) =>
						part.getAttribute("data-row"),
					),
				).toEqual(["epf", "4", "9"]);
				expect(box(W.parts.names.epf)).toBeChecked();
				expect(box(W.parts.names.bank)).toBeChecked();
				expect(box(W.parts.names.unitTrust)).not.toBeChecked();
				expect(box(W.parts.names.unitTrust)).toBeDisabled();
				for (const name of [
					W.parts.columns.include,
					W.parts.columns.now,
					W.parts.columns.at(60),
				])
					expect(
						within(list()).getByRole("columnheader", { name }),
					).toBeTruthy();

				const epfRow = read(row("epf"));
				expect(epfRow).toContain(norm(formatRinggit(5_400_000)));
				expect(epfRow).toContain(norm(W.parts.monthly(formatRinggit(50_000))));
				expect(epfRow).toContain(norm(W.parts.epfBasis));
				const epfAt = r.parts.find((part) => part.key === "epf")?.at;
				if (!epfAt) throw new Error("no EPF");
				expect(read(row("epf").querySelector('[data-line="at"]'))).toBe(
					norm(f(epfAt.median)),
				);
				expect(read(row("4"))).toContain(norm(W.parts.bankBasis));
				expect(read(row("9"))).toContain(norm(W.parts.noRate));
				expect(read(row("9"))).toContain(norm(W.parts.noRecord));
				expect(read(list())).toContain(
					norm(W.parts.notProjected(W.parts.names.house)),
				);
				// One link for the list, and the unit trust's own, to its form, as that's where its rate goes.
				const whatYouOwn = W.path.replace("simulator", "what-you-own");
				expect(
					within(list())
						.getAllByRole("link")
						.map((link) => [
							link.getAttribute("aria-label") ?? link.textContent,
							link.getAttribute("href"),
						]),
				).toEqual([
					[W.parts.editLabel(W.parts.names.unitTrust), `${whatYouOwn}#edit-9`],
					[W.parts.edit, whatYouOwn],
				]);
				// What-ifs for each entry that can project.
				// Each named with its entry, beginning with what it shows (CR318-5).
				expect(
					within(row("4")).getByRole("button", {
						name: W.parts.tryOtherLabel(W.parts.names.bank),
					}),
				).toHaveTextContent(W.parts.tryOther);
				const names = within(list())
					.getAllByRole("button", {
						name: (name) => name.startsWith(W.parts.tryOther),
					})
					.map((button) => button.getAttribute("aria-label"));
				expect(names).toHaveLength(3);
				expect(new Set(names).size).toBe(3);
				// The amount to compare with, empty, with its help.
				expect(field(W.compare)).toHaveValue("");
				expect(described(field(W.compare))).toBe(norm(W.compareHelp));
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
				expect(await axe(container)).toHaveNoViolations();
			});

			it("an unticked entry leaves the total and the chart, is kept on the device, and comes back when ticked", async () => {
				saveSalary();
				own([EPF, BANK, HOUSE]);
				await visit();
				const user = userEvent.setup();
				const all = expected();
				// Its name ticks it too, as well as the box (#527).
				await user.click(within(row("4")).getByText(W.parts.names.bank));
				const noBank = expected({ off: [4] });
				expect(noBank.at.median).toBeLessThan(all.at.median);
				await waitFor(() =>
					expect(total()).toBe(shownAmount(noBank.at.median)),
				);
				expect(
					byAge()
						.querySelector('[data-figure="60-median"]')
						?.getAttribute("data-sen"),
				).toBe(String(shownAmount(noBank.at.median)));
				expect(read(row("4"))).toContain(norm(W.parts.out));
				expect(kept()).toEqual({ version: 2, off: [4] });

				// EPF's box off: its dotted line and its benchmarks go with it.
				await user.click(box(W.parts.names.epf));
				await waitFor(() =>
					expect(
						screen
							.getByRole("region", { name: W.chart(60) })
							.querySelector('[data-line="also"]'),
					).toBeNull(),
				);
				expect(document.querySelector("[data-benchmarks]")).toBeNull();
				expect(kept()).toEqual({ version: 2, off: [4, "epf"] });
				// EPF out: the rule at 55 and its key line go too (QA318-6).
				expect(
					screen
						.getByRole("region", { name: W.chart(60) })
						.querySelector("[data-mark]"),
				).toBeNull();
				expect(page()).not.toContain(norm(W.key55));

				// Both back on: the total as before, and nothing kept.
				await user.click(box(W.parts.names.epf));
				await user.click(box(W.parts.names.bank));
				await waitFor(() => expect(total()).toBe(shownAmount(all.at.median)));
				expect(page()).toContain(norm(W.key55));
				expect(kept()).toEqual({ version: 1 });
			});

			it("every box off: the line in the result's place, with the list still there", async () => {
				saveSalary();
				own([EPF]);
				keepSettings({ version: 2, off: ["epf"] });
				await visit();
				expect(result()).toBeNull();
				expect(page()).toContain(norm(W.allOff));
				expect(box(W.parts.names.epf)).not.toBeChecked();
			});

			it("what-ifs change the figures here only: never written to storage, and one button goes back to What you own's figures", async () => {
				saveSalary();
				own([EPF, BANK, HOUSE, UNIT]);
				await visit();
				const user = userEvent.setup();
				const before = everything();
				const asOwn = expected();

				await user.click(
					within(row("4")).getByRole("button", {
						name: W.parts.tryOtherLabel(W.parts.names.bank),
					}),
				);
				expect(read(row("4"))).toContain(norm(W.parts.note));
				await user.type(
					within(row("4")).getByRole("textbox", { name: W.parts.extraLabel }),
					"500",
				);
				await user.type(
					within(row("4")).getByRole("textbox", { name: W.parts.rateLabel }),
					"4",
				);
				await user.tab();
				const tried = expected({}, { "4": { extra: 50_000, rate: 400 } });
				await waitFor(() => expect(total()).toBe(shownAmount(tried.at.median)));
				expect(read(row("4"))).toContain(norm(W.parts.whatIf("4.00%")));
				expect(read(row("4"))).toContain(
					norm(W.parts.extra(formatRinggit(50_000))),
				);
				// A rate typed for the unit trust projects it here (#284, 7): it gets its box.
				await user.click(
					within(row("9")).getByRole("button", {
						name: W.parts.tryOtherLabel(W.parts.names.unitTrust),
					}),
				);
				await user.type(
					within(row("9")).getByRole("textbox", { name: W.parts.rateLabel }),
					"5",
				);
				await user.tab();
				await waitFor(() => expect(box(W.parts.names.unitTrust)).toBeChecked());
				// Nothing kept anywhere: localStorage and sessionStorage are as they were.
				expect(everything()).toBe(before);
				expect(kept()).toBeNull();

				// Too much a month: the error, and the last figure that passed stays.
				const extra = within(row("4")).getByRole("textbox", {
					name: W.parts.extraLabel,
				});
				await user.clear(extra);
				await user.type(extra, "100001");
				await user.tab();
				await waitFor(() =>
					expect(extra).toHaveAttribute("aria-invalid", "true"),
				);
				expect(read(row("4"))).toContain(
					norm(W.parts.extraError(formatRinggit(10_000_000))),
				);

				// "Go back" heads What's in it, where the what-ifs are typed (QA318-1).
				const reset = within(list()).getByRole("button", { name: W.reset });
				expect(
					reset.compareDocumentPosition(
						list().querySelector("[data-row]") as Element,
					) & Node.DOCUMENT_POSITION_FOLLOWING,
				).toBeTruthy();
				expect(
					within(screen.getByRole("region", { name: W.settings })).queryByRole(
						"button",
						{ name: W.reset },
					),
				).toBeNull();
				await user.click(reset);
				await waitFor(() => expect(total()).toBe(shownAmount(asOwn.at.median)));
				expect(screen.queryByRole("button", { name: W.reset })).toBeNull();
				expect(
					screen.getByRole("heading", { level: 2, name: W.parts.heading }),
				).toHaveFocus();
				expect(read(row("4"))).toContain(norm(W.parts.bankBasis));
				expect(read(row("9"))).toContain(norm(W.parts.noRecord));
				expect(everything()).toBe(before);
			});

			it("a what-if rate: a deposit or scheme takes 0.00% to 15.00%, a market item -50.00% to 50.00% (#444)", async () => {
				saveSalary();
				own([BANK, UNIT]);
				await visit();
				const user = userEvent.setup();
				const tryRate = async (key: string, name: string, typed: string) => {
					await user.click(
						within(row(key)).getByRole("button", {
							name: W.parts.tryOtherLabel(name),
						}),
					);
					const field = within(row(key)).getByRole("textbox", {
						name: W.parts.rateLabel,
					});
					await user.type(field, typed);
					await user.tab();
					return field;
				};
				const bank = await tryRate("4", W.parts.names.bank, "15.01");
				await waitFor(() =>
					expect(bank).toHaveAttribute("aria-invalid", "true"),
				);
				expect(read(row("4"))).toContain(
					norm(W.parts.rateError("0.00%", "15.00%")),
				);
				await user.clear(bank);
				await user.type(bank, "15");
				await user.tab();
				await waitFor(() => expect(bank).not.toHaveAttribute("aria-invalid"));
				expect(read(row("4"))).toContain(norm(W.parts.whatIf("15.00%")));

				const unit = await tryRate("9", W.parts.names.unitTrust, "50");
				await waitFor(() => expect(box(W.parts.names.unitTrust)).toBeChecked());
				expect(unit).not.toHaveAttribute("aria-invalid");
				expect(read(row("9"))).toContain(norm(W.parts.whatIf("50.00%")));
				await user.clear(unit);
				await user.type(unit, "50.01");
				await user.tab();
				await waitFor(() =>
					expect(unit).toHaveAttribute("aria-invalid", "true"),
				);
				expect(read(row("9"))).toContain(
					norm(W.parts.rateError("-50.00%", "50.00%")),
				);
			});

			it("the amount to compare with: marked on the chart, the age it's reached or not, announced, kept, and removable; no signal and no goal-seeking", async () => {
				saveSalary();
				own([EPF, BANK]);
				const { container } = await visit();
				const user = userEvent.setup();
				const r = expected();
				// An amount the middle scenario reaches before 60, worked from the total unrounded
				// (QA318-2): the first age from which it stays at or above it (CR318-1).
				const target = Math.round(r.path[20].median / 100) * 100;
				const age = reachedAt(r.path, target) ?? 0;
				expect(age).toBeGreaterThan(30);
				expect(age).toBeLessThan(60);
				await user.type(field(W.compare), String(target / 100));
				await user.tab();
				await waitFor(() =>
					expect(kept()).toEqual({ version: 2, compare: target }),
				);
				const line = norm(
					`${W.compareLine(formatRinggit(target))} ${W.reached(age)}`,
				);
				const figure = screen.getByRole("region", { name: W.at(60) });
				expect(read(figure)).toContain(line);
				// Typing the amount leaves the figure as it was: the line is announced on its own,
				// politely, once it settles (CR318-2).
				await waitFor(
					() =>
						expect(
							norm(
								document.querySelector("[data-announce]")?.textContent ?? "",
							),
						).toBe(line),
					{ timeout: 3_000 },
				);
				const card = screen.getByRole("region", { name: W.chart(60) });
				expect(card.querySelector("[data-compare-line]")).not.toBeNull();
				expect(
					norm(card.querySelector("[data-compare-label]")?.textContent ?? ""),
				).toBe(W.yourAmount);
				expect(read(card)).toContain(norm(W.keyCompare));
				// No signal colour, and nothing that works out what would reach it.
				expect(container.querySelector("[data-tone]")).toBeNull();
				// A colour class, prefixed or not (`dark:`, `@md:`), read after its last variant
				// (CR318-6). A field's own invalid state (`data-invalid:`) is the field's, not a signal.
				const signals = [...container.querySelectorAll("main [class]")]
					.flatMap((el) => (el.getAttribute("class") ?? "").split(/\s+/))
					.filter((token) => !/(?:^|:)[\w-]*invalid[\w-]*:/.test(token))
					.map((token) => token.slice(token.lastIndexOf(":") + 1))
					.filter((utility) =>
						/signal|negative|positive|warning|caution/.test(utility),
					);
				expect(signals).toEqual([]);
				expect(allowedOut(page())).not.toMatch(W.forbidden);
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
				expect(await axe(container)).toHaveNoViolations();

				// Past what the middle scenario reaches: not reached by 60.
				await user.clear(field(W.compare));
				await user.type(field(W.compare), "10000000");
				await user.tab();
				await waitFor(() =>
					expect(
						read(screen.getByRole("region", { name: W.at(60) })),
					).toContain(norm(W.notReached(60))),
				);
				expect(allowedOut(page())).not.toMatch(W.forbidden);

				// Past its limit: the error, and the last amount that passed while typing stays
				// (RM 10,000,000.00, on the way to it).
				await user.clear(field(W.compare));
				await user.type(field(W.compare), "100000001");
				await user.tab();
				await waitFor(() =>
					expect(field(W.compare)).toHaveAttribute("aria-invalid", "true"),
				);
				expect(page()).toContain(norm(W.compareError));
				expect(kept()).toEqual({ version: 2, compare: 1_000_000_000 });

				await user.click(screen.getByRole("button", { name: W.compareRemove }));
				await waitFor(() => expect(kept()).toEqual({ version: 1 }));
				expect(field(W.compare)).toHaveValue("");
				expect(field(W.compare)).toHaveFocus();
				expect(document.querySelector("[data-compare-line]")).toBeNull();
				expect(document.querySelector('[data-line="compare"]')).toBeNull();
			});

			behaviour(
				"an amount to compare with of -50,000 keeps its minus, shows its error and isn't saved (#436)",
				async () => {
					saveSalary();
					own([EPF, BANK]);
					await visit();
					const user = userEvent.setup();
					await user.type(field(W.compare), "-50000");
					await user.tab();
					await waitFor(() =>
						expect(field(W.compare)).toHaveAttribute("aria-invalid", "true"),
					);
					expect(field(W.compare)).toHaveValue(formatRinggit(-5_000_000));
					expect(page()).toContain(norm(W.compareError));
					expect(kept()).toBeNull();
				},
			);

			it("an amount already reached now, and staying there: said so, not 'reached at 30' (CR318-1)", async () => {
				saveSalary();
				own([EPF, BANK]);
				keepSettings({ version: 2, compare: 1_000_000 });
				await visit();
				expect(read(screen.getByRole("region", { name: W.at(60) }))).toContain(
					norm(
						`${W.compareLine(formatRinggit(1_000_000))} ${W.reachedNow(60)}`,
					),
				);
			});

			it("an amount far above the projection: named at the top of the chart, with no line, so the projection keeps its height (CR318-9)", async () => {
				saveSalary();
				own([EPF, BANK]);
				keepSettings({ version: 2, compare: 10_000_000_000 });
				await visit();
				const card = screen.getByRole("region", { name: W.chart(60) });
				expect(card.querySelector("[data-compare-line]")).toBeNull();
				expect(
					norm(card.querySelector("[data-compare-label]")?.textContent ?? ""),
				).toBe(W.yourAmountAbove);
				expect(read(card)).toContain(norm(W.keyCompareAbove));
				expect(read(card)).not.toContain(norm(W.keyCompare));
				expect(read(screen.getByRole("region", { name: W.at(60) }))).toContain(
					norm(W.notReached(60)),
				);
			});

			it("EPF's what-ifs: below 2.50% the legal minimum's line; the extra kept within the voluntary limit, and past EPF's yearly limit counted up to it, with one line (QA318-5, QA318-7, #445)", async () => {
				saveSalary();
				own([{ ...EPF, monthly: 50_000, route: "simpan" } as Item, BANK]);
				const { container } = await visit();
				const user = userEvent.setup();
				await user.click(
					within(row("epf")).getByRole("button", {
						name: W.parts.tryOtherLabel(W.parts.names.epf),
					}),
				);
				const rate = within(row("epf")).getByRole("textbox", {
					name: W.parts.rateLabel,
				});
				await user.type(rate, "2");
				await user.tab();
				await waitFor(() =>
					expect(read(row("epf"))).toContain(norm(W.parts.epfMinimum)),
				);
				await user.clear(rate);
				await user.type(rate, "2.5");
				await user.tab();
				await waitFor(() =>
					expect(read(row("epf"))).not.toContain(norm(W.parts.epfMinimum)),
				);
				// RM 500.00 a month already: RM 99,500.00 more at most, with its own error.
				const extra = within(row("epf")).getByRole("textbox", {
					name: W.parts.extraLabel,
				});
				await user.type(extra, "99501");
				await user.tab();
				await waitFor(() =>
					expect(extra).toHaveAttribute("aria-invalid", "true"),
				);
				expect(read(row("epf"))).toContain(
					norm(W.parts.extraError(formatRinggit(9_950_000))),
				);
				await user.clear(extra);
				await user.type(extra, "9000");
				await user.tab();
				// RM 9,500.00 a month in all: RM 114,000.00 a year, past EPF's yearly limit. The projection
				// counts up to it and says so, in place of the year-limit line: one line per limit (#445).
				await waitFor(() =>
					expect(read(row("epf"))).toContain(norm(W.parts.epfYearCap)),
				);
				expect(read(row("epf"))).not.toContain(
					norm(W.parts.yearLimit(formatRinggit(11_400_000))),
				);
				expect(extra).not.toHaveAttribute("aria-invalid", "true");
				expect(allowedOut(page())).not.toMatch(W.forbidden);
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
				expect(await axe(container)).toHaveNoViolations();
			});
		});

		behaviours(`${W.path}: EPF's i-Simpan and its yearly limit (#445)`, () => {
			const row = (key: string) =>
				screen
					.getByRole("region", { name: W.parts.heading })
					.querySelector(`[data-row="${key}"]`) as HTMLElement;
			it("counts i-Simpan up to EPF's yearly limit, with What you own's line, also when a what-if extra takes it past", async () => {
				saveSalary();
				own([{ ...EPF, monthly: 800_000, route: "simpan" } as Item]);
				await visit();
				// RM 96,000.00 a year: within the limit, no line.
				expect(read(row("epf"))).not.toContain(norm(W.parts.epfYearCap));
				const user = userEvent.setup();
				await user.click(
					within(row("epf")).getByRole("button", {
						name: W.parts.tryOtherLabel(W.parts.names.epf),
					}),
				);
				const extra = within(row("epf")).getByRole("textbox", {
					name: W.parts.extraLabel,
				});
				await user.type(extra, "500");
				await user.tab();
				// RM 102,000.00 a year with the extra: counted up to RM 100,000.00, with one line about it.
				await waitFor(() =>
					expect(read(row("epf"))).toContain(norm(W.parts.epfYearCap)),
				);
				expect(read(row("epf"))).not.toContain(
					norm(W.parts.yearLimit(formatRinggit(10_200_000))),
				);
			});

			// A what-if extra typed into EPF's row; the figure at the retirement age, in sen, and the row.
			const withExtra = async (route: "topup" | undefined, extra: string) => {
				own([route ? ({ ...EPF, monthly: 100_000, route } as Item) : EPF]);
				const view = await visit();
				const user = userEvent.setup();
				await user.click(
					within(row("epf")).getByRole("button", {
						name: W.parts.tryOtherLabel(W.parts.names.epf),
					}),
				);
				await user.type(
					within(row("epf")).getByRole("textbox", { name: W.parts.extraLabel }),
					extra,
				);
				await user.tab();
				await waitFor(() =>
					expect(read(row("epf"))).toContain(
						norm(formatRinggit(Number(extra) * 100)),
					),
				);
				const at = () =>
					Number(
						row("epf")
							.querySelector('[data-line="at"]')
							?.getAttribute("data-sen"),
					);
				const result = { sen: at(), text: read(row("epf")) };
				view.unmount();
				return result;
			};

			it("with no voluntary amount, so no route, a what-if extra counts towards the limit: counted up to it, the figure with it (CR445-1)", async () => {
				saveSalary();
				// RM 120,000.00 and RM 108,000.00 a year both count as RM 100,000.00.
				const tenK = await withExtra(undefined, "10000");
				const nineK = await withExtra(undefined, "9000");
				expect(tenK.text).toContain(norm(W.parts.epfYearCap));
				expect(tenK.sen).toBe(nineK.sen);
				expect(tenK.sen).toBeGreaterThan(0);
				// RM 96,000.00 a year is within it, counted in full: less than the limit's figure.
				const eightK = await withExtra(undefined, "8000");
				expect(eightK.text).not.toContain(norm(W.parts.epfYearCap));
				expect(eightK.sen).toBeLessThan(tenK.sen);
				// By i-Topup (RM 1,000.00 a month entered), the extra counts as entered, past the limit.
				const topup = await withExtra("topup", "10000");
				expect(topup.text).not.toContain(norm(W.parts.epfYearCap));
				expect(topup.sen).toBeGreaterThan(tenK.sen);
			});

			it("from 75, when nothing voluntary is projected, an extra past the limit has the year-limit line only", async () => {
				saveSalary(75);
				keepSettings({ version: 1, retire: 80 });
				const past = await withExtra(undefined, "10000");
				expect(past.text).not.toContain(norm(W.parts.epfYearCap));
				expect(past.text).toContain(
					norm(W.parts.yearLimit(formatRinggit(12_000_000))),
				);
			});

			it("says nothing for i-Topup, which doesn't count towards the limit, and is projected as entered", async () => {
				const atSen = async (monthly: number, route: "simpan" | "topup") => {
					saveSalary();
					own([{ ...EPF, monthly, route } as Item]);
					const view = await visit();
					const sen = Number(
						row("epf")
							.querySelector('[data-line="at"]')
							?.getAttribute("data-sen"),
					);
					const text = read(row("epf"));
					view.unmount();
					return { sen, text };
				};
				const topup = await atSen(1_000_000, "topup");
				expect(topup.text).not.toContain(norm(W.parts.epfYearCap));
				// RM 120,000.00 and RM 108,000.00 a year by i-Simpan both count as RM 100,000.00.
				const simpan = await atSen(1_000_000, "simpan");
				expect(simpan.sen).toBe((await atSen(900_000, "simpan")).sen);
				expect(simpan.sen).toBeGreaterThan(0);
				expect(topup.sen).toBeGreaterThan(simpan.sen);
			});
		});
	});
}

// Tests only (#317): the Simulator, on the whole page in one language: the settings with their help
// and DOSM's dated references, the total at the retirement age in today's money with its range and
// ringgit of that year, the chart with EPF's own dotted line and the table by age, EPF's benchmarks
// only at 60, as marks beside EPF's line and set against Your map's figure (the reason line
// otherwise), EPF at 55 and 60 when retiring earlier, contributions stopping at 75, the age that
// isn't above the retirement age, the no-salary and no-age prompts, EPF from the salary alone, the
// settings kept on the device (only those changed; a newer build's record with its own note), and a
// prefilled link's entries. What the total adds up and the what-ifs are in what-if-cases.tsx. Nothing
// to project, which a saved salary no longer reaches, is ../project.test.ts's.
// SimulatorScreen.test.tsx runs both in English and .ms.test.tsx in Malay, each with every expected
// word typed from docs/research/what-you-own-copy.md (§11, §12 and §27's drafts), never imported
// from the wording modules. The figures come from ../project.ts, whose arithmetic
// ../project.test.ts checks.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { formatRinggit, type Sen } from "#/design-system";
import { norm, read } from "#/design-system/test/text";
import { arrive, dropUnsaved, readUnsaved } from "#/prefill/unsaved";
import { projection, shownAmount } from "#/projection";
import { PROJECTION_MAX } from "#/projection/item";
import { shownDetails } from "#/salary/shown";
import type { Item } from "#/what-you-own/index";
import { MEDIAN_WAGE } from "../data";
import { clearSimulator, simulatorStorageKey } from "../storage";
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

/** ASB at the most an entry takes, RM 100,000,000.00, for the cap (#438). */
const BIG: Item = {
	id: 1,
	kind: "asnb",
	name: "",
	asAt: "2026-12",
	value: 10_000_000_000,
};

export function pageCases(W: PageWords) {
	describe("The Simulator's settings and results", () => {
		const { behaviour, behaviours, visit, field, page, byAge, result } =
			pageSetup(W);

		describe(`${W.path}: the Simulator (#317)`, () => {
			it("shows the settings, the total at 60 with its range, the chart, EPF's benchmarks and the table by age", async () => {
				saveSalary();
				own([EPF, BANK, HOUSE]);
				const { container } = await visit();
				const r = expected();
				expect(page()).toContain(norm(W.intro));
				expect(page()).toContain(norm(W.privacy));

				const settings = screen.getByRole("region", { name: W.settings });
				expect(field(W.retire)).toHaveValue("60");
				expect(described(field(W.retire))).toBe(norm(W.retireHelp(30)));
				// The rise starts at the inflation rate (owner, 2026-12-14), so no buying-power note.
				expect(field(W.raise)).toHaveValue("1.77%");
				expect(described(field(W.raise))).toBe(norm(W.raiseHelp));
				expect(read(settings)).not.toContain(norm(W.raiseNote));
				expect(field(W.inflation)).toHaveValue("1.77%");
				expect(described(field(W.inflation))).toBe(norm(W.inflationHelp));
				// With the estimate line under the chart, whose assumptions they are (#526).
				expect(read(result())).toContain(norm(`${W.rules} ${W.estimate}`));
				// What's in it straight after the chart, at every width (#526).
				expect(
					within(screen.getByRole("main"))
						.getAllByRole("heading", { level: 2 })
						.map((heading) => norm(heading.textContent)),
				).toEqual(
					[
						W.settings,
						W.at(60),
						W.chart(60),
						W.parts.heading,
						W.benchmarkSource,
						W.tableCaption,
					].map(norm),
				);

				const figure = screen.getByRole("region", { name: W.at(60) });
				expect(
					figure
						.querySelector('[data-figure="total"]')
						?.getAttribute("data-sen"),
				).toBe(String(shownAmount(r.at.median)));
				expect(read(figure)).toContain(norm(f(r.at.median)));
				expect(read(figure)).toContain(
					norm(W.range(f(r.at.low), f(r.at.high))),
				);
				expect(read(figure)).toContain(
					norm(W.nominal(f(r.ringgitOfTheYear.median), 2056)),
				);
				// What the total adds up: EPF and the bank account; the house isn't projected (PM317-4).
				expect(read(figure)).toContain(
					norm(`${W.count(2, false)} ${W.skipped}`),
				);

				const card = screen.getByRole("region", { name: W.chart(60) });
				expect(
					within(card).getByRole("img", { name: W.chart(60) }),
				).toBeTruthy();
				// The axis is drawn for sight only; its words are the chart's.
				expect(norm(card.textContent ?? "")).toContain(norm(W.end(60)));
				for (const key of [W.key, W.keyAlso, W.key55, W.keyTiers])
					expect(read(card)).toContain(norm(key));
				const benchmarks = screen.getByRole("region", {
					name: W.benchmarkSource,
				});
				for (const name of W.benchmarks)
					expect(read(benchmarks)).toContain(name);
				const epf = r.epf;
				if (!epf) throw new Error("no EPF");
				expect(read(benchmarks)).toContain(
					norm(W.epfAlone(f(epf.at.low), f(epf.at.high))),
				);
				// EPF on its own is its own dotted line, and the tiers are short marks at 60 beside it,
				// their labels in a column of their own, never across the total (PM317-1, QA317-2).
				expect(card.querySelector('[data-line="also"]')).not.toBeNull();
				expect(card.querySelectorAll("[data-tier-mark]")).toHaveLength(3);
				expect(
					card.querySelectorAll("[data-tier-gutter] [data-tier-label]"),
				).toHaveLength(3);
				expect(read(card)).toContain(norm(`${W.also} ${f(epf.path[30] ?? 0)}`));
				// What the tiers are set against: Your map's EPF retirement savings, as Your map shows it.
				const map = projection(
					{
						salary: 500_000,
						otherPay: [],
						age: 30,
						status: "single",
						children: 0,
					},
					4_500_000,
					{ savings: "conventional", year: 2026 },
				);
				if (map.reason !== null) throw new Error(map.reason);
				const basic = map.tiers.basic.amount;
				const mapF = (sen: Sen) =>
					formatRinggit(shownAmount(sen, basic), { whole: true });
				expect(read(benchmarks)).toContain(
					norm(
						W.yourMap(
							mapF(map.scenarios.low.todaysMoney),
							mapF(map.scenarios.high.todaysMoney),
						),
					),
				);
				expect(read(card)).not.toContain(norm(W.benchmarkOnly60));
				expect(read(card)).toContain(norm(W.estimate));

				// The table by age: now, every fifth age, 55 and the retirement age; no hidden twin.
				const table = within(byAge()).getByRole("table", {
					name: W.tableCaption,
				});
				const headers = within(table)
					.getAllByRole("columnheader")
					.map((th) => norm(th.textContent ?? ""));
				expect(headers).toEqual(W.columns);
				const ages = within(table)
					.getAllByRole("rowheader")
					.map((th) => th.textContent);
				expect(ages).toEqual(["30", "35", "40", "45", "50", "55", "60"]);
				expect(
					byAge()
						.querySelector('[data-figure="60-median"]')
						?.getAttribute("data-sen"),
				).toBe(String(shownAmount(r.at.median)));
				expect(within(byAge()).getAllByRole("table")).toHaveLength(1);
				// No signal colour anywhere on the result.
				expect(container.querySelector("[data-tone]")).toBeNull();
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
				expect(await axe(container)).toHaveNoViolations();
			});

			it("retiring at 50: no benchmark, the reason line, and EPF at 55 and 60; saved on the device", async () => {
				saveSalary();
				own([EPF, BANK]);
				await visit();
				const user = userEvent.setup();
				await user.clear(field(W.retire));
				// A half-typed "5" isn't above the age: it isn't kept (CR317-11).
				await user.type(field(W.retire), "5");
				expect(kept()).toBeNull();
				await user.type(field(W.retire), "0");
				const r = expected({ retire: 50 });
				await waitFor(() =>
					expect(screen.getByRole("region", { name: W.at(50) })).toBeTruthy(),
				);
				const card = screen.getByRole("region", { name: W.chart(50) });
				expect(read(card)).not.toContain(norm(W.benchmarkSource));
				expect(card.querySelector("[data-benchmarks]")).toBeNull();
				expect(read(card)).toContain(norm(W.benchmarkOnly60));
				expect(read(card)).not.toContain(norm(W.key55));
				const later = r.epf?.later;
				if (!later) throw new Error("no EPF at 55 and 60");
				expect(read(card)).toContain(
					norm(W.before55(f(later.at55), f(later.at60))),
				);
				// Only what was changed is kept: inflation follows its default (CR317-4). Nothing
				// version 2 added, so version 1, which a #317 build still writes (CR318-8).
				expect(kept()).toEqual({ version: 1, retire: 50 });
			});

			it("at RM 1 trillion: the figure reads 'more than' it, with no range and no ringgit of the year (#438)", async () => {
				saveSalary();
				// RM 100,000,000.00 at 50% a year for 30 years: past the cap in every scenario.
				// PRS: a market item keeps rates up to 50% (#444); a scheme stops at 15%.
				own([{ ...BIG, kind: "prs", ownRate: 5_000 } as Item]);
				const { container } = await visit();
				const r = expected();
				expect(r.at.median).toBe(PROJECTION_MAX);
				const figure = screen.getByRole("region", { name: W.at(60) });
				const total = figure.querySelector('[data-figure="total"]');
				// Said as one piece: "More than RM 1,000,000,000,000".
				expect(read(total)).toBe(norm(`${W.moreThan} RM 1,000,000,000,000`));
				expect(figure.querySelector('[data-figure="range"]')).toBeNull();
				expect(figure.querySelector('[data-figure="nominal"]')).toBeNull();
				expect(read(figure)).not.toContain(
					norm(W.range("RM 1,000,000,000,000", "RM 1,000,000,000,000")),
				);
				const card = screen.getByRole("region", { name: W.chart(60) });
				expect(read(card)).toContain(norm(W.beyond));
				// Under the chart and in the table, said once, not as three identical figures (PM438-1,
				// QA438-2).
				const reading = card.querySelector(
					'[data-slot="reading"][data-figure="beyond"]',
				);
				expect(read(reading)).toBe(norm(W.chartBeyond));
				expect(
					card.querySelector('[data-slot="reading"][data-figure="high"]'),
				).toBeNull();
				expect(read(byAge().querySelector("td[colspan='3']"))).toBe(
					norm(W.chartBeyond),
				);
				const across = byAge().querySelectorAll('[data-figure="60-across"]');
				expect(across.length).toBe(2);
				for (const cell of across) expect(read(cell)).toBe(norm(W.chartBeyond));
				expect(byAge().querySelector('[data-figure="60-high"]')).toBeNull();
				// The first age is as typed, never at the cap.
				expect(byAge().querySelector('[data-figure="30-high"]')).not.toBeNull();
				expect(
					screen.getByRole("slider").getAttribute("aria-valuetext"),
				).toContain("1,000,000,000,000");
				expect(
					screen
						.getByRole("slider")
						.getAttribute("aria-valuetext")
						?.split("1,000,000,000,000").length,
				).toBe(2);
				// Its entry in What's in it says the same.
				const part = document.querySelector('[data-row="1"] [data-line="at"]');
				expect(read(part)).toBe(norm(W.parts.beyond));
				expect(await axe(container)).toHaveNoViolations();
			});

			behaviour(
				"DOSM's sources are one press away in the settings, the prices' with its checked date (#526)",
				async () => {
					saveSalary();
					own([BANK]);
					await visit();
					const settings = screen.getByRole("region", { name: W.settings });
					expect(within(settings).queryAllByRole("link")).toHaveLength(0);
					await userEvent
						.setup()
						.click(within(settings).getByRole("button", { name: W.sources }));
					const links = within(settings).getAllByRole("link");
					expect(links.map((link) => link.getAttribute("href"))).toEqual([
						expect.stringContaining("dosm.gov.my"),
						expect.stringMatching(/^https:/),
					]);
					expect(read(settings)).toContain(MEDIAN_WAGE.year.toString());
					expect(read(settings)).toMatch(/Checked \d{1,2} \w+ 20\d\d/);
				},
			);

			behaviour(
				"with only the high estimate at RM 1 trillion: the middle figure, no range, ringgit of the year (#438)",
				async () => {
					// 18, retiring at 100, no inflation: ASB's highest rate passes the cap, its median doesn't.
					saveSalary(18);
					own(
						Array.from(
							{ length: 50 },
							(_, i) => ({ ...BIG, id: i + 1 }) as Item,
						),
					);
					keepSettings({ version: 1, retire: 100, inflation: 0 });
					await visit();
					const r = expected({ retire: 100, inflation: 0 });
					expect(r.at.high).toBe(PROJECTION_MAX);
					expect(r.at.median).toBeLessThan(PROJECTION_MAX);
					const figure = screen.getByRole("region", { name: W.at(100) });
					expect(read(figure.querySelector('[data-figure="total"]'))).toBe(
						norm(f(r.at.median)),
					);
					expect(read(figure)).not.toContain(norm(W.moreThan));
					expect(figure.querySelector('[data-figure="range"]')).toBeNull();
					expect(read(figure)).toContain(
						norm(W.nominal(f(r.ringgitOfTheYear.median), 2026 + 82)),
					);
				},
			);

			it("past RM 1 trillion only in ringgit of the year: today's figure and range, and 'more than' in ringgit of the year (#438)", async () => {
				saveSalary();
				own([
					{ ...BIG, kind: "prs", value: 6_000_000_000, ownRate: 2_000 } as Item,
				]);
				// The pay rises too, so EPF from it is what gives the figure a range.
				const settings = { retire: 90, raise: 1_500, inflation: 2_000 };
				keepSettings({ version: 1, ...settings });
				await visit();
				const r = expected(settings);
				expect(r.at.high).toBeLessThan(PROJECTION_MAX);
				expect(r.ringgitOfTheYear.median).toBe(PROJECTION_MAX);
				const figure = screen.getByRole("region", { name: W.at(90) });
				expect(read(figure.querySelector('[data-figure="total"]'))).toBe(
					norm(f(r.at.median)),
				);
				expect(read(figure)).toContain(
					norm(W.range(f(r.at.low), f(r.at.high))),
				);
				expect(read(figure)).toContain(norm(W.nominalBeyond(2026 + 60)));
			});

			it("below RM1,000: 'less than RM 1,000', never RM 0, and no range whose ends round alike (CR438-1)", async () => {
				// RM 300 in a bank account, a year from 60.
				saveSalary(59);
				own([{ ...BANK, value: 30_000 } as Item]);
				await visit();
				const user = userEvent.setup();
				const part = document.querySelector('[data-row="4"] [data-line="at"]');
				expect(read(part)).toBe(norm(W.parts.less));
				// EPF from the salary out of the total: the bank account alone.
				await user.click(
					screen.getByRole("checkbox", {
						name: W.parts.include(W.parts.names.epf),
					}),
				);
				const figure = screen.getByRole("region", { name: W.at(60) });
				await waitFor(() =>
					expect(read(figure.querySelector('[data-figure="total"]'))).toBe(
						norm(`${W.lessThan} RM 1,000`),
					),
				);
				expect(figure.querySelector('[data-figure="range"]')).toBeNull();
				expect(read(figure)).toContain(norm(W.nominalLess(2027)));
				expect(read(figure)).not.toMatch(/RM 0\b/);
			});

			it("says i-Invest units aren't projected on EPF's entry, only when they're entered (#438)", async () => {
				saveSalary();
				own([
					{ ...EPF, invest: { value: 1_000_000, asAt: "2026-11" } } as Item,
				]);
				const { unmount } = await visit();
				const line = document.querySelector(
					'[data-row="epf"] [data-line="epf-invest"]',
				);
				expect(read(line)).toBe(norm(W.parts.epfInvest));
				unmount();
				own([EPF]);
				await visit();
				expect(document.querySelector('[data-row="epf"]')).not.toBeNull();
				expect(document.querySelector('[data-line="epf-invest"]')).toBeNull();
			});

			it("retiring past 75: EPF contributions stop at 75, with the line", async () => {
				saveSalary();
				own([EPF]);
				keepSettings({ version: 1, retire: 80 });
				await visit();
				expect(field(W.retire)).toHaveValue("80");
				const card = screen.getByRole("region", { name: W.chart(80) });
				expect(read(card)).toContain(norm(W.above75));
				expect(read(card)).toContain(norm(W.benchmarkOnly60));
			});

			it("a retirement age not above the age: the message and no projection, and it's kept as typed", async () => {
				saveSalary(45);
				own([EPF, BANK]);
				await visit();
				const user = userEvent.setup();
				await user.clear(field(W.retire));
				await user.type(field(W.retire), "45");
				// Not above the age: kept once the field is left (CR317-11).
				expect(kept()).toBeNull();
				await user.tab();
				await waitFor(() => expect(page()).toContain(norm(W.notAbove)));
				expect(result()).toBeNull();
				expect(screen.queryByRole("img", { name: W.chart(45) })).toBeNull();
				expect(screen.queryByRole("region", { name: W.at(45) })).toBeNull();
				expect(kept()).toMatchObject({ retire: 45 });
				// Never changed for the person: a saved age the person has reached stays as it is.
				clearSimulator();
			});

			behaviour(
				"a saved retirement age the person has reached: the message, never a silent change",
				async () => {
					saveSalary(62);
					own([BANK]);
					keepSettings({ version: 1, retire: 60 });
					await visit();
					expect(page()).toContain(norm(W.notAbove));
					expect(field(W.retire)).toHaveValue("60");
					expect(kept()).toMatchObject({ retire: 60 });
				},
			);

			it("a retirement age past 100 shows its error and isn't saved", async () => {
				saveSalary();
				own([EPF]);
				await visit();
				const user = userEvent.setup();
				await user.clear(field(W.retire));
				await user.type(field(W.retire), "101");
				await user.tab();
				await waitFor(() =>
					expect(field(W.retire)).toHaveAttribute("aria-invalid", "true"),
				);
				expect(page()).toContain(norm(W.retireError));
				// Nothing on the way was above the age (1, 10), so nothing is kept (CR317-11).
				expect(kept()).toBeNull();
			});

			behaviour(
				"a minus typed stays as typed: a retirement age of -60 shows its error and isn't saved (#436)",
				async () => {
					saveSalary();
					own([EPF]);
					await visit();
					const user = userEvent.setup();
					await user.clear(field(W.retire));
					await user.type(field(W.retire), "-60");
					await user.tab();
					await waitFor(() =>
						expect(field(W.retire)).toHaveAttribute("aria-invalid", "true"),
					);
					expect(field(W.retire)).toHaveValue("-60");
					expect(page()).toContain(norm(W.retireError));
					expect(kept()).toBeNull();
				},
			);

			it("without a salary: the prompt, no salary increase, and what doesn't depend on salary still projects", async () => {
				own([{ ...EPF, age: 40 } as Item, BANK]);
				const { container } = await visit();
				const prompt = screen.getByRole("region", { name: W.noSalary.title });
				expect(read(prompt)).toContain(norm(W.noSalary.line));
				expect(
					within(prompt).getByRole("link", { name: W.noSalary.button }),
				).toBeTruthy();
				expect(screen.queryByRole("textbox", { name: W.raise })).toBeNull();
				expect(described(field(W.retire))).toBe(norm(W.retireHelp(40)));
				expect(screen.getByRole("region", { name: W.at(60) })).toBeTruthy();
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
				expect(await axe(container)).toHaveNoViolations();
			});

			it("with no age anywhere: only the prompt, which says nothing shows yet (QA317-1)", async () => {
				own([BANK]);
				await visit();
				const prompt = screen.getByRole("region", { name: W.noSalary.title });
				expect(read(prompt)).toContain(norm(W.noSalary.noAge));
				expect(read(prompt)).not.toContain(norm(W.noSalary.line));
				expect(screen.queryByRole("region", { name: W.settings })).toBeNull();
				expect(result()).toBeNull();
			});

			it("a salary and no EPF on What you own: EPF from RM 0, said so, with a link to add it (PM317-3)", async () => {
				saveSalary();
				own([BANK, HOUSE]);
				const { container } = await visit();
				const r = expected();
				expect(r.epf?.fromZero).toBe(true);
				const figure = screen.getByRole("region", { name: W.at(60) });
				expect(read(figure)).toContain(
					norm(`${W.count(1, true)} ${W.skipped}`),
				);
				expect(read(figure)).toContain(norm(W.fromZero));
				expect(
					within(figure).getByRole("link", { name: W.fromZeroLink }),
				).toHaveAttribute("href", W.path.replace("simulator", "what-you-own"));
				// Your map has no figure without EPF savings: the tiers' basis, with no figure.
				expect(
					read(screen.getByRole("region", { name: W.benchmarkSource })),
				).toContain(norm(W.yourMapNone));
				// The salary increase now changes EPF, so it shows.
				expect(field(W.raise)).toBeTruthy();
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
				expect(await axe(container)).toHaveNoViolations();
			});

			it("reads the saved settings back, and a newer build's record is read-only with the note", async () => {
				saveSalary();
				own([EPF]);
				keepSettings({ version: 3, retire: 58, raise: 300, inflation: 250 });
				await visit();
				expect(field(W.retire)).toHaveValue("58");
				expect(field(W.raise)).toHaveValue("3.00%");
				expect(field(W.inflation)).toHaveValue("2.50%");
				// Its own note, in the settings card: the browser is saving, this build won't write over
				// a newer record (QA317-3).
				const settings = screen.getByRole("region", { name: W.settings });
				expect(read(settings)).toContain(norm(W.newer));
				expect(page()).not.toContain(norm(W.blocked));
				const user = userEvent.setup();
				await user.clear(field(W.retire));
				await user.type(field(W.retire), "59");
				await waitFor(() =>
					expect(screen.getByRole("region", { name: W.at(59) })).toBeTruthy(),
				);
				expect(kept()).toMatchObject({ version: 3, retire: 58 });
			});

			behaviour(
				"the note on buying power shows only while the rise is below inflation (RE317-3)",
				async () => {
					saveSalary();
					own([EPF]);
					keepSettings({ version: 1, raise: 250, inflation: 250 });
					const { unmount } = await visit();
					const settings = screen.getByRole("region", { name: W.settings });
					expect(read(settings)).not.toContain(norm(W.raiseNote));
					unmount();
					keepSettings({ version: 1, raise: 0 });
					await visit();
					const below = screen.getByRole("region", { name: W.settings });
					expect(read(below)).toContain(norm(W.raiseNote));
				},
			);

			behaviour("follows Clear saved details in another tab", async () => {
				saveSalary();
				own([EPF]);
				keepSettings({ version: 1, retire: 58 });
				await visit();
				expect(field(W.retire)).toHaveValue("58");
				localStorage.removeItem(simulatorStorageKey);
				act(() => {
					window.dispatchEvent(
						new StorageEvent("storage", { key: simulatorStorageKey }),
					);
				});
				await waitFor(() => expect(field(W.retire)).toHaveValue("60"));
			});
		});

		behaviours(`${W.path}: while a prefilled link's list shows (#320)`, () => {
			afterEach(() => {
				dropUnsaved();
				sessionStorage.clear();
			});
			const box = (name: string) =>
				screen.getByRole("checkbox", { name: named(W.parts.include(name)) });

			it("a setting changed keeps the saved entries' boxes off, so Discard shows them as they were (CR320-1)", async () => {
				saveSalary();
				own([EPF, BANK]);
				keepSettings({ version: 2, off: [4] });
				arrive("#own=bank:9000", shownDetails().saved);
				await visit();
				const user = userEvent.setup();
				await user.clear(field(W.retire));
				await user.type(field(W.retire), "58");
				await waitFor(() => expect(kept()).toMatchObject({ retire: 58 }));
				expect(kept()?.off).toEqual([4]);
				// Discard: the saved list shows again, its bank still left out.
				dropUnsaved();
				expect(kept()).toEqual({ version: 2, retire: 58, off: [4] });
			});

			it("a link's entry left out is held in the tab, never saved: an entry given its id later starts included (CR320-2)", async () => {
				saveSalary();
				own([EPF, BANK]);
				arrive("#own=bank:9000", shownDetails().saved);
				expect(readUnsaved()?.own?.items?.map((item) => item.id)).toEqual([9]);
				const view = await visit();
				await userEvent.setup().click(box(W.parts.names.bank));
				await waitFor(() => expect(readUnsaved()?.ownOff).toEqual([9]));
				expect(box(W.parts.names.bank)).not.toBeChecked();
				expect(kept()).toBeNull();
				view.unmount();
				// The tab closes; What you own gives id 9 to the next entry saved.
				sessionStorage.clear();
				dropUnsaved();
				own([EPF, BANK, { ...BANK, id: 9, value: 100_000 } as Item]);
				await visit();
				for (const each of within(
					screen.getByRole("region", { name: W.parts.heading }),
				).getAllByRole("checkbox"))
					expect(each).toBeChecked();
				expect(kept()).toBeNull();
			});
		});
	});
}

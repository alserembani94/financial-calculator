// Tests only (#315): keeping What you own current, on the whole page in one language: "Last updated
// … Worth checking." from 6 months, a fixed deposit's rate and months with their date rules and the
// matured line, "Paid in so far in {year}" on SSPN, PRS and EPF and SSPN's "Taken out", each kept
// with its year, last year's figure labelled with its year, and January's prompt; the blocked note.
// WhatYouOwnScreen.current.test.tsx runs it in English and .current.ms.test.tsx in Malay, each with
// every expected word typed from docs/research/what-you-own-copy.md (§5, §10, §14 and §24's drafts),
// never imported from the wording modules, so a change of words fails here first.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { clear } from "#/salary/storage";
import { escapeRegExp } from "../../escape-reg-exp";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface CurrentWords {
	path: string;
	listHeading: string;
	add: string;
	save: string;
	value: string;
	edit: (name: string, value: string) => string;
	editEpf: (value: string) => string;
	month: string;
	year: string;
	monthYear: (month: number, year: number) => string;
	monthName: (month: number) => string;
	asAtLine: (monthYear: string) => string;
	/** Copy §5. */
	staleLine: (monthYear: string) => string;
	/** Kinds, as the picker names them and their lines (copy §9). */
	fd: [string, string];
	sspn: [string, string];
	prs: [string, string];
	/** The deposit's fields (copy §10.2, with §24's drafts). */
	rate: string;
	placed: string;
	matures: string;
	maturedNote: string;
	notGiven: string;
	/** The list's lines (copy §5, §24). */
	rateLine: (rate: string) => string;
	maturesLine: (monthYear: string) => string;
	maturedLine: (monthYear: string) => string;
	/** "Paid in so far" (copy §10.1, §10.2, §24). */
	paidIn: (year: number) => string;
	takenOut: (year: number) => string;
	paidInHelp: string;
	paidInEpf: (year: number) => string;
	paidLine: (year: number, amount: string) => string;
	takenLine: (year: number, amount: string) => string;
	paidEpfLine: (year: number, amount: string) => string;
	/** Copy §14. */
	newYear: (year: number) => string;
	/** Errors (copy §10.3, §24). */
	errorFuture: string;
	errorMaturesBefore: string;
	errorRate: string;
	/** A year's amount over the most it takes (§24, QA315-4). */
	errorYearTooLarge: (typed: string) => string;
	/** An amount typed below 0.00 (#436). Draft. */
	errorNegative: string;
	/** The blocked note, then the language line (copy §14, §24). */
	blocked: string;
}

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("⁠", "").trim();
/** A node's text as it reads, each part apart from the next, hidden parts left out. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll("span, p, li, div, button"))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
const named = (text: string) => (name: string) => norm(name) === norm(text);
/**
 * A description as it reads, matched whole: an amount offers a line break after each comma
 * (`<wbr>`), which the accessible description reads as a space, and "RM" is joined to its figure
 * by a no-break space.
 */
const description = (text: string) =>
	new RegExp(
		`^${escapeRegExp(norm(text))
			.replaceAll(" ", "\\s")
			.replaceAll(",", ",\\s?")}$`,
	);

const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		version: number;
		items: Record<string, unknown>[];
	} | null;
const own = (items: Record<string, unknown>[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({
			version: 4,
			items: items.map((each, i) => ({
				id: i + 1,
				kind: "bank",
				name: "",
				asAt: "2026-12",
				value: 100_000,
				...each,
			})),
		}),
	);

export function currentCases(W: CurrentWords) {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		clear();
		clearWhatYouOwn();
		localStorage.clear();
	});

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		await act(async () => {});
		return view;
	}
	const list = () => screen.getByRole("region", { name: W.listHeading });
	const row = (kind: string) =>
		read(list().querySelector(`li[data-kind="${kind}"]`));
	const sheet = () => screen.getByRole("dialog");
	async function choose(
		user: ReturnType<typeof userEvent.setup>,
		button: HTMLElement,
		option: string,
	) {
		await user.click(button);
		await user.click(screen.getByRole("option", { name: option }));
	}
	/** A fieldset's month and year buttons, by its legend. */
	const monthOf = (form: HTMLElement, legend: string) =>
		within(within(form).getByRole("group", { name: legend })).getByRole(
			"button",
			{ name: new RegExp(`${W.month}$`) },
		);
	const yearOf = (form: HTMLElement, legend: string) =>
		within(within(form).queryByRole("group", { name: legend }) ?? form)
			.queryAllByRole("button", { name: new RegExp(`${W.year}$`) })
			.at(0) ?? null;
	async function openKind(
		user: ReturnType<typeof userEvent.setup>,
		[name, line]: [string, string],
	) {
		await user.click(screen.getByRole("button", { name: W.add }));
		await user.click(
			within(sheet()).getByRole("button", { name: `${name} ${line}` }),
		);
		return sheet();
	}
	const field = (form: HTMLElement, label: string) =>
		within(form).getByRole("textbox", { name: label });

	describe(`${W.path}: keeping it current (#315)`, () => {
		it("says 'Last updated … Worth checking.' in the 'as at' line's place from 6 months, on EPF too", async () => {
			own([
				{ name: "Six", asAt: "2026-06" },
				{ name: "Five", asAt: "2026-07" },
				{
					kind: "epf",
					asAt: "2025-11",
					epf: { persaraan: 100, sejahtera: 0, fleksibel: 0 },
					enteredOn: "2025-11-02",
				},
			]);
			await visit();
			const rows = within(list())
				.getAllByRole("listitem")
				.filter((li) => li.getAttribute("data-kind") === "bank")
				.map(read);
			expect(rows[0]).toContain(norm(W.staleLine(W.monthYear(6, 2026))));
			expect(rows[0]).not.toContain(norm(W.asAtLine(W.monthYear(6, 2026))));
			expect(rows[1]).toContain(norm(W.asAtLine(W.monthYear(7, 2026))));
			expect(rows[1]).not.toContain(norm(W.staleLine(W.monthYear(7, 2026))));
			expect(row("epf")).toContain(norm(W.staleLine(W.monthYear(11, 2025))));
		});

		it("adds a fixed deposit with its rate and months, kept for the projection, and says when it matures", async () => {
			await visit();
			const user = userEvent.setup();
			const form = await openKind(user, W.fd);
			await user.type(field(form, W.value), "50000");
			await user.type(field(form, W.rate), "3.85");
			// Each month is "Not given" until chosen, with no year beside it.
			expect(monthOf(form, W.placed)).toHaveTextContent(W.notGiven);
			expect(yearOf(form, W.placed)).toBeNull();
			const matures = within(form).getByRole("group", { name: W.matures });
			expect(matures).toHaveTextContent(W.maturedNote);
			await choose(user, monthOf(form, W.placed), W.monthName(3));
			await choose(user, monthOf(form, W.matures), W.monthName(3));
			await choose(user, yearOf(form, W.matures) as HTMLElement, "2027");
			expect(await axe(form)).toHaveNoViolations();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.version).toBe(5);
			expect(kept()?.items).toEqual([
				{
					id: 1,
					kind: "fd",
					name: "",
					asAt: "2026-12",
					value: 5_000_000,
					rate: 385,
					placed: "2026-03",
					maturity: "2027-03",
				},
			]);
			expect(row("fd")).toContain(norm(W.rateLine("3.85%")));
			expect(row("fd")).toContain(norm(W.maturesLine(W.monthYear(3, 2027))));
			// Edit shows what's kept; "Not given" takes a month off again.
			await user.click(
				screen.getByRole("button", {
					name: named(W.edit(W.fd[0], "RM 50,000.00")),
				}),
			);
			const edit = sheet();
			expect(field(edit, W.rate)).toHaveValue("3.85%");
			expect(monthOf(edit, W.placed)).toHaveTextContent(W.monthName(3));
			await choose(user, monthOf(edit, W.placed), W.notGiven);
			await user.clear(field(edit, W.rate));
			await user.click(within(edit).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toEqual({
				id: 1,
				kind: "fd",
				name: "",
				asAt: "2026-12",
				value: 5_000_000,
				maturity: "2027-03",
			});
		});

		it("says a deposit past its maturity is assumed renewed at the same rate", async () => {
			own([
				{
					kind: "fd",
					asAt: "2026-09",
					value: 5_000_000,
					rate: 385,
					maturity: "2026-11",
				},
			]);
			await visit();
			expect(row("fd")).toContain(norm(W.maturedLine(W.monthYear(11, 2026))));
			expect(row("fd")).not.toContain(
				norm(W.maturesLine(W.monthYear(11, 2026))),
			);
		});

		it("rejects a deposit placed after this month, a maturity before it was placed, and a rate past 15% (#444), each with focus on its field", async () => {
			vi.setSystemTime(new Date("2026-06-15T09:00:00"));
			await visit();
			const user = userEvent.setup();
			const form = await openKind(user, W.fd);
			await user.type(field(form, W.value), "50000");
			await user.type(field(form, W.rate), "15.01");
			await choose(user, monthOf(form, W.placed), W.monthName(7));
			await choose(user, monthOf(form, W.matures), W.monthName(5));
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorRate)).toBeInTheDocument();
			expect(field(form, W.rate)).toHaveFocus();
			expect(kept()).toBeNull();
			await user.clear(field(form, W.rate));
			await user.type(field(form, W.rate), "4");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorFuture)).toBeInTheDocument();
			expect(monthOf(form, W.placed)).toHaveFocus();
			await choose(user, monthOf(form, W.placed), W.monthName(6));
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorMaturesBefore)).toBeInTheDocument();
			expect(monthOf(form, W.matures)).toHaveFocus();
			expect(await axe(form)).toHaveNoViolations();
			expect(kept()).toBeNull();
			// The same month isn't after it either; the next one is.
			await choose(user, monthOf(form, W.matures), W.monthName(6));
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(within(form).getByText(W.errorMaturesBefore)).toBeInTheDocument();
			await choose(user, monthOf(form, W.matures), W.monthName(7));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({
				rate: 400,
				placed: "2026-06",
				maturity: "2026-07",
			});
		});

		it("keeps SSPN's paid in and taken out with this year, and PRS's paid in; other kinds don't ask", async () => {
			await visit();
			const user = userEvent.setup();
			const form = await openKind(user, W.sspn);
			await user.type(field(form, W.value), "12000");
			const paid = field(form, W.paidIn(2026));
			const taken = field(form, W.takenOut(2026));
			// The help shows once, under the last of the year's fields, and each field reads it once
			// (QA315-2, PM315-2).
			expect(paid).toHaveAccessibleDescription(W.paidInHelp);
			expect(taken).toHaveAccessibleDescription(W.paidInHelp);
			expect(within(form).getAllByText(W.paidInHelp)).toHaveLength(1);
			await user.type(paid, "3000");
			await user.type(taken, "500");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({
				kind: "sspn",
				paidThisYear: { year: 2026, amount: 300_000 },
				takenOutThisYear: { year: 2026, amount: 50_000 },
			});
			expect(row("sspn")).toContain(norm(W.paidLine(2026, "RM 3,000.00")));
			expect(row("sspn")).toContain(norm(W.takenLine(2026, "RM 500.00")));
			const prs = await openKind(user, W.prs);
			expect(
				within(prs).queryByRole("textbox", { name: W.takenOut(2026) }),
			).toBeNull();
			await user.type(field(prs, W.value), "8000");
			expect(field(prs, W.paidIn(2026))).toHaveAccessibleDescription(
				W.paidInHelp,
			);
			expect(within(prs).getAllByText(W.paidInHelp)).toHaveLength(1);
			await user.type(field(prs, W.paidIn(2026)), "3000");
			await user.click(within(prs).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).toMatchObject({
				kind: "prs",
				paidThisYear: { year: 2026, amount: 300_000 },
			});
			const fd = await openKind(user, W.fd);
			expect(
				within(fd).queryByRole("textbox", { name: W.paidIn(2026) }),
			).toBeNull();
		});

		it("an amount over RM 100,000,000.00 says so, with focus on it", async () => {
			await visit();
			const user = userEvent.setup();
			const form = await openKind(user, W.prs);
			await user.type(field(form, W.value), "8000");
			await user.type(field(form, W.paidIn(2026)), "100000000.01");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(field(form, W.paidIn(2026))).toHaveFocus();
			expect(
				within(form).getByText(
					(_, element) =>
						element?.tagName === "SPAN" &&
						norm(element.textContent ?? "") ===
							norm(W.errorYearTooLarge("RM 100,000,000.01")) &&
						![...element.children].some(
							(child) =>
								norm(child.textContent ?? "") ===
								norm(W.errorYearTooLarge("RM 100,000,000.01")),
						),
				),
			).toBeInTheDocument();
			expect(kept()).toBeNull();
		});

		it("an amount below 0.00 paid in or taken out keeps its minus sign and says so, with focus on it (#436)", async () => {
			await visit();
			const user = userEvent.setup();
			const form = await openKind(user, W.sspn);
			await user.type(field(form, W.value), "8000");
			await user.type(field(form, W.paidIn(2026)), "-300");
			await user.type(field(form, W.takenOut(2026)), "-50");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(field(form, W.paidIn(2026))).toHaveFocus();
			const errors = within(form).getAllByText(
				(_, element) =>
					element?.tagName === "SPAN" &&
					norm(element.textContent ?? "") === norm(W.errorNegative) &&
					![...element.children].some(
						(child) => norm(child.textContent ?? "") === norm(W.errorNegative),
					),
			);
			// Paid in and taken out, each its own.
			expect(errors).toHaveLength(2);
			await user.clear(field(form, W.paidIn(2026)));
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(field(form, W.takenOut(2026))).toHaveFocus();
			expect(kept()).toBeNull();
		});

		it("shows last year's figure with its year, asks for the new year's in January only, and this year's takes its place", async () => {
			const items = [
				{
					kind: "sspn",
					value: 1_200_000,
					paidThisYear: { year: 2026, amount: 300_000 },
				},
				{
					kind: "epf",
					epf: { persaraan: 100, sejahtera: 0, fleksibel: 0 },
					enteredOn: "2026-12-01",
					age: 35,
					paidThisYear: { year: 2026, amount: 1_200_000 },
				},
			];
			// December: this year's figures, no prompt.
			own(items);
			const first = await visit();
			expect(row("sspn")).toContain(norm(W.paidLine(2026, "RM 3,000.00")));
			expect(row("epf")).toContain(norm(W.paidEpfLine(2026, "RM 12,000.00")));
			expect(screen.queryByText(W.newYear(2026))).toBeNull();
			first.unmount();
			// January: last year's, labelled 2026, and the prompt on each.
			vi.setSystemTime(new Date("2027-01-05T09:00:00"));
			const january = await visit();
			expect(row("sspn")).toContain(norm(W.paidLine(2026, "RM 3,000.00")));
			expect(row("sspn")).toContain(norm(W.newYear(2027)));
			expect(row("epf")).toContain(norm(W.newYear(2027)));
			const user = userEvent.setup();
			await user.click(
				screen.getByRole("button", {
					name: named(W.edit(W.sspn[0], "RM 12,000.00")),
				}),
			);
			const form = sheet();
			const paid = field(form, W.paidIn(2027));
			expect(paid).toHaveValue("");
			expect(form).toHaveTextContent(norm(W.paidLine(2026, "RM 3,000.00")));
			// The earlier year's figure is read with the field, after the help (CR315-2).
			expect(paid).toHaveAccessibleDescription(
				description(`${W.paidInHelp} ${W.paidLine(2026, "RM 3,000.00")}`),
			);
			// Saved empty, last year's stays.
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({
				paidThisYear: { year: 2026, amount: 300_000 },
			});
			// This year's takes its place, and the prompt goes.
			await user.click(
				screen.getByRole("button", {
					name: named(W.edit(W.sspn[0], "RM 12,000.00")),
				}),
			);
			await user.type(field(sheet(), W.paidIn(2027)), "250");
			await user.click(within(sheet()).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({
				paidThisYear: { year: 2027, amount: 25_000 },
			});
			expect(row("sspn")).toContain(norm(W.paidLine(2027, "RM 250.00")));
			expect(row("sspn")).not.toContain(norm(W.newYear(2027)));
			// EPF's form asks for its voluntary contributions this year.
			await user.click(
				screen.getByRole("button", {
					name: named(W.editEpf("RM 1.00")),
				}),
			);
			const epf = sheet();
			expect(field(epf, W.paidInEpf(2027))).toHaveAccessibleDescription(
				description(`${W.paidInHelp} ${W.paidEpfLine(2026, "RM 12,000.00")}`),
			);
			await user.type(field(epf, W.paidInEpf(2027)), "1000");
			await user.click(within(epf).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).toMatchObject({
				kind: "epf",
				paidThisYear: { year: 2027, amount: 100_000 },
			});
			expect(row("epf")).toContain(norm(W.paidEpfLine(2027, "RM 1,000.00")));
			expect(row("epf")).not.toContain(norm(W.newYear(2027)));
			january.unmount();
			// February: no prompt, last year's still labelled with its year.
			vi.setSystemTime(new Date("2027-02-01T09:00:00"));
			own(items);
			await visit();
			expect(row("sspn")).toContain(norm(W.paidLine(2026, "RM 3,000.00")));
			expect(row("sspn")).not.toContain(norm(W.newYear(2027)));
		});

		it("with storage blocked, says what's added stays only in this tab, and that changing the language loses it", async () => {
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
			await visit();
			expect(screen.getByText(W.blocked)).toBeInTheDocument();
			const user = userEvent.setup();
			const form = await openKind(user, W.fd);
			await user.type(field(form, W.value), "100");
			await user.type(field(form, W.rate), "3");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(row("fd")).toContain(norm(W.rateLine("3.00%")));
		});
	});
}

// Commitments' order at each width (#523, spec #521): on phones what's left comes before the lists
// and Add after them; from 1160px Add is beside the title and the results are beside the lists.
// What moves keeps its focus as the page crosses that width, and what's open stays open. Where each
// block sits on screen is in e2e/commitments-rows.spec.ts.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { stubResizableWidth } from "#/design-system/test/width";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { clearCommitments, commitmentsStorageKey } from "./storage";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
			age: 30,
			status: "single",
			children: 0,
			savedOn: "2026-12-01",
		}),
	);
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: [
				{ id: 1, kind: "car", amount: 70_670, name: "Myvi" },
				{ id: 2, kind: "rent", amount: 90_000, name: "" },
			].map((line) => ({ enteredIn: "2026-12", ...line })),
		}),
	);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clear();
	clearCommitments();
});

async function visit() {
	const router = getRouter(
		createMemoryHistory({ initialEntries: ["/commitments"] }),
	);
	await act(() => router.load());
	render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
}

const addButton = () =>
	screen.getByRole("button", { name: "Add a commitment" });
const WORKING = "How this is worked out: Debt service ratio (DSR)";
const working = () => screen.getByRole("button", { name: WORKING });

/** The page's parts by name, in the order a screen reader and the keyboard meet them. */
const order = () =>
	[...screen.getByRole("main").querySelectorAll("h1, h2, #commitment-add")].map(
		(part) => part.textContent,
	);

it("on a phone: what's left, the lists, Add, then the measures", async () => {
	await visit();
	expect(order()).toEqual([
		"Your commitments",
		"Left after commitments a month",
		"Loans and credit",
		"Other monthly payments",
		"Add a commitment",
		"Debt service ratio (DSR)",
		"Net disposable income (NDI)",
		"Where to learn more",
	]);
});

it("on a laptop: Add after the title, then the lists, the results, CCRIS and where to learn more", async () => {
	stubResizableWidth(true);
	await visit();
	expect(order()).toEqual([
		"Your commitments",
		"Add a commitment",
		"Loans and credit",
		"Other monthly payments",
		"Left after commitments a month",
		"Debt service ratio (DSR)",
		"Net disposable income (NDI)",
		"What lenders can see in CCRIS",
		"Where to learn more",
	]);
});

it("keeps an open How this is worked out open, and focused, as the page crosses 1160px", async () => {
	const width = stubResizableWidth(true);
	await visit();
	await userEvent.setup().click(working());
	for (const wide of [false, true]) {
		width.resize(wide);
		expect(working()).toHaveAttribute("aria-expanded", "true");
		expect(working()).toHaveFocus();
	}
});

it("on a laptop, the offer after a new house loan is the next stop after Add, and both survive a resize", async () => {
	const width = stubResizableWidth(true);
	await visit();
	const user = userEvent.setup();
	await user.click(addButton());
	const sheet = screen.getByRole("dialog");
	await user.click(within(sheet).getByRole("button", { name: "House loan" }));
	await user.type(
		within(sheet).getByRole("textbox", { name: "Monthly instalment" }),
		"1850",
	);
	await user.click(
		within(sheet).getByRole("button", { name: "Save commitment" }),
	);
	await waitFor(() => expect(addButton()).toHaveFocus());
	width.resize(false);
	expect(addButton()).toHaveFocus();
	width.resize(true);
	expect(addButton()).toHaveFocus();
	await user.tab();
	expect(
		screen.getByRole("link", { name: "Add on What you own" }),
	).toHaveFocus();
});

it("on a laptop, removing a line moves focus to the next one, then to Add once none is left", async () => {
	stubResizableWidth(true);
	await visit();
	const user = userEvent.setup();
	const remove = async (name: string) => {
		await user.click(screen.getByRole("button", { name }));
		const sheet = screen.getByRole("dialog");
		await user.click(
			within(sheet).getByRole("button", { name: "Remove this commitment" }),
		);
		await user.click(within(sheet).getByRole("button", { name: "Remove" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	};
	await remove("Edit Myvi");
	await waitFor(() =>
		expect(screen.getByRole("button", { name: "Edit rent" })).toHaveFocus(),
	);
	await remove("Edit rent");
	await waitFor(() => expect(addButton()).toHaveFocus());
});

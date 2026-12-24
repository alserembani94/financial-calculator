// What you own's order (#524, spec #521): the same at every width, but for Add, which is in the
// list's heading from 1160px and after the list on phones. Where each block sits on screen is in
// e2e/what-you-own-rows.spec.ts.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { commitmentsStorageKey } from "#/commitments/storage";
import { stubResizableWidth } from "#/design-system/test/width";
import { getRouter } from "#/router";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "./storage";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: [
				{
					id: 1,
					kind: "house",
					name: "",
					amount: 185_000,
					owed: 38_200_000,
					enteredIn: "2026-12",
				},
			],
		}),
	);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	clearWhatYouOwn();
	localStorage.clear();
});

const bank = (id: number, name: string) => ({
	id,
	kind: "bank",
	name,
	asAt: "2026-12",
	value: 100_000,
});

async function visit(items: object[] = [bank(1, "Savings"), bank(2, "Bills")]) {
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 2, items }),
	);
	const router = getRouter(
		createMemoryHistory({ initialEntries: ["/what-you-own"] }),
	);
	await act(() => router.load());
	render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
}

const addButton = () =>
	screen.getByRole("button", { name: "Add what you own" });
/** The page's parts by name, in the order a screen reader and the keyboard meet them. */
const order = () =>
	[...screen.getByRole("main").querySelectorAll("h1, h2, #own-add")].map(
		(part) => part.textContent,
	);
const AFTER = [
	"What you owe",
	"Months of commitments covered",
	"Beside Malaysian households overall",
	"Left after saving and investing",
	"How it's worked out",
];

it("reads the same at every width, with Add after the list on a phone and in its heading on a laptop", async () => {
	const width = stubResizableWidth(false);
	await visit();
	const before = ["What you own", "Net worth", "By when you can use it"];
	expect(order()).toEqual([
		...before,
		"What you own",
		"Add what you own",
		...AFTER,
	]);
	const list = screen.getByRole("region", { name: "What you own" });
	expect(list).not.toContainElement(addButton());
	width.resize(true);
	expect(order()).toEqual([
		...before,
		"What you own",
		"Add what you own",
		...AFTER,
	]);
	expect(list).toContainElement(addButton());
});

it("keeps what's focused, and How it's worked out open, as the page crosses 1160px", async () => {
	const width = stubResizableWidth(true);
	await visit();
	act(() => addButton().focus());
	width.resize(false);
	expect(addButton()).toHaveFocus();
	width.resize(true);
	expect(addButton()).toHaveFocus();
	const working = screen.getByRole("button", { name: "How it's worked out" });
	await userEvent.setup().click(working);
	width.resize(false);
	expect(working).toHaveAttribute("aria-expanded", "true");
	expect(working).toHaveFocus();
});

it("on a laptop, the message for a full list takes Add's place in the list's heading", async () => {
	stubResizableWidth(true);
	await visit(Array.from({ length: 50 }, (_, i) => bank(i + 1, "")));
	expect(screen.queryByRole("button", { name: "Add what you own" })).toBeNull();
	expect(screen.getByRole("region", { name: "What you own" })).toContainElement(
		document.getElementById("own-full"),
	);
});

it("on a laptop, removing an entry moves focus to the next one, then to Add once none is left", async () => {
	stubResizableWidth(true);
	await visit();
	const user = userEvent.setup();
	const remove = async (name: string) => {
		await user.click(
			screen.getByRole("button", { name: new RegExp(`^Edit ${name}`) }),
		);
		const sheet = screen.getByRole("dialog");
		await user.click(within(sheet).getByRole("button", { name: /^Remove/ }));
		await user.click(within(sheet).getByRole("button", { name: "Remove" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	};
	await remove("Savings");
	await waitFor(() =>
		expect(screen.getByRole("button", { name: /^Edit Bills/ })).toHaveFocus(),
	);
	await remove("Bills");
	await waitFor(() => expect(addButton()).toHaveFocus());
});

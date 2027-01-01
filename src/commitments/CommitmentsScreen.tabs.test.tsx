// Commitments open in two tabs, and lines this build can't read (#351).

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { commitmentsStorageKey } from "./storage";
import {
	add,
	addButton,
	freshCommitments,
	list,
	PAYMENTS,
	pick,
	rows,
	savedLines,
	sheet,
	stored,
	visit,
} from "./test/commitments-screen";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

describe("Commitments: two tabs, and lines this build can't read (#351)", () => {
	/** Another tab changed the saved record, and the browser says so. */
	const elsewhere = (key: string, value: unknown) =>
		act(() => {
			if (value === null) localStorage.removeItem(key);
			else localStorage.setItem(key, JSON.stringify(value));
			window.dispatchEvent(
				new StorageEvent("storage", { key, storageArea: localStorage }),
			);
		});
	const rent = (id: number, name: string) => ({
		id,
		kind: "rent",
		amount: 50_000,
		name,
		enteredIn: "2026-11",
	});
	const keptNames = () => stored()?.lines.map(({ id, name }) => [id, name]);
	const answer = (name: string) => screen.getByRole("radio", { name });

	it("shows what another tab added, and adding here keeps both", async () => {
		savedLines([{ name: "Here" }]);
		const user = userEvent.setup();
		await visit();
		await elsewhere(commitmentsStorageKey, {
			lines: [...(stored()?.lines ?? []), rent(2, "There")],
		});
		expect(rows(PAYMENTS)).toHaveLength(1);
		await add(user, "Rent", "700", "New");
		expect(keptNames()).toEqual([
			[1, "Here"],
			[2, "There"],
			[3, "New"],
		]);
		expect(rows(PAYMENTS)).toHaveLength(2);
	});

	it("touches nothing for a key that isn't its own, so two open tabs don't wake each other without end (#652)", async () => {
		savedLines([{ name: "Here" }]);
		await visit();
		const write = vi.spyOn(localStorage, "setItem");
		act(() => {
			// What the other tab writes, and takes away, to see if its storage works.
			window.dispatchEvent(
				new StorageEvent("storage", { key: "petawang-salary-probe" }),
			);
		});
		expect(write).not.toHaveBeenCalled();
		write.mockRestore();
	});

	it("reads the list again before a save, so one with no word from the other tab brings back nothing removed and loses nothing added", async () => {
		savedLines([{ name: "Removed" }]);
		const user = userEvent.setup();
		await visit();
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({
				lines: [rent(2, "Added")],
				guarantor: "yes",
				lastId: 2,
			}),
		);
		await add(user, "Rent", "700", "New");
		expect(stored()).toMatchObject({ guarantor: "yes" });
		expect(keptNames()).toEqual([
			[2, "Added"],
			[3, "New"],
		]);
	});

	it("after Clear saved details elsewhere, the list empties, a half-typed line stays in its form, and saving it brings nothing back", async () => {
		savedLines([{ name: "Gone" }]);
		const user = userEvent.setup();
		await visit();
		await pick(user, "Rent");
		await user.type(within(sheet()).getAllByRole("textbox")[0], "7");
		await elsewhere(commitmentsStorageKey, null);
		expect(within(sheet()).getAllByRole("textbox")[0]).toHaveValue("7");
		expect(screen.queryByText("Gone")).toBeNull();
		await user.click(within(sheet()).getByRole("button", { name: /^Save/ }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(stored()?.lines).toMatchObject([{ id: 1, kind: "rent" }]);
	});

	it("closes a line's form when another tab removed the line, with focus on Add", async () => {
		savedLines([{ kind: "rent", name: "Room" }]);
		const user = userEvent.setup();
		await visit();
		await user.click(
			within(list(PAYMENTS)).getByRole("button", { name: /Room/ }),
		);
		expect(sheet()).toBeInTheDocument();
		await elsewhere(commitmentsStorageKey, { lines: [], lastId: 1 });
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(addButton()).toHaveFocus());
	});

	it("keeps the guarantor's answer given in another tab, and an answer here keeps its lines", async () => {
		savedLines([{ name: "Here" }]);
		const user = userEvent.setup();
		await visit();
		await elsewhere(commitmentsStorageKey, {
			lines: [...(stored()?.lines ?? []), rent(2, "There")],
			guarantor: "yes",
		});
		expect(answer("Yes")).toBeChecked();
		await user.click(answer("No"));
		expect(stored()).toMatchObject({ guarantor: "no" });
		expect(keptNames()).toEqual([
			[1, "Here"],
			[2, "There"],
		]);
	});

	it("keeps a line this build can't read through a save, and doesn't give its id again", async () => {
		const later = { ...rent(2, "Later"), kind: "a-later-kind", more: true };
		localStorage.setItem(
			commitmentsStorageKey,
			JSON.stringify({ lines: [rent(1, "Mine"), later] }),
		);
		const user = userEvent.setup();
		await visit();
		expect(rows(PAYMENTS)).toHaveLength(1);
		await add(user, "Rent", "700", "New");
		expect(stored()?.lines[1]).toEqual(later);
		expect(keptNames()).toEqual([
			[1, "Mine"],
			[2, "Later"],
			[3, "New"],
		]);
	});

	it("leaves a record a later version saved alone: adding is for this tab only, and the page says so", async () => {
		const newer = { version: 2, lines: [rent(1, "Mine")] };
		localStorage.setItem(commitmentsStorageKey, JSON.stringify(newer));
		const user = userEvent.setup();
		await visit();
		await add(user, "Rent", "700", "New");
		expect(rows(PAYMENTS)).toHaveLength(2);
		expect(stored()).toEqual(newer);
		expect(document.body).toHaveTextContent(
			"This browser isn't saving details, so your commitments last only while this tab is open.",
		);
	});
});

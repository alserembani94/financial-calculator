import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { TermHint } from "./TermHint";

function stubWidth(wide: boolean) {
	vi.stubGlobal(
		"matchMedia",
		vi.fn((query: string) => ({
			matches: wide && query.includes("min-width"),
			media: query,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	);
}

afterEach(() => vi.unstubAllGlobals());

const hint = (
	<TermHint
		label="What is EIS?"
		title="Employment Insurance (EIS)"
		closeLabel={CONTROLS.close}
	>
		Temporary income and help finding work if you lose your job.
	</TermHint>
);

describe("TermHint", () => {
	it("opens a sheet with a close button on phones", async () => {
		stubWidth(false);
		const user = userEvent.setup();
		renderInApp(hint);
		await user.click(screen.getByRole("button", { name: "What is EIS?" }));
		expect(
			await screen.findByRole("dialog", { name: "Employment Insurance (EIS)" }),
		).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Close" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
	});

	it("opens a popover from 600px, closed with Escape", async () => {
		stubWidth(true);
		const user = userEvent.setup();
		renderInApp(hint);
		const trigger = screen.getByRole("button", { name: "What is EIS?" });
		await user.click(trigger);
		expect(
			await screen.findByRole("dialog", { name: "Employment Insurance (EIS)" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Close" }),
		).not.toBeInTheDocument();
		await user.keyboard("{Escape}");
		await waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
		expect(trigger).toHaveFocus();
	});
});

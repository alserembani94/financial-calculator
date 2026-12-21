import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useKeepFocusAcrossLayout } from "./useKeepFocusAcrossLayout";

/** Repeated rows with the same "Edit" (no per-row label), one alike control that stays put. */
function Rows({
	wide,
	rows = ["a", "b", "c"],
}: {
	wide: boolean;
	rows?: string[];
}) {
	useKeepFocusAcrossLayout(wide);
	const moved = (
		<div>
			{rows.map((row) => (
				<p key={row} data-row={row}>
					<button type="button">Edit</button>
				</p>
			))}
		</div>
	);
	return (
		<main>
			{wide ? null : moved}
			<p data-row="fixed">
				<button type="button">Edit</button>
			</p>
			{wide ? moved : null}
		</main>
	);
}
const row = (name: string) =>
	document.querySelector(`[data-row=${name}] button`) as HTMLElement;

describe("useKeepFocusAcrossLayout, re-check", () => {
	it("repeated alike rows: the same row, when the move changes their order", () => {
		const { rerender } = render(<Rows wide={false} />);
		act(() => row("b").focus());
		rerender(<Rows wide />);
		expect(document.activeElement?.closest("[data-row]")).toHaveAttribute(
			"data-row",
			"b",
		);
	});

	it("repeated alike rows, other way", () => {
		const { rerender } = render(<Rows wide />);
		act(() => row("b").focus());
		rerender(<Rows wide={false} />);
		expect(document.activeElement?.closest("[data-row]")).toHaveAttribute(
			"data-row",
			"b",
		);
	});

	it("doesn't take focus the person let go of (blurred to the body) when the layout changes", async () => {
		const { rerender } = render(<Rows wide />);
		act(() => row("b").focus());
		await act(async () => (document.activeElement as HTMLElement).blur());
		rerender(<Rows wide={false} />);
		expect(document.activeElement).toBe(document.body);
	});

	it("a removed row's control isn't replaced by another row's at the next layout change", () => {
		const { rerender } = render(<Rows wide />);
		act(() => row("b").focus());
		rerender(<Rows wide rows={["a", "c"]} />);
		expect(document.activeElement).toBe(document.body);
		rerender(<Rows wide={false} rows={["a", "c"]} />);
		expect(document.activeElement).toBe(document.body);
	});

	it("stops listening on unmount", () => {
		const add = vi.spyOn(document, "addEventListener");
		const remove = vi.spyOn(document, "removeEventListener");
		const { unmount } = render(<Rows wide />);
		unmount();
		const types = (spy: typeof add) =>
			spy.mock.calls.map(([type]) => type).sort();
		expect(types(remove)).toEqual(types(add));
		add.mockRestore();
		remove.mockRestore();
	});
});

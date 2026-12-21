import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Radio, RadioGroup } from "../components/RadioGroup";
import { useKeepFocusAcrossLayout } from "./useKeepFocusAcrossLayout";

/** A block drawn in one place or another by `wide`, as a two-column page's result is. */
function Moving({ wide, keep = true }: { wide: boolean; keep?: boolean }) {
	return keep ? <Kept wide={wide} /> : <Page wide={wide} />;
}

function Kept({ wide }: { wide: boolean }) {
	useKeepFocusAcrossLayout(wide);
	return <Page wide={wide} />;
}

function Page({ wide }: { wide: boolean }) {
	const block = (
		<>
			<a href="/sources">Sources</a>
			<button type="button">How it's worked out</button>
			<RadioGroup label="Are you a guarantor?">
				<Radio value="yes">Yes</Radio>
				<Radio value="no">No</Radio>
			</RadioGroup>
		</>
	);
	return (
		<main>
			<div data-side="left">
				<button type="button">Stays put</button>
				{wide ? null : block}
			</div>
			{wide ? <div data-side="right">{block}</div> : null}
		</main>
	);
}

describe("useKeepFocusAcrossLayout (CR418-1)", () => {
	it.each([
		["a link", () => screen.getByRole("link", { name: "Sources" })],
		[
			"a button",
			() => screen.getByRole("button", { name: "How it's worked out" }),
		],
		[
			"a radio, whose name is useId's",
			() => screen.getByRole("radio", { name: "No" }),
		],
	])("focuses %s again in its block's new place, both ways", (_, find) => {
		const { rerender } = render(<Moving wide />);
		act(() => find().focus());
		const before = find();
		rerender(<Moving wide={false} />);
		expect(before.isConnected).toBe(false);
		expect(find()).toHaveFocus();
		rerender(<Moving wide />);
		expect(find()).toHaveFocus();
		expect(find().closest("[data-side]")).toHaveAttribute("data-side", "right");
	});

	it("without it, focus falls to the body (the test sees the move)", () => {
		const { rerender } = render(<Moving wide keep={false} />);
		act(() => screen.getByRole("link", { name: "Sources" }).focus());
		rerender(<Moving wide={false} keep={false} />);
		expect(document.activeElement).toBe(document.body);
	});

	it("tells alike controls apart by the labelled blocks they're in, not their order", () => {
		function Alike({ wide }: { wide: boolean }) {
			useKeepFocusAcrossLayout(wide);
			const moved = (
				<section aria-label="Against your commitments">
					<a href="/salary">Add your salary</a>
				</section>
			);
			return (
				<main>
					{wide ? null : moved}
					<a href="/salary">Add your salary</a>
					{wide ? moved : null}
				</main>
			);
		}
		const inMoved = () =>
			within(
				screen.getByRole("region", { name: "Against your commitments" }),
			).getByRole("link");
		const { rerender } = render(<Alike wide />);
		act(() => inMoved().focus());
		rerender(<Alike wide={false} />);
		expect(inMoved()).toHaveFocus();
		rerender(<Alike wide />);
		expect(inMoved()).toHaveFocus();
	});

	it("leaves focus that stays put alone", () => {
		const { rerender } = render(<Moving wide />);
		const stays = screen.getByRole("button", { name: "Stays put" });
		act(() => stays.focus());
		rerender(<Moving wide={false} />);
		expect(stays).toHaveFocus();
	});

	it("doesn't take focus back once it's somewhere else", () => {
		const { rerender } = render(<Moving wide />);
		act(() => screen.getByRole("link", { name: "Sources" }).focus());
		act(() => screen.getByRole("button", { name: "Stays put" }).focus());
		rerender(<Moving wide={false} />);
		expect(screen.getByRole("button", { name: "Stays put" })).toHaveFocus();
	});

	it("does nothing when the layout doesn't change", () => {
		const { rerender } = render(<Moving wide />);
		act(() => screen.getByRole("link", { name: "Sources" }).focus());
		act(() => (document.activeElement as HTMLElement).blur());
		rerender(<Moving wide />);
		expect(document.activeElement).toBe(document.body);
	});
});

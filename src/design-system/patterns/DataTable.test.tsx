import { act, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../components/Button";
import { Checkbox } from "../components/Checkbox";
import { renderInApp } from "../test/render";
import { DataTable, type DataTableProps } from "./DataTable";

const sample = (layout?: DataTableProps["layout"]) => (
	<DataTable
		caption="What you own"
		layout={layout}
		rowHeader="item"
		columns={[
			{ id: "counted", label: "Counted" },
			{ id: "item", label: "Item" },
			{ id: "now", label: "Now", align: "end" },
			{ id: "at", label: "At 60", align: "end" },
			{ id: "edit", label: "Edit", hideLabel: true },
		]}
		groups={[
			{
				id: "money",
				label: "Money",
				rows: [
					{
						id: "bank",
						cells: {
							counted: <Checkbox aria-label="Count Bank account">Yes</Checkbox>,
							item: "Bank account",
							now: "RM 9,200.00",
							at: "RM 7,000 to RM 8,000",
							edit: <Button>Edit Bank account</Button>,
						},
						details: "On BNM's average rate",
					},
					{
						id: "epf",
						cells: {
							counted: "No",
							item: "EPF",
							edit: <Button>Edit EPF</Button>,
						},
						across: { from: "now", to: "at", content: "Not entered yet" },
					},
				],
			},
			{
				id: "things",
				label: "Things",
				columnLabels: { at: "After the loan" },
				rows: [
					{
						id: "car",
						cells: {
							counted: "No",
							item: "Car",
							now: "RM 52,000.00",
							at: "RM 9,900.00",
							edit: <Button>Edit Car</Button>,
						},
					},
				],
			},
		]}
	/>
);

/** The words of the headers a cell names, in the order it names them. */
const headersOf = (cell: HTMLElement) =>
	(cell.getAttribute("headers") ?? "")
		.split(" ")
		.map((id) => document.getElementById(id)?.textContent);
const cellWith = (text: string) =>
	screen.getByText(text).closest("td") as HTMLElement;

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("DataTable (#525)", () => {
	it.each(["auto", "stacked"] as const)(
		"%s: names each cell by its column, group and row, and passes axe",
		async (layout) => {
			const { container } = renderInApp(sample(layout));
			expect(
				screen.getByRole("table", { name: "What you own" }),
			).toBeInTheDocument();
			expect(
				screen.getAllByRole("rowheader").map((el) => el.textContent),
			).toEqual(["Bank account", "EPF", "Car"]);
			expect(headersOf(cellWith("RM 9,200.00"))).toEqual([
				"Now",
				"Money",
				"Bank account",
			]);
			// A group's own heading for a column stands in for the table's.
			expect(headersOf(cellWith("RM 9,900.00"))).toEqual([
				"After the loan",
				"Things",
				"Car",
			]);
			expect(headersOf(cellWith("On BNM's average rate"))).toEqual([
				"Money",
				"Bank account",
			]);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it("labels each value on screen with its column's or its group's heading, not twice to a screen reader", () => {
		renderInApp(sample());
		const label = (text: string) =>
			cellWith(text).querySelector('[aria-hidden="true"]')?.textContent;
		expect(label("RM 9,200.00")).toBe("Now");
		expect(label("RM 9,900.00")).toBe("After the loan");
		// A button says what it does: its column's heading is for screen readers alone.
		expect(label("Edit Car")).toBeUndefined();
		expect(screen.getByRole("columnheader", { name: "Edit" })).toBeVisible();
	});

	it("shows one statement across several columns", () => {
		renderInApp(sample());
		const across = cellWith("Not entered yet");
		expect(across).toHaveAttribute("colspan", "2");
		const row = across.closest("tr") as HTMLElement;
		expect(within(row).getAllByRole("cell")).toHaveLength(3);
	});

	it("shows what a row opens under its details, across the table, with the row's own headers", () => {
		const { container } = renderInApp(
			<DataTable
				caption="What's in it"
				rowHeader="item"
				detailsAcross
				columns={[
					{ id: "counted", label: "Counted in the total", besideName: true },
					{ id: "item", label: "Item" },
					{ id: "now", label: "Now", align: "end" },
				]}
				groups={[
					{
						id: "all",
						rows: [
							{
								id: "bank",
								cells: {
									counted: (
										<Checkbox aria-label="Include Bank">{null}</Checkbox>
									),
									item: "Bank",
									now: "RM 9,200.00",
								},
								details: "On BNM's average rate",
								open: "Other numbers",
							},
						],
					},
				]}
			/>,
		);
		const opened = cellWith("Other numbers");
		expect(opened).toHaveAttribute("colspan", "3");
		expect(headersOf(opened)).toEqual(["Bank"]);
		// The details run from the name across, so only the box before it runs down beside them.
		expect(cellWith("On BNM's average rate")).toHaveAttribute("colspan", "2");
		expect(container.querySelectorAll("[rowspan]")).toHaveLength(1);
	});

	it("takes focus and has a name only while it scrolls sideways", () => {
		let width = 900;
		const observed: ResizeObserverCallback[] = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(callback: ResizeObserverCallback) {
					observed.push(callback);
				}
				observe() {}
				disconnect() {}
			},
		);
		vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(900);
		vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(
			() => width,
		);
		const real = window.getComputedStyle.bind(window);
		vi.spyOn(window, "getComputedStyle").mockImplementation(
			(el, pseudo) =>
				new Proxy(real(el, pseudo), {
					get: (style, key) =>
						key === "overflowX" ? "auto" : Reflect.get(style, key),
				}),
		);
		renderInApp(sample());
		expect(screen.queryByRole("group")).toBeNull();
		const resize = (to: number) => {
			width = to;
			act(() => {
				for (const callback of observed)
					callback([], {} as unknown as ResizeObserver);
			});
		};
		resize(1200);
		expect(screen.getByRole("group", { name: "What you own" })).toHaveAttribute(
			"tabindex",
			"0",
		);
		resize(900);
		expect(screen.queryByRole("group")).toBeNull();
	});
});

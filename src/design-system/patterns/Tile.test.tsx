// Tile and TileFigure (#419): what a person or screen reader gets. Container-query sizes are classes
// here (happy-dom applies no CSS); the e2e checks what shows at each width.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Briefcase, Wallet } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { Tile, TileFigure } from "./Tile";

const norm = (value: string | null | undefined) =>
	(value ?? "").replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block and span apart from the next. */
const read = (node: Element | null) => {
	const copy = node?.cloneNode(true) as Element | undefined;
	for (const part of copy?.querySelectorAll("p, div, span, h2, a") ?? [])
		part.append(" ");
	return norm(copy?.textContent);
};

describe("Tile", () => {
	it("is a heading whose link opens the page, described by its See line, with the figure, unit and line", async () => {
		const { container } = renderInApp(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				see="See Salary"
				figure={<TileFigure unit="a month">{"RM\u00a04,268.20"}</TileFigure>}
				line="From RM 5,000.00 gross"
			/>,
		);
		const heading = screen.getByRole("heading", {
			level: 2,
			name: "Take-home",
		});
		const link = within(heading).getByRole("link", { name: "Take-home" });
		expect(link).toHaveAttribute("href", "/salary");
		expect(link).toHaveAccessibleDescription("See Salary");
		// The icon is decoration; the See line is read as the link's description, not again.
		expect(
			heading.querySelector("svg")?.closest("[aria-hidden]"),
		).not.toBeNull();
		expect(screen.getByText("See Salary").closest("p")).toHaveAttribute(
			"aria-hidden",
			"true",
		);
		const figure = screen.getByText(/4,268\.20/).closest("p") as HTMLElement;
		// The amount is kept whole on one line; the unit after a space it may wrap at.
		expect(figure.textContent).toBe("RM\u00a04,268.20 a month");
		expect(figure.className).not.toContain("wrap-anywhere");
		const amount = screen.getByText("RM 4,268.20");
		expect(amount.className).toContain("figure-fit");
		expect(amount.style.getPropertyValue("--figure-chars")).toBe("11");
		expect(screen.getByText("From RM 5,000.00 gross")).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("draws the focus ring around the whole tile, and the link covers it", () => {
		const { container } = renderInApp(
			<Tile title="Take-home" icon={Briefcase} href="/salary" />,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain(
			"has-[[data-tile-title]:focus-visible]:outline-2",
		);
		expect(screen.getByRole("link")).toHaveAttribute("data-tile-title");
		expect(screen.getByRole("link").className).toContain("after:inset-0");
		// The header isn't positioned, so the link's ::after reaches the tile, which is.
		expect(root.className).toMatch(/(^| )relative( |$)/);
		// The tile-* steps read the tile's whole width: the container is a frame around the card,
		// not the card inside its padding (QA419-5).
		const frame = root.parentElement as HTMLElement;
		expect(frame.className).toContain("@container/tile");
		expect(root.className).not.toContain("@container");
		expect(frame.className).not.toMatch(/(^| )(p|px|border)-/);
		const header = root.firstElementChild as HTMLElement;
		expect(header.className).not.toMatch(/(^| )(relative|absolute)( |$)/);
	});

	it("plain: no contour lines, no dashed edge", () => {
		const { container } = renderInApp(
			<Tile title="Take-home" icon={Briefcase} href="/salary" />,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.dataset.tileVariant).toBe("plain");
		expect(container.querySelector("svg[data-placement]")).toBeNull();
		expect(root.className).not.toContain("border-dashed");
	});

	it("hero: the accent surface, and contour lines in their own column, from tile-lg only, never in the text's", () => {
		const { container } = renderInApp(
			<Tile
				variant="hero"
				title="Left after commitments"
				icon={Wallet}
				href="/commitments"
				figure={<TileFigure size="hero">RM 2,113.37</TileFigure>}
				line="From RM 4,268.20 take-home"
			/>,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain("bg-surface-accent");
		const header = root.firstElementChild as HTMLElement;
		expect(header.className).toContain("@tile-lg/tile:grid-cols-");
		const lines = container.querySelector("[data-contour]") as HTMLElement;
		expect(lines.className).toContain("hidden");
		expect(lines.className).toContain("@tile-lg/tile:block");
		expect(lines.className).toContain("col-start-2");
		// Spanning the title, the figure and the line.
		expect(lines.style.gridRow).toBe("1 / span 3");
		expect(lines.querySelector("svg")).toHaveAttribute(
			"data-placement",
			"corner",
		);
		// Every piece of text sits in the first column.
		for (const text of [...header.children].filter((el) => el !== lines))
			expect(text.className).toContain("col-start-1");
		// The hero figure steps up as the tile widens: title-sm below tile-link (QA419-2).
		const figure = screen.getByText("RM 2,113.37").closest("p") as HTMLElement;
		expect(figure.className).toMatch(/(^| )text-title-sm( |$)/);
		expect(figure.className).toContain("@tile-link/tile:text-title-md");
		expect(figure.className).toContain("@tile-sm/tile:text-title-lg");
		expect(figure.className).toContain("@tile-md/tile:text-amount-hero");
	});

	it("hero without a line: the lines span the title and the figure", () => {
		const { container } = renderInApp(
			<Tile
				variant="hero"
				title="Left after commitments"
				icon={Wallet}
				href="/commitments"
				figure={<TileFigure size="hero">RM 2,113.37</TileFigure>}
			/>,
		);
		expect(
			(container.querySelector("[data-contour]") as HTMLElement).style.gridRow,
		).toBe("1 / span 2");
	});

	it("prompt: a dashed edge in the 3:1 mark ink, its line and its link", async () => {
		const { container } = renderInApp(
			<Tile
				variant="prompt"
				title="Net worth"
				icon={Wallet}
				href="/what-you-own"
				see="See What you own"
				line="Add what you own to see this."
			/>,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain("border-dashed");
		expect(root.className).toContain("border-line-mark");
		expect(container.querySelector("[data-contour]")).toBeNull();
		expect(screen.getByRole("link", { name: "Net worth" })).toHaveAttribute(
			"href",
			"/what-you-own",
		);
		expect(read(root)).toBe(
			"Net worth Add what you own to see this. See What you own →",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("takes heading level 3", () => {
		renderInApp(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				headingLevel={3}
			/>,
		);
		expect(
			screen.getByRole("heading", { level: 3, name: "Take-home" }),
		).toBeInTheDocument();
	});
});

describe("TileFigure", () => {
	it("keeps a leading minus with RM, the whole amount on one line, and lets the unit wrap", () => {
		renderInApp(
			<TileFigure size="hero" unit="a month">
				{"-RM\u00a0872.80"}
			</TileFigure>,
		);
		const amount = screen.getByText("-RM 872.80");
		// One element, nowrap (figure-fit), so no break after the minus or inside the digits.
		expect(amount.tagName).toBe("SPAN");
		expect(amount.className).toContain("figure-fit");
		expect(amount.style.getPropertyValue("--figure-chars")).toBe("10");
		const unit = screen.getByText("a month");
		expect(unit.className).not.toContain("figure-fit");
		expect(unit.previousSibling).not.toBe(amount);
		// The figure is its own container, so a long amount can shrink to its line.
		expect((amount.parentElement as HTMLElement).className).toMatch(
			/(^| )@container( |$)/,
		);
	});

	it("figure-fit never breaks the amount, and shrinks it only past its step (RE419-1)", () => {
		// happy-dom applies no CSS, so the utility is read from styles.css: without nowrap the amount
		// would still break after a leading minus wherever the 0.6em-a-character estimate falls short.
		const css = readFileSync(
			join(import.meta.dirname, "../../styles.css"),
			"utf8",
		);
		const fit = css.match(/@utility figure-fit \{([^}]*)\}/)?.[1] ?? "";
		expect(fit).toMatch(/white-space:\s*nowrap;/);
		expect(fit).toMatch(
			/font-size:\s*min\(1em,\s*calc\(100cqi \/ \(var\(--figure-chars, 1\) \* 0\.6\)\)\);/,
		);
	});

	it("passes its data attributes to the amount", () => {
		renderInApp(
			<TileFigure data={{ "data-figure": "take-home", "data-sen": 426820 }}>
				{"RM\u00a04,268.20"}
			</TileFigure>,
		);
		expect(screen.getByText("RM 4,268.20")).toHaveAttribute(
			"data-sen",
			"426820",
		);
	});
});

describe("Tile while arranging (#424)", () => {
	const arranged = (picked: boolean, actionAt?: "top" | "bottom") => ({
		label: "Take-home, row 1 column 3, size wide",
		describedBy: "help",
		picked,
		onPress: vi.fn(),
		onKeyDown: vi.fn(),
		action: <button type="button">Options for Take-home</button>,
		actionAt,
	});

	it("the title is a button in place of the link, so the tile opens no page", async () => {
		const user = userEvent.setup();
		const arrange = arranged(false);
		const { container } = renderInApp(
			<>
				<p id="help">Space picks a tile up.</p>
				<Tile
					title="Take-home"
					icon={Briefcase}
					href="/salary"
					see="See Salary"
					arrange={arrange}
				/>
			</>,
		);
		expect(screen.queryByRole("link")).toBeNull();
		const heading = screen.getByRole("heading", { level: 2 });
		const handle = within(heading).getByRole("button", {
			name: "Take-home, row 1 column 3, size wide",
		});
		expect(handle).toHaveAttribute("aria-pressed", "false");
		expect(handle).toHaveAccessibleDescription("Space picks a tile up.");
		expect(handle).toHaveAttribute("data-tile-title");
		// "See Salary" hides: nothing to open while arranging.
		expect(screen.queryByText("See Salary")).toBeNull();
		await user.click(handle);
		expect(arrange.onPress).toHaveBeenCalledOnce();
		handle.focus();
		await user.keyboard("{ArrowRight}");
		expect(arrange.onKeyDown).toHaveBeenCalled();
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root).toHaveAttribute("data-arranging");
		// Not dimmed: no opacity or filter on the tile while arranging.
		expect(root.className).not.toMatch(/opacity-|grayscale|brightness/);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("picked up: pressed, with a dashed ring", () => {
		const { container } = renderInApp(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				arrange={arranged(true)}
			/>,
		);
		expect(screen.getByRole("button", { name: /^Take-home/ })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain("outline-dashed");
	});

	it("the action sits above the title's cover, top end by default, bottom end for phones", () => {
		const { container, rerender } = renderInApp(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				arrange={arranged(false)}
			/>,
		);
		const action = screen.getByRole("button", { name: "Options for Take-home" })
			.parentElement as HTMLElement;
		expect(action.className).toMatch(/(^| )z-10( |$)/);
		expect(action.className).toContain("end-2");
		expect(action.className).toContain("top-2");
		// The header keeps clear of it.
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect((root.firstElementChild as HTMLElement).className).toContain(
			"pe-12",
		);
		rerender(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				arrange={arranged(false, "bottom")}
			/>,
		);
		const bottom = screen.getByRole("button", { name: "Options for Take-home" })
			.parentElement as HTMLElement;
		expect(bottom.className).toContain("bottom-2");
		expect(root.className).toContain("pb-16");
	});

	it("draggable and dragging (#425): a grab cursor, then lifted, pressed and ringed; a corner control at the bottom end, above the cover", () => {
		const { container, rerender } = renderInApp(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				arrange={{
					...arranged(false),
					draggable: true,
					corner: <span data-testid="corner" aria-hidden="true" />,
				}}
			/>,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain("cursor-grab");
		expect(root.className).not.toContain("outline-dashed");
		const corner = screen.getByTestId("corner").parentElement as HTMLElement;
		expect(corner.className).toMatch(/(^| )z-10( |$)/);
		expect(corner.className).toContain("end-0");
		expect(corner.className).toContain("bottom-0");
		rerender(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				arrange={{ ...arranged(false), draggable: true, dragging: true }}
			/>,
		);
		expect(root.className).toContain("cursor-grabbing");
		expect(root.className).toContain("shadow-overlay");
		expect(root.className).toContain("outline-dashed");
		expect(screen.getByRole("button", { name: /^Take-home/ })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		expect(screen.queryByTestId("corner")).toBeNull();
	});

	it("arranging (#426): no text selection and no long-press callout, so a finger's press and hold picks the tile up; neither outside arranging", () => {
		const { container, rerender } = renderInApp(
			<Tile title="Take-home" icon={Briefcase} href="/salary" />,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).not.toContain("select-none");
		expect(root.className).not.toContain("touch-callout");
		rerender(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				arrange={arranged(false)}
			/>,
		);
		const arranging = container.querySelector(
			"[data-tile-variant]",
		) as HTMLElement;
		expect(arranging.className).toContain("select-none");
		expect(arranging.className).toContain("[-webkit-touch-callout:none]");
		// Not a grab cursor: that's for a mouse, on wider grids (draggable).
		expect(arranging.className).not.toMatch(/(^| )cursor-grab( |$)/);
	});

	it("rows: on the frame as data-rows, for one-row detail rules", () => {
		const { container } = renderInApp(
			<Tile title="Take-home" icon={Briefcase} href="/salary" rows={1} />,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.parentElement).toHaveAttribute("data-rows", "1");
		expect(root.parentElement?.className).toContain("group/tile");
	});
});

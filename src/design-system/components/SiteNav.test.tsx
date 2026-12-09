import {
	act,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Landmark } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { NavItem, NavMenu, type NavMenuEntry, SiteNav } from "./SiteNav";

/** Words a caller would pass; made up here, so nothing in the component can supply them. */
const thisPage = "(halaman ini)";
const inList = "Halaman ini ada dalam senarai";
const subpages: NavMenuEntry[] = [
	{ id: "epf", href: "/epf", label: "EPF", description: "Retirement savings" },
	{ id: "socso", href: "/socso", label: "SOCSO", icon: Landmark },
	{ id: "eis", href: "/eis", label: "EIS" },
	{ id: "pcb", href: "/pcb", label: "PCB" },
];

function Nav({
	page,
	currentId,
}: {
	page?: "salary" | "about";
	currentId?: string;
}) {
	return (
		<SiteNav aria-label="Pages">
			<NavItem href="/salary" isCurrent={page === "salary"}>
				Salary
			</NavItem>
			<NavMenu
				label="Deductions"
				items={subpages}
				currentId={currentId}
				currentLabel={thisPage}
				hasCurrentLabel={inList}
			/>
			<NavItem href="/about" isCurrent={page === "about"}>
				About
			</NavItem>
		</SiteNav>
	);
}

const trigger = () => screen.getByRole("button", { name: "Deductions" });

async function openMenu(currentId?: string) {
	const user = userEvent.setup();
	renderInApp(<Nav currentId={currentId} />);
	await user.click(trigger());
	const menu = await screen.findByRole("menu", { name: "Deductions" });
	return { user, menu };
}

describe("SiteNav and NavItem", () => {
	it("is a navigation landmark named by the caller, with a list of links", () => {
		renderInApp(<Nav page="salary" />);
		const nav = screen.getByRole("navigation", { name: "Pages" });
		expect(within(nav).getAllByRole("listitem")).toHaveLength(3);
		expect(within(nav).getByRole("link", { name: "Salary" })).toHaveAttribute(
			"href",
			"/salary",
		);
	});

	it("marks only the current page, for screen readers and to the eye", () => {
		renderInApp(<Nav page="about" />);
		const about = screen.getByRole("link", { name: "About" });
		const salary = screen.getByRole("link", { name: "Salary" });
		expect(about).toHaveAttribute("aria-current", "page");
		expect(salary).not.toHaveAttribute("aria-current");
		expect(about).toHaveClass("underline", "text-interactive-primary");
		expect(salary).not.toHaveClass("underline");
		expect(salary).toHaveClass("text-content-secondary");
	});

	it("puts the caller's classes on the landmark, so hiding it hides the landmark", () => {
		renderInApp(
			<SiteNav aria-label="Pages" className="hidden lg:block">
				<NavItem href="/salary">Salary</NavItem>
			</SiteNav>,
		);
		// happy-dom has no stylesheet, so check where the class lands, not what it does.
		const nav = screen.getByRole("navigation", { name: "Pages" });
		expect(nav).toHaveClass("hidden", "lg:block");
		expect(within(nav).getByRole("list")).not.toHaveClass("hidden");
	});

	it("takes only paths within the site as addresses", () => {
		const offSite: NavMenuEntry = {
			id: "x",
			// @ts-expect-error an address on another site isn't a page in Petawang
			href: "https://example.com",
			label: "X",
		};
		const link = (
			// @ts-expect-error nor is one given to NavItem
			<NavItem href="https://example.com">X</NavItem>
		);
		expect(offSite.id).toBe("x");
		expect(link.props.href).toBe("https://example.com");
	});

	it("marks no page when none is current", () => {
		renderInApp(<Nav />);
		for (const link of screen.getAllByRole("link")) {
			expect(link).not.toHaveAttribute("aria-current");
		}
	});

	it("is reached in order with Tab", async () => {
		const user = userEvent.setup();
		renderInApp(<Nav />);
		const order: (string | null)[] = [];
		const record = (e: FocusEvent) =>
			order.push((e.target as HTMLElement).textContent);
		document.addEventListener("focusin", record);
		await user.tab();
		await user.tab();
		await user.tab();
		document.removeEventListener("focusin", record);
		expect(order).toEqual(["Salary", "Deductions", "About"]);
	});
});

describe("NavMenu", () => {
	it("opens a menu of links named after its trigger, each with its line", async () => {
		const { menu } = await openMenu();
		expect(trigger()).toHaveAttribute("aria-expanded", "true");
		const items = within(menu).getAllByRole("menuitem");
		expect(items.map((i) => i.textContent)).toEqual([
			"EPFRetirement savings",
			"SOCSO",
			"EIS",
			"PCB",
		]);
		const epf = within(menu).getByRole("menuitem", { name: "EPF" });
		expect(epf).toHaveAttribute("href", "/epf");
		expect(epf).toHaveAccessibleDescription("Retirement savings");
	});

	// happy-dom lets the popover take focus back from the menu (React Aria's "focus the popover
	// unless focus is already inside" check), so these tests put focus on the first item, as a
	// browser does on opening. e2e/site-nav.spec.ts checks the opening focus itself, in Chromium.
	async function openOnFirstItem() {
		const user = userEvent.setup();
		renderInApp(<Nav />);
		await user.tab();
		await user.tab();
		expect(trigger()).toHaveFocus();
		await user.keyboard("{ArrowDown}");
		const menu = await screen.findByRole("menu");
		act(() => within(menu).getAllByRole("menuitem")[0]?.focus());
		return { user, menu };
	}
	const focused = () => document.activeElement?.getAttribute("href");

	it("opens from the keyboard and moves with the arrow keys", async () => {
		const { user, menu } = await openOnFirstItem();
		const order: (string | null)[] = [focused() ?? null];
		const record = (e: FocusEvent) =>
			order.push((e.target as HTMLElement).getAttribute("href"));
		document.addEventListener("focusin", record);
		await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}");
		document.removeEventListener("focusin", record);
		expect(order).toEqual(["/epf", "/socso", "/eis", "/pcb", "/eis"]);
		expect(menu).toContainElement(document.activeElement as HTMLElement);
	});

	it("jumps to a subpage by typing its first letters", async () => {
		const { user } = await openOnFirstItem();
		// "e" alone would stay on EPF: the second letter has to count.
		await user.keyboard("ei");
		expect(focused()).toBe("/eis");
		await user.keyboard("{Home}");
		expect(focused()).toBe("/epf");
		await user.keyboard("{End}");
		expect(focused()).toBe("/pcb");
	});

	it("closes on Escape and returns focus to the trigger", async () => {
		const { user } = await openMenu();
		await user.keyboard("{Escape}");
		await waitFor(() =>
			expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
		);
		expect(trigger()).toHaveFocus();
		expect(trigger()).toHaveAttribute("aria-expanded", "false");
	});

	// The menu button pattern (WAI-ARIA APG; QA121-1): Tab leaves the list, closing it, and moves
	// on from the trigger. user-event doesn't move Shift+Tab as a browser does: e2e/site-header.spec
	// checks both directions in Chromium.
	it("closes on Tab and moves on from the trigger", async () => {
		const { user, menu } = await openOnFirstItem();
		expect(menu).toContainElement(document.activeElement as HTMLElement);
		await user.keyboard("{Tab}");
		await waitFor(() =>
			expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
		);
		expect(trigger()).toHaveAttribute("aria-expanded", "false");
		expect(focused()).toBe("/about");
	});

	it("announces the current subpage with the caller's words, and ticks it", async () => {
		const { menu } = await openMenu("eis");
		const current = within(menu).getByRole("menuitem", {
			name: `EIS ${thisPage}`,
		});
		expect(current).toHaveAttribute("data-current", "true");
		expect(current).toHaveClass("bg-interactive-subtle");
		expect(current.querySelectorAll("svg")).toHaveLength(1);
		for (const label of ["EPF", "SOCSO", "PCB"]) {
			const other = within(menu).getByRole("menuitem", { name: label });
			expect(other).not.toHaveAttribute("data-current");
			expect(other).not.toHaveClass("bg-interactive-subtle");
		}
		// SOCSO's own icon is its only one: no tick.
		expect(
			within(menu)
				.getByRole("menuitem", { name: "SOCSO" })
				.querySelectorAll("svg"),
		).toHaveLength(1);
		expect(
			within(menu).getByRole("menuitem", { name: "EPF" }).querySelector("svg"),
		).toBeNull();
	});

	it("marks its trigger when a subpage is current", () => {
		renderInApp(<Nav currentId="pcb" />);
		expect(trigger()).toHaveAttribute("data-current", "true");
		expect(trigger()).toHaveClass("underline", "text-interactive-primary");
	});

	it("tells screen readers, closed, that the current page is in its list, in the caller's words", async () => {
		renderInApp(<Nav currentId="pcb" />);
		// The name stays the group's, so the menu it names keeps that name.
		expect(trigger()).toHaveAccessibleDescription(inList);
		await userEvent.setup().click(trigger());
		expect(
			await screen.findByRole("menu", { name: "Deductions" }),
		).toBeInTheDocument();
		// Hidden from everyone but as the description.
		expect(screen.queryByText(inList)).not.toBeVisible();
	});

	it("leaves its trigger unmarked when the current page is elsewhere", async () => {
		renderInApp(<Nav page="salary" currentId="salary" />);
		expect(trigger()).not.toHaveAttribute("data-current");
		expect(trigger()).not.toHaveClass("underline");
		expect(trigger()).not.toHaveAttribute("aria-describedby");
		expect(document.body.textContent).not.toContain(inList);
		await userEvent.setup().click(trigger());
		const menu = await screen.findByRole("menu");
		expect(menu.textContent).not.toContain(thisPage);
	});

	it("has no accessibility violations, closed or open", async () => {
		const { container } = renderInApp(<Nav page="about" currentId="epf" />);
		expect(await axe(container)).toHaveNoViolations();
		await userEvent.setup().click(trigger());
		const menu = await screen.findByRole("menu");
		expect(await axe(menu)).toHaveNoViolations();
	});
});

/** A device whose pointer is fine and can hover (a laptop's mouse), or one that can't (touch). */
function stubPointer(canHover: boolean) {
	vi.stubGlobal(
		"matchMedia",
		vi.fn((query: string) => ({
			matches: canHover && query.includes("hover: hover"),
			media: query,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	);
}

function TwoGroups() {
	return (
		<SiteNav aria-label="Pages">
			<NavMenu
				label="Deductions"
				items={subpages}
				currentLabel={thisPage}
				hasCurrentLabel={inList}
			/>
			<NavMenu
				label="More"
				items={[{ id: "about", href: "/about", label: "About" }]}
				currentLabel={thisPage}
				hasCurrentLabel={inList}
			/>
		</SiteNav>
	);
}

describe("NavMenu with a mouse (#164)", () => {
	beforeEach(() => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		stubPointer(true);
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});
	const setup = () => {
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		renderInApp(<TwoGroups />);
		return user;
	};
	const button = (name: string) => screen.getByRole("button", { name });
	const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

	it("opens 100ms after the mouse rests on the button, without moving focus", async () => {
		const user = setup();
		await user.hover(button("Deductions"));
		await wait(60);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "false");
		await wait(60);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
		const menu = screen.getByRole("menu", { name: "Deductions" });
		expect(document.activeElement).toBe(document.body);
		// In the navigation landmark, and non-modal: nothing else is inert or hidden.
		expect(screen.getByRole("navigation", { name: "Pages" })).toContainElement(
			menu,
		);
		expect(
			document.querySelector("[inert], [aria-hidden='true'] nav"),
		).toBeNull();
		// Resting on a page in the list doesn't move focus either.
		await user.hover(within(menu).getByRole("menuitem", { name: "EIS" }));
		await wait(400);
		expect(document.activeElement).toBe(document.body);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
	});

	it("closes 300ms after the mouse leaves the button and the list, not sooner", async () => {
		const user = setup();
		await user.hover(button("Deductions"));
		await wait(100);
		await user.unhover(button("Deductions"));
		// A margin either side: the fake clock also follows real time (`shouldAdvanceTime`).
		await wait(250);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
		await wait(100);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "false");
	});

	it("stays open while the mouse moves from the button into the list", async () => {
		const user = setup();
		await user.hover(button("Deductions"));
		await wait(100);
		await user.unhover(button("Deductions"));
		await wait(200);
		await user.hover(screen.getByRole("menu", { name: "Deductions" }));
		await wait(1000);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
	});

	it("opens the other group at once while one is open, closing the first", async () => {
		const user = setup();
		await user.hover(button("Deductions"));
		await wait(100);
		await user.unhover(button("Deductions"));
		await user.hover(button("More"));
		expect(button("More")).toHaveAttribute("aria-expanded", "true");
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "false");
		expect(screen.getByRole("menu", { name: "More" })).toBeInTheDocument();
	});

	it("keeps a hovered list open on a click, and closes it on a second click or a click outside", async () => {
		const user = setup();
		await user.hover(button("Deductions"));
		await wait(100);
		await user.click(button("Deductions"));
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
		await user.unhover(button("Deductions"));
		await wait(1000);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
		await user.click(button("Deductions"));
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "false");
		await user.click(button("Deductions"));
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
		await user.click(document.body);
		await waitFor(() =>
			expect(button("Deductions")).toHaveAttribute("aria-expanded", "false"),
		);
	});

	it("closes a hovered list on Escape, leaving focus where it was", async () => {
		const user = setup();
		await user.hover(button("Deductions"));
		await wait(100);
		await user.keyboard("{Escape}");
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "false");
		expect(document.activeElement).toBe(document.body);
	});

	it("never opens on hover where the pointer can't hover finely (touch)", async () => {
		stubPointer(false);
		const user = setup();
		await user.hover(button("Deductions"));
		await wait(500);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "false");
	});

	// QA164-1: a touch laptop's mouse can hover, but a finger or a pen on its screen taps.
	it("never opens on hover for a finger or a pen, even where the mouse can hover", async () => {
		setup();
		for (const pointerType of ["touch", "pen"]) {
			fireEvent.pointerOver(button("Deductions"), { pointerType });
			await wait(500);
			expect(button("Deductions"), pointerType).toHaveAttribute(
				"aria-expanded",
				"false",
			);
			fireEvent.pointerOut(button("Deductions"), { pointerType });
		}
		// Positive control: the same events from a mouse open it.
		fireEvent.pointerOver(button("Deductions"), { pointerType: "mouse" });
		await wait(150);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "true");
	});

	it("doesn't open when focus reaches the button: only a key does", async () => {
		const user = setup();
		await user.tab();
		expect(button("Deductions")).toHaveFocus();
		await wait(500);
		expect(button("Deductions")).toHaveAttribute("aria-expanded", "false");
	});
});

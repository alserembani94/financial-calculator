import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { DialogTrigger } from "react-aria-components";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { Button } from "./Button";
import { Drawer } from "./Drawer";

/** Words a caller would pass; made up here, so nothing in the component can supply them. */
const words = { title: "Menu utama", closeLabel: "Tutup" };

function SiteMenu({ onOpenChange }: { onOpenChange?: (o: boolean) => void }) {
	return (
		<>
			<Button variant="tertiary">Before</Button>
			<DialogTrigger onOpenChange={onOpenChange}>
				<Button variant="tertiary">Open menu</Button>
				<Drawer {...words}>
					{({ close }) => (
						<>
							<a href="/salary">Salary</a>
							<Button variant="secondary" onPress={close}>
								Done
							</Button>
						</>
					)}
				</Drawer>
			</DialogTrigger>
		</>
	);
}

async function open() {
	const user = userEvent.setup();
	renderInApp(<SiteMenu />);
	const trigger = screen.getByRole("button", { name: "Open menu" });
	await user.click(trigger);
	const drawer = await screen.findByRole("dialog", { name: words.title });
	return { user, trigger, drawer };
}

const closed = () =>
	waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

/** The full-height sheet: the dialog's parent, which React Aria's Modal renders. */
const sheetOf = (drawer: HTMLElement) => drawer.parentElement as HTMLElement;

describe("Drawer", () => {
	it("opens as a modal dialog named by its title, with focus inside", async () => {
		const { drawer } = await open();
		expect(
			within(drawer).getByRole("heading", { name: words.title }),
		).toBeInTheDocument();
		expect(drawer).toContainElement(document.activeElement as HTMLElement);
		// Modal: the page behind is hidden from screen readers.
		expect(screen.getByText("Before").closest("[inert]")).not.toBeNull();
		expect(drawer.closest("[inert]")).toBeNull();
	});

	// Shift+Tab doesn't move focus under user-event in happy-dom; e2e/site-nav.spec.ts checks it
	// going round backwards in Chromium.
	it("keeps focus inside, Tab going round", async () => {
		const { user, drawer } = await open();
		const order: string[] = [];
		const record = (e: FocusEvent) =>
			order.push(
				(e.target as HTMLElement).getAttribute("aria-label") ??
					(e.target as HTMLElement).textContent ??
					"",
			);
		document.addEventListener("focusin", record);
		await user.tab();
		await user.tab();
		await user.tab();
		await user.tab();
		document.removeEventListener("focusin", record);
		expect(order).toEqual(["Tutup", "Salary", "Done", "Tutup"]);
		expect(drawer).toContainElement(document.activeElement as HTMLElement);
	});

	it("closes on Escape and returns focus to the trigger", async () => {
		const { user, trigger } = await open();
		await user.keyboard("{Escape}");
		await closed();
		expect(trigger).toHaveFocus();
	});

	it("closes from its close button, named by the caller, and returns focus", async () => {
		const { user, trigger } = await open();
		await user.click(screen.getByRole("button", { name: words.closeLabel }));
		await closed();
		expect(trigger).toHaveFocus();
	});

	it("closes on a tap on the dimmed page beside it", async () => {
		const onOpenChange = vi.fn();
		const user = userEvent.setup();
		renderInApp(<SiteMenu onOpenChange={onOpenChange} />);
		await user.click(screen.getByRole("button", { name: "Open menu" }));
		const drawer = await screen.findByRole("dialog");
		const scrim = sheetOf(drawer).parentElement as HTMLElement;
		expect(scrim).toHaveClass("bg-scrim");
		await user.click(scrim);
		await closed();
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});

	it("stays open on a tap inside it", async () => {
		const { user, drawer } = await open();
		await user.click(within(drawer).getByRole("heading"));
		expect(screen.getByRole("dialog")).toBeInTheDocument();
	});

	it("passes close to content", async () => {
		const { user } = await open();
		await user.click(screen.getByRole("button", { name: "Done" }));
		await closed();
	});

	it("comes in from the right, full height, and only fades with less motion", async () => {
		const { drawer } = await open();
		const sheet = sheetOf(drawer);
		expect(sheet).toHaveClass("fixed", "inset-y-0", "right-0");
		const classes = sheet.className.split(/\s+/);
		// Every slide it has, entering and exiting, is cancelled under motion-reduce:.
		const slides = classes.filter((c) =>
			/^data-(entering|exiting):-?translate-/.test(c),
		);
		expect(slides).toEqual([
			"data-entering:translate-x-full",
			"data-exiting:translate-x-full",
		]);
		for (const slide of slides) {
			const state = slide.split(":")[0];
			expect(classes).toContain(`motion-reduce:${state}:translate-x-0`);
		}
		// The backdrop's fade stays: it isn't movement.
		const scrim = sheet.parentElement as HTMLElement;
		expect(scrim).toHaveClass("data-entering:opacity-0");
	});

	it("can be opened and closed by its caller, with no trigger", async () => {
		const user = userEvent.setup();
		const changes: boolean[] = [];
		function Controlled() {
			const [isOpen, setOpen] = useState(false);
			return (
				<>
					<Button variant="tertiary" onPress={() => setOpen(true)}>
						Show
					</Button>
					<Drawer
						{...words}
						isOpen={isOpen}
						onOpenChange={(open) => {
							changes.push(open);
							setOpen(open);
						}}
					>
						Pages
					</Drawer>
				</>
			);
		}
		renderInApp(<Controlled />);
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Show" }));
		const drawer = await screen.findByRole("dialog", { name: words.title });
		expect(drawer).toHaveTextContent("Pages");
		await user.keyboard("{Escape}");
		await closed();
		expect(changes).toEqual([false]);
	});

	it("starts open with defaultOpen", async () => {
		renderInApp(
			<Drawer {...words} defaultOpen>
				Pages
			</Drawer>,
		);
		expect(
			await screen.findByRole("dialog", { name: words.title }),
		).toBeInTheDocument();
	});

	it("passes React Aria Dialog props, such as aria-describedby, to the dialog", async () => {
		renderInApp(
			<>
				<p id="drawer-note">Pages and display choices</p>
				<Drawer {...words} defaultOpen aria-describedby="drawer-note">
					Pages
				</Drawer>
			</>,
		);
		expect(
			await screen.findByRole("dialog", { name: words.title }),
		).toHaveAccessibleDescription("Pages and display choices");
	});

	it("has no accessibility violations when open", async () => {
		const { drawer } = await open();
		expect(await axe(drawer)).toHaveNoViolations();
	});
});

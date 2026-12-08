import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DialogTrigger } from "react-aria-components";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

function Explainer({ isDismissable }: { isDismissable?: boolean }) {
	return (
		<DialogTrigger>
			<Button variant="tertiary">How is PCB worked out?</Button>
			<Dialog
				title="How PCB is worked out"
				closeLabel={CONTROLS.close}
				isDismissable={isDismissable}
			>
				{({ close }) => (
					<>
						<p>Your yearly tax, spread over 12 months.</p>
						<Button variant="secondary" onPress={close}>
							Got it
						</Button>
					</>
				)}
			</Dialog>
		</DialogTrigger>
	);
}

async function open() {
	const user = userEvent.setup();
	renderInApp(<Explainer />);
	const trigger = screen.getByRole("button", {
		name: "How is PCB worked out?",
	});
	await user.click(trigger);
	const dialog = await screen.findByRole("dialog", {
		name: "How PCB is worked out",
	});
	return { user, trigger, dialog };
}

describe("Dialog", () => {
	it("opens as a dialog named by its title and moves focus inside", async () => {
		const { dialog } = await open();
		expect(dialog).toContainElement(document.activeElement as HTMLElement);
		expect(
			screen.getByText("Your yearly tax, spread over 12 months."),
		).toBeInTheDocument();
	});

	it("closes on Escape and returns focus to the trigger", async () => {
		const { user, trigger } = await open();
		await user.keyboard("{Escape}");
		await waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
		expect(trigger).toHaveFocus();
	});

	it("closes from its close button, with an accessible name", async () => {
		const { user } = await open();
		await user.click(screen.getByRole("button", { name: "Close" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
	});

	it("passes close to content, for buttons that should close it", async () => {
		const { user } = await open();
		await user.click(screen.getByRole("button", { name: "Got it" }));
		await waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
	});

	it("stays open on Escape when not dismissable", async () => {
		const user = userEvent.setup();
		renderInApp(<Explainer isDismissable={false} />);
		await user.click(
			screen.getByRole("button", { name: "How is PCB worked out?" }),
		);
		await screen.findByRole("dialog");
		await user.keyboard("{Escape}");
		expect(screen.getByRole("dialog")).toBeInTheDocument();
	});

	it("has no accessibility violations when open", async () => {
		const { dialog } = await open();
		expect(await axe(dialog)).toHaveNoViolations();
	});
});

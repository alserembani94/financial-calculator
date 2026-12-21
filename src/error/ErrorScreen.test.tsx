import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { salaryStorageKey } from "#/salary/storage";

vi.mock("#/devtools", () => ({ default: () => null }));

/** What fails, set by each test: the Salary page's content, and the header with it. */
const fails = vi.hoisted(() => ({ page: true, header: false }));
const SECRET = "RM 5,000.00 in the error";
vi.mock("#/salary/SalaryScreen", () => ({
	SalaryScreen: () => {
		if (fails.page) throw new Error(SECRET);
		return <h1>Salary</h1>;
	},
}));
vi.mock("#/site/SiteHeader", async (original) => {
	const real = await original<typeof import("#/site/SiteHeader")>();
	return {
		...real,
		SiteHeader: (props: Parameters<typeof real.SiteHeader>[0]) => {
			if (fails.header) throw new Error(SECRET);
			return <real.SiteHeader {...props} />;
		},
	};
});

const reload = vi.fn();
beforeEach(() => {
	Object.assign(fails, { page: true, header: false });
	vi.spyOn(console, "error").mockImplementation(() => {});
	vi.spyOn(console, "warn").mockImplementation(() => {});
	vi.spyOn(window.location, "reload").mockImplementation(reload);
});
afterEach(() => {
	vi.restoreAllMocks();
	reload.mockReset();
	localStorage.clear();
	sessionStorage.clear();
});

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	return render(<RouterProvider router={router} />);
}

const WORDS = [
	{
		path: "/salary",
		heading: "This page stopped working",
		reload: "Reload the page",
		clear: "Clear saved details",
		home: "/",
	},
	{
		path: "/ms/salary",
		heading: "Halaman ini tidak berfungsi",
		reload: "Muat semula halaman",
		clear: "Kosongkan butiran yang disimpan",
		home: "/ms",
	},
];

describe.each(WORDS)("a page that fails, at $path (#496)", (W) => {
	const heading = () =>
		screen.findByRole("heading", { name: W.heading, level: 1 });

	it("says so in the page's language, with the header and focus on its heading, and never the error's text", async () => {
		const { container } = await visit(W.path);
		expect(await heading()).toHaveFocus();
		expect(container).not.toHaveTextContent(SECRET);
		expect(screen.getByRole("banner")).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("reloads the page", async () => {
		await visit(W.path);
		await heading();
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: W.reload }));
		expect(reload).toHaveBeenCalledOnce();
	});

	it("clears what's saved, once confirmed, then reloads", async () => {
		localStorage.setItem(salaryStorageKey, '{"salary":500000}');
		sessionStorage.setItem("petawang-unsaved", "{}");
		const user = userEvent.setup();
		await visit(W.path);
		await heading();
		await user.click(screen.getByRole("button", { name: W.clear }));
		expect(localStorage.getItem(salaryStorageKey)).not.toBeNull();
		await user.click(screen.getByRole("button", { name: W.clear }));
		expect(localStorage.getItem(salaryStorageKey)).toBeNull();
		expect(sessionStorage.getItem("petawang-unsaved")).toBeNull();
		expect(reload).toHaveBeenCalledOnce();
	});

	it("still shows when the header is what fails", async () => {
		fails.header = true;
		await visit(W.path);
		expect(await heading()).toBeInTheDocument();
		expect(screen.queryByRole("banner")).toBeNull();
		expect(screen.getByRole("button", { name: W.reload })).toBeInTheDocument();
	});
});

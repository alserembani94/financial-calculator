// The design system's words come from the site's wording on every page that shows them (#107).
// Here the wording module's design-system words are swapped for markers, and each page is visited
// through the router: every marker must show where the English used to, and the English must not
// show at all. A caller that typed its own words, or a component that kept a default, fails here.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubResizableWidth } from "#/design-system/test/width";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";

// The root route loads the devtools in development, which tests are; they aren't under test.
vi.mock("#/devtools", () => ({ default: () => null }));

/** Each string becomes ‹path›, and each function ‹path:its arguments›. */
function marked<T extends object>(words: T, path: string): T {
	return Object.fromEntries(
		Object.entries(words).map(([key, value]) => [
			key,
			typeof value === "function"
				? (...args: unknown[]) => `‹${path}.${key}:${args.join(",")}›`
				: typeof value === "string"
					? `‹${path}.${key}›`
					: marked(value, `${path}.${key}`),
		]),
	) as T;
}

vi.mock("#/site/wording", async (importOriginal) => {
	const real = await importOriginal<typeof import("#/site/wording")>();
	return {
		...real,
		CONTROLS: marked(real.CONTROLS, "CONTROLS"),
		DISPLAY: {
			...real.DISPLAY,
			themes: marked(real.DISPLAY.themes, "themes"),
			motions: marked(real.DISPLAY.motions, "motions"),
			short: {
				themes: marked(real.DISPLAY.short.themes, "short.themes"),
				motions: marked(real.DISPLAY.short.motions, "short.motions"),
			},
		},
	};
});

/** Saved Details, as the Salary screen keeps them. */
const saved = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-06-01",
			...more,
		}),
	);

afterEach(() => {
	vi.unstubAllGlobals();
	clear();
	localStorage.clear();
});

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return view;
}

/** The English each marker replaced: none of it may show. */
const ENGLISH = [
	"(opens in a new tab)",
	"Source:",
	/Checked \d/,
	"Working on it",
	"Choose one",
	"under 0.1%",
	"Same as device",
	"Less motion",
	"Full motion",
];

/** Everything a person sees or a screen reader reads on the page now, as one string. */
const allWords = () =>
	[
		document.body.textContent ?? "",
		...[...document.body.querySelectorAll("[aria-label]")].map((el) =>
			el.getAttribute("aria-label"),
		),
	].join(" | ");

const expectNoEnglishDefaults = () => {
	const words = allWords();
	for (const english of ENGLISH)
		if (typeof english === "string") expect(words).not.toContain(english);
		else expect(words).not.toMatch(english);
};

/**
 * Each source line on the page reads from the markers, and its link says so after its name. Only
 * lines that start with the marker: a basis line can cite its source inside brackets (PCB, #443).
 */
function expectSourceLines(min: number) {
	const lines = screen.getAllByText(/^‹CONTROLS\.source›:/);
	expect(lines.length).toBeGreaterThanOrEqual(min);
	for (const line of lines) {
		const p = line.closest("p") as HTMLElement;
		// KWSP's voluntary contributions' pages on /epf (#321) couldn't be opened (`unopened`), so
		// they show no "Checked" date. On this English page, KWSP is EPF (PM321-3).
		expect(p.textContent).toMatch(
			/‹CONTROLS\.checked› \d|^‹CONTROLS\.source›: EPF, i-\w+ ‹CONTROLS\.newTab›\.$/,
		);
		expect(within(p).getByRole("link")).toHaveAccessibleName(
			/ ‹CONTROLS\.newTab›$/,
		);
	}
}

describe("the design system's words come from the site's wording", () => {
	it("/salary: the stepper's buttons", async () => {
		const user = userEvent.setup();
		await visit("/salary");
		await user.click(
			screen.getByRole("radio", { name: /Married, spouse works/ }),
		);
		expect(
			screen.getByRole("button", {
				name: "‹CONTROLS.increase:Children under 18›",
			}),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", {
				name: "‹CONTROLS.decrease:Children under 18›",
			}),
		).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /^Increase/ })).toBeNull();
		expectNoEnglishDefaults();
	});

	it("/salary with a breakdown: the bar's tiny shares, the sources and a term's close button", async () => {
		// RM 100,000, the largest salary: SOCSO's and EIS's capped amounts are under 0.05% of it.
		saved({ salary: 10_000_000 });
		// A phone, where a term's explanation is a sheet with a close button.
		stubResizableWidth(false);
		const user = userEvent.setup();
		await visit("/salary");
		const breakdown = await screen.findByRole("region", {
			name: "Your breakdown",
		});
		expect(
			within(breakdown).getAllByText(/‹CONTROLS\.underShare:0\.1%›/).length,
		).toBeGreaterThanOrEqual(1);
		expectSourceLines(3);
		await user.click(
			screen.getAllByRole("button", { name: "What is EIS?" })[0],
		);
		expect(
			await screen.findByRole("button", { name: "‹CONTROLS.close›" }),
		).toBeInTheDocument();
		expectNoEnglishDefaults();
	});

	it("the header's Change display panel: the appearance and motion choices", async () => {
		// Laptop and wider, the only width the header shows Change display at (#122).
		stubResizableWidth(true);
		const user = userEvent.setup();
		await visit("/salary");
		await user.click(screen.getByRole("button", { name: "Change display" }));
		const appearance = await screen.findByRole("radiogroup", {
			name: "Appearance",
		});
		expect(
			within(appearance)
				.getAllByRole("radio")
				.map((radio) => radio.closest("label")?.textContent),
		).toEqual([
			"‹short.themes.device›",
			"‹short.themes.light›",
			"‹short.themes.dark›",
		]);
		const motion = screen.getByRole("radiogroup", { name: "Motion" });
		expect(
			within(motion)
				.getAllByRole("radio")
				.map((radio) => radio.closest("label")?.textContent),
		).toEqual([
			"‹short.motions.device›",
			"‹short.motions.reduced›",
			"‹short.motions.full›",
		]);
		expectNoEnglishDefaults();
	});

	it.each(["/epf", "/socso", "/eis", "/pcb"])(
		"%s: the source line and the licence link",
		async (path) => {
			await visit(path);
			expectSourceLines(1);
			expect(
				screen.getByRole("link", { name: /^CC BY 4\.0 ‹CONTROLS\.newTab›$/ }),
			).toBeInTheDocument();
			expectNoEnglishDefaults();
		},
	);

	it("/about: the source lines and the licence link", async () => {
		await visit("/about");
		expectSourceLines(3);
		expect(
			screen.getByRole("link", { name: /^CC BY 4\.0 ‹CONTROLS\.newTab›$/ }),
		).toBeInTheDocument();
		expectNoEnglishDefaults();
	});

	// Your map's EPF tile (#421) names its source in its own words, as text: a tile holds one link,
	// its title's. The Simulator keeps the linked source lines the chart and field had here.
	it("/map with saved details and EPF: no design-system words of its own", async () => {
		saved({
			savingsNow: {
				amount: 4_500_000,
				band: "under-55",
				enteredOn: "2026-06-01",
			},
		});
		await visit("/map");
		await waitFor(() =>
			expect(document.querySelector('[data-figure="retire"]')).not.toBeNull(),
		);
		expectNoEnglishDefaults();
	});
});

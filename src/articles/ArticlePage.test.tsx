import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { articlePages, loadArticles } from "../../articles";
import { LINK_CLASS } from "./tree";

vi.mock("#/devtools", () => ({ default: () => null }));

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

/**
 * axe at a phone's width or a laptop's: jsdom has no Tailwind, so this hides the copy of "On this
 * page" that the page's CSS hides at that width (`hidden` below `lg`, `lg:hidden` from it).
 */
async function axeAt(container: Element, width: "phone" | "laptop") {
	const style = document.createElement("style");
	style.textContent =
		width === "phone"
			? ".hidden { display: none; }"
			: ".lg\\:hidden { display: none; }";
	document.head.append(style);
	try {
		return await axe(container);
	} finally {
		style.remove();
	}
}

const TITLE = "What Budget 2027 means for your Petawang numbers";

describe("an article's page (#165)", () => {
	it("shows the article's text in the site's layout, with its own title", async () => {
		await visit("/articles/belanjawan-2027");
		expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(TITLE);
		expect(document.title).toBe(`${TITLE} · Petawang`);
		// The app around it: the header and the footer.
		expect(
			screen.getByRole("button", { name: "Change display" }),
		).toBeInTheDocument();
		expect(screen.getByRole("contentinfo")).toBeInTheDocument();
		// The body, its table and the sources.
		expect(
			screen.getByRole("heading", { level: 2, name: "What's changing" }),
		).toBeInTheDocument();
		expect(screen.getByRole("table")).toHaveTextContent("about RM2,179");
		const sources = screen.getByRole("heading", { level: 2, name: "Sources" })
			.parentElement as HTMLElement;
		expect(
			within(sources).getByRole("link", { name: "Budget 2027 infographics" }),
		).toHaveAttribute(
			"href",
			"https://belanjawan.mof.gov.my/ms/2027/infografik",
		);
	});

	it("puts a table in a named box a keyboard can reach and scroll, in the app and the shell (QA165-2)", async () => {
		await visit("/articles/belanjawan-2027");
		const box = screen.getByRole("region", { name: "Table" });
		expect(box).toHaveAttribute("tabindex", "0");
		expect(within(box).getByRole("table")).toBeInTheDocument();
		const [page] = articlePages(loadArticles().articles);
		expect(page.body).toContain(
			'role="region" aria-label="Table" tabindex="0"><table',
		);
	});

	it("names its authors, Claude as an AI, Atif linked to About", async () => {
		await visit("/articles/belanjawan-2027");
		expect(screen.getByText(/^By/)).toHaveTextContent(
			"By Atif, written with Claude (AI)",
		);
		expect(screen.getByRole("link", { name: "Atif" })).toHaveAttribute(
			"href",
			"/about",
		);
		expect(screen.getByRole("link", { name: "Claude (AI)" })).toHaveAttribute(
			"href",
			"https://www.anthropic.com/claude",
		);
	});

	it("draws the same text as the build writes into its shell (ADR-0009)", async () => {
		const { container } = await visit("/articles/belanjawan-2027");
		const [page] = articlePages(loadArticles().articles);
		const shell = document.createElement("div");
		shell.innerHTML = page.body ?? "";
		const text = (root: Element) =>
			(root.querySelector("article")?.textContent ?? "").replace(/\s+/g, " ");
		expect(text(container)).not.toBe("");
		expect(text(container)).toBe(text(shell));
		// The same elements, in the same order, with the same classes, but for the links, which
		// the app draws with the design system's Link.
		const shape = (root: Element) =>
			[...(root.querySelector("article")?.querySelectorAll("*") ?? [])]
				.filter((el) => !el.closest("a"))
				.map((el) => `${el.tagName} ${el.getAttribute("class") ?? ""}`);
		expect(shape(container)).toEqual(shape(shell));
		expect(shell.querySelector("a")?.getAttribute("class")).toBe(LINK_CLASS);
	});

	it("shows the not-found page for an article that doesn't exist", async () => {
		await visit("/articles/no-such-article");
		expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
			"Page not found",
		);
		await visit("/articles/constructor");
		expect(
			screen.getAllByRole("heading", { level: 1 }).at(-1),
		).toHaveTextContent("Page not found");
	});

	it("passes axe", async () => {
		const { container } = await visit("/articles/belanjawan-2027");
		expect(await axeAt(container, "phone")).toHaveNoViolations();
		expect(await axeAt(container, "laptop")).toHaveNoViolations();
	});
});

describe("its Malay twin (#166)", () => {
	const MS_TITLE = "Belanjawan 2027: Apa yang berubah dalam kiraan gaji anda";

	it("shows the Malay text, tags, dates and sources at /ms/articles/belanjawan-2027", async () => {
		await visit("/ms/articles/belanjawan-2027");
		expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
			MS_TITLE,
		);
		// The title alone: with " · Petawang" it would be over 60 characters (articleTitle, #168).
		expect(document.title).toBe(MS_TITLE);
		expect(
			screen.getByRole("heading", { level: 2, name: "Apa yang berubah?" }),
		).toBeInTheDocument();
		expect(screen.getByText(/^Oleh/)).toHaveTextContent(
			"Oleh Atif, ditulis bersama Claude (AI)",
		);
		expect(screen.getByRole("link", { name: "Atif" })).toHaveAttribute(
			"href",
			"/ms/about",
		);
		expect(screen.getByText("Diterbitkan 9 Disember 2026")).toBeInTheDocument();
		expect(screen.getByText("Belum berkuat kuasa")).toBeInTheDocument();
		expect(screen.getByRole("region", { name: "Jadual" })).toBeInTheDocument();
		const sources = screen.getByRole("heading", { level: 2, name: "Sumber" })
			.parentElement as HTMLElement;
		expect(sources).toHaveTextContent(
			"Kementerian Kewangan Malaysia, Infografik Belanjawan 2027, disemak 9 Disember 2026.",
		);
		// The header in Malay, with Articles marked under More.
		expect(screen.getByRole("button", { name: /^Lagi/ })).toHaveAttribute(
			"data-current",
			"true",
		);
	});

	it("draws the same text as the build writes into its Malay shell (ADR-0009)", async () => {
		const { container } = await visit("/ms/articles/belanjawan-2027");
		const ms = articlePages(loadArticles().articles).find(
			(p) => p.lang === "ms",
		);
		expect(ms?.path).toBe("/ms/articles/belanjawan-2027");
		expect(ms?.file).toBe("ms/articles/belanjawan-2027.html");
		const shell = document.createElement("div");
		shell.innerHTML = ms?.body ?? "";
		const text = (root: Element) =>
			(root.querySelector("article")?.textContent ?? "").replace(/\s+/g, " ");
		expect(text(container)).toContain(MS_TITLE);
		expect(text(container)).toBe(text(shell));
	});

	it("shows the Malay not-found page for an article that doesn't exist", async () => {
		await visit("/ms/articles/no-such-article");
		expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
			"Halaman tidak dijumpai",
		);
	});

	it("passes axe", async () => {
		const { container } = await visit("/ms/articles/belanjawan-2027");
		expect(await axeAt(container, "phone")).toHaveNoViolations();
		expect(await axeAt(container, "laptop")).toHaveNoViolations();
	});
});

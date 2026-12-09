// An article page's layout (#167): from the top, the h1, the update note, "In short", the body and
// the related pages; then the details, in order: the tags, the byline, the dates, "On this page"
// and the sources. Drawn by the app from the same tree the shell is written from (ADR-0009).

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { ArticleElements } from "./ArticleElements";
import type { LocalArticle } from "./article";
import { elementHtml } from "./element";
import { parseMarkdown } from "./markdown";
import { articleShell, articleTree } from "./tree";

const BODY = parseMarkdown(
	"Opening words.\n\n## First part\n\nOne.\n\n### Smaller\n\nTwo.\n\n## Second part\n\nThree.\n",
);

const ARTICLE: LocalArticle = {
	slug: "a-test",
	lang: "en",
	published: "2026-12-09",
	updated: {},
	tags: ["budget-2027", "income-tax"],
	authors: ["atif", "claude"],
	sources: [
		{
			publisher: "A publisher",
			title: "A source",
			href: "https://example.my/source",
			checked: "2026-12-09",
		},
	],
	text: {
		title: "A test article",
		description: "A description.",
		cardLine: "A card line.",
		cardAlt: "A card.",
		summary: "The point, before the detail.",
		body: BODY,
	},
};

const draw = (article: LocalArticle) =>
	render(<ArticleElements tree={articleTree(article)} />);

/** The visible words of each of an element's children, in order. */
const parts = (element: Element) =>
	[...element.children].map((child) => child.textContent ?? "");

afterEach(() => {
	window.location.hash = "";
});

describe("an article's layout (#167)", () => {
	it("puts the h1, then In short, then the body, then the details in the panel's order", () => {
		const { container } = draw(ARTICLE);
		const article = container.querySelector("article") as HTMLElement;
		const [column, details] = article.children;
		const header = column.firstElementChild as HTMLElement;
		expect(parts(header)).toEqual([
			"A test article",
			"In shortThe point, before the detail.",
		]);
		expect(header.firstElementChild?.tagName).toBe("H1");
		expect(parts(column).slice(1)).toEqual([
			"Opening words.",
			"First part",
			"One.",
			"Smaller",
			"Two.",
			"Second part",
			"Three.",
		]);
		expect(parts(details)).toEqual([
			"Budget 2027Income tax",
			"By Atif, written with Claude (AI)Published 9 December 2026",
			"On this pageFirst partSecond part",
			"SourcesA publisher, A source. Checked 9 December 2026.",
		]);
	});

	it("shows the update note under the h1, before In short, and the updated date only when it differs", () => {
		const { container, unmount } = draw({
			...ARTICLE,
			note: "Updated 2 January 2027: the tax changes are now law.",
			updated: { en: "2027-01-02" },
		});
		const header = container.querySelector("article header") as HTMLElement;
		expect(parts(header)).toEqual([
			"A test article",
			"Updated 2 January 2027: the tax changes are now law.",
			"In shortThe point, before the detail.",
		]);
		expect(screen.getByRole("note")).toHaveTextContent(/now law/);
		expect(screen.getByText("Updated 2 January 2027")).toBeInTheDocument();
		unmount();
		draw({ ...ARTICLE, updated: { en: "2026-12-09" } });
		expect(screen.queryByText(/^Updated/)).toBeNull();
		expect(screen.queryByRole("note")).toBeNull();
	});

	it("leaves out In short, related pages and the contents when the article has none", () => {
		draw({
			...ARTICLE,
			text: {
				...ARTICLE.text,
				summary: undefined,
				body: parseMarkdown("Only a paragraph.\n"),
			},
		});
		expect(screen.queryByText("In short")).toBeNull();
		expect(screen.queryByRole("navigation")).toBeNull();
		expect(
			screen.queryByRole("heading", { name: "Related pages in Petawang" }),
		).toBeNull();
		expect(
			screen.getByRole("heading", { name: "Sources" }),
		).toBeInTheDocument();
	});

	it('links each body h2 from "On this page", a navigation named by its heading', async () => {
		draw(ARTICLE);
		const nav = screen.getByRole("navigation", { name: "On this page" });
		const links = within(nav).getAllByRole("link");
		expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
			["First part", "#first-part"],
			["Second part", "#second-part"],
		]);
		for (const a of links)
			expect(
				document.getElementById(a.getAttribute("href")?.slice(1) ?? ""),
			).toHaveProperty("tagName", "H2");
		// Followed as a part of this page, not as another address.
		await userEvent.setup().click(links[1]);
		expect(window.location.hash).toBe("#second-part");
	});

	it("links the related pages at the column's end, by their names, in the page's language", () => {
		const { container, unmount } = draw({
			...ARTICLE,
			related: ["salary", "pcb", "epf"],
		});
		const column = container.querySelector("article > div") as HTMLElement;
		const related = column.lastElementChild as HTMLElement;
		expect(
			within(related).getByRole("heading", { level: 2 }),
		).toHaveTextContent("Related pages in Petawang");
		expect(
			within(related)
				.getAllByRole("link")
				.map((a) => [a.textContent, a.getAttribute("href")]),
		).toEqual([
			["Salary", "/salary"],
			["PCB", "/pcb"],
			["EPF", "/epf"],
		]);
		expect(related).toHaveTextContent("Your take-home pay, line by line");
		unmount();
		const ms = draw({ ...ARTICLE, lang: "ms", related: ["salary", "epf"] });
		expect(
			within(ms.container)
				.getByRole("heading", { name: "Halaman berkaitan dalam Petawang" })
				.parentElement?.querySelectorAll("a"),
		).toHaveLength(2);
		expect(screen.getByRole("link", { name: "Gaji" })).toHaveAttribute(
			"href",
			"/ms/salary",
		);
		expect(screen.getByRole("link", { name: "KWSP" })).toHaveAttribute(
			"href",
			"/ms/epf",
		);
	});

	it("uses the Malay words: Ringkasnya, Kandungan, Sumber, Oleh, Diterbitkan, Dikemas kini", () => {
		draw({ ...ARTICLE, lang: "ms", updated: { ms: "2027-01-02" } });
		expect(
			screen.getByRole("heading", { name: "Ringkasnya" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("navigation", { name: "Kandungan" }),
		).toBeInTheDocument();
		expect(screen.getByRole("heading", { name: "Sumber" })).toBeInTheDocument();
		expect(screen.getByText(/^Oleh/)).toHaveTextContent(
			"Oleh Atif, ditulis bersama Claude (AI)",
		);
		expect(screen.getByText("Diterbitkan 9 Disember 2026")).toBeInTheDocument();
		expect(screen.getByText("Dikemas kini 2 Januari 2027")).toBeInTheDocument();
	});

	it("holds the header's room in the shell, hidden, before <main> (CR165-1)", () => {
		const shell = document.createElement("div");
		shell.innerHTML = elementHtml(articleShell(ARTICLE));
		const [page] = shell.children;
		const [room, main] = page.children;
		expect(main.tagName).toBe("MAIN");
		expect(room).toHaveAttribute("aria-hidden", "true");
		// SiteHeader's border and padding round a hidden row holding the header's own words, so it
		// wraps where the header's does, whatever the fonts' metrics.
		expect(room).toHaveClass("border-b", "border-line-neutral");
		const row = room.firstElementChild;
		expect(row).toHaveClass(
			"invisible",
			"flex-wrap",
			"py-3",
			"px-(--gutter-page)",
		);
		expect(row?.children).toHaveLength(2);
		expect(row?.textContent).toBe("petawangAdd details");
		expect(row?.querySelector(".text-title-md-fit")).toHaveTextContent(
			"petawang",
		);
		const malay = document.createElement("div");
		malay.innerHTML = elementHtml(articleShell({ ...ARTICLE, lang: "ms" }));
		expect(malay.querySelector("[aria-hidden] .invisible")?.textContent).toBe(
			"petawangIsi butiran",
		);
	});

	it("passes axe, with every part shown", async () => {
		const { container } = draw({
			...ARTICLE,
			note: "A note.",
			related: ["pcb"],
			updated: { en: "2027-01-02" },
		});
		expect(await axe(container)).toHaveNoViolations();
	});
});

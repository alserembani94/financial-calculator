// The list pages, /articles and /ms/articles (#166, #167): the latest article as a featured card
// labelled "Latest", then every older one, newest first, each with its title, its date and tags in
// the page's language, its description, and "Read the article" linking to it.

import { LIST } from "virtual:article-list";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { PageLanguage } from "#/site/page-language";
import { articleList, loadArticles } from "../../articles";
import { ArticleCards } from "./ArticlesPage";

vi.mock("#/devtools", () => ({ default: () => null }));

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

/** Each article's entry in `<main>`: the box round its h2, from "Latest" to its link. */
const entries = () =>
	within(screen.getByRole("main"))
		.getAllByRole("heading", { level: 2 })
		.map((h2) => h2.parentElement as HTMLElement);

describe("the list pages (#166)", () => {
	for (const [path, lang, heading, intro, date, tags, title] of [
		[
			"/articles",
			"en",
			"Articles",
			"Plain-language pieces on money in Malaysia, and what they mean for your numbers in Petawang.",
			"9 December 2026",
			["Not in effect yet", "Budget 2027", "Income tax", "Minimum wage"],
			"What Budget 2027 means for your Petawang numbers",
		],
		[
			"/ms/articles",
			"ms",
			"Artikel",
			"Tulisan ringkas tentang wang di Malaysia, dan maksudnya bagi angka anda dalam Petawang.",
			"9 Disember 2026",
			[
				"Belum berkuat kuasa",
				"Belanjawan 2027",
				"Cukai pendapatan",
				"Gaji minimum",
			],
			"Belanjawan 2027: Apa yang berubah dalam kiraan gaji anda",
		],
	] as const)
		it(`${path}: the heading, the intro, then each article in ${lang}`, async () => {
			await visit(path);
			expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
				heading,
			);
			expect(document.title).toBe(`${heading} · Petawang`);
			expect(screen.getByText(intro)).toBeInTheDocument();
			const [entry, ...rest] = entries();
			expect(rest).toEqual([]);
			// The only article is the latest: the featured card, labelled so, its title the h2.
			expect(entry.firstElementChild).toHaveTextContent(
				lang === "ms" ? "Terbaru" : "Latest",
			);
			expect(
				within(entry).getByRole("heading", { level: 2, name: title }),
			).toBeInTheDocument();
			// One link, "Read the article", described by the title it leads to.
			const [link, ...others] = within(entry).getAllByRole("link");
			expect(others).toEqual([]);
			expect(link).toHaveAccessibleName(
				lang === "ms" ? "Baca artikel" : "Read the article",
			);
			expect(link).toHaveAccessibleDescription(title);
			expect(link).toHaveAttribute(
				"href",
				`${lang === "ms" ? "/ms" : ""}/articles/belanjawan-2027`,
			);
			expect(within(entry).getByText(date)).toHaveAttribute(
				"datetime",
				"2026-12-09",
			);
			expect(
				within(entry)
					.getAllByRole("listitem")
					.map((li) => li.textContent),
			).toEqual(tags);
			const article = loadArticles().articles[0];
			expect(entry).toHaveTextContent(
				article.text[lang]?.description as string,
			);
			// Articles is marked under More, in the header.
			expect(
				screen.getByRole("button", { name: lang === "ms" ? /^Lagi/ : /^More/ }),
			).toHaveAttribute("data-current", "true");
		});

	it("lists every article the loader has, newest first, with no body", () => {
		const { articles } = loadArticles();
		expect(LIST).toEqual(articleList(articles));
		expect(LIST.map((a) => a.slug)).toEqual(articles.map((a) => a.slug));
		expect(JSON.stringify(LIST)).not.toContain("body");
	});

	it("orders articles newest first, then by slug on the same day", () => {
		const [one] = loadArticles().articles;
		const at = (slug: string, published: string) => ({
			...one,
			slug,
			published,
		});
		expect(
			articleList([
				at("older", "2026-01-01"),
				at("b-newest", "2027-02-01"),
				at("a-newest", "2027-02-01"),
				at("middle", "2026-06-30"),
			]).map((a) => a.slug),
		).toEqual(["a-newest", "b-newest", "middle", "older"]);
	});

	it("passes axe, in both languages", async () => {
		for (const path of ["/articles", "/ms/articles"]) {
			const { container, unmount } = await visit(path);
			expect(await axe(container)).toHaveNoViolations();
			unmount();
		}
	});
});

describe("the list's cards (#167)", () => {
	const [one] = loadArticles().articles;
	const summary = (slug: string, published: string, title: string) => ({
		...articleList([one])[0],
		slug,
		published,
		text: {
			en: { title, description: `About ${title}.` },
			ms: { title: `${title} (ms)`, description: `Tentang ${title}.` },
		},
	});
	const LIST3 = [
		summary("newest", "2027-03-01", "Newest"),
		summary("middle", "2027-02-01", "Middle"),
		summary("oldest", "2027-01-01", "Oldest"),
	];
	const draw = (lang: "en" | "ms", children: ReactNode) =>
		render(<PageLanguage lang={lang}>{children}</PageLanguage>);

	it("features the newest as Latest, then lists the older ones, newest first, each with Read the article", () => {
		const { container } = draw("en", <ArticleCards articles={LIST3} />);
		const titles = screen.getAllByRole("heading", { level: 2 });
		expect(titles.map((h) => h.textContent)).toEqual([
			"Newest",
			"Middle",
			"Oldest",
		]);
		// "Latest" labels only the first, which isn't in the list of older ones.
		expect(screen.getAllByText("Latest")).toHaveLength(1);
		expect(titles[0].previousElementSibling).toHaveTextContent("Latest");
		const older = screen
			.getAllByRole("list")
			.find((ul) => ul.querySelector("h2")) as HTMLElement;
		expect(within(older).queryByText("Newest")).toBeNull();
		expect(
			within(older)
				.getAllByRole("heading", { level: 2 })
				.map((h) => h.textContent),
		).toEqual(["Middle", "Oldest"]);
		// Every entry's one link reads "Read the article", told apart by its title.
		const links = screen.getAllByRole("link");
		expect(links.map((a) => a.textContent)).toEqual(
			Array(3).fill("Read the article"),
		);
		expect(
			links.map((a) => [
				a.getAttribute("href"),
				a.getAttribute("aria-describedby"),
			]),
		).toEqual([
			["/articles/newest", "article-newest"],
			["/articles/middle", "article-middle"],
			["/articles/oldest", "article-oldest"],
		]);
		expect(links[1]).toHaveAccessibleDescription("Middle");
		expect(container.querySelector("#article-oldest")).toHaveTextContent(
			"Oldest",
		);
	});

	it("reads Terbaru and Baca artikel in Malay, with the Malay titles and addresses", () => {
		draw("ms", <ArticleCards articles={LIST3} />);
		expect(screen.getByText("Terbaru")).toBeInTheDocument();
		const links = screen.getAllByRole("link", { name: "Baca artikel" });
		expect(links.map((a) => a.getAttribute("href"))).toEqual([
			"/ms/articles/newest",
			"/ms/articles/middle",
			"/ms/articles/oldest",
		]);
		expect(links[2]).toHaveAccessibleDescription("Oldest (ms)");
	});

	it("shows nothing with no articles, and no list of older ones with one", () => {
		const { container, unmount } = draw("en", <ArticleCards articles={[]} />);
		expect(container).toBeEmptyDOMElement();
		unmount();
		draw("en", <ArticleCards articles={LIST3.slice(0, 1)} />);
		expect(screen.getByText("Latest")).toBeInTheDocument();
		// Only the tags' list: no list of older articles.
		expect(
			screen.getAllByRole("list").map((ul) => ul.querySelector("h2")),
		).toEqual([null]);
	});

	it("passes axe with older articles", async () => {
		const { container } = draw("en", <ArticleCards articles={LIST3} />);
		expect(await axe(container)).toHaveNoViolations();
	});
});

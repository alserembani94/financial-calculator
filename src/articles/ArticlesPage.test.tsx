// The list pages, /articles and /ms/articles (#166): every article, newest first, each with its
// title linking to it, its date and tags in the page's language, and its description.

import { LIST } from "virtual:article-list";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { articleList, loadArticles } from "../../articles";

vi.mock("#/devtools", () => ({ default: () => null }));

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

/** The entries of the page's list: the list in `<main>` whose items have an h2. */
const entries = () =>
	within(screen.getByRole("main"))
		.getAllByRole("listitem")
		.filter((li) => li.querySelector("h2"));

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
			const link = within(entry).getByRole("link", { name: title });
			expect(link).toHaveAttribute(
				"href",
				`${lang === "ms" ? "/ms" : ""}/articles/belanjawan-2027`,
			);
			expect(link.closest("h2")).not.toBeNull();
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

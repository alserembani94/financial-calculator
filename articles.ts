// The article loader (spec #163, "Article content and registry"; #165): reads every article
// folder under content/articles/, checks it, and gives the build and the app typed records. A
// bad article fails the build, with every problem listed; a passed "check again by" date only
// warns, as Atif starts the research himself (#144).
//
// One folder per article, named by its slug, holds:
// - `article.json`, the shared part: `published`, `updated` (per language, optional), `tags`,
//   `authors`, `sources` and `checkAgainBy`, and optionally `note` (per language) and `related`;
// - one Markdown part per language, `en.md` and `ms.md`: a front matter of `title`,
//   `description`, `cardLine` and `cardAlt`, one `key: value` per line between `---` lines, then
//   the body in the Markdown subset (src/articles/markdown.ts);
// - optionally, `card.png`: its own 1200×630 share card, used instead of the one drawn from its
//   card line (#168).

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { articleSeo, modifiedIn, withListPages } from "./article-seo.ts";
import { HEIGHT, WIDTH } from "./og-cards.ts";
import { WHO } from "./src/about/who.ts";
import {
	type Article,
	type ArticleShared,
	type ArticleSummary,
	type ArticleText,
	articlePath,
	CARD_LINE_MAX,
	inLang,
	RELATED_PAGES,
	REQUIRED_LANGS,
	type SharedSource,
} from "./src/articles/article.ts";
import { AUTHORS, isAuthor } from "./src/articles/authors.ts";
import { elementHtml } from "./src/articles/element.ts";
import { parseMarkdown } from "./src/articles/markdown.ts";
import { isTag, NOT_IN_EFFECT_YET } from "./src/articles/tags.ts";
import { articleShell } from "./src/articles/tree.ts";
import { LATEST_YEAR } from "./src/breakdown/years.ts";
import {
	builtPages,
	guideWarnings,
	isRealDay,
	type PageEntry,
	toolWarnings,
} from "./src/seo/pages.ts";
import { type Lang, pageHref } from "./src/site/language.ts";

/** Where the articles are. */
export const ARTICLES_DIR = join(import.meta.dirname, "content", "articles");

const LANGS: readonly Lang[] = ["en", "ms"];
const LANG_NAMES: Record<Lang, string> = { en: "English", ms: "Malay" };
/** A slug: short, lower case, words joined by hyphens (spec #163). */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHARED_KEYS = [
	"published",
	"updated",
	"tags",
	"authors",
	"sources",
	"checkAgainBy",
	"note",
	"related",
];
const TEXT_KEYS = ["title", "description", "cardLine", "cardAlt"] as const;
/** A language part's optional front matter: `summary`, its "In short" (#167). */
const OPTIONAL_TEXT_KEYS = ["summary"] as const;
const SOURCE_KEYS = ["publisher", "title", "href", "checked"] as const;
/** An article's own share card, in its folder (#168). */
const CARD_FILE = "card.png";

/** An article folder as read from disk, before any check. */
export interface RawArticle {
	slug: string;
	/** `article.json`'s text, or none when the file is missing. */
	shared?: string;
	/** Each Markdown part's text, by its language. */
	parts: Partial<Record<Lang, string>>;
	/** `card.png`'s bytes, when there is one. */
	card?: Uint8Array;
	/** Any other file in the folder. */
	others: string[];
}

/** What the loader gives back: the articles, and what to warn about. */
export interface Loaded {
	articles: Article[];
	warnings: string[];
}

/** Today in Malaysia, YYYY-MM-DD: the day a "check again by" date is compared with. */
export function malaysiaToday(now: Date = new Date()): string {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kuala_Lumpur",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(now);
}

/** A name the system or an editor writes, never ours: `.DS_Store` on a Mac (CR165-3). */
const hidden = (name: string) => name.startsWith(".");

/** Every folder under `dir`, as it is on disk, but hidden files and folders. */
export function readArticles(dir: string): RawArticle[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((name) => !hidden(name) && statSync(join(dir, name)).isDirectory())
		.sort()
		.map((slug) => {
			const folder = join(dir, slug);
			const files = readdirSync(folder).filter((file) => !hidden(file));
			const read = (file: string) =>
				files.includes(file)
					? readFileSync(join(folder, file), "utf8")
					: undefined;
			const parts: Partial<Record<Lang, string>> = {};
			for (const lang of LANGS) {
				const text = read(`${lang}.md`);
				if (text !== undefined) parts[lang] = text;
			}
			return {
				slug,
				shared: read("article.json"),
				parts,
				...(files.includes(CARD_FILE)
					? { card: readFileSync(join(folder, CARD_FILE)) }
					: {}),
				others: files.filter(
					(file) =>
						file !== "article.json" &&
						file !== CARD_FILE &&
						!LANGS.some((lang) => file === `${lang}.md`),
				),
			};
		});
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string =>
	typeof value === "string" && value.trim() !== "";

/** One language part: its front matter's fields and its parsed body, or its problems. */
function checkText(
	file: string,
	text: string,
	problems: string[],
): ArticleText | undefined {
	const before = problems.length;
	const lines = text.replace(/\r\n?/g, "\n").split("\n");
	const end = lines.indexOf("---", 1);
	if (lines[0] !== "---" || end === -1) {
		problems.push(`${file} must start with a front matter between --- lines`);
		return undefined;
	}
	const fields: Record<string, string> = {};
	for (const [i, line] of lines.slice(1, end).entries()) {
		const match = /^(\w+): (.+)$/.exec(line);
		if (!match) {
			problems.push(`${file} line ${i + 2}: not a "key: value" line`);
			continue;
		}
		const [, key, value] = match;
		if (
			![...TEXT_KEYS, ...OPTIONAL_TEXT_KEYS].includes(
				key as (typeof TEXT_KEYS)[number],
			)
		)
			problems.push(`${file}: unknown field ${key}`);
		else fields[key] = value.trim();
	}
	for (const key of TEXT_KEYS)
		if (!isText(fields[key])) problems.push(`${file}: no ${key}`);
	if (fields.cardLine && fields.cardLine.length > CARD_LINE_MAX)
		problems.push(
			`${file}: the card line is ${fields.cardLine.length} characters, over ${CARD_LINE_MAX}`,
		);
	let body: ArticleText["body"] | undefined;
	try {
		body = parseMarkdown(lines.slice(end + 1).join("\n"), end + 2);
	} catch (error) {
		problems.push(`${file} ${(error as Error).message}`);
	}
	if (body?.length === 0) problems.push(`${file}: no body`);
	return problems.length > before || !body
		? undefined
		: {
				title: fields.title,
				description: fields.description,
				cardLine: fields.cardLine,
				cardAlt: fields.cardAlt,
				...(fields.summary === undefined ? {} : { summary: fields.summary }),
				body,
			};
}

/** The shared part, or its problems. */
function checkShared(
	text: string | undefined,
	problems: string[],
): ArticleShared | undefined {
	if (text === undefined) {
		problems.push("no shared part (article.json)");
		return undefined;
	}
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch (error) {
		problems.push(`article.json isn't JSON: ${(error as Error).message}`);
		return undefined;
	}
	if (!isObject(data)) {
		problems.push("article.json must hold an object");
		return undefined;
	}
	const before = problems.length;
	for (const key of Object.keys(data))
		if (!SHARED_KEYS.includes(key))
			problems.push(`article.json: unknown field ${key}`);
	const day = (value: unknown, what: string) => {
		if (typeof value !== "string" || !isRealDay(value))
			problems.push(`${what} isn't a real day as YYYY-MM-DD: ${String(value)}`);
	};
	day(data.published, "the published date");
	const updated = data.updated ?? {};
	if (!isObject(updated)) problems.push("updated must map a language to a day");
	else
		for (const [lang, value] of Object.entries(updated)) {
			if (!LANGS.includes(lang as Lang))
				problems.push(`updated names an unknown language: ${lang}`);
			day(value, `the ${lang} updated date`);
			if (typeof value === "string" && value < String(data.published))
				problems.push(`the ${lang} updated date is before the published date`);
		}

	const tags = Array.isArray(data.tags) ? data.tags : [];
	if (!Array.isArray(data.tags)) problems.push("tags must be a list");
	for (const tag of tags)
		if (typeof tag !== "string" || !isTag(tag))
			problems.push(`unknown tag: ${String(tag)}`);
	if (new Set(tags).size !== tags.length)
		problems.push("a tag is listed twice");

	const authors = Array.isArray(data.authors) ? data.authors : [];
	if (authors.length === 0) problems.push("no authors");
	for (const author of authors)
		if (typeof author !== "string" || !isAuthor(author))
			problems.push(`unknown author: ${String(author)}`);
	if (new Set(authors).size !== authors.length)
		problems.push("an author is listed twice");
	if (
		authors.length > 0 &&
		!authors.some(
			(id) => typeof id === "string" && isAuthor(id) && !AUTHORS[id].ai,
		)
	)
		problems.push("no human author: an AI can only be a co-author");

	const sources = Array.isArray(data.sources) ? data.sources : [];
	if (sources.length === 0) problems.push("no sources");
	for (const [i, source] of sources.entries()) {
		const what = `source ${i + 1}`;
		if (!isObject(source)) {
			problems.push(`${what} must be an object`);
			continue;
		}
		for (const key of Object.keys(source))
			if (!(SOURCE_KEYS as readonly string[]).includes(key))
				problems.push(`${what}: unknown field ${key}`);
		// A name as published: one string for every language, or one per language (#166).
		for (const key of ["publisher", "title"] as const) {
			const value = source[key];
			if (isObject(value)) {
				for (const lang of Object.keys(value))
					if (!LANGS.includes(lang as Lang))
						problems.push(
							`${what}: its ${key} names an unknown language: ${lang}`,
						);
				for (const lang of LANGS)
					if (!isText(value[lang]))
						problems.push(`${what}: no ${LANG_NAMES[lang]} ${key}`);
			} else if (!isText(value)) problems.push(`${what}: no ${key}`);
		}
		if (
			typeof source.href !== "string" ||
			!/^https:\/\/[^\s<>"'`]+$/.test(source.href)
		)
			problems.push(`${what}: its href must be an https:// address`);
		day(source.checked, `${what}'s checked date`);
	}

	if (data.checkAgainBy !== undefined)
		day(data.checkAgainBy, 'the "check again by" date');
	else if (tags.includes(NOT_IN_EFFECT_YET))
		problems.push(
			`the "${NOT_IN_EFFECT_YET}" tag needs a "check again by" date (checkAgainBy)`,
		);

	const note = data.note ?? {};
	if (!isObject(note)) problems.push("note must map a language to its note");
	else
		for (const [lang, value] of Object.entries(note)) {
			if (!LANGS.includes(lang as Lang))
				problems.push(`note names an unknown language: ${lang}`);
			else if (!isText(value))
				problems.push(`the ${LANG_NAMES[lang as Lang]} note is empty`);
		}

	const related = data.related ?? [];
	if (!Array.isArray(related)) problems.push("related must be a list");
	else {
		for (const page of related)
			if (!(RELATED_PAGES as readonly unknown[]).includes(page))
				problems.push(
					`related: not one of Petawang's pages (${RELATED_PAGES.join(", ")}): ${String(page)}`,
				);
		if (new Set(related).size !== related.length)
			problems.push("a related page is listed twice");
	}

	if (problems.length > before) return undefined;
	return {
		published: data.published as string,
		updated: updated as ArticleShared["updated"],
		tags: tags as ArticleShared["tags"],
		authors: authors as ArticleShared["authors"],
		sources: sources as SharedSource[],
		...(data.checkAgainBy === undefined
			? {}
			: { checkAgainBy: data.checkAgainBy as string }),
		...(data.note === undefined
			? {}
			: { note: note as NonNullable<ArticleShared["note"]> }),
		...(data.related === undefined
			? {}
			: { related: related as NonNullable<ArticleShared["related"]> }),
	};
}

/**
 * Checks every article and returns them, or throws one error listing every problem in every
 * article. `today` (YYYY-MM-DD) is the day a "check again by" date is compared with: one that
 * has passed is a warning, never an error.
 */
export function checkArticles(
	raws: readonly RawArticle[],
	today: string = malaysiaToday(),
): Loaded {
	const problems: string[] = [];
	const warnings: string[] = [];
	const articles: Article[] = [];
	const seen = new Set<string>();
	for (const raw of raws) {
		const own: string[] = [];
		if (!SLUG.test(raw.slug))
			own.push("the folder's name isn't a slug: lower case, words joined by -");
		if (seen.has(raw.slug)) own.push("another article has the same slug");
		seen.add(raw.slug);
		for (const file of raw.others) own.push(`unexpected file: ${file}`);
		const shared = checkShared(raw.shared, own);
		for (const lang of REQUIRED_LANGS)
			if (raw.parts[lang] === undefined)
				own.push(`no ${LANG_NAMES[lang]} part (${lang}.md)`);
		const text: Article["text"] = {};
		for (const lang of LANGS) {
			const part = raw.parts[lang];
			if (part === undefined) continue;
			const checked = checkText(`${lang}.md`, part, own);
			if (checked) text[lang] = checked;
		}
		if (raw.card !== undefined) {
			const size = pngSize(raw.card);
			if (!size || size.width !== WIDTH || size.height !== HEIGHT)
				own.push(
					`${CARD_FILE} must be a ${WIDTH}×${HEIGHT} PNG${size ? `, not ${size.width}×${size.height}` : ""}`,
				);
		}
		if (own.length > 0 || !shared) {
			problems.push(...own.map((problem) => `${raw.slug}: ${problem}`));
			continue;
		}
		if (shared.checkAgainBy !== undefined && shared.checkAgainBy < today)
			warnings.push(
				`articles: ${raw.slug}: its "check again by" date, ${shared.checkAgainBy}, has passed. Check the article against the law as it stands, then set a new date or remove the "${NOT_IN_EFFECT_YET}" tag.`,
			);
		articles.push({
			slug: raw.slug,
			...shared,
			text,
			...(raw.card === undefined ? {} : { card: raw.card }),
		});
	}
	if (problems.length > 0)
		throw new Error(
			`articles: fix these before the build can go on:\n${problems.map((p) => `- ${p}`).join("\n")}`,
		);
	return { articles, warnings };
}

/** The PNG signature, then the IHDR chunk's length and type. */
const PNG_HEAD = [
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44,
	0x52,
];

/** A PNG's width and height, from its header, or none when the bytes aren't a PNG. */
export function pngSize(
	bytes: Uint8Array,
): { width: number; height: number } | undefined {
	if (bytes.length < 24 || PNG_HEAD.some((byte, i) => bytes[i] !== byte))
		return undefined;
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	return { width: view.getUint32(16), height: view.getUint32(20) };
}

/** Reads and checks every article under `dir` (`checkArticles`). */
export function loadArticles(
	dir: string = ARTICLES_DIR,
	today: string = malaysiaToday(),
): Loaded {
	return checkArticles(readArticles(dir), today);
}

/**
 * An article page's static text for its shell (ADR-0009): the page wrapper, the header's room
 * and `<main>` (`articleShell`), holding the article's tree as HTML.
 */
export function articleBody(article: Article, lang: Lang): string {
	const local = inLang(article, lang);
	if (!local) throw new Error(`articles: ${article.slug} has no ${lang} part`);
	return elementHtml(articleShell(local));
}

/**
 * Each article's page entries, for its shell and its sitemap line: its title, description and
 * static text, in English and, in a build with the Malay pages (`malay`), in Malay at
 * `/ms/articles/<slug>` (#166). The Malay entry is the English one's twin (`ms-` before its id),
 * so the two name each other as language versions. Each has its own share card and `Article`
 * JSON-LD (`articleSeo`, #168), and its language's own date for the sitemap.
 */
export function articlePages(
	articles: readonly Article[],
	malay = true,
): PageEntry[] {
	const langs: readonly Lang[] = malay ? LANGS : ["en"];
	return langs.flatMap((lang) =>
		articles.map((article) => {
			const text = article.text[lang] as ArticleText;
			const id = `article-${article.slug}`;
			const path = pageHref(lang, articlePath(article.slug));
			return {
				id: lang === "en" ? id : `${lang}-${id}`,
				...(lang === "en" ? {} : { lang }),
				path,
				file: `${path.slice(1)}.html`,
				...articleSeo(article, lang, malay),
				description: text.description,
				dateModified: modifiedIn(article, lang),
				body: articleBody(article, lang),
			};
		}),
	);
}

/**
 * The pages a build writes (`builtPages`), with every article's page, and the list pages' date
 * and JSON-LD from the articles (`withListPages`, #168).
 */
export function sitePages(
	malay: boolean,
	articles: readonly Article[] = loadArticles().articles,
): PageEntry[] {
	return [
		...withListPages(builtPages(malay, LATEST_YEAR, WHO), articles, malay),
		...articlePages(articles, malay),
	];
}

/**
 * What the list pages show of each article (#166), newest first: its slug, date, tags, and its
 * title and description in each language. Not its body, which only its own page loads.
 */
export function articleList(articles: readonly Article[]): ArticleSummary[] {
	return [...articles]
		.sort(
			(a, b) =>
				b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug),
		)
		.map((article) => ({
			slug: article.slug,
			published: article.published,
			tags: article.tags,
			text: Object.fromEntries(
				Object.entries(article.text).map(([lang, text]) => [
					lang,
					{ title: text.title, description: text.description },
				]),
			) as ArticleSummary["text"],
		}));
}

/** The module that lists the articles, and the prefix of each article's own module. */
const INDEX = "virtual:articles";
const ONE = `${INDEX}/`;
/** The module that lists every article for the list pages, without their bodies (#166). */
const LIST = "virtual:article-list";

/**
 * The articles for the app: `virtual:articles` maps each slug and language to its own module,
 * `virtual:articles/<slug>/<lang>`, which holds that article in that language (`LocalArticle`),
 * so a page loads only its own article. `virtual:article-list` gives the list pages `LIST`
 * (`articleList`), in a module of its own, so only the list pages load it: the article routes'
 * loaders, in the app's entry, import `virtual:articles` (CR166-1). Loads and checks the articles
 * at the start of each build or server, failing it on a bad one and warning on a passed "check
 * again by" date.
 */
export function articles(dir: string = ARTICLES_DIR): Plugin {
	let loaded: Article[] | undefined;
	return {
		name: "articles",
		buildStart() {
			const result = loadArticles(dir);
			for (const warning of result.warnings) this.warn(warning);
			loaded = result.articles;
		},
		resolveId(id) {
			return id === INDEX || id === LIST || id.startsWith(ONE)
				? `\0${id}`
				: null;
		},
		load(id) {
			if (id === `\0${LIST}`) {
				loaded ??= loadArticles(dir).articles;
				return `export const LIST = ${JSON.stringify(articleList(loaded))};\n`;
			}
			if (!id.startsWith(`\0${INDEX}`)) return null;
			loaded ??= loadArticles(dir).articles;
			if (id === `\0${INDEX}`) {
				const entries = loaded.map(
					(article) =>
						`${JSON.stringify(article.slug)}: {${Object.keys(article.text)
							.map(
								(lang) =>
									`${lang}: () => import(${JSON.stringify(`${ONE}${article.slug}/${lang}`)})`,
							)
							.join(", ")}}`,
				);
				return `export const ARTICLES = {${entries.join(", ")}};\n`;
			}
			const [slug, lang] = id.slice(`\0${ONE}`.length).split("/");
			const article = loaded.find((a) => a.slug === slug);
			const local = article && inLang(article, lang as Lang);
			if (!local) return this.error(`articles: no article ${slug} in ${lang}`);
			return `export default ${JSON.stringify(local)};\n`;
		},
	};
}

/**
 * The guides' sources' "check again by" dates (#225, spec #205 "Time-sensitive dates"): at the
 * start of each build or server, a warning for each date that has passed (`guideWarnings`), as an
 * article's passed date warns. Never an error: the page stays true as written until Atif checks it.
 * `today` is Malaysia's day, as the articles' check uses.
 */
export function guideChecks(
	today: () => string = () => malaysiaToday(),
): Plugin {
	return {
		name: "guide-checks",
		buildStart() {
			for (const warning of guideWarnings(today())) this.warn(warning);
			// The tools' reference figures (#313), the same way.
			for (const warning of toolWarnings(today())) this.warn(warning);
		},
	};
}

// Tests only: the page template, a page's entry and the registry's addresses, for the shell tests.

import { ENGLISH_ONLY_BLOCK } from "../launch-switch.ts";
import { PAGES, type PageEntry } from "../src/seo/pages.ts";

export const TEMPLATE = `<!doctype html>
<html lang="en-MY">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/preferences.js"></script>
    <script type="module" crossorigin src="/assets/index-abc.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-abc.css">
  </head>
  <body>
    <div id="app"></div>
  </body>
</html>
`;

export const byId = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;

/** Every registry address: the routes a build with no problems has (/ is redirected). */
export const PATHS = PAGES.flatMap((p) => (p.path ? [p.path] : []));
/** Those search may list: Pay changes stays out until it's finished (#586). */
export const LISTED = PAGES.flatMap((p) =>
	p.path && p.robots !== "noindex" ? [p.path] : [],
);

export const count = (html: string, pattern: RegExp) =>
	(html.match(new RegExp(pattern, "g")) ?? []).length;

/** The parts of a generated route tree the plugin reads, as TanStack Router writes them. */
export const routeTree = (...paths: string[]) =>
	`export interface FileRouteTypes {\n  fileRoutesByFullPath: FileRoutesByFullPath\n  fullPaths: ${paths.map((p) => `'${p}'`).join(" | ")}\n  to: '/'\n}\n`;

/** `_redirects` as the switch's off state ships it: / to /salary, in the English-only block. */
export const REDIRECTS = `# A comment\n\n${ENGLISH_ONLY_BLOCK.start}\n/ /salary 302\n${ENGLISH_ONLY_BLOCK.end}\n`;

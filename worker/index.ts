// The Worker's entry (ADR-0006, ADR-0010), built with Vite into dist-worker/ by
// vite.worker.config.ts, so it can bundle the calculator's `?pick=` data imports later.
//
// It answers the calculator tool at /mcp (worker/mcp.ts, ADR-0010). Otherwise it
// runs only for a request that matches no file and isn't a page navigation: pages and assets
// are served by Cloudflare without it (no `run_worker_first`). A script, style or share card the
// page or a link preview asks for that isn't in this version is a 404 that nothing caches, not
// 404.html with the one-year cache of /assets/* or /og/* (and, under /og/*, CORP cross-origin;
// PM6-1). Anything else gets 404.html with a 404 and the headers in _headers (#31). Outside /mcp
// it reads nothing from the request but its path. It stores and sends nothing (ADR-0002, 0010).

import { mcp } from "./mcp";

export interface Env {
	ASSETS: { fetch(request: Request): Promise<Response> };
}

/** A missing file under /assets/ or /og/: a plain 404 that nothing caches. */
const MISSING_FILE = /^\/(?:assets|og)\//;

export default {
	fetch(request: Request, env: Env): Response | Promise<Response> {
		const { pathname } = new URL(request.url);
		if (pathname === "/mcp") return mcp(request);
		if (MISSING_FILE.test(pathname))
			return new Response("Not found\n", {
				status: 404,
				headers: {
					"Content-Type": "text/plain; charset=utf-8",
					"X-Content-Type-Options": "nosniff",
					"Cache-Control": "no-store",
				},
			});
		return env.ASSETS.fetch(request);
	},
};

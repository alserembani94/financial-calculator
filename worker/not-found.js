// Runs only for a request that matches no file and isn't a page navigation (ADR-0006). A script,
// style or share card the page or a link preview asks for that isn't in this version is a 404 that
// nothing caches, not 404.html with the one-year cache of /assets/* or /og/* (and, under /og/*,
// CORP cross-origin; PM6-1). (A navigation straight to such an address gets 404.html with a 404,
// and those rules' headers, from Cloudflare without running this.) Anything else gets 404.html
// with a 404 and the headers in _headers (#31). It reads nothing from the request but its path,
// and stores and sends nothing (ADR-0002).

export default {
	/**
	 * @param {Request} request
	 * @param {{ ASSETS: { fetch(request: Request): Promise<Response> } }} env
	 */
	fetch(request, env) {
		if (/^\/(?:assets|og)\//.test(new URL(request.url).pathname))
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

// The production build the suite runs on, as its files hold it, and the headers it must send
// (#18, ADR-0006). For headers.spec.ts, worker.spec.ts and worker-pages.spec.ts.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sitePages } from "../articles";
import { readHeaders } from "../headers";
import { PAGES, type PageEntry } from "../src/seo/pages";

export const dist = join(import.meta.dirname, "../dist");

/**
 * What every response must carry, written out here rather than read from _headers, so a
 * weakened file fails (SEC5-3). The style hashes are checked against React Aria in
 * headers.spec.ts.
 */
export const EXPECTED_CSP = [
	"default-src 'none'",
	"script-src 'self'",
	"style-src 'self' 'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o=' 'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg='",
	"font-src 'self'",
	"img-src 'self'",
	"connect-src 'self'",
	"manifest-src 'self'",
	"base-uri 'none'",
	"form-action 'none'",
	"frame-ancestors 'none'",
	"object-src 'none'",
	"worker-src 'none'",
];
export const EXPECTED: Record<string, string> = {
	"Content-Security-Policy": EXPECTED_CSP.join("; "),
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
	"Permissions-Policy":
		"camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
	"Cross-Origin-Opener-Policy": "same-origin",
	"Cross-Origin-Resource-Policy": "same-origin",
	"X-Frame-Options": "DENY",
	"Strict-Transport-Security": "max-age=31536000",
};
/** The icons and the manifest (#34), each with the type Cloudflare serves it as. */
export const ICONS: Record<string, string> = {
	"/favicon.ico": "image/vnd.microsoft.icon",
	"/favicon.svg": "image/svg+xml",
	"/apple-touch-icon.png": "image/png",
	"/icon-192.png": "image/png",
	"/icon-512.png": "image/png",
	"/icon-512-maskable.png": "image/png",
	"/manifest.webmanifest": "application/manifest+json",
};
export const rules = readHeaders(join(dist, "_headers"));
/**
 * Every page this build has: the English ones and their Malay twins, as the suite's build has
 * the Malay pages (`MALAY_PAGES=on`, playwright.config.ts; launch-switch.ts).
 */
export const BUILT = sitePages(true);
/** Code with its whitespace runs made one space, to compare two transpiles of it. */
export const squash = (code: string) => code.replace(/\s+/g, " ");
export const notFound = PAGES.find((p) => p.id === "not-found") as PageEntry;
export const all = rules.find((r) => r.path === "/*")?.headers ?? {};
export const csp = all["Content-Security-Policy"] ?? "";
export const directive = (name: string) =>
	csp
		.split(";")
		.map((d) => d.trim().split(/\s+/))
		.find(([n]) => n === name)
		?.slice(1) ?? [];

/** Every text file in dist/, by path. */
export const files = (dir: string): Array<[string, string]> =>
	readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
		const path = join(dir, d.name);
		if (d.isDirectory()) return files(path);
		return /\.(js|css|html)$/.test(d.name)
			? [[path, readFileSync(path, "utf8")] as [string, string]]
			: [];
	});

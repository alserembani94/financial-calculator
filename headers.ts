// Reads public/_headers (Cloudflare's format, ADR-0006), so `vite preview`
// and the e2e tests use the same headers as the host.

import { readFileSync } from "node:fs";

/** One path pattern from the file and the headers set for it. */
export interface HeaderRule {
	path: string;
	headers: Record<string, string>;
}

/** Parses the file: a path at the start of a line, then indented `Name: value` lines. */
export function readHeaders(file: string): HeaderRule[] {
	const rules: HeaderRule[] = [];
	for (const line of readFileSync(file, "utf8").split("\n")) {
		if (line.trim() === "" || line.trimStart().startsWith("#")) continue;
		if (!/^\s/.test(line)) {
			rules.push({ path: line.trim(), headers: {} });
			continue;
		}
		const rule = rules.at(-1);
		const colon = line.indexOf(":");
		if (!rule || colon < 0) throw new Error(`_headers: can't read "${line}"`);
		rule.headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
	}
	return rules;
}

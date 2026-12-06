#!/bin/bash
# One line per request: status, how many of the 8 security headers, Cache-Control, Content-Type,
# Location and <title>. Each path twice: as a page navigation (nav) and as a plain request (raw).
# usage: probe.sh <port> <path>...        e.g. probe.sh 4320 / /salary /no-such-page '/%2F%2Fevil'
port=${1:?usage: probe.sh <port> <path>...}; shift
HEADERS="content-security-policy x-content-type-options referrer-policy permissions-policy cross-origin-opener-policy cross-origin-resource-policy x-frame-options strict-transport-security"
body=$(mktemp)
for p in "$@"; do
	for kind in nav raw; do
		args=(); [ "$kind" = nav ] && args=(-H "Sec-Fetch-Mode: navigate" -H "Sec-Fetch-Dest: document")
		h=$(curl -s --path-as-is -o "$body" -D - "${args[@]}" "http://127.0.0.1:$port$p" | tr -d '\r')
		get() { echo "$h" | grep -i "^$1:" | head -1 | cut -d' ' -f2-; }
		n=0; for x in $HEADERS; do echo "$h" | grep -qi "^$x:" && n=$((n+1)); done
		title=$(grep -o '<title>[^<]*' "$body" | head -1 | cut -c8-)
		printf '%-30.30s %-3s %s hdrs=%d/8 cc=%s ct=%s loc=%s title=%s\n' "$p" "$kind" "$(echo "$h" | head -1 | cut -d' ' -f2)" "$n" "$(get cache-control)" "$(get content-type | cut -d';' -f1)" "$(get location)" "$title"
	done
done
rm -f "$body"

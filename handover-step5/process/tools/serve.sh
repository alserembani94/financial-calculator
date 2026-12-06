#!/bin/bash
# Builds a tree and serves it with Cloudflare's own asset serving (wrangler dev), as production does.
# usage: serve.sh <source> <dir> <port>
#   <source>: a directory holding the repository (the shared tree, or your scratch copy), or
#             "HEAD" (or any git ref) to serve that commit, for comparisons.
#   <dir>:    your scratch folder; the build goes to <dir>/dist, the server runs in <dir>/site.
# Prints the server's PID and waits for the first successful fetch. Stop it with stop.sh <port>.
set -euo pipefail
REPO=/home/user/financial-calculator
src=${1:?usage: serve.sh <source> <dir> <port>}; dir=${2:?}; port=${3:?}
mkdir -p "$dir"
if [ ! -d "$src" ]; then
	wt="$dir/tree-$(echo "$src" | tr -c 'A-Za-z0-9' -)"
	[ -d "$wt" ] || { git -C "$REPO" worktree add -q --detach "$wt" "$src"; ln -s "$REPO/node_modules" "$wt/node_modules"; }
	src=$wt
fi
rm -rf "$dir/dist" "$dir/site"
(cd "$src" && bunx vite build --outDir "$dir/dist" --emptyOutDir > "$dir/build.log" 2>&1) || { tail -20 "$dir/build.log" >&2; exit 1; }
mkdir -p "$dir/site"
cp -r "$dir/dist" "$src/worker" "$dir/site/"
sed "s#\"node_modules/wrangler/config-schema.json\"#\"$REPO/node_modules/wrangler/config-schema.json\"#" "$src/wrangler.jsonc" > "$dir/site/wrangler.jsonc"
cd "$dir/site"
WRANGLER_SEND_METRICS=false CLOUDFLARE_CF_FETCH_ENABLED=false CI=1 \
	nohup "$REPO/node_modules/.bin/wrangler" dev --local --ip 127.0.0.1 --port "$port" > "$dir/wrangler.log" 2>&1 &
pid=$!
for _ in $(seq 1 90); do
	curl -s -o /dev/null "http://127.0.0.1:$port/salary" && { echo "serving $src on http://127.0.0.1:$port (pid $pid, log $dir/wrangler.log)"; exit 0; }
	kill -0 "$pid" 2>/dev/null || { tail -20 "$dir/wrangler.log" >&2; exit 1; }
	sleep 1
done
echo "serve: no answer on port $port after 90 s" >&2; exit 1

#!/bin/bash
# Undoes every mutation from mut.mjs in a scratch copy, then checks the copy is exactly as
# scratch-copy.sh made it. Run it after each mutation, before the next.
# usage: restore.sh <copy>
set -uo pipefail
copy=${1:?usage: restore.sh <copy>}; backups="$copy.backups"
if [ -f "$backups/renames.json" ]; then
	node -e '
		const fs = require("fs"), path = require("path"), [copy, log] = process.argv.slice(1);
		for (const [a, b] of JSON.parse(fs.readFileSync(log, "utf8")).reverse()) {
			fs.renameSync(path.join(copy, b), path.join(copy, a)); console.log(`renamed back ${b} -> ${a}`);
		}' "$copy" "$backups/renames.json"
	rm "$backups/renames.json"
	(cd "$copy" && bun run generate-routes > /dev/null 2>&1)
fi
for f in "$backups"/*; do
	[ -e "$f" ] || continue
	rel=$(node -e 'console.log(decodeURIComponent(process.argv[1]))' "$(basename "$f")")
	cp "$f" "$copy/$rel" && rm "$f" && echo "restored $rel"
done
diff -q <(git -C "$copy" diff) "$copy.pristine.diff" > /dev/null \
	&& diff -q <(git -C "$copy" status --porcelain) "$copy.pristine.status" > /dev/null \
	&& { echo "PRISTINE"; exit 0; }
echo "NOT PRISTINE: compare 'git -C $copy status' and 'git -C $copy diff' with $copy.pristine.*" >&2; exit 1
